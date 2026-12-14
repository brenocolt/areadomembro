import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { faseReuniao, fecharReuniao, mensagemErroBanco, podeConduzirReuniao, type Reuniao } from '@/lib/reunioes'

// Encerra a reunião. Só o responsável (ou a gestão de reuniões) encerra —
// não existe horário de encerramento. Fecha presentes/atrasados/faltas e
// lança a pontuação automaticamente.
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const session = await auth()
    const colaboradorId = (session?.user as any)?.colaborador_id as string | undefined
    const role = (session?.user as any)?.role as string | undefined
    const { id } = await params
    if (!(await podeConduzirReuniao(id, colaboradorId, role))) {
        return NextResponse.json({ error: 'Só o responsável pela reunião pode encerrá-la.' }, { status: 403 })
    }

    const { data: reuniao, error } = await createServerSupabaseClient().from('reunioes').select('*').eq('id', id).maybeSingle()
    if (error) return NextResponse.json({ error: mensagemErroBanco(error, 'buscar reunião') }, { status: 500 })
    if (!reuniao) return NextResponse.json({ error: 'Reunião não encontrada.' }, { status: 404 })

    const fase = faseReuniao(reuniao as Reuniao)
    if (fase === 'cancelada') return NextResponse.json({ error: 'Esta reunião foi cancelada.' }, { status: 400 })
    if (fase === 'encerrada') return NextResponse.json({ error: 'Esta reunião já foi encerrada.' }, { status: 400 })
    if (fase === 'agendada') {
        return NextResponse.json({ error: 'A reunião ainda não abriu (o QR code libera 30 minutos antes do início). Para desmarcá-la, use Cancelar na Gestão de Reuniões.' }, { status: 400 })
    }

    const resultado = await fecharReuniao(reuniao as Reuniao, colaboradorId || null)
    if (!resultado) return NextResponse.json({ error: 'Esta reunião já foi encerrada.' }, { status: 400 })
    return NextResponse.json({ ok: true, resultado })
}
