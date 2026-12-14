"use client"
import { CheckCircle2, Clock, UserX } from "lucide-react"
import { formatarHorario } from "@/components/reunioes/situacao-badge"

export interface ParticipanteResumo {
    colaborador_id: string
    nome: string
    situacao: string
    registrado_em: string | null
    pontos_aplicados?: number
}

// Resumo de uma reunião encerrada: quem chegou na hora, quem chegou
// atrasado e quem não foi, com os pontos lançados automaticamente.
export function ResumoReuniao({ participantes, pontosAtraso, pontosFalta, motivoAtraso, motivoFalta }: {
    participantes: ParticipanteResumo[]
    pontosAtraso: number
    pontosFalta: number
    motivoAtraso: string | null
    motivoFalta: string | null
}) {
    const grupo = (s: string) => participantes.filter(p => p.situacao === s)
    const presentes = grupo('presente')
    const atrasados = grupo('atrasado')
    const faltas = grupo('falta')
    const justificados = grupo('justificado')
    const pontosTotal = participantes.reduce((t, p) => t + (p.pontos_aplicados || 0), 0)

    const bloco = (
        titulo: string,
        lista: ParticipanteResumo[],
        icone: React.ReactNode,
        cor: string,
        nota?: string,
        mostrarHora = false,
    ) => (
        <div className="rounded-2xl border border-slate-100 dark:border-white/5 p-4">
            <div className="flex items-center gap-2">
                <span className={cor}>{icone}</span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{titulo} ({lista.length})</h3>
                {nota && <span className="text-[11px] text-slate-500 ml-auto text-right">{nota}</span>}
            </div>
            {lista.length === 0
                ? <p className="text-xs text-slate-400 mt-2">Ninguém.</p>
                : (
                    <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                        {lista.map(p => (
                            <li key={p.colaborador_id} className="text-sm text-slate-700 dark:text-slate-300 truncate">
                                {p.nome}
                                {mostrarHora && p.registrado_em && <span className="text-[11px] text-slate-400"> · {formatarHorario(p.registrado_em)}</span>}
                            </li>
                        ))}
                    </ul>
                )}
        </div>
    )

    return (
        <div className="space-y-3">
            <p className="text-xs text-slate-500">
                A pontuação já foi lançada automaticamente
                {pontosTotal > 0 ? ` (${pontosTotal} ponto${pontosTotal > 1 ? 's' : ''} no total)` : ''}.
                {' '}Atraso: {pontosAtraso > 0 ? `${pontosAtraso} ponto${pontosAtraso > 1 ? 's' : ''}${motivoAtraso ? ` — ${motivoAtraso}` : ''}` : 'não pontua'}.
                {' '}Falta: {pontosFalta > 0 ? `${pontosFalta} ponto${pontosFalta > 1 ? 's' : ''}${motivoFalta ? ` — ${motivoFalta}` : ''}` : 'não pontua'}.
            </p>
            {bloco('Chegaram na hora', presentes, <CheckCircle2 className="h-4 w-4" />, 'text-emerald-600')}
            {bloco('Chegaram atrasados', atrasados, <Clock className="h-4 w-4" />, 'text-amber-600', pontosAtraso > 0 ? `${pontosAtraso} pt cada` : undefined, true)}
            {bloco('Não foram', faltas, <UserX className="h-4 w-4" />, 'text-rose-600', pontosFalta > 0 ? `${pontosFalta} pt cada` : undefined)}
            {justificados.length > 0 && bloco('Ausência justificada (sem pontos)', justificados, <UserX className="h-4 w-4" />, 'text-blue-600')}
        </div>
    )
}
