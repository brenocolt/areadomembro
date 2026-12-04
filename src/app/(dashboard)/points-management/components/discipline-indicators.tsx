"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { CARGO_FANTASMA } from "@/lib/cargos"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Flag, AlertTriangle } from "lucide-react"

type Cor = 'vermelha' | 'amarela' | 'azul'

interface ComFlag {
    id: string
    nome: string
    cargo: string
    flags: Record<Cor, number>
}

interface EmPlano {
    id: string
    nome: string
    cargo: string
    motivo: string
    dataFim: string | null
}

const FLAG_COR: Record<Cor, string> = {
    vermelha: 'bg-red-500',
    amarela: 'bg-yellow-500',
    azul: 'bg-blue-500',
}

// Indicadores da Visão Geral: quem tem flag e quem está em plano de punição.
export function DisciplineIndicators() {
    const [comFlag, setComFlag] = useState<ComFlag[]>([])
    const [emPlano, setEmPlano] = useState<EmPlano[]>([])
    const [loading, setLoading] = useState(true)

    const carregar = async () => {
        const [colabRes, flagsRes, planoRes] = await Promise.all([
            supabase
                .from('colaboradores')
                .select('id, nome, cargo_atual')
                .eq('status', 'Ativo')
                .neq('cargo_atual', CARGO_FANTASMA),
            fetch('/api/flags').then(r => r.json()).catch(() => []),
            supabase
                .from('plano_punicao')
                .select('colaborador_id, motivo, data_fim')
                .eq('ativo', true),
        ])

        const colabs = new Map<string, { nome: string, cargo: string }>()
        for (const c of (colabRes.data || []) as any[]) colabs.set(c.id, { nome: c.nome, cargo: c.cargo_atual || '' })

        const porColab = new Map<string, Record<Cor, number>>()
        if (Array.isArray(flagsRes)) {
            for (const f of flagsRes as any[]) {
                if (!colabs.has(f.colaborador_id)) continue
                const atual = porColab.get(f.colaborador_id) || { vermelha: 0, amarela: 0, azul: 0 }
                if (f.cor in atual) atual[f.cor as Cor]++
                porColab.set(f.colaborador_id, atual)
            }
        }
        const total = (f: Record<Cor, number>) => f.vermelha + f.amarela + f.azul
        setComFlag(Array.from(porColab.entries())
            .map(([id, flags]) => ({ id, flags, ...colabs.get(id)! }))
            .sort((a, b) => b.flags.vermelha - a.flags.vermelha || total(b.flags) - total(a.flags) || a.nome.localeCompare(b.nome)))

        setEmPlano(((planoRes.data || []) as any[])
            .filter(p => colabs.has(p.colaborador_id))
            .map(p => ({ id: p.colaborador_id, motivo: p.motivo, dataFim: p.data_fim, ...colabs.get(p.colaborador_id)! }))
            .sort((a, b) => a.nome.localeCompare(b.nome)))

        setLoading(false)
    }

    useEffect(() => {
        carregar()
        window.addEventListener('refreshPointsData', carregar)
        return () => window.removeEventListener('refreshPointsData', carregar)
    }, [])

    const cardClass = "bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-none text-slate-900 dark:text-white rounded-3xl shadow-lg flex flex-col"

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className={cardClass}>
                <CardHeader className="pb-4 border-b border-slate-100 dark:border-white/5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="bg-amber-50 dark:bg-amber-500/10 p-2 rounded-xl border border-amber-100 dark:border-amber-500/20">
                                <Flag className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                            </div>
                            <CardTitle className="text-base font-bold text-slate-900 dark:text-white">Membros com Flag</CardTitle>
                        </div>
                        <span className="text-3xl font-display font-black text-slate-900 dark:text-white">{loading ? '—' : comFlag.length}</span>
                    </div>
                </CardHeader>
                <CardContent className="pt-4 px-0 pb-0 flex-1">
                    {loading ? (
                        <p className="text-sm text-slate-400 italic text-center py-6">Carregando...</p>
                    ) : comFlag.length === 0 ? (
                        <p className="text-sm text-slate-400 italic text-center py-6">Ninguém com flag</p>
                    ) : (
                        <div className="space-y-1 overflow-y-auto px-6 pb-6 max-h-[280px] custom-scrollbar">
                            {comFlag.map(c => (
                                <div key={c.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5">
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{c.nome}</p>
                                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{c.cargo}</p>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                        {(['vermelha', 'amarela', 'azul'] as const).map(cor => c.flags[cor] > 0 && (
                                            <span key={cor} className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300" title={`Flag ${cor}`}>
                                                <Flag className={`h-3.5 w-3.5 text-white rounded-sm p-0.5 ${FLAG_COR[cor]}`} />
                                                {c.flags[cor]}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card className={cardClass}>
                <CardHeader className="pb-4 border-b border-slate-100 dark:border-white/5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="bg-rose-50 dark:bg-rose-500/10 p-2 rounded-xl border border-rose-100 dark:border-rose-500/20">
                                <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                            </div>
                            <CardTitle className="text-base font-bold text-slate-900 dark:text-white">Em Plano de Punição</CardTitle>
                        </div>
                        <span className="text-3xl font-display font-black text-slate-900 dark:text-white">{loading ? '—' : emPlano.length}</span>
                    </div>
                </CardHeader>
                <CardContent className="pt-4 px-0 pb-0 flex-1">
                    {loading ? (
                        <p className="text-sm text-slate-400 italic text-center py-6">Carregando...</p>
                    ) : emPlano.length === 0 ? (
                        <p className="text-sm text-slate-400 italic text-center py-6">Ninguém em plano de punição</p>
                    ) : (
                        <div className="space-y-1 overflow-y-auto px-6 pb-6 max-h-[280px] custom-scrollbar">
                            {emPlano.map(p => (
                                <div key={p.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5">
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{p.nome}</p>
                                        <p className="text-xs text-rose-600 dark:text-rose-400 truncate">{p.motivo}</p>
                                    </div>
                                    <span className="shrink-0 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                        {p.dataFim ? `Até ${new Date(p.dataFim + 'T12:00:00').toLocaleDateString('pt-BR')}` : 'Sem data de fim'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
