"use client"

import * as React from "react"
import { CalendarDays, Link2, Lock, Pencil, Plus, UserRound } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useEstrategia } from "@/lib/estrategia/store"
import type { ContribuicaoIniciativa, Entrega, Indicador, Iniciativa, Status, StatusAcao } from "@/lib/estrategia/types"
import { STATUS_ACAO_LABEL, formatarData, indicadoresDe, novoId } from "@/lib/estrategia/utils"
import {
    AtualizarResultadoDialog, Campo, FormDialog, IndicadorCard, IndicadorFormDialog, OpcoesStatus,
    SelectNativo, StatusAcaoBadge, StatusBadge,
} from "./comuns"

export function IniciativaFormDialog({ aberto, onFechar, iniciativa, objetivoIdPadrao }: {
    aberto: boolean; onFechar: () => void; iniciativa?: Iniciativa | null; objetivoIdPadrao?: string | null
}) {
    const { dados, salvarIniciativa } = useEstrategia()
    const vazio = React.useCallback((): Iniciativa => ({
        id: novoId('ini'), objetivoId: objetivoIdPadrao ?? null, nome: '', descricao: '', responsavel: '', prazo: '', status: 'nao_iniciado',
    }), [objetivoIdPadrao])
    const [f, setF] = React.useState<Iniciativa>(vazio)
    React.useEffect(() => { if (aberto) setF(iniciativa ?? vazio()) }, [aberto, iniciativa, vazio])
    return (
        <FormDialog aberto={aberto} onFechar={onFechar} largo
            titulo={iniciativa ? "Editar iniciativa" : "Nova iniciativa"}
            descricao="Projeto, evento ou ação concreta que realiza um objetivo institucional."
            desabilitado={!f.nome.trim()}
            onSalvar={() => { salvarIniciativa({ ...f, nome: f.nome.trim() }); onFechar() }}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Nome" className="sm:col-span-2"><Input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} /></Campo>
                <Campo label="Descrição" className="sm:col-span-2"><Textarea rows={2} value={f.descricao} onChange={e => setF({ ...f, descricao: e.target.value })} /></Campo>
                <Campo label="Objetivo institucional" className="sm:col-span-2">
                    <SelectNativo value={f.objetivoId ?? ''} onChange={v => setF({ ...f, objetivoId: v || null })}>
                        <option value="">Nenhum (iniciativa estratégica independente)</option>
                        {dados.objetivos.map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
                    </SelectNativo>
                </Campo>
                <Campo label="Responsável"><Input value={f.responsavel} onChange={e => setF({ ...f, responsavel: e.target.value })} /></Campo>
                <Campo label="Prazo"><Input type="date" value={f.prazo} onChange={e => setF({ ...f, prazo: e.target.value })} /></Campo>
                <Campo label="Status"><SelectNativo value={f.status} onChange={v => setF({ ...f, status: v as Status })}><OpcoesStatus /></SelectNativo></Campo>
            </div>
        </FormDialog>
    )
}

function ContribuicaoFormDialog({ aberto, onFechar, iniciativaId, contribuicao }: {
    aberto: boolean; onFechar: () => void; iniciativaId: string; contribuicao?: ContribuicaoIniciativa | null
}) {
    const { dados, salvarContribuicaoIniciativa } = useEstrategia()
    const jaParticipam = new Set(dados.contribuicoesIniciativa.filter(c => c.iniciativaId === iniciativaId).map(c => c.nucleoId))
    const livres = dados.nucleos.filter(n => !jaParticipam.has(n.id) || n.id === contribuicao?.nucleoId)
    const vazio = (): ContribuicaoIniciativa => ({
        id: novoId('ci'), iniciativaId, nucleoId: livres[0]?.id ?? '', descricao: '', responsavel: livres[0]?.gerente ?? '', prazo: '', status: 'nao_iniciado',
    })
    const [f, setF] = React.useState<ContribuicaoIniciativa>(vazio)
    // O diálogo só existe enquanto está aberto; o formulário é reiniciado ao abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    React.useEffect(() => { if (aberto) setF(contribuicao ?? vazio()) }, [aberto, contribuicao])
    return (
        <FormDialog aberto={aberto} onFechar={onFechar}
            titulo={contribuicao ? "Editar contribuição" : "Adicionar núcleo à iniciativa"}
            desabilitado={!f.nucleoId || !f.descricao.trim()}
            onSalvar={() => { salvarContribuicaoIniciativa({ ...f, descricao: f.descricao.trim() }); onFechar() }}>
            <Campo label="Núcleo">
                <SelectNativo value={f.nucleoId} onChange={v => setF({ ...f, nucleoId: v, responsavel: dados.nucleos.find(n => n.id === v)?.gerente ?? f.responsavel })}>
                    {livres.map(n => <option key={n.id} value={n.id}>{n.nome}</option>)}
                </SelectNativo>
            </Campo>
            <Campo label="Contribuição específica do núcleo"><Textarea rows={2} value={f.descricao} onChange={e => setF({ ...f, descricao: e.target.value })} /></Campo>
            <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Responsável"><Input value={f.responsavel} onChange={e => setF({ ...f, responsavel: e.target.value })} /></Campo>
                <Campo label="Prazo"><Input type="date" value={f.prazo} onChange={e => setF({ ...f, prazo: e.target.value })} /></Campo>
                <Campo label="Status"><SelectNativo value={f.status} onChange={v => setF({ ...f, status: v as Status })}><OpcoesStatus /></SelectNativo></Campo>
            </div>
        </FormDialog>
    )
}

function EntregaFormDialog({ aberto, onFechar, contribuicao }: { aberto: boolean; onFechar: () => void; contribuicao: ContribuicaoIniciativa }) {
    const { salvarEntrega } = useEstrategia()
    const [f, setF] = React.useState<Entrega>({ id: '', contribuicaoIniciativaId: contribuicao.id, nome: '', responsavel: contribuicao.responsavel, prazo: '', status: 'nao_iniciada' })
    React.useEffect(() => { if (aberto) setF({ id: novoId('e'), contribuicaoIniciativaId: contribuicao.id, nome: '', responsavel: contribuicao.responsavel, prazo: contribuicao.prazo, status: 'nao_iniciada' }) }, [aberto, contribuicao])
    return (
        <FormDialog aberto={aberto} onFechar={onFechar} titulo="Nova entrega" desabilitado={!f.nome.trim()}
            onSalvar={() => { salvarEntrega({ ...f, nome: f.nome.trim() }); onFechar() }}>
            <Campo label="Entrega"><Input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} /></Campo>
            <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Responsável"><Input value={f.responsavel} onChange={e => setF({ ...f, responsavel: e.target.value })} /></Campo>
                <Campo label="Prazo"><Input type="date" value={f.prazo} onChange={e => setF({ ...f, prazo: e.target.value })} /></Campo>
            </div>
        </FormDialog>
    )
}

type Dialogo =
    | { tipo: 'ind'; dono: Indicador['dono']; indicador?: Indicador | null; resp: string; prazo: string }
    | { tipo: 'resultado'; indicador: Indicador }
    | { tipo: 'contrib'; contribuicao?: ContribuicaoIniciativa | null }
    | { tipo: 'entrega'; contribuicao: ContribuicaoIniciativa }
    | { tipo: 'ini' }
    | null

// Cartão de uma iniciativa. A contribuição de cada núcleo aparece separada.
//  - nucleoFoco: no espaço do núcleo, mostra só a contribuição dele (os demais viram só nomes).
//  - Quem não é da diretoria só vê detalhes do próprio núcleo.
export function IniciativaCard({ iniciativa, nucleoFoco }: { iniciativa: Iniciativa; nucleoFoco?: string | null }) {
    const { dados, perfil, ehDiretoria, podeVerNucleo, removerIndicador, definirStatusEntrega } = useEstrategia()
    const [dialogo, setDialogo] = React.useState<Dialogo>(null)
    const objetivo = dados.objetivos.find(o => o.id === iniciativa.objetivoId)
    const contribs = dados.contribuicoesIniciativa.filter(c => c.iniciativaId === iniciativa.id)
    const mostrarGerais = ehDiretoria || contribs.some(c => c.nucleoId === perfil.nucleoId)
    const visiveis = contribs.filter(c => (nucleoFoco ? c.nucleoId === nucleoFoco : true) && podeVerNucleo(c.nucleoId))
    const ocultas = contribs.filter(c => !visiveis.includes(c))
    const nomeNucleo = (id: string) => dados.nucleos.find(n => n.id === id)?.nome ?? id
    const geraisInd = indicadoresDe(dados, 'iniciativa', iniciativa.id)
    const quemAtualiza = (nid: string) => ehDiretoria || nid === perfil.nucleoId
    const autor = ehDiretoria ? 'Diretoria' : dados.nucleos.find(n => n.id === perfil.nucleoId)?.gerente ?? 'Membro'

    return (
        <div className="space-y-4 rounded-2xl border bg-card/60 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-display text-lg font-semibold">{iniciativa.nome}</h4>
                        <StatusBadge status={iniciativa.status} />
                        {contribs.length >= 2 && <Badge variant="outline" className="border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300">Iniciativa conjunta</Badge>}
                    </div>
                    <p className="max-w-3xl text-sm text-muted-foreground">{iniciativa.descricao}</p>
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Link2 className="size-3" />{objetivo ? objetivo.nome : 'Sem objetivo institucional vinculado'}</span>
                        <span className="flex items-center gap-1"><UserRound className="size-3" />{iniciativa.responsavel}</span>
                        <span className="flex items-center gap-1"><CalendarDays className="size-3" />até {formatarData(iniciativa.prazo)}</span>
                    </p>
                </div>
                {ehDiretoria && <Button size="sm" variant="outline" onClick={() => setDialogo({ tipo: 'ini' })}><Pencil className="size-3.5" /> Editar</Button>}
            </div>

            {!nucleoFoco && mostrarGerais && (
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Indicadores da iniciativa</p>
                        {ehDiretoria && <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setDialogo({ tipo: 'ind', dono: { tipo: 'iniciativa', id: iniciativa.id }, resp: iniciativa.responsavel, prazo: iniciativa.prazo })}><Plus className="size-3.5" /> Indicador</Button>}
                    </div>
                    {geraisInd.length === 0
                        ? <p className="text-xs text-muted-foreground">Nenhum indicador cadastrado.</p>
                        : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {geraisInd.map(i => (
                                <IndicadorCard key={i.id} indicador={i} compacto
                                    podeAtualizar={ehDiretoria || contribs.some(c => c.nucleoId === perfil.nucleoId)} podeEditar={ehDiretoria}
                                    onAtualizar={x => setDialogo({ tipo: 'resultado', indicador: x })}
                                    onEditar={x => setDialogo({ tipo: 'ind', dono: i.dono, indicador: x, resp: x.responsavel, prazo: x.prazo })}
                                    onRemover={x => removerIndicador(x.id)} />
                            ))}
                        </div>}
                </div>
            )}

            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{nucleoFoco ? 'Contribuição do núcleo' : 'Contribuição de cada núcleo'}</p>
                    {ehDiretoria && !nucleoFoco && <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setDialogo({ tipo: 'contrib' })}><Plus className="size-3.5" /> Núcleo</Button>}
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                    {visiveis.map(c => {
                        const ents = dados.entregas.filter(e => e.contribuicaoIniciativaId === c.id)
                        const inds = indicadoresDe(dados, 'contribuicao_iniciativa', c.id)
                        const pode = quemAtualiza(c.nucleoId)
                        return (
                            <div key={c.id} className="space-y-3 rounded-xl border bg-background/40 p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="text-sm font-semibold">{nomeNucleo(c.nucleoId)}</p>
                                        <p className="text-sm text-muted-foreground">{c.descricao}</p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                        <StatusBadge status={c.status} />
                                        {ehDiretoria && <Button size="icon" variant="ghost" className="size-7" title="Editar contribuição" onClick={() => setDialogo({ tipo: 'contrib', contribuicao: c })}><Pencil className="size-3.5" /></Button>}
                                    </div>
                                </div>
                                <p className="text-xs text-muted-foreground">Responsável: {c.responsavel} · até {formatarData(c.prazo)}</p>

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Entregas</p>
                                        {pode && <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setDialogo({ tipo: 'entrega', contribuicao: c })}><Plus className="size-3" /> Entrega</Button>}
                                    </div>
                                    {ents.length === 0 && <p className="text-xs text-muted-foreground">Nenhuma entrega cadastrada.</p>}
                                    {ents.map(e => (
                                        <div key={e.id} className="flex items-center justify-between gap-2 text-sm">
                                            <span className={e.status === 'concluida' ? 'text-muted-foreground line-through' : ''}>{e.nome}
                                                <span className="ml-2 text-xs text-muted-foreground">{formatarData(e.prazo)}</span></span>
                                            {pode
                                                ? <SelectNativo className="h-7 w-36 text-xs" value={e.status} onChange={v => definirStatusEntrega(e.id, v as StatusAcao)}>
                                                    {(Object.keys(STATUS_ACAO_LABEL) as StatusAcao[]).map(s => <option key={s} value={s}>{STATUS_ACAO_LABEL[s]}</option>)}
                                                </SelectNativo>
                                                : <StatusAcaoBadge status={e.status} />}
                                        </div>
                                    ))}
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Indicadores</p>
                                        {pode && <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setDialogo({ tipo: 'ind', dono: { tipo: 'contribuicao_iniciativa', id: c.id }, resp: c.responsavel, prazo: c.prazo })}><Plus className="size-3" /> Indicador</Button>}
                                    </div>
                                    {inds.length === 0 && <p className="text-xs text-muted-foreground">Nenhum indicador cadastrado.</p>}
                                    {inds.map(i => (
                                        <IndicadorCard key={i.id} indicador={i} compacto podeAtualizar={pode} podeEditar={ehDiretoria}
                                            onAtualizar={x => setDialogo({ tipo: 'resultado', indicador: x })}
                                            onEditar={x => setDialogo({ tipo: 'ind', dono: i.dono, indicador: x, resp: x.responsavel, prazo: x.prazo })}
                                            onRemover={x => removerIndicador(x.id)} />
                                    ))}
                                </div>
                            </div>
                        )
                    })}
                </div>

                {ocultas.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Lock className="size-3.5" />
                        <span>{nucleoFoco ? 'Outros núcleos participantes:' : 'Contribuições de outros núcleos (acesso restrito):'}</span>
                        {ocultas.map(c => <Badge key={c.id} variant="outline" className="font-normal">{nomeNucleo(c.nucleoId)}</Badge>)}
                    </div>
                )}
            </div>

            {dialogo?.tipo === 'ind' && (
                <IndicadorFormDialog aberto onFechar={() => setDialogo(null)} indicador={dialogo.indicador} dono={dialogo.dono} responsavelPadrao={dialogo.resp} prazoPadrao={dialogo.prazo} />
            )}
            {dialogo?.tipo === 'resultado' && <AtualizarResultadoDialog aberto onFechar={() => setDialogo(null)} indicador={dialogo.indicador} autor={autor} />}
            {dialogo?.tipo === 'contrib' && <ContribuicaoFormDialog aberto onFechar={() => setDialogo(null)} iniciativaId={iniciativa.id} contribuicao={dialogo.contribuicao} />}
            {dialogo?.tipo === 'entrega' && <EntregaFormDialog aberto onFechar={() => setDialogo(null)} contribuicao={dialogo.contribuicao} />}
            {dialogo?.tipo === 'ini' && <IniciativaFormDialog aberto onFechar={() => setDialogo(null)} iniciativa={iniciativa} />}
        </div>
    )
}
