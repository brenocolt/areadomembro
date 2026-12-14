import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { TOLERANCIA_MS, faseReuniao, mensagemErroBanco, podeGerenciarReunioes, processarReunioesEncerradas } from '@/lib/reunioes'

// Lista de reuniões para a Gestão de Reuniões.
export async function GET() {
    const session = await auth()
    const colaboradorId = (session?.user as any)?.colaborador_id as string | undefined
    const role = (session?.user as any)?.role as string | undefined
    if (!(await podeGerenciarReunioes(colaboradorId, role))) {
        return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    }

    // Garante que as faltas de reuniões encerradas já estejam geradas
    // quando a tela abre, mesmo entre execuções do agendador.
    await processarReunioesEncerradas()

    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
        .from('reunioes')
        .select('*, reuniao_participantes(count), reuniao_presencas(situacao), reuniao_responsaveis(colaboradores(nome))')
        .order('inicio', { ascending: false })
        .limit(100)

    if (error) {
        return NextResponse.json({ error: mensagemErroBanco(error, 'buscar reuniões') }, { status: 500 })
    }

    const agora = Date.now()
    const reunioes = (data || []).map((r: any) => {
        const presencas: { situacao: string }[] = r.reuniao_presencas || []
        const { reuniao_participantes, reuniao_presencas: _presencas, reuniao_responsaveis, ...resto } = r
        return {
            ...resto,
            fase: faseReuniao(r, agora),
            responsaveis: (reuniao_responsaveis || []).map((x: any) => x.colaboradores?.nome).filter(Boolean),
            total_participantes: reuniao_participantes?.[0]?.count ?? 0,
            total_presentes: presencas.filter(p => p.situacao === 'presente').length,
            total_atrasados: presencas.filter(p => p.situacao === 'atrasado').length,
        }
    })
    return NextResponse.json({ reunioes })
}

// Cria uma reunião com a lista de participantes esperados.
export async function POST(req: NextRequest) {
    const session = await auth()
    const colaboradorId = (session?.user as any)?.colaborador_id as string | undefined
    const role = (session?.user as any)?.role as string | undefined
    if (!(await podeGerenciarReunioes(colaboradorId, role))) {
        return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    }

    const body = await req.json()
    const titulo = typeof body.titulo === 'string' ? body.titulo.trim() : ''
    const descricao = typeof body.descricao === 'string' && body.descricao.trim() ? body.descricao.trim() : null
    const local = typeof body.local === 'string' && body.local.trim() ? body.local.trim() : null
    const ids = (v: unknown): string[] =>
        Array.isArray(v) ? [...new Set<string>(v.filter((p: unknown): p is string => typeof p === 'string'))] : []
    const participantes = ids(body.participantes)
    const responsaveis = ids(body.responsaveis)
    const caraterId = typeof body.carater_id === 'string' ? body.carater_id : ''

    const inicio = new Date(body.inicio)

    if (!titulo || titulo.length > 120) {
        return NextResponse.json({ error: 'Informe o título da reunião (até 120 caracteres).' }, { status: 400 })
    }
    if (isNaN(inicio.getTime())) {
        return NextResponse.json({ error: 'Informe a data e o horário de início.' }, { status: 400 })
    }
    // A tolerância é fixa (10 min) e não há horário de encerramento — quem
    // encerra é o responsável. Aceita uma reunião que começou há pouco para
    // dar para criar o evento em cima da hora.
    if (inicio.getTime() < Date.now() - 6 * 60 * 60_000) {
        return NextResponse.json({ error: 'O início não pode ser mais de 6 horas no passado.' }, { status: 400 })
    }
    const limite = new Date(inicio.getTime() + TOLERANCIA_MS)
    if (!caraterId) {
        return NextResponse.json({ error: 'Escolha o caráter da reunião (RN, RG, evento...).' }, { status: 400 })
    }
    if (responsaveis.length === 0) {
        return NextResponse.json({ error: 'Escolha ao menos um responsável pela reunião.' }, { status: 400 })
    }
    if (participantes.length === 0) {
        return NextResponse.json({ error: 'Selecione ao menos um participante.' }, { status: 400 })
    }

    const supabase = createServerSupabaseClient()

    // Congela o que vale agora: motivo e pontos de atraso/falta do caráter.
    const { data: carater, error: caraterErr } = await supabase
        .from('reuniao_caracteres')
        .select('id, nome, motivo_atraso_id, motivo_falta_id')
        .eq('id', caraterId)
        .maybeSingle()
    if (caraterErr) return NextResponse.json({ error: mensagemErroBanco(caraterErr, 'buscar caráter') }, { status: 500 })
    if (!carater) return NextResponse.json({ error: 'Caráter não encontrado.' }, { status: 400 })

    const motivoIds = [carater.motivo_atraso_id, carater.motivo_falta_id].filter(Boolean) as string[]
    const { data: motivos } = motivoIds.length
        ? await supabase.from('pontos_motivos_punicao').select('id, titulo, pontos').in('id', motivoIds)
        : { data: [] as { id: string, titulo: string, pontos: number }[] }
    const motivoAtraso = (motivos || []).find(m => m.id === carater.motivo_atraso_id)
    const motivoFalta = (motivos || []).find(m => m.id === carater.motivo_falta_id)

    const { data: reuniao, error } = await supabase
        .from('reunioes')
        .insert({
            titulo,
            descricao,
            local,
            inicio: inicio.toISOString(),
            limite_chegada: limite.toISOString(),
            criado_por: colaboradorId || null,
            carater_id: carater.id,
            carater_nome: carater.nome,
            motivo_atraso: motivoAtraso?.titulo ?? null,
            pontos_atraso: motivoAtraso?.pontos ?? 0,
            motivo_falta: motivoFalta?.titulo ?? null,
            pontos_falta: motivoFalta?.pontos ?? 0,
        })
        .select()
        .single()

    if (error || !reuniao) {
        return NextResponse.json({ error: mensagemErroBanco(error!, 'criar reunião') }, { status: 500 })
    }

    const [{ error: partErr }, { error: respErr }] = await Promise.all([
        supabase.from('reuniao_participantes').insert(participantes.map(id => ({ reuniao_id: reuniao.id, colaborador_id: id }))),
        supabase.from('reuniao_responsaveis').insert(responsaveis.map(id => ({ reuniao_id: reuniao.id, colaborador_id: id }))),
    ])

    if (partErr || respErr) {
        // Sem participantes/responsáveis a reunião não serve para nada — desfaz.
        await supabase.from('reunioes').delete().eq('id', reuniao.id)
        return NextResponse.json({ error: mensagemErroBanco((partErr || respErr)!, 'salvar participantes e responsáveis') }, { status: 500 })
    }

    return NextResponse.json({ reuniao })
}
