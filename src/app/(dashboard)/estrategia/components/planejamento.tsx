"use client"

import * as React from "react"
import { ArrowLeft, CalendarDays, Pencil, Plus, Target, UserRound } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useEstrategia } from "@/lib/estrategia/store"
import type { Indicador } from "@/lib/estrategia/types"
import {
    formatarData, indicadoresDe, nucleosDoObjetivo, percentual, resumoAcoes, resumoMetas,
} from "@/lib/estrategia/utils"
import {
    AtualizarResultadoDialog, Barra, Bloqueado, IndicadorCard, IndicadorFormDialog, Secao, StatusBadge, Vazio,
} from "./comuns"
import { ObjetivoFormDialog, ObjetivoNucleoFormDialog } from "./forms-nucleo"
import { IniciativaCard, IniciativaFormDialog } from "./iniciativa-card"
import { ObjetivoNucleoCard } from "./objetivo-nucleo-card"
import { Propostas } from "./propostas"

type Visao = 'objetivos' | 'iniciativas' | 'propostas'

function ObjetivoDetalhe({ id, onVoltar }: { id: string; onVoltar: () => void }) {
    const { dados, perfil, ehDiretoria, podeVerNucleo, removerIndicador } = useEstrategia()
    const [editar, setEditar] = React.useState(false)
    const [vincular, setVincular] = React.useState(false)
    const [novaIni, setNovaIni] = React.useState(false)
    const [ind, setInd] = React.useState<{ indicador?: Indicador | null } | null>(null)
    const [resultado, setResultado] = React.useState<Indicador | null>(null)

    const objetivo = dados.objetivos.find(o => o.id === id)
    if (!objetivo) return <Vazio>Objetivo não encontrado.</Vazio>

    const nomeNucleo = (nid: string) => dados.nucleos.find(n => n.id === nid)?.nome ?? nid
    const envolvidos = nucleosDoObjetivo(dados, id)
    const contribs = dados.objetivosNucleo.filter(o => o.objetivoId === id)
    const visiveis = contribs.filter(c => podeVerNucleo(c.nucleoId))
    const restritos = envolvidos.filter(n => !podeVerNucleo(n))
    const iniciativas = dados.iniciativas.filter(i => i.objetivoId === id).filter(i =>
        ehDiretoria || dados.contribuicoesIniciativa.some(c => c.iniciativaId === i.id && c.nucleoId === perfil.nucleoId))
    const indInst = indicadoresDe(dados, 'objetivo', id)

    // Resumo geral só para quem enxerga todos os núcleos.
    const todosIndicadores = contribs.flatMap(c => indicadoresDe(dados, 'objetivo_nucleo', c.id))
    const metas = resumoMetas(todosIndicadores)
    const acoes = resumoAcoes(dados, contribs.map(c => c.id))
    const entregas = dados.entregas.filter(e => dados.iniciativas.filter(i => i.objetivoId === id).some(i =>
        dados.contribuicoesIniciativa.some(c => c.iniciativaId === i.id && c.id === e.contribuicaoIniciativaId)))
    const entregasOk = entregas.filter(e => e.status === 'concluida').length

    return (
        <div className="space-y-8">
            <Button variant="ghost" size="sm" className="-ml-2" onClick={onVoltar}><ArrowLeft className="size-4" /> Voltar aos objetivos</Button>

            <header className="space-y-4 rounded-2xl border bg-card/60 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className="gap-1"><Target className="size-3" />Objetivo institucional</Badge>
                            <StatusBadge status={objetivo.status} />
                        </div>
                        <h2 className="font-display text-2xl font-semibold leading-tight">{objetivo.nome}</h2>
                        <p className="max-w-3xl text-sm text-muted-foreground">{objetivo.descricao}</p>
                    </div>
                    {ehDiretoria && <Button variant="outline" size="sm" onClick={() => setEditar(true)}><Pencil className="size-3.5" /> Editar objetivo</Button>}
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Justificativa</p>
                        <p className="mt-1 text-sm">{objetivo.justificativa || '—'}</p>
                    </div>
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Resultados esperados</p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm">
                            {objetivo.resultadosEsperados.map((r, i) => <li key={i}>{r}</li>)}
                            {objetivo.resultadosEsperados.length === 0 && <li className="list-none text-muted-foreground">—</li>}
                        </ul>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-4 text-sm">
                    <span className="flex items-center gap-1.5"><UserRound className="size-4 text-muted-foreground" />Acompanhamento geral: <strong>{objetivo.responsavel}</strong></span>
                    <span className="flex items-center gap-1.5"><CalendarDays className="size-4 text-muted-foreground" />Prazo: <strong>{formatarData(objetivo.prazo)}</strong></span>
                    <span className="flex flex-wrap items-center gap-1.5 text-muted-foreground">Núcleos envolvidos:
                        {envolvidos.map(n => <Badge key={n} variant="outline" className="font-normal text-foreground">{nomeNucleo(n)}</Badge>)}
                    </span>
                </div>

                {ehDiretoria && (
                    <div className="grid gap-4 border-t pt-4 sm:grid-cols-3">
                        <div className="space-y-1.5"><p className="text-xs text-muted-foreground"><strong className="text-foreground">{metas.atingidas} de {metas.total}</strong> metas dos núcleos atingidas</p><Barra pct={percentual(metas.atingidas, metas.total)} status={objetivo.status} /></div>
                        <div className="space-y-1.5"><p className="text-xs text-muted-foreground"><strong className="text-foreground">{acoes.concluidas} de {acoes.total}</strong> ações dos núcleos concluídas</p><Barra pct={percentual(acoes.concluidas, acoes.total)} status={objetivo.status} /></div>
                        <div className="space-y-1.5"><p className="text-xs text-muted-foreground"><strong className="text-foreground">{entregasOk} de {entregas.length}</strong> entregas das iniciativas concluídas</p><Barra pct={percentual(entregasOk, entregas.length)} status={objetivo.status} /></div>
                    </div>
                )}
                {ehDiretoria && <p className="text-xs text-muted-foreground">O avanço é mostrado por contagem de metas e entregas. Indicadores de unidades diferentes (membros, %, inscrições…) nunca são somados nem misturados em uma média.</p>}
            </header>

            <Secao titulo="Indicadores institucionais" descricao="Medem o objetivo como um todo, independentemente de cada núcleo."
                acao={ehDiretoria && <Button size="sm" variant="outline" onClick={() => setInd({})}><Plus className="size-4" /> Indicador</Button>}>
                {indInst.length === 0
                    ? <Vazio>Este objetivo não tem indicadores institucionais. Os resultados vêm das contribuições dos núcleos abaixo.</Vazio>
                    : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {indInst.map(i => <IndicadorCard key={i.id} indicador={i} podeAtualizar={ehDiretoria} podeEditar={ehDiretoria}
                            onAtualizar={setResultado} onEditar={x => setInd({ indicador: x })} onRemover={x => removerIndicador(x.id)} />)}
                    </div>}
            </Secao>

            <Secao titulo="Contribuição de cada núcleo" descricao="Cada núcleo tem seus próprios objetivos, indicadores e metas."
                acao={ehDiretoria && <Button size="sm" variant="outline" onClick={() => setVincular(true)}><Plus className="size-4" /> Vincular núcleo</Button>}>
                {visiveis.length === 0 && restritos.length === 0 && <Vazio>Nenhum núcleo vinculado ainda.</Vazio>}
                <div className="space-y-4">
                    {visiveis.map(c => <ObjetivoNucleoCard key={c.id} item={c} mostrarNucleo />)}
                </div>
                {restritos.length > 0 && (
                    <Bloqueado>
                        <p>Outros núcleos contribuem para este objetivo, mas as metas e indicadores deles são restritos aos próprios núcleos e à diretoria.</p>
                        <p className="mt-1 flex flex-wrap gap-1.5">{restritos.map(n => <Badge key={n} variant="outline" className="font-normal">{nomeNucleo(n)}</Badge>)}</p>
                    </Bloqueado>
                )}
            </Secao>

            <Secao titulo="Iniciativas vinculadas" descricao="Projetos e eventos que tornam o objetivo concreto."
                acao={ehDiretoria && <Button size="sm" variant="outline" onClick={() => setNovaIni(true)}><Plus className="size-4" /> Nova iniciativa</Button>}>
                {iniciativas.length === 0 && <Vazio>Nenhuma iniciativa vinculada {ehDiretoria ? 'a este objetivo.' : 'em que o seu núcleo participe.'}</Vazio>}
                <div className="space-y-4">{iniciativas.map(i => <IniciativaCard key={i.id} iniciativa={i} />)}</div>
            </Secao>

            <ObjetivoFormDialog aberto={editar} onFechar={() => setEditar(false)} objetivo={objetivo} />
            <ObjetivoNucleoFormDialog aberto={vincular} onFechar={() => setVincular(false)} objetivoIdPadrao={id} origemPadrao="top-down" />
            <IniciativaFormDialog aberto={novaIni} onFechar={() => setNovaIni(false)} objetivoIdPadrao={id} />
            {ind && <IndicadorFormDialog aberto onFechar={() => setInd(null)} indicador={ind.indicador} dono={{ tipo: 'objetivo', id }} responsavelPadrao={objetivo.responsavel} prazoPadrao={objetivo.prazo} />}
            <AtualizarResultadoDialog aberto={!!resultado} onFechar={() => setResultado(null)} indicador={resultado} autor="Diretoria" />
        </div>
    )
}

export function Planejamento({ objetivoAbertoId, onAbrirObjetivo }: {
    objetivoAbertoId: string | null; onAbrirObjetivo: (id: string | null) => void
}) {
    const { dados, perfil, ehDiretoria } = useEstrategia()
    const [visao, setVisao] = React.useState<Visao>('objetivos')
    const [novo, setNovo] = React.useState(false)
    const [novaIni, setNovaIni] = React.useState(false)

    if (objetivoAbertoId) {
        const podeAbrir = ehDiretoria || nucleosDoObjetivo(dados, objetivoAbertoId).includes(perfil.nucleoId)
        return podeAbrir
            ? <ObjetivoDetalhe id={objetivoAbertoId} onVoltar={() => onAbrirObjetivo(null)} />
            : <div className="space-y-4"><Button variant="ghost" size="sm" onClick={() => onAbrirObjetivo(null)}><ArrowLeft className="size-4" /> Voltar</Button><Bloqueado>Seu núcleo não participa deste objetivo, por isso os detalhes não estão disponíveis.</Bloqueado></div>
    }

    const objetivos = dados.objetivos.filter(o => ehDiretoria || nucleosDoObjetivo(dados, o.id).includes(perfil.nucleoId))
    const iniciativas = dados.iniciativas.filter(i => ehDiretoria || dados.contribuicoesIniciativa.some(c => c.iniciativaId === i.id && c.nucleoId === perfil.nucleoId))
    const pendentes = dados.propostas.filter(p => (p.status === 'enviada' || p.status === 'em_analise') && (ehDiretoria || p.nucleoId === perfil.nucleoId)).length

    const abas: Array<{ id: Visao; rotulo: string; extra?: React.ReactNode }> = [
        { id: 'objetivos', rotulo: 'Objetivos institucionais' },
        { id: 'iniciativas', rotulo: 'Iniciativas' },
        { id: 'propostas', rotulo: 'Propostas dos núcleos', extra: pendentes > 0 ? <span className="ml-1.5 rounded-full bg-cyan-500/15 px-1.5 text-[11px] text-cyan-600 dark:text-cyan-300">{pendentes}</span> : null },
    ]

    return (
        <div className="space-y-6">
            {!ehDiretoria && (
                <Bloqueado>Visão do membro: você vê só os objetivos em que o seu núcleo participa e os detalhes do seu próprio núcleo. A visão completa é da diretoria autorizada.</Bloqueado>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1 rounded-lg bg-muted p-1">
                    {abas.map(a => (
                        <button key={a.id} type="button" onClick={() => setVisao(a.id)}
                            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${visao === a.id ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                            {a.rotulo}{a.extra}
                        </button>
                    ))}
                </div>
                {ehDiretoria && visao === 'objetivos' && <Button size="sm" onClick={() => setNovo(true)}><Plus className="size-4" /> Novo objetivo</Button>}
                {ehDiretoria && visao === 'iniciativas' && <Button size="sm" onClick={() => setNovaIni(true)}><Plus className="size-4" /> Nova iniciativa</Button>}
            </div>

            {visao === 'objetivos' && (
                <div className="grid gap-4 lg:grid-cols-2">
                    {objetivos.length === 0 && <Vazio>Seu núcleo ainda não participa de nenhum objetivo institucional.</Vazio>}
                    {objetivos.map(o => {
                        const env = nucleosDoObjetivo(dados, o.id)
                        const contribs = dados.objetivosNucleo.filter(c => c.objetivoId === o.id)
                        const inds = contribs.flatMap(c => indicadoresDe(dados, 'objetivo_nucleo', c.id))
                        const m = resumoMetas(inds)
                        const a = resumoAcoes(dados, contribs.map(c => c.id))
                        const nIni = dados.iniciativas.filter(i => i.objetivoId === o.id).length
                        return (
                            <button key={o.id} type="button" onClick={() => onAbrirObjetivo(o.id)}
                                className="group space-y-3 rounded-2xl border bg-card/60 p-5 text-left transition-colors hover:border-cyan-500/40 hover:bg-card">
                                <div className="flex items-start justify-between gap-3">
                                    <h3 className="font-display text-base font-semibold leading-snug">{o.nome}</h3>
                                    <StatusBadge status={o.status} />
                                </div>
                                <p className="line-clamp-2 text-sm text-muted-foreground">{o.descricao}</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {env.map(n => <Badge key={n} variant="outline" className="font-normal">{dados.nucleos.find(x => x.id === n)?.nome}</Badge>)}
                                </div>
                                {ehDiretoria && (
                                    <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
                                        <div className="space-y-1"><p><strong className="text-foreground">{m.atingidas} de {m.total}</strong> metas atingidas</p><Barra pct={percentual(m.atingidas, m.total)} status={o.status} /></div>
                                        <div className="space-y-1"><p><strong className="text-foreground">{a.concluidas} de {a.total}</strong> ações concluídas</p><Barra pct={percentual(a.concluidas, a.total)} status={o.status} /></div>
                                    </div>
                                )}
                                <p className="flex flex-wrap items-center gap-x-4 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1"><UserRound className="size-3" />{o.responsavel}</span>
                                    <span className="flex items-center gap-1"><CalendarDays className="size-3" />até {formatarData(o.prazo)}</span>
                                    {nIni > 0 && <span>{nIni} {nIni === 1 ? 'iniciativa' : 'iniciativas'}</span>}
                                </p>
                            </button>
                        )
                    })}
                </div>
            )}

            {visao === 'iniciativas' && (
                <div className="space-y-4">
                    {iniciativas.length === 0 && <Vazio>Nenhuma iniciativa disponível para o seu perfil.</Vazio>}
                    {iniciativas.map(i => <IniciativaCard key={i.id} iniciativa={i} />)}
                </div>
            )}

            {visao === 'propostas' && <Propostas nucleoFiltro={ehDiretoria ? undefined : perfil.nucleoId} />}

            <ObjetivoFormDialog aberto={novo} onFechar={() => setNovo(false)} />
            <IniciativaFormDialog aberto={novaIni} onFechar={() => setNovaIni(false)} />
        </div>
    )
}

