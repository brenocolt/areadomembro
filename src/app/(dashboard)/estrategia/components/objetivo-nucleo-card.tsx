"use client"

import * as React from "react"
import { CalendarDays, Link2, Pencil, Plus, Trash2, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useEstrategia } from "@/lib/estrategia/store"
import type { Indicador, ObjetivoNucleo } from "@/lib/estrategia/types"
import { acoesDe, formatarData, indicadoresDe, percentual, resumoMetas } from "@/lib/estrategia/utils"
import { AtualizarResultadoDialog, Barra, IndicadorCard, IndicadorFormDialog, OrigemBadge, StatusBadge } from "./comuns"
import { ObjetivoNucleoFormDialog } from "./forms-nucleo"

type Dialogo =
    | { tipo: 'ind'; indicador?: Indicador | null }
    | { tipo: 'resultado'; indicador: Indicador }
    | { tipo: 'editar' }
    | null

// Objetivo específico de um núcleo + seus indicadores/metas e o resumo das ações.
// Progresso = contagens (metas atingidas, ações concluídas). Não há média entre
// indicadores de unidades diferentes.
export function ObjetivoNucleoCard({ item, mostrarNucleo, onAbrirObjetivo }: {
    item: ObjetivoNucleo; mostrarNucleo?: boolean; onAbrirObjetivo?: (id: string) => void
}) {
    const { dados, perfil, ehDiretoria, removerIndicador, removerObjetivoNucleo } = useEstrategia()
    const [dialogo, setDialogo] = React.useState<Dialogo>(null)
    const nucleo = dados.nucleos.find(n => n.id === item.nucleoId)
    const institucional = dados.objetivos.find(o => o.id === item.objetivoId)
    const inds = indicadoresDe(dados, 'objetivo_nucleo', item.id)
    const acoes = acoesDe(dados, item.id)
    const metas = resumoMetas(inds)
    const concluidas = acoes.filter(a => a.status === 'concluida').length
    const doNucleo = item.nucleoId === perfil.nucleoId
    const podeAtualizar = ehDiretoria || doNucleo
    const podeEstrutura = ehDiretoria || (doNucleo && item.origem === 'bottom-up')
    const autor = ehDiretoria ? 'Diretoria' : nucleo?.gerente ?? 'Membro'

    return (
        <article className="space-y-4 rounded-2xl border bg-card/60 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        {mostrarNucleo && <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold">{nucleo?.nome}</span>}
                        <OrigemBadge origem={item.origem} />
                        <StatusBadge status={item.status} />
                    </div>
                    <h4 className="font-display text-base font-semibold leading-snug">{item.nome}</h4>
                    <p className="text-sm text-muted-foreground">{item.descricao}</p>
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {institucional ? (
                            <button type="button" className="flex items-center gap-1 text-left hover:text-foreground hover:underline disabled:no-underline"
                                disabled={!onAbrirObjetivo} onClick={() => onAbrirObjetivo?.(institucional.id)}>
                                <Link2 className="size-3" />Objetivo institucional: {institucional.nome}
                            </button>
                        ) : (
                            <span className="flex items-center gap-1"><Link2 className="size-3" />Objetivo próprio do núcleo (sem objetivo institucional vinculado)</span>
                        )}
                        <span className="flex items-center gap-1"><UserRound className="size-3" />{item.responsavel}</span>
                        <span className="flex items-center gap-1"><CalendarDays className="size-3" />até {formatarData(item.prazo)}</span>
                    </p>
                </div>
                {podeEstrutura && (
                    <div className="flex gap-1">
                        <Button size="sm" variant="outline" onClick={() => setDialogo({ tipo: 'editar' })}><Pencil className="size-3.5" /> Editar</Button>
                        {ehDiretoria && <Button size="icon" variant="ghost" className="size-8 hover:text-red-500" title="Remover objetivo do núcleo" onClick={() => removerObjetivoNucleo(item.id)}><Trash2 className="size-3.5" /></Button>}
                    </div>
                )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground"><span className="font-semibold text-foreground">{metas.atingidas} de {metas.total}</span> metas atingidas</p>
                    <Barra pct={percentual(metas.atingidas, metas.total)} status={item.status} />
                </div>
                <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground"><span className="font-semibold text-foreground">{concluidas} de {acoes.length}</span> ações concluídas</p>
                    <Barra pct={percentual(concluidas, acoes.length)} status={item.status} />
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Indicadores e metas</p>
                    {podeEstrutura && <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setDialogo({ tipo: 'ind' })}><Plus className="size-3.5" /> Indicador</Button>}
                </div>
                {inds.length === 0
                    ? <p className="text-sm text-muted-foreground">Nenhum indicador cadastrado ainda.</p>
                    : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {inds.map(i => (
                            <IndicadorCard key={i.id} indicador={i} podeAtualizar={podeAtualizar} podeEditar={podeEstrutura}
                                onAtualizar={x => setDialogo({ tipo: 'resultado', indicador: x })}
                                onEditar={x => setDialogo({ tipo: 'ind', indicador: x })}
                                onRemover={x => removerIndicador(x.id)} />
                        ))}
                    </div>}
            </div>

            {dialogo?.tipo === 'ind' && (
                <IndicadorFormDialog aberto onFechar={() => setDialogo(null)} indicador={dialogo.indicador}
                    dono={{ tipo: 'objetivo_nucleo', id: item.id }} responsavelPadrao={item.responsavel} prazoPadrao={item.prazo} />
            )}
            {dialogo?.tipo === 'resultado' && <AtualizarResultadoDialog aberto onFechar={() => setDialogo(null)} indicador={dialogo.indicador} autor={autor} />}
            {dialogo?.tipo === 'editar' && <ObjetivoNucleoFormDialog aberto onFechar={() => setDialogo(null)} item={item} nucleoId={item.nucleoId} />}
        </article>
    )
}
