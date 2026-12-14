import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { clientePrePontuacao, faseReuniao, mensagemErroBanco, podeConduzirReuniao, podeGerenciarReunioes, type Reuniao } from '@/lib/reunioes'

async function sessao() {
    const session = await auth()
    return {
        colaboradorId: (session?.user as any)?.colaborador_id as string | undefined,
        role: (session?.user as any)?.role as string | undefined,
    }
}

// Ver detalhes e ajustar presenças: gestão ou responsável pela reunião.
async function podeConduzir(id: string) {
    const { colaboradorId, role } = await sessao()
    return podeConduzirReuniao(id, colaboradorId, role)
}

// Cancelar e excluir ficam só com a gestão de reuniões.
async function podeGerenciar() {
    const { colaboradorId, role } = await sessao()
    return podeGerenciarReunioes(colaboradorId, role)
}

// Detalhe da reunião com a situação de cada participante.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    if (!(await podeConduzir(id))) {
        return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    }
    const supabase = createServerSupabaseClient()

    const { data: reuniao, error } = await supabase.from('reunioes').select('*').eq('id', id).single()
    if (error || !reuniao) {
        return NextResponse.json({ error: error ? mensagemErroBanco(error, 'buscar reunião') : 'Reunião não encontrada.' }, { status: 404 })
    }

    const [{ data: participantes }, { data: presencas }, { data: prePontuacoes }, { data: responsaveis }] = await Promise.all([
        supabase
            .from('reuniao_participantes')
            .select('colaborador_id, colaboradores(nome, cargo_atual, nucleo_atual, status)')
            .eq('reuniao_id', id),
        supabase.from('reuniao_presencas').select('*').eq('reuniao_id', id),
        supabase.from('pontos_pre_pontuacao').select('colaborador_id, status, descricao').eq('reuniao_id', id),
        supabase.from('reuniao_responsaveis').select('colaborador_id, colaboradores(nome)').eq('reuniao_id', id),
    ])

    const fase = faseReuniao(reuniao as Reuniao)
    const presencaPor = new Map((presencas || []).map((p: any) => [p.colaborador_id, p]))
    const prePor = new Map<string, any>()
    for (const p of prePontuacoes || []) prePor.set(p.colaborador_id, p)

    // Quem foi desligado depois de a reunião ser criada sai da lista.
    const lista = (participantes || []).filter((p: any) => p.colaboradores?.status !== 'Desligado')
        .map((p: any) => {
            const presenca = presencaPor.get(p.colaborador_id)
            const pre = prePor.get(p.colaborador_id)
            // Reuniões antigas, sem linha de falta gravada: falta, ou
            // "justificado" quando não houve pré-pontuação (ausência aprovada).
            const situacao: string = presenca?.situacao
                || (fase === 'encerrada' && reuniao.faltas_processadas_em ? (pre ? 'falta' : 'justificado') : 'pendente')
            return {
                colaborador_id: p.colaborador_id,
                nome: p.colaboradores?.nome || 'Desconhecido',
                cargo_atual: p.colaboradores?.cargo_atual || null,
                nucleo_atual: p.colaboradores?.nucleo_atual || null,
                situacao,
                metodo: presenca?.metodo || null,
                registrado_em: presenca?.registrado_em || null,
                pontos_aplicados: presenca?.pontos_aplicados ?? 0,
                pre_pontuacao_status: pre?.status || null,
            }
        })
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

    return NextResponse.json({
        reuniao: {
            ...reuniao,
            fase,
            responsaveis: (responsaveis || []).map((r: any) => ({ id: r.colaborador_id, nome: r.colaboradores?.nome || 'Desconhecido' })),
        },
        participantes: lista,
    })
}

// Ações do organizador: cancelar a reunião ou marcar presença manualmente
// (ex.: membro sem celular). A presença manual revoga uma falta/atraso já
// pré-pontuado para essa pessoa nesta reunião.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const body = await req.json()
    const supabase = createServerSupabaseClient()

    if (body.acao === 'cancelar') {
        if (!(await podeGerenciar())) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
        const { error } = await supabase.from('reunioes').update({ status: 'cancelada' }).eq('id', id)
        if (error) return NextResponse.json({ error: mensagemErroBanco(error, 'cancelar reunião') }, { status: 500 })
        return NextResponse.json({ ok: true })
    }

    if (body.acao === 'marcar_presenca' && typeof body.colaborador_id === 'string') {
        if (!(await podeConduzir(id))) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

        const { data: reuniao } = await supabase.from('reunioes').select('*').eq('id', id).maybeSingle()
        if (!reuniao) return NextResponse.json({ error: 'Reunião não encontrada.' }, { status: 404 })
        const fase = faseReuniao(reuniao as Reuniao)
        // Depois de encerrada a pontuação já foi lançada — mudar a situação
        // aqui deixaria os pontos errados.
        if (fase === 'encerrada') return NextResponse.json({ error: 'A reunião já foi encerrada e a pontuação foi lançada. Ajuste em Gestão de Pontos, se precisar.' }, { status: 400 })
        if (fase === 'cancelada') return NextResponse.json({ error: 'Esta reunião foi cancelada.' }, { status: 400 })
        if (fase === 'agendada') return NextResponse.json({ error: 'A reunião ainda não abriu.' }, { status: 400 })

        // O responsável decide como cada pessoa conta: chegou na hora (mas
        // não deu tempo de ler o QR) ou chegou atrasada.
        const situacao = body.situacao === 'atrasado' ? 'atrasado' : 'presente'
        if (situacao === 'atrasado' && !reuniao.carater_id) {
            return NextResponse.json({ error: 'Nesta reunião antiga só é possível marcar presente.' }, { status: 400 })
        }

        const { data: participante } = await supabase
            .from('reuniao_participantes')
            .select('colaborador_id')
            .eq('reuniao_id', id)
            .eq('colaborador_id', body.colaborador_id)
            .maybeSingle()
        if (!participante) {
            return NextResponse.json({ error: 'Essa pessoa não está na lista da reunião.' }, { status: 400 })
        }

        const { error } = await supabase.from('reuniao_presencas').upsert({
            reuniao_id: id,
            colaborador_id: body.colaborador_id,
            situacao,
            metodo: 'manual',
            registrado_em: new Date().toISOString(),
        })
        if (error) return NextResponse.json({ error: mensagemErroBanco(error, 'marcar presença') }, { status: 500 })

        // Reuniões antigas: revoga a pré-pontuação de falta/atraso já gerada.
        if (!reuniao.carater_id) {
            await clientePrePontuacao()
                .from('pontos_pre_pontuacao')
                .update({ status: 'REVOGADO' })
                .eq('reuniao_id', id)
                .eq('colaborador_id', body.colaborador_id)
                .eq('status', 'PENDENTE')
        }

        return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    if (!(await podeGerenciar())) {
        return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    }
    const { id } = await params
    const supabase = createServerSupabaseClient()
    const { error } = await supabase.from('reunioes').delete().eq('id', id)
    if (error) return NextResponse.json({ error: mensagemErroBanco(error, 'excluir reunião') }, { status: 500 })
    return NextResponse.json({ ok: true })
}
