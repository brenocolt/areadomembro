"use client"

import * as React from "react"
import { CalendarDays, Pencil, Plus, Settings2, Trash2, UserRound } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { useEstrategia } from "@/lib/estrategia/store"
import type { Acao, Indicador, StatusAcao } from "@/lib/estrategia/types"
import { STATUS_ACAO_LABEL, formatarData, indicadoresDe, resumoAcoes, resumoMetas } from "@/lib/estrategia/utils"
import {
    AtualizarResultadoDialog, Bloqueado, IndicadorCard, Secao, SelectNativo, Vazio,
} from "./comuns"
import { AcaoFormDialog, NucleoFormDialog, ObjetivoNucleoFormDialog } from "./forms-nucleo"
import { IniciativaCard } from "./iniciativa-card"
import { ObjetivoNucleoCard } from "./objetivo-nucleo-card"
import { Propostas } from "./propostas"

type Visao = 'objetivos' | 'indicadores' | 'acoes' | 'iniciativas' | 'propostas'

function GerenciarNucleos({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
    const { dados, removerNucleo } = useEstrategia()
    const [edicao, setEdicao] = React.useState<{ nucleo: typeof dados.nucleos[number] | null } | null>(null)
    const emUso = (id: string) => dados.objetivosNucleo.some(o => o.nucleoId === id)
        || dados.contribuicoesIniciativa.some(c => c.nucleoId === id) || dados.propostas.some(p => p.nucleoId === id)
    return (
        <Dialog open={aberto} onOpenChange={o => { if (!o) onFechar() }}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Gerenciar núcleos</DialogTitle>
                    <DialogDescription>A lista é editável. Cadastre apenas áreas que existem de verdade na Produtiva Jr. Núcleos com objetivos, iniciativas ou propostas não podem ser removidos.</DialogDescription>
                </DialogHeader>
                <ul className="space-y-1.5">
                    {dados.nucleos.map(n => (
                        <li key={n.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                            <span><strong>{n.nome}</strong> <span className="text-muted-foreground">· {n.gerente || 'sem responsável'}</span></span>
                            <span className="flex gap-1">
                                <Button size="icon" variant="ghost" className="size-7" title="Editar" onClick={() => setEdicao({ nucleo: n })}><Pencil className="size-3.5" /></Button>
                                <Button size="icon" variant="ghost" className="size-7 hover:text-red-500" title={emUso(n.id) ? 'Núcleo em uso: não pode ser removido' : 'Remover'} disabled={emUso(n.id)} onClick={() => removerNucleo(n.id)}><Trash2 className="size-3.5" /></Button>
                            </span>
                        </li>
                    ))}
                </ul>
                <Button variant="outline" onClick={() => setEdicao({ nucleo: null })}><Plus className="size-4" /> Novo núcleo</Button>
                {edicao && <NucleoFormDialog aberto onFechar={() => setEdicao(null)} nucleo={edicao.nucleo} />}
            </DialogContent>
        </Dialog>
    )
}

export function MeuNucleo({ nucleoId, onMudarNucleo, onAbrirObjetivo }: {
    nucleoId: string; onMudarNucleo: (id: string) => void; onAbrirObjetivo: (id: string) => void
}) {
    const { dados, ehDiretoria, podeVerNucleo, definirStatusAcao, removerAcao } = useEstrategia()
    const [visao, setVisao] = React.useState<Visao>('objetivos')
    const [novoObj, setNovoObj] = React.useState(false)
    const [gerenciar, setGerenciar] = React.useState(false)
    const [acao, setAcao] = React.useState<{ acao?: Acao | null; objetivoNucleoId: string } | null>(null)
    const [resultado, setResultado] = React.useState<Indicador | null>(null)

    const nucleo = dados.nucleos.find(n => n.id === nucleoId)
    if (!nucleo) return <Vazio>Núcleo não encontrado.</Vazio>
    if (!podeVerNucleo(nucleoId)) {
        return <Bloqueado>Você só tem acesso ao espaço do núcleo ao qual está vinculado. Use a Constelação para voltar ao seu núcleo.</Bloqueado>
    }

    const ons = dados.objetivosNucleo.filter(o => o.nucleoId === nucleoId)
    const inds = ons.flatMap(o => indicadoresDe(dados, 'objetivo_nucleo', o.id))
    const m = resumoMetas(inds)
    const a = resumoAcoes(dados, ons.map(o => o.id))
    const iniciativas = dados.iniciativas.filter(i => dados.contribuicoesIniciativa.some(c => c.iniciativaId === i.id && c.nucleoId === nucleoId))
    const autor = ehDiretoria ? 'Diretoria' : nucleo.gerente

    const abas: Array<{ id: Visao; rotulo: string; n?: number }> = [
        { id: 'objetivos', rotulo: 'Objetivos', n: ons.length },
        { id: 'indicadores', rotulo: 'Indicadores e metas', n: inds.length },
        { id: 'acoes', rotulo: 'Plano de ação', n: a.total },
        { id: 'iniciativas', rotulo: 'Iniciativas conjuntas', n: iniciativas.length },
        { id: 'propostas', rotulo: 'Propostas do núcleo' },
    ]

    return (
        <div className="space-y-6">
            <header className="space-y-4 rounded-2xl border bg-card/60 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Meu Núcleo</p>
                        <h2 className="font-display text-2xl font-semibold">{nucleo.nome}</h2>
                        <p className="max-w-3xl text-sm text-muted-foreground">{nucleo.descricao}</p>
                        <p className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-sm">
                            <span className="flex items-center gap-1.5"><UserRound className="size-4 text-muted-foreground" />Gerente: <strong>{nucleo.gerente || '—'}</strong></span>
                            <span className="flex items-center gap-1.5"><CalendarDays className="size-4 text-muted-foreground" />{nucleo.gestao}</span>
                        </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                        {ehDiretoria ? (
                            <>
                                <SelectNativo className="w-56" value={nucleoId} onChange={onMudarNucleo}>
                                    {dados.nucleos.map(n => <option key={n.id} value={n.id}>{n.nome}</option>)}
                                </SelectNativo>
                                <Button size="sm" variant="outline" onClick={() => setGerenciar(true)}><Settings2 className="size-3.5" /> Gerenciar núcleos</Button>
                            </>
                        ) : (
                            <Badge variant="outline" className="font-normal">Acesso restrito ao seu núcleo</Badge>
                        )}
                    </div>
                </div>
                <div className="grid gap-3 border-t pt-4 sm:grid-cols-3 lg:grid-cols-4">
                    <Resumo valor={String(ons.length)} rotulo="objetivos do núcleo" />
                    <Resumo valor={`${m.atingidas} de ${m.total}`} rotulo="metas atingidas" />
                    <Resumo valor={`${a.concluidas} de ${a.total}`} rotulo="ações concluídas" />
                    <Resumo valor={String(iniciativas.length)} rotulo="iniciativas conjuntas" />
                </div>
            </header>

            <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
                {abas.map(t => (
                    <button key={t.id} type="button" onClick={() => setVisao(t.id)}
                        className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${visao === t.id ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                        {t.rotulo}{t.n !== undefined && <span className="ml-1.5 text-xs text-muted-foreground">{t.n}</span>}
                    </button>
                ))}
            </div>

            {visao === 'objetivos' && (
                <Secao titulo="Objetivos do núcleo"
                    descricao="Top-down: desdobrados de um objetivo institucional. Bottom-up: nascidos no próprio núcleo."
                    acao={<Button size="sm" onClick={() => setNovoObj(true)}><Plus className="size-4" /> Novo objetivo do núcleo</Button>}>
                    {ons.length === 0 && <Vazio>Este núcleo ainda não tem objetivos. Receba um desdobramento da diretoria ou envie uma proposta.</Vazio>}
                    <div className="space-y-4">
                        {[...ons].sort((x, y) => (x.origem === y.origem ? 0 : x.origem === 'top-down' ? -1 : 1)).map(o => (
                            <ObjetivoNucleoCard key={o.id} item={o} onAbrirObjetivo={ehDiretoria ? onAbrirObjetivo : undefined} />
                        ))}
                    </div>
                </Secao>
            )}

            {visao === 'indicadores' && (
                <Secao titulo="Indicadores e metas" descricao="Cada indicador é acompanhado na sua própria unidade, contra a sua própria meta.">
                    {inds.length === 0 && <Vazio>Nenhum indicador cadastrado.</Vazio>}
                    {ons.map(o => {
                        const lista = indicadoresDe(dados, 'objetivo_nucleo', o.id)
                        if (lista.length === 0) return null
                        return (
                            <div key={o.id} className="space-y-2">
                                <p className="text-sm font-medium">{o.nome}</p>
                                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                    {lista.map(i => <IndicadorCard key={i.id} indicador={i} podeAtualizar onAtualizar={setResultado} />)}
                                </div>
                            </div>
                        )
                    })}
                </Secao>
            )}

            {visao === 'acoes' && (
                <Secao titulo="Plano de ação" descricao="Ações necessárias para alcançar cada objetivo do núcleo.">
                    {ons.length === 0 && <Vazio>Cadastre um objetivo para começar o plano de ação.</Vazio>}
                    <div className="space-y-5">
                        {ons.map(o => {
                            const lista = dados.acoes.filter(x => x.objetivoNucleoId === o.id)
                            return (
                                <div key={o.id} className="space-y-2 rounded-2xl border bg-card/60 p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-sm font-semibold">{o.nome}</p>
                                        <Button size="sm" variant="outline" onClick={() => setAcao({ objetivoNucleoId: o.id })}><Plus className="size-3.5" /> Ação</Button>
                                    </div>
                                    {lista.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma ação cadastrada.</p>}
                                    <div className="divide-y">
                                        {lista.map(x => (
                                            <div key={x.id} className="grid gap-2 py-3 md:grid-cols-[1fr_auto] md:items-start">
                                                <div className="space-y-1">
                                                    <p className={`text-sm font-medium ${x.status === 'concluida' ? 'text-muted-foreground line-through' : ''}`}>{x.nome}</p>
                                                    {x.descricao && <p className="text-xs text-muted-foreground">{x.descricao}</p>}
                                                    <p className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
                                                        <span>Responsável: {x.responsavel}</span><span>Prazo: {formatarData(x.prazo)}</span>
                                                        {x.entregavel && <span>Entregável: {x.entregavel}</span>}
                                                    </p>
                                                    {x.observacoes && <p className="text-xs"><span className="font-medium">Obs.: </span>{x.observacoes}</p>}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <SelectNativo className="h-8 w-36 text-xs" value={x.status} onChange={v => definirStatusAcao(x.id, v as StatusAcao)}>
                                                        {(Object.keys(STATUS_ACAO_LABEL) as StatusAcao[]).map(s => <option key={s} value={s}>{STATUS_ACAO_LABEL[s]}</option>)}
                                                    </SelectNativo>
                                                    <Button size="icon" variant="ghost" className="size-8" title="Editar ação" onClick={() => setAcao({ acao: x, objetivoNucleoId: o.id })}><Pencil className="size-3.5" /></Button>
                                                    <Button size="icon" variant="ghost" className="size-8 hover:text-red-500" title="Remover ação" onClick={() => removerAcao(x.id)}><Trash2 className="size-3.5" /></Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </Secao>
            )}

            {visao === 'iniciativas' && (
                <Secao titulo="Iniciativas conjuntas" descricao="Projetos e eventos em que o núcleo contribui junto com outros núcleos.">
                    {iniciativas.length === 0 && <Vazio>Este núcleo não participa de nenhuma iniciativa conjunta no momento.</Vazio>}
                    <div className="space-y-4">
                        {iniciativas.map(i => (
                            <div key={i.id} className="space-y-2">
                                <IniciativaCard iniciativa={i} nucleoFoco={nucleoId} />
                                <p className="flex flex-wrap items-center gap-1.5 px-1 text-xs text-muted-foreground">
                                    Outros núcleos participantes:
                                    {dados.contribuicoesIniciativa.filter(c => c.iniciativaId === i.id && c.nucleoId !== nucleoId).map(c => (
                                        <Badge key={c.id} variant="outline" className="font-normal">{dados.nucleos.find(n => n.id === c.nucleoId)?.nome}</Badge>
                                    ))}
                                </p>
                            </div>
                        ))}
                    </div>
                </Secao>
            )}

            {visao === 'propostas' && <Propostas nucleoFiltro={nucleoId} />}

            <ObjetivoNucleoFormDialog aberto={novoObj} onFechar={() => setNovoObj(false)} nucleoId={nucleoId} objetivoIdPadrao={null} origemPadrao="bottom-up" />
            {acao && <AcaoFormDialog aberto onFechar={() => setAcao(null)} acao={acao.acao} objetivoNucleoId={acao.objetivoNucleoId} responsavelPadrao={nucleo.gerente} />}
            <AtualizarResultadoDialog aberto={!!resultado} onFechar={() => setResultado(null)} indicador={resultado} autor={autor} />
            {ehDiretoria && <GerenciarNucleos aberto={gerenciar} onFechar={() => setGerenciar(false)} />}
        </div>
    )
}

function Resumo({ valor, rotulo }: { valor: string; rotulo: string }) {
    return (
        <div>
            <p className="font-display text-xl font-semibold tabular-nums">{valor}</p>
            <p className="text-xs text-muted-foreground">{rotulo}</p>
        </div>
    )
}
