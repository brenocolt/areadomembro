"use client"
import { useCallback, useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Clock, Loader2, Lock, Search, UserCheck } from "lucide-react"
import { toast } from "sonner"
import { SituacaoBadge, FaseBadge, formatarData, formatarHorario } from "@/components/reunioes/situacao-badge"
import { ResumoReuniao } from "@/components/reunioes/resumo-reuniao"

interface Participante {
    colaborador_id: string
    nome: string
    cargo_atual: string | null
    nucleo_atual: string | null
    situacao: string
    metodo: string | null
    registrado_em: string | null
    pontos_aplicados?: number
    pre_pontuacao_status: string | null
}

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

const METODO: Record<string, string> = { qr: 'QR code', codigo: 'código', manual: 'marcado pelo responsável', sistema: 'sistema' }

export function ReuniaoDetalheDialog({ reuniaoId, onOpenChange, onChanged }: {
    reuniaoId: string | null
    onOpenChange: (open: boolean) => void
    onChanged: () => void
}) {
    const [reuniao, setReuniao] = useState<any>(null)
    const [participantes, setParticipantes] = useState<Participante[]>([])
    const [loading, setLoading] = useState(false)
    const [busca, setBusca] = useState("")
    const [marcando, setMarcando] = useState<string | null>(null)
    const [encerrando, setEncerrando] = useState(false)

    const carregar = useCallback(async () => {
        if (!reuniaoId) return
        setLoading(true)
        const res = await fetch(`/api/reunioes/${reuniaoId}`)
        const json = await res.json().catch(() => ({}))
        setLoading(false)
        if (!res.ok) return toast.error(json.error || 'Erro ao carregar reunião.')
        setReuniao(json.reuniao)
        setParticipantes(json.participantes)
    }, [reuniaoId])

    useEffect(() => {
        setBusca("")
        setReuniao(null)
        setParticipantes([])
        carregar()
    }, [carregar])

    const marcar = async (p: Participante, situacao: 'presente' | 'atrasado') => {
        const rotulo = situacao === 'presente' ? 'presente (chegou na hora)' : 'atrasado'
        if (!confirm(`Marcar ${p.nome} como ${rotulo}?`)) return
        setMarcando(p.colaborador_id)
        const res = await fetch(`/api/reunioes/${reuniaoId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ acao: 'marcar_presenca', colaborador_id: p.colaborador_id, situacao }),
        })
        const json = await res.json().catch(() => ({}))
        setMarcando(null)
        if (!res.ok) return toast.error(json.error || 'Erro ao marcar presença.')
        toast.success('Situação atualizada.')
        carregar()
        onChanged()
    }

    const encerrar = async () => {
        const aguardando = participantes.filter(p => p.situacao === 'pendente').length
        const aviso = aguardando > 0
            ? `${aguardando} pessoa(s) ainda não confirmaram e vão ficar com FALTA (pontuada automaticamente). `
            : ''
        if (!confirm(`Encerrar "${reuniao?.titulo}"? ${aviso}Atrasos e faltas serão pontuados agora e isso não pode ser desfeito aqui.`)) return
        setEncerrando(true)
        const res = await fetch(`/api/reunioes/${reuniaoId}/encerrar`, { method: 'POST' })
        const json = await res.json().catch(() => ({}))
        setEncerrando(false)
        if (!res.ok) return toast.error(json.error || 'Erro ao encerrar.')
        if (json.resultado?.falhas?.length) toast.warning(`Reunião encerrada, mas ${json.resultado.falhas.length} pontuação(ões) falharam — confira em Gestão de Pontos.`)
        else toast.success('Reunião encerrada e pontuação lançada.')
        carregar()
        onChanged()
    }

    const filtrados = participantes.filter(p => !busca || normalize(p.nome).includes(normalize(busca)))
    const contar = (s: string) => participantes.filter(p => p.situacao === s).length

    return (
        <Dialog open={!!reuniaoId} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <DialogHeader>
                    <DialogTitle className="text-slate-900 dark:text-white font-display text-xl flex items-center gap-2 flex-wrap">
                        {reuniao?.titulo || 'Reunião'} {reuniao && <FaseBadge fase={reuniao.fase} />}
                    </DialogTitle>
                    {reuniao && (
                        <DialogDescription>
                            {formatarData(reuniao.inicio)} · início {formatarHorario(reuniao.inicio)} · tolerância até {formatarHorario(reuniao.limite_chegada)}
                            {reuniao.carater_nome ? ` · ${reuniao.carater_nome}` : ''}
                            {reuniao.local ? ` · ${reuniao.local}` : ''}
                            {reuniao.responsaveis?.length ? ` · responsável: ${reuniao.responsaveis.map((r: any) => r.nome).join(', ')}` : ''}
                        </DialogDescription>
                    )}
                </DialogHeader>

                {loading && !reuniao ? (
                    <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
                ) : reuniao?.fase === 'encerrada' && reuniao.carater_id ? (
                    <ResumoReuniao
                        participantes={participantes}
                        pontosAtraso={reuniao.pontos_atraso}
                        pontosFalta={reuniao.pontos_falta}
                        motivoAtraso={reuniao.motivo_atraso}
                        motivoFalta={reuniao.motivo_falta}
                    />
                ) : (
                    <div className="space-y-4">
                        {(reuniao?.fase === 'qr' || reuniao?.fase === 'codigo') && (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-2xl bg-slate-50 dark:bg-white/5 p-3">
                                <p className="flex-1 text-xs text-slate-600 dark:text-slate-300">
                                    {reuniao.fase === 'codigo'
                                        ? 'A tolerância acabou. Quem chegou na hora mas não deu tempo de ler o QR code pode ser marcado como presente aqui.'
                                        : 'Quem ainda não leu o QR code pode ser marcado à mão.'}
                                    {' '}Só o responsável encerra a reunião.
                                </p>
                                <Button size="sm" variant="destructive" disabled={encerrando} onClick={encerrar} className="shrink-0">
                                    {encerrando ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Lock className="h-3.5 w-3.5 mr-1" />} Encerrar reunião
                                </Button>
                            </div>
                        )}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                            {[
                                ['Presentes', contar('presente'), 'text-emerald-600'],
                                ['Atrasados', contar('atrasado'), 'text-amber-600'],
                                ['Faltas', contar('falta'), 'text-rose-600'],
                                ['Aguardando', contar('pendente'), 'text-slate-500'],
                            ].map(([rotulo, n, cor]) => (
                                <div key={rotulo as string} className="rounded-xl bg-slate-50 dark:bg-white/5 p-3">
                                    <p className={`text-2xl font-bold ${cor}`}>{n}</p>
                                    <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">{rotulo}</p>
                                </div>
                            ))}
                        </div>

                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <Input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar participante..." className="pl-8 h-9 text-xs" />
                        </div>

                        <div className="space-y-1">
                            {filtrados.map(p => (
                                <div key={p.colaborador_id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{p.nome}</span>
                                            <SituacaoBadge situacao={p.situacao} />
                                        </div>
                                        <p className="text-[11px] text-slate-500 mt-0.5">
                                            {[p.nucleo_atual, p.cargo_atual].filter(Boolean).join(' · ')}
                                            {p.registrado_em && ` · ${formatarHorario(p.registrado_em)} via ${METODO[p.metodo || ''] || p.metodo}`}
                                            {p.pre_pontuacao_status && ` · pré-pontuação ${p.pre_pontuacao_status.toLowerCase()}`}
                                        </p>
                                    </div>
                                    {(reuniao?.fase === 'qr' || reuniao?.fase === 'codigo') && (
                                        <div className="flex gap-1 shrink-0">
                                            {p.situacao !== 'presente' && (
                                                <Button size="sm" variant="ghost" className="h-8 text-xs" disabled={marcando === p.colaborador_id} onClick={() => marcar(p, 'presente')}>
                                                    {marcando === p.colaborador_id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5 mr-1" />}
                                                    Presente
                                                </Button>
                                            )}
                                            {p.situacao !== 'atrasado' && reuniao?.carater_id && (
                                                <Button size="sm" variant="ghost" className="h-8 text-xs" disabled={marcando === p.colaborador_id} onClick={() => marcar(p, 'atrasado')}>
                                                    <Clock className="h-3.5 w-3.5 mr-1" /> Atrasado
                                                </Button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                            {filtrados.length === 0 && <p className="text-xs text-slate-400 italic text-center py-6">Nenhum participante.</p>}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
