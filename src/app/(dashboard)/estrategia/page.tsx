"use client"

import * as React from "react"
import { AlertTriangle, CheckCircle2, CircleDashed, Compass, Eye, LayoutList, Orbit, RotateCcw, ShieldCheck, Users2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EstrategiaProvider, useEstrategia } from "@/lib/estrategia/store"
import { STATUS_COR, STATUS_LABEL } from "@/lib/estrategia/utils"
import type { Status } from "@/lib/estrategia/types"
import { SelectNativo, SeloDemo } from "./components/comuns"
import { Constelacao } from "./components/constelacao"
import { MeuNucleo } from "./components/meu-nucleo"
import { Planejamento } from "./components/planejamento"

type Aba = 'constelacao' | 'planejamento' | 'nucleo'

const ABAS: Array<{ id: Aba; rotulo: string; icone: React.ComponentType<{ className?: string }> }> = [
    { id: 'constelacao', rotulo: 'Constelação', icone: Orbit },
    { id: 'planejamento', rotulo: 'Planejamento Estratégico', icone: LayoutList },
    { id: 'nucleo', rotulo: 'Meu Núcleo', icone: Users2 },
]

const ICONE_STATUS: Record<Status, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
    em_risco: AlertTriangle, em_andamento: CircleDashed, nao_iniciado: CircleDashed, concluido: CheckCircle2,
}

// Seletor para simular quem está olhando. Não há login real neste MVP.
function SeletorPerfil() {
    const { dados, perfil, setPerfil, restaurarDemo } = useEstrategia()
    return (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 px-3 py-2">
            <Eye className="size-4 text-amber-500" />
            <span className="text-xs font-medium text-muted-foreground">Simular perfil:</span>
            <SelectNativo className="h-8 w-48 text-xs" value={perfil.tipo} onChange={v => setPerfil({ ...perfil, tipo: v as typeof perfil.tipo })}>
                <option value="diretoria">Diretoria autorizada</option>
                <option value="membro">Membro de núcleo</option>
            </SelectNativo>
            {perfil.tipo === 'membro' && (
                <SelectNativo className="h-8 w-44 text-xs" value={perfil.nucleoId} onChange={v => setPerfil({ ...perfil, nucleoId: v })}>
                    {dados.nucleos.map(n => <option key={n.id} value={n.id}>{n.nome}</option>)}
                </SelectNativo>
            )}
            <Button size="sm" variant="ghost" className="h-8 gap-1 px-2 text-xs" onClick={restaurarDemo} title="Volta todos os dados para o exemplo original">
                <RotateCcw className="size-3.5" /> Restaurar demo
            </Button>
        </div>
    )
}

// Barra lateral secundária: ciclo e contagem de objetivos por situação.
function BarraLateral() {
    const { dados, ehDiretoria, perfil } = useEstrategia()
    const lista = ehDiretoria ? dados.objetivosNucleo : dados.objetivosNucleo.filter(o => o.nucleoId === perfil.nucleoId)
    const ordem: Status[] = ['em_risco', 'em_andamento', 'nao_iniciado', 'concluido']
    return (
        <aside className="flex shrink-0 flex-row items-center gap-3 overflow-x-auto rounded-2xl border bg-card/60 p-3 lg:w-[76px] lg:flex-col lg:overflow-visible lg:py-4" aria-label="Resumo do ciclo">
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-1.5 text-center leading-tight" title={`${dados.ciclo.gestao} · ${dados.ciclo.ciclo}`}>
                <p className="text-[11px] font-bold">{dados.ciclo.ciclo.replace('Ciclo ', 'C')}</p>
                <p className="text-[10px] text-muted-foreground">{dados.ciclo.gestao.replace('Gestão ', '')}</p>
            </div>
            <div className="hidden h-px w-8 bg-border lg:block" />
            {ordem.map(s => {
                const Icone = ICONE_STATUS[s]
                const n = lista.filter(o => o.status === s).length
                return (
                    <div key={s} className="flex flex-col items-center gap-0.5" title={`${n} ${n === 1 ? 'objetivo' : 'objetivos'} · ${STATUS_LABEL[s]}`}>
                        <Icone className="size-4" style={{ color: STATUS_COR[s] }} />
                        <span className="text-sm font-semibold tabular-nums">{n}</span>
                        <span className="hidden text-center text-[9px] leading-none text-muted-foreground lg:block">{STATUS_LABEL[s]}</span>
                    </div>
                )
            })}
        </aside>
    )
}

function Conteudo() {
    const { dados, perfil, ehDiretoria } = useEstrategia()
    const [aba, setAba] = React.useState<Aba>('constelacao')
    const [objetivoAberto, setObjetivoAberto] = React.useState<string | null>(null)
    const [nucleoAberto, setNucleoAberto] = React.useState<string>(perfil.nucleoId)

    // Membro sempre cai no próprio núcleo; se a lista mudar, garante um núcleo válido.
    const nucleoAtual = ehDiretoria
        ? (dados.nucleos.some(n => n.id === nucleoAberto) ? nucleoAberto : dados.nucleos[0]?.id ?? '')
        : perfil.nucleoId

    const abrirNucleo = (id: string) => { setNucleoAberto(id); setAba('nucleo') }
    const abrirObjetivo = (id: string | null) => { setObjetivoAberto(id); if (id) setAba('planejamento') }

    return (
        <div className="mx-auto max-w-[1500px] space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <Compass className="size-6 text-cyan-500" />
                        <h1 className="font-display text-2xl font-semibold tracking-tight">Estratégia</h1>
                        <span className="text-muted-foreground">/</span>
                        <span className="text-sm font-medium">{dados.ciclo.gestao}</span>
                        <span className="rounded-full border px-2 py-0.5 text-xs">{dados.ciclo.ciclo}</span>
                        <SeloDemo />
                    </div>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <ShieldCheck className="size-4" />
                        {ehDiretoria
                            ? 'Perfil: diretoria autorizada — visão geral da estrutura estratégica.'
                            : `Perfil: membro de ${dados.nucleos.find(n => n.id === perfil.nucleoId)?.nome ?? 'núcleo'} — visão resumida e acesso só ao próprio núcleo.`}
                    </p>
                </div>
                <SeletorPerfil />
            </div>

            <div className="flex flex-col gap-4 lg:flex-row">
                <BarraLateral />
                <div className="min-w-0 flex-1 space-y-5">
                    <nav className="flex flex-wrap gap-1 border-b" aria-label="Abas da Estratégia">
                        {ABAS.map(t => {
                            const Icone = t.icone
                            const ativa = aba === t.id
                            return (
                                <button key={t.id} type="button" onClick={() => { setAba(t.id); if (t.id !== 'planejamento') setObjetivoAberto(null) }}
                                    className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${ativa ? 'border-cyan-500 text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                                    aria-current={ativa ? 'page' : undefined}>
                                    <Icone className="size-4" />{t.rotulo}
                                </button>
                            )
                        })}
                    </nav>

                    {aba === 'constelacao' && <Constelacao onAbrirNucleo={abrirNucleo} onAbrirObjetivo={abrirObjetivo} />}
                    {aba === 'planejamento' && <Planejamento objetivoAbertoId={objetivoAberto} onAbrirObjetivo={setObjetivoAberto} />}
                    {aba === 'nucleo' && <MeuNucleo nucleoId={nucleoAtual} onMudarNucleo={setNucleoAberto} onAbrirObjetivo={abrirObjetivo} />}
                </div>
            </div>
        </div>
    )
}

export default function EstrategiaPage() {
    return (
        <EstrategiaProvider>
            <Conteudo />
        </EstrategiaProvider>
    )
}
