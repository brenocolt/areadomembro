"use client"

import * as React from "react"
import { History, Lock, Pencil, RefreshCw, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { useEstrategia } from "@/lib/estrategia/store"
import type {
    Frequencia, Indicador, NivelQualitativo, Origem, Status, StatusAcao, TipoIndicador,
} from "@/lib/estrategia/types"
import {
    FREQUENCIA_LABEL, NIVEL_LABEL, STATUS_ACAO_LABEL, STATUS_CLASSE, STATUS_COR, STATUS_LABEL,
    formatarData, novoId, progressoIndicador, valorComUnidade,
} from "@/lib/estrategia/utils"

// ---------- selos ----------

export function StatusBadge({ status }: { status: Status }) {
    return (
        <Badge variant="outline" className={cn("gap-1.5", STATUS_CLASSE[status])}>
            <span className="size-1.5 rounded-full" style={{ background: STATUS_COR[status] }} />
            {STATUS_LABEL[status]}
        </Badge>
    )
}

export function StatusAcaoBadge({ status }: { status: StatusAcao }) {
    const cls = status === 'concluida' ? STATUS_CLASSE.concluido : status === 'em_andamento' ? STATUS_CLASSE.em_andamento : STATUS_CLASSE.nao_iniciado
    return <Badge variant="outline" className={cls}>{STATUS_ACAO_LABEL[status]}</Badge>
}

export function OrigemBadge({ origem }: { origem: Origem }) {
    return origem === 'top-down'
        ? <Badge variant="outline" className="border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300">Top-down</Badge>
        : <Badge variant="outline" className="border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300">Bottom-up</Badge>
}

export function SeloDemo({ className }: { className?: string }) {
    return (
        <Badge variant="outline" className={cn("border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300", className)}>
            Dados demonstrativos
        </Badge>
    )
}

export function Barra({ pct, status, className }: { pct: number; status?: Status; className?: string }) {
    return (
        <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800", className)}>
            <div
                className="h-full rounded-full transition-all"
                style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: status ? STATUS_COR[status] : '#00D1FF' }}
            />
        </div>
    )
}

export function Bloqueado({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex items-start gap-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            <Lock className="mt-0.5 size-4 shrink-0" />
            <div>{children}</div>
        </div>
    )
}

export function Vazio({ children }: { children: React.ReactNode }) {
    return <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{children}</div>
}

export function Secao({ titulo, descricao, acao, children }: {
    titulo: string; descricao?: string; acao?: React.ReactNode; children: React.ReactNode
}) {
    return (
        <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                    <h3 className="font-display text-base font-semibold">{titulo}</h3>
                    {descricao && <p className="text-sm text-muted-foreground">{descricao}</p>}
                </div>
                {acao}
            </div>
            {children}
        </section>
    )
}

// ---------- formulários ----------

export function Campo({ label, dica, children, className }: {
    label: string; dica?: string; children: React.ReactNode; className?: string
}) {
    return (
        <div className={cn("space-y-1.5", className)}>
            <Label className="text-xs font-medium">{label}</Label>
            {children}
            {dica && <p className="text-xs text-muted-foreground">{dica}</p>}
        </div>
    )
}

export const classeSelect =
    "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"

export function SelectNativo({ value, onChange, children, className }: {
    value: string; onChange: (v: string) => void; children: React.ReactNode; className?: string
}) {
    return (
        <select value={value} onChange={e => onChange(e.target.value)} className={cn(classeSelect, "[&>option]:bg-background", className)}>
            {children}
        </select>
    )
}

export function OpcoesStatus() {
    return (
        <>
            {(Object.keys(STATUS_LABEL) as Status[]).map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </>
    )
}

export function FormDialog({ aberto, onFechar, titulo, descricao, children, onSalvar, salvarLabel = "Salvar", desabilitado, largo }: {
    aberto: boolean; onFechar: () => void; titulo: string; descricao?: string
    children: React.ReactNode; onSalvar: () => void; salvarLabel?: string; desabilitado?: boolean; largo?: boolean
}) {
    return (
        <Dialog open={aberto} onOpenChange={o => { if (!o) onFechar() }}>
            <DialogContent className={cn("max-h-[90vh] overflow-y-auto", largo ? "sm:max-w-2xl" : "sm:max-w-lg")}>
                <DialogHeader>
                    <DialogTitle>{titulo}</DialogTitle>
                    {descricao && <DialogDescription>{descricao}</DialogDescription>}
                </DialogHeader>
                <form
                    onSubmit={e => { e.preventDefault(); if (!desabilitado) onSalvar() }}
                    className="space-y-4"
                >
                    {children}
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onFechar}>Cancelar</Button>
                        <Button type="submit" disabled={desabilitado}>{salvarLabel}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

// ---------- indicadores ----------

type DonoIndicador = Indicador['dono']

export function IndicadorFormDialog({ aberto, onFechar, indicador, dono, responsavelPadrao, prazoPadrao }: {
    aberto: boolean; onFechar: () => void; indicador?: Indicador | null
    dono: DonoIndicador; responsavelPadrao: string; prazoPadrao: string
}) {
    const { salvarIndicador } = useEstrategia()
    const vazio = React.useCallback((): Indicador => ({
        id: novoId('ind'), dono, nome: '', descricao: '', tipo: 'quantitativo', unidade: '',
        meta: null, atual: 0, metaNivel: 'atingido', atualNivel: 'nao_atingido',
        responsavel: responsavelPadrao, prazo: prazoPadrao, frequencia: 'mensal', status: 'nao_iniciado', historico: [],
    }), [dono, responsavelPadrao, prazoPadrao])
    const [f, setF] = React.useState<Indicador>(vazio)
    React.useEffect(() => { if (aberto) setF(indicador ?? vazio()) }, [aberto, indicador, vazio])

    const num = (v: string): number | null => (v.trim() === '' ? null : Number(v.replace(',', '.')))
    const quant = f.tipo === 'quantitativo'

    return (
        <FormDialog
            aberto={aberto} onFechar={onFechar} largo
            titulo={indicador ? "Editar indicador" : "Novo indicador"}
            descricao="A meta é livre e editável. Defina o que faz sentido para este objetivo."
            desabilitado={!f.nome.trim() || (quant && !f.unidade.trim())}
            onSalvar={() => { salvarIndicador({ ...f, nome: f.nome.trim(), unidade: quant ? f.unidade.trim() : 'nível' }); onFechar() }}
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Nome do indicador" className="sm:col-span-2">
                    <Input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} placeholder="Ex.: Número de inscrições" />
                </Campo>
                <Campo label="Descrição" className="sm:col-span-2">
                    <Textarea rows={2} value={f.descricao} onChange={e => setF({ ...f, descricao: e.target.value })} />
                </Campo>
                <Campo label="Tipo">
                    <SelectNativo value={f.tipo} onChange={v => setF({ ...f, tipo: v as TipoIndicador })}>
                        <option value="quantitativo">Quantitativo (número)</option>
                        <option value="qualitativo">Qualitativo (nível)</option>
                    </SelectNativo>
                </Campo>
                {quant ? (
                    <Campo label="Unidade de medida" dica="Ex.: membros, %, inscrições">
                        <Input value={f.unidade} onChange={e => setF({ ...f, unidade: e.target.value })} />
                    </Campo>
                ) : <div />}
                {quant ? (
                    <>
                        <Campo label="Meta" dica="Deixe vazio se a meta ainda não foi definida">
                            <Input inputMode="decimal" value={f.meta ?? ''} onChange={e => setF({ ...f, meta: num(e.target.value) })} />
                        </Campo>
                        <Campo label="Resultado atual">
                            <Input inputMode="decimal" value={f.atual ?? ''} onChange={e => setF({ ...f, atual: num(e.target.value) })} />
                        </Campo>
                    </>
                ) : (
                    <>
                        <Campo label="Nível esperado (meta)">
                            <SelectNativo value={f.metaNivel ?? 'atingido'} onChange={v => setF({ ...f, metaNivel: v as NivelQualitativo })}>
                                {(Object.keys(NIVEL_LABEL) as NivelQualitativo[]).map(n => <option key={n} value={n}>{NIVEL_LABEL[n]}</option>)}
                            </SelectNativo>
                        </Campo>
                        <Campo label="Nível atual">
                            <SelectNativo value={f.atualNivel ?? 'nao_atingido'} onChange={v => setF({ ...f, atualNivel: v as NivelQualitativo })}>
                                {(Object.keys(NIVEL_LABEL) as NivelQualitativo[]).map(n => <option key={n} value={n}>{NIVEL_LABEL[n]}</option>)}
                            </SelectNativo>
                        </Campo>
                    </>
                )}
                <Campo label="Responsável">
                    <Input value={f.responsavel} onChange={e => setF({ ...f, responsavel: e.target.value })} />
                </Campo>
                <Campo label="Prazo">
                    <Input type="date" value={f.prazo} onChange={e => setF({ ...f, prazo: e.target.value })} />
                </Campo>
                <Campo label="Frequência de atualização">
                    <SelectNativo value={f.frequencia} onChange={v => setF({ ...f, frequencia: v as Frequencia })}>
                        {(Object.keys(FREQUENCIA_LABEL) as Frequencia[]).map(k => <option key={k} value={k}>{FREQUENCIA_LABEL[k]}</option>)}
                    </SelectNativo>
                </Campo>
                <Campo label="Status">
                    <SelectNativo value={f.status} onChange={v => setF({ ...f, status: v as Status })}><OpcoesStatus /></SelectNativo>
                </Campo>
            </div>
        </FormDialog>
    )
}

export function AtualizarResultadoDialog({ aberto, onFechar, indicador, autor }: {
    aberto: boolean; onFechar: () => void; indicador: Indicador | null; autor: string
}) {
    const { atualizarResultado } = useEstrategia()
    const [valor, setValor] = React.useState('')
    const [nivel, setNivel] = React.useState<NivelQualitativo>('parcial')
    const [nota, setNota] = React.useState('')
    React.useEffect(() => {
        if (aberto && indicador) {
            setValor(indicador.atual === null ? '' : String(indicador.atual))
            setNivel(indicador.atualNivel ?? 'parcial')
            setNota('')
        }
    }, [aberto, indicador])
    if (!indicador) return null
    const quant = indicador.tipo === 'quantitativo'
    const valido = quant ? valor.trim() !== '' && !Number.isNaN(Number(valor.replace(',', '.'))) : true
    return (
        <FormDialog
            aberto={aberto} onFechar={onFechar} titulo="Atualizar resultado" descricao={indicador.nome}
            desabilitado={!valido} salvarLabel="Registrar atualização"
            onSalvar={() => {
                atualizarResultado(indicador.id, quant
                    ? { valor: Number(valor.replace(',', '.')), nota: nota.trim() || undefined, autor }
                    : { nivel, nota: nota.trim() || undefined, autor })
                onFechar()
            }}
        >
            {quant ? (
                <Campo label={`Novo resultado (${indicador.unidade})`} dica={indicador.meta !== null ? `Meta atual: ${valorComUnidade(indicador.meta, indicador.unidade)}` : 'Sem meta definida'}>
                    <Input autoFocus inputMode="decimal" value={valor} onChange={e => setValor(e.target.value)} />
                </Campo>
            ) : (
                <Campo label="Nível atual">
                    <SelectNativo value={nivel} onChange={v => setNivel(v as NivelQualitativo)}>
                        {(Object.keys(NIVEL_LABEL) as NivelQualitativo[]).map(n => <option key={n} value={n}>{NIVEL_LABEL[n]}</option>)}
                    </SelectNativo>
                </Campo>
            )}
            <Campo label="Observação (opcional)">
                <Textarea rows={2} value={nota} onChange={e => setNota(e.target.value)} placeholder="O que mudou desde a última atualização?" />
            </Campo>
        </FormDialog>
    )
}

function Minigrafico({ pontos }: { pontos: number[] }) {
    if (pontos.length < 2) return null
    const w = 96, h = 28
    const max = Math.max(...pontos), min = Math.min(...pontos)
    const span = max - min || 1
    const d = pontos.map((v, i) => `${(i / (pontos.length - 1)) * w},${h - 3 - ((v - min) / span) * (h - 6)}`).join(' ')
    return (
        <svg width={w} height={h} className="shrink-0" aria-hidden>
            <polyline points={d} fill="none" stroke="#00D1FF" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
    )
}

export function IndicadorCard({ indicador, podeAtualizar, podeEditar, onAtualizar, onEditar, onRemover, compacto }: {
    indicador: Indicador; podeAtualizar?: boolean; podeEditar?: boolean
    onAtualizar?: (i: Indicador) => void; onEditar?: (i: Indicador) => void; onRemover?: (i: Indicador) => void
    compacto?: boolean
}) {
    const [historico, setHistorico] = React.useState(false)
    const pct = progressoIndicador(indicador)
    const quant = indicador.tipo === 'quantitativo'
    const pontos = indicador.historico.map(h => h.valor).filter((v): v is number => v !== null)
    return (
        <div className="rounded-xl border bg-card/60 p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-sm font-medium leading-snug">{indicador.nome}</p>
                    {!compacto && indicador.descricao && <p className="mt-0.5 text-xs text-muted-foreground">{indicador.descricao}</p>}
                </div>
                <StatusBadge status={indicador.status} />
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
                <div>
                    <p className="font-display text-xl font-semibold tabular-nums">
                        {quant ? valorComUnidade(indicador.atual, indicador.unidade) : NIVEL_LABEL[indicador.atualNivel ?? 'nao_atingido']}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {quant
                            ? (indicador.meta === null ? 'Meta ainda não definida' : `Meta: ${valorComUnidade(indicador.meta, indicador.unidade)}`)
                            : `Meta: ${NIVEL_LABEL[indicador.metaNivel ?? 'atingido']}`}
                    </p>
                </div>
                {quant && <Minigrafico pontos={pontos} />}
            </div>

            <div className="mt-2 flex items-center gap-2">
                <Barra pct={pct ?? 0} status={indicador.status} />
                <span className="w-9 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{pct === null ? '—' : `${pct}%`}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{indicador.responsavel} · até {formatarData(indicador.prazo)} · {FREQUENCIA_LABEL[indicador.frequencia]}</span>
                <div className="flex items-center gap-1">
                    {indicador.historico.length > 0 && (
                        <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setHistorico(v => !v)}>
                            <History className="size-3.5" /> Histórico ({indicador.historico.length})
                        </Button>
                    )}
                    {podeAtualizar && (
                        <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => onAtualizar?.(indicador)}>
                            <RefreshCw className="size-3.5" /> Atualizar
                        </Button>
                    )}
                    {podeEditar && (
                        <>
                            <Button type="button" variant="ghost" size="icon" className="size-7" title="Editar indicador" onClick={() => onEditar?.(indicador)}><Pencil className="size-3.5" /></Button>
                            <Button type="button" variant="ghost" size="icon" className="size-7 hover:text-red-500" title="Remover indicador" onClick={() => onRemover?.(indicador)}><Trash2 className="size-3.5" /></Button>
                        </>
                    )}
                </div>
            </div>

            {historico && (
                <ul className="mt-3 space-y-1.5 border-t pt-3 text-xs">
                    {[...indicador.historico].reverse().map((h, k) => (
                        <li key={k} className="flex flex-wrap gap-x-2 text-muted-foreground">
                            <span className="tabular-nums">{formatarData(h.data)}</span>
                            <span className="font-medium text-foreground">
                                {h.nivel ? NIVEL_LABEL[h.nivel] : valorComUnidade(h.valor, indicador.unidade)}
                            </span>
                            <span>· {h.autor}</span>
                            {h.nota && <span className="basis-full">{h.nota}</span>}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}
