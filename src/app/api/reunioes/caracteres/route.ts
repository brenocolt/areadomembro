import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { mensagemErroBanco, podeGerenciarReunioes } from '@/lib/reunioes'

// Caracteres de reunião (RN, RG, Evento MEJ...). Cada um aponta para dois
// motivos do catálogo de pontuação: o de atraso e o de falta. Os pontos que
// a pessoa leva vêm desse catálogo (Gestão de Pontos → tipos de pontuação).
async function autorizar() {
    const session = await auth()
    const colaboradorId = (session?.user as any)?.colaborador_id as string | undefined
    const role = (session?.user as any)?.role as string | undefined
    return podeGerenciarReunioes(colaboradorId, role)
}

export async function GET() {
    if (!(await autorizar())) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    const supabase = createServerSupabaseClient()
    const [{ data, error }, { data: motivos }] = await Promise.all([
        supabase.from('reuniao_caracteres').select('*').eq('ativo', true).order('nome'),
        supabase.from('pontos_motivos_punicao').select('id, grupo, titulo, pontos').eq('disponivel', true).order('pontos').order('titulo'),
    ])
    if (error) return NextResponse.json({ error: mensagemErroBanco(error, 'buscar caracteres') }, { status: 500 })
    return NextResponse.json({ caracteres: data || [], motivos: motivos || [] })
}

function idOuNulo(v: unknown): string | null {
    return typeof v === 'string' && v ? v : null
}

export async function POST(req: NextRequest) {
    if (!(await autorizar())) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    const body = await req.json()
    const nome = typeof body.nome === 'string' ? body.nome.trim() : ''
    if (!nome || nome.length > 60) {
        return NextResponse.json({ error: 'Informe o nome do caráter (até 60 caracteres).' }, { status: 400 })
    }
    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
        .from('reuniao_caracteres')
        .insert({ nome, motivo_atraso_id: idOuNulo(body.motivo_atraso_id), motivo_falta_id: idOuNulo(body.motivo_falta_id) })
        .select()
        .single()
    if (error) {
        if (error.code === '23505') return NextResponse.json({ error: 'Já existe um caráter com esse nome.' }, { status: 400 })
        return NextResponse.json({ error: mensagemErroBanco(error, 'criar caráter') }, { status: 500 })
    }
    return NextResponse.json({ carater: data })
}

// Muda os motivos de um caráter. Só vale para reuniões criadas depois: as
// já agendadas guardam uma cópia do que valia na criação.
export async function PATCH(req: NextRequest) {
    if (!(await autorizar())) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    const body = await req.json()
    if (typeof body.id !== 'string') return NextResponse.json({ error: 'Caráter inválido.' }, { status: 400 })
    const supabase = createServerSupabaseClient()
    const { error } = await supabase
        .from('reuniao_caracteres')
        .update({ motivo_atraso_id: idOuNulo(body.motivo_atraso_id), motivo_falta_id: idOuNulo(body.motivo_falta_id) })
        .eq('id', body.id)
    if (error) return NextResponse.json({ error: mensagemErroBanco(error, 'atualizar caráter') }, { status: 500 })
    return NextResponse.json({ ok: true })
}

// "Remove" só esconde (ativo = false): reuniões antigas continuam apontando para ele.
export async function DELETE(req: NextRequest) {
    if (!(await autorizar())) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    const id = new URL(req.url).searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Caráter inválido.' }, { status: 400 })
    const supabase = createServerSupabaseClient()
    const { error } = await supabase.from('reuniao_caracteres').update({ ativo: false }).eq('id', id)
    if (error) return NextResponse.json({ error: mensagemErroBanco(error, 'remover caráter') }, { status: 500 })
    return NextResponse.json({ ok: true })
}
