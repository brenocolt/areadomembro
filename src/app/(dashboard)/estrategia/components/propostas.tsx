"use client"

import * as React from "react"
import { CalendarDays, CheckCircle2, Lightbulb, Plus, Search, Send, UserRound, XCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useEstrategia } from "@/lib/estrategia/store"
import type { Proposta, StatusProposta } from "@/lib/estrategia/types"
import { STATUS_PROPOSTA_CLASSE, STATUS_PROPOSTA_LABEL, formatarData, hojeISO, novoId } from "@/lib/estrategia/utils"
import { Campo, FormDialog, SelectNativo, Vazio } from "./comuns"

function PropostaFormDialog({ aberto, onFechar, nucleoFixo }: { aberto: boolean; onFechar: () => void; nucleoFixo?: string }) {
    const { dados, salvarProposta } = useEstrategia()
    const vazio = React.useCallback((): Proposta => {
        const nid = nucleoFixo ?? dados.nucleos[0]?.id ?? ''
        return {
            id: novoId('prop'), nome: '', nucleoId: nid, descricao: '', problema: '', justificativa: '', resultadoEsperado: '',
            indicadoresSugeridos: '', responsavel: dados.nucleos.find(n => n.id === nid)?.gerente ?? '', prazoEstimado: '', status: 'enviada', enviadaEm: hojeISO(),
        }
    }, [nucleoFixo, dados.nucleos])
    const [f, setF] = React.useState<Proposta>(vazio)
    React.useEffect(() => { if (aberto) setF(vazio()) }, [aberto, vazio])
    const ok = f.nome.trim() && f.descricao.trim() && f.problema.trim() && f.resultadoEsperado.trim()
    return (
        <FormDialog aberto={aberto} onFechar={onFechar} largo titulo="Nova proposta do núcleo" salvarLabel="Enviar proposta"
            descricao="Bottom-up: conte o problema ou a oportunidade que o seu núcleo identificou. A diretoria vai analisar."
            desabilitado={!ok} onSalvar={() => { salvarProposta({ ...f, nome: f.nome.trim() }); onFechar() }}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Nome da proposta" className="sm:col-span-2"><Input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} /></Campo>
                {!nucleoFixo && (
                    <Campo label="Núcleo de origem" className="sm:col-span-2">
                        <SelectNativo value={f.nucleoId} onChange={v => setF({ ...f, nucleoId: v })}>
                            {dados.nucleos.map(n => <option key={n.id} value={n.id}>{n.nome}</option>)}
                        </SelectNativo>
                    </Campo>
                )}
                <Campo label="Descrição" className="sm:col-span-2"><Textarea rows={2} value={f.descricao} onChange={e => setF({ ...f, descricao: e.target.value })} /></Campo>
                <Campo label="Problema ou oportunidade identificada" className="sm:col-span-2"><Textarea rows={2} value={f.problema} onChange={e => setF({ ...f, problema: e.target.value })} /></Campo>
                <Campo label="Justificativa" className="sm:col-span-2"><Textarea rows={2} value={f.justificativa} onChange={e => setF({ ...f, justificativa: e.target.value })} /></Campo>
                <Campo label="Resultado esperado" className="sm:col-span-2"><Textarea rows={2} value={f.resultadoEsperado} onChange={e => setF({ ...f, resultadoEsperado: e.target.value })} /></Campo>
                <Campo label="Indicadores sugeridos" className="sm:col-span-2"><Input value={f.indicadoresSugeridos} onChange={e => setF({ ...f, indicadoresSugeridos: e.target.value })} placeholder="Como saberemos que deu certo?" /></Campo>
                <Campo label="Responsável"><Input value={f.responsavel} onChange={e => setF({ ...f, responsavel: e.target.value })} /></Campo>
                <Campo label="Prazo estimado"><Input type="date" value={f.prazoEstimado} onChange={e => setF({ ...f, prazoEstimado: e.target.value })} /></Campo>
            </div>
        </FormDialog>
    )
}

function IncorporarDialog({ aberto, onFechar, proposta }: { aberto: boolean; onFechar: () => void; proposta: Proposta | null }) {
    const { dados, incorporarProposta } = useEstrategia()
    const [modo, setModo] = React.useState<'objetivo' | 'iniciativa'>('objetivo')
    const [objetivoId, setObjetivoId] = React.useState('')
    React.useEffect(() => { if (aberto) { setModo('objetivo'); setObjetivoId(dados.objetivos[0]?.id ?? '') } }, [aberto, dados.objetivos])
    if (!proposta) return null
    return (
        <FormDialog aberto={aberto} onFechar={onFechar} titulo="Incorporar ao planejamento" salvarLabel="Incorporar"
            descricao={proposta.nome} desabilitado={modo === 'objetivo' && !objetivoId}
            onSalvar={() => { incorporarProposta(proposta.id, modo === 'objetivo' ? { tipo: 'objetivo', objetivoId } : { tipo: 'iniciativa' }); onFechar() }}>
            <Campo label="O que fazer com esta proposta?">
                <SelectNativo value={modo} onChange={v => setModo(v as 'objetivo' | 'iniciativa')}>
                    <option value="objetivo">Vincular a um objetivo institucional existente</option>
                    <option value="iniciativa">Transformar em nova iniciativa estratégica</option>
                </SelectNativo>
            </Campo>
            {modo === 'objetivo' ? (
                <Campo label="Objetivo institucional" dica="A proposta vira um objetivo do núcleo (bottom-up) ligado a este objetivo.">
                    <SelectNativo value={objetivoId} onChange={setObjetivoId}>
                        {dados.objetivos.map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
                    </SelectNativo>
                </Campo>
            ) : (
                <p className="text-sm text-muted-foreground">Será criada uma iniciativa com a contribuição do núcleo de origem. Depois você pode ligá-la a um objetivo e convidar outros núcleos.</p>
            )}
        </FormDialog>
    )
}

function ParecerDialog({ aberto, onFechar, proposta, status }: { aberto: boolean; onFechar: () => void; proposta: Proposta | null; status: StatusProposta }) {
    const { decidirProposta } = useEstrategia()
    const [parecer, setParecer] = React.useState('')
    React.useEffect(() => { if (aberto) setParecer(proposta?.parecer ?? '') }, [aberto, proposta])
    if (!proposta) return null
    return (
        <FormDialog aberto={aberto} onFechar={onFechar} titulo={`Marcar como: ${STATUS_PROPOSTA_LABEL[status]}`} descricao={proposta.nome}
            onSalvar={() => { decidirProposta(proposta.id, status, parecer.trim() || undefined); onFechar() }}>
            <Campo label="Parecer da diretoria (opcional)"><Textarea rows={3} value={parecer} onChange={e => setParecer(e.target.value)} /></Campo>
        </FormDialog>
    )
}

// nucleoFiltro: quando existe, só aparecem (e só podem ser criadas) propostas desse núcleo.
export function Propostas({ nucleoFiltro }: { nucleoFiltro?: string }) {
    const { dados, ehDiretoria } = useEstrategia()
    const [novo, setNovo] = React.useState(false)
    const [incorporar, setIncorporar] = React.useState<Proposta | null>(null)
    const [parecer, setParecer] = React.useState<{ p: Proposta; status: StatusProposta } | null>(null)
    const [filtro, setFiltro] = React.useState<'todas' | StatusProposta>('todas')
    const lista = dados.propostas
        .filter(p => (nucleoFiltro ? p.nucleoId === nucleoFiltro : true))
        .filter(p => filtro === 'todas' || p.status === filtro)
        .sort((a, b) => b.enviadaEm.localeCompare(a.enviadaEm))
    const nomeNucleo = (id: string) => dados.nucleos.find(n => n.id === id)?.nome ?? id
    const nomeObjetivo = (id?: string | null) => dados.objetivos.find(o => o.id === id)?.nome

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="max-w-2xl text-sm text-muted-foreground">
                    <Lightbulb className="mr-1 inline size-4 text-violet-400" />
                    Propostas nascidas nos próprios núcleos (bottom-up). {ehDiretoria
                        ? 'A diretoria analisa e decide se vira objetivo, iniciativa ou fica de fora.'
                        : 'Você vê e envia propostas apenas do seu núcleo.'}
                </p>
                <div className="flex items-center gap-2">
                    <SelectNativo className="h-8 w-48 text-xs" value={filtro} onChange={v => setFiltro(v as typeof filtro)}>
                        <option value="todas">Todos os status</option>
                        {(Object.keys(STATUS_PROPOSTA_LABEL) as StatusProposta[]).map(s => <option key={s} value={s}>{STATUS_PROPOSTA_LABEL[s]}</option>)}
                    </SelectNativo>
                    <Button size="sm" onClick={() => setNovo(true)}><Plus className="size-4" /> Nova proposta</Button>
                </div>
            </div>

            {lista.length === 0 && <Vazio>Nenhuma proposta por aqui ainda.</Vazio>}
            <div className="grid gap-3 lg:grid-cols-2">
                {lista.map(p => (
                    <article key={p.id} className="space-y-3 rounded-2xl border bg-card/60 p-5">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h4 className="font-display text-base font-semibold leading-snug">{p.nome}</h4>
                                <p className="text-xs text-muted-foreground">{nomeNucleo(p.nucleoId)} · enviada em {formatarData(p.enviadaEm)}</p>
                            </div>
                            <Badge variant="outline" className={STATUS_PROPOSTA_CLASSE[p.status]}>{STATUS_PROPOSTA_LABEL[p.status]}</Badge>
                        </div>
                        <p className="text-sm">{p.descricao}</p>
                        <dl className="grid gap-2 text-sm">
                            <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Problema ou oportunidade</dt><dd>{p.problema}</dd></div>
                            <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Justificativa</dt><dd>{p.justificativa}</dd></div>
                            <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Resultado esperado</dt><dd>{p.resultadoEsperado}</dd></div>
                            <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Indicadores sugeridos</dt><dd>{p.indicadoresSugeridos || '—'}</dd></div>
                        </dl>
                        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><UserRound className="size-3" />{p.responsavel}</span>
                            <span className="flex items-center gap-1"><CalendarDays className="size-3" />prazo estimado {formatarData(p.prazoEstimado)}</span>
                        </p>
                        {p.status === 'incorporada' && (
                            <p className="rounded-lg bg-emerald-500/10 p-2 text-xs text-emerald-700 dark:text-emerald-300">
                                {p.iniciativaGeradaId
                                    ? `Virou a iniciativa “${dados.iniciativas.find(i => i.id === p.iniciativaGeradaId)?.nome ?? ''}”.`
                                    : p.objetivoVinculadoId
                                        ? `Vinculada ao objetivo institucional “${nomeObjetivo(p.objetivoVinculadoId)}”.`
                                        : 'Incorporada como objetivo próprio do núcleo.'}
                            </p>
                        )}
                        {p.parecer && <p className="rounded-lg bg-muted/50 p-2 text-xs"><span className="font-medium">Parecer: </span>{p.parecer}</p>}

                        {ehDiretoria && (
                            <div className="flex flex-wrap gap-2 border-t pt-3">
                                {(p.status === 'enviada') && <Button size="sm" variant="outline" onClick={() => setParecer({ p, status: 'em_analise' })}><Search className="size-3.5" /> Colocar em análise</Button>}
                                {(p.status === 'enviada' || p.status === 'em_analise') && (
                                    <>
                                        <Button size="sm" variant="outline" onClick={() => setParecer({ p, status: 'aprovada' })}><CheckCircle2 className="size-3.5" /> Aprovar</Button>
                                        <Button size="sm" variant="outline" onClick={() => setParecer({ p, status: 'nao_aprovada' })}><XCircle className="size-3.5" /> Não aprovar</Button>
                                    </>
                                )}
                                {p.status === 'aprovada' && <Button size="sm" onClick={() => setIncorporar(p)}><Send className="size-3.5" /> Incorporar ao planejamento</Button>}
                            </div>
                        )}
                    </article>
                ))}
            </div>

            <PropostaFormDialog aberto={novo} onFechar={() => setNovo(false)} nucleoFixo={nucleoFiltro} />
            <IncorporarDialog aberto={!!incorporar} onFechar={() => setIncorporar(null)} proposta={incorporar} />
            <ParecerDialog aberto={!!parecer} onFechar={() => setParecer(null)} proposta={parecer?.p ?? null} status={parecer?.status ?? 'em_analise'} />
        </div>
    )
}
