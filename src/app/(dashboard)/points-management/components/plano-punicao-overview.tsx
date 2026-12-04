"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { CARGO_FANTASMA } from "@/lib/cargos"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, Users, Flag } from "lucide-react"

interface Linha {
    id: string
    nome: string
    cargo_atual: string | null
    nucleo_atual: string | null
    pontos: number
    flags: { azul: number, amarela: number, vermelha: number }
    emPlano: boolean
}

const FLAG_COR: Record<'azul' | 'amarela' | 'vermelha', string> = {
    azul: 'bg-blue-500',
    amarela: 'bg-yellow-500',
    vermelha: 'bg-red-500',
}

// Quadro geral do Plano de Punição: todo membro ativo, com os pontos
// negativos atuais e as flags que tem. Quem está no plano aparece marcado.
export function PlanoPunicaoOverview() {
    const [linhas, setLinhas] = useState<Linha[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")
    const [soComAlgo, setSoComAlgo] = useState(true)

    const carregar = async () => {
        setLoading(true)
        const [colabRes, flagsRes, planoRes] = await Promise.all([
            supabase
                .from('colaboradores')
                .select('id, nome, cargo_atual, nucleo_atual, pontos_negativos')
                .eq('status', 'Ativo')
                .neq('cargo_atual', CARGO_FANTASMA)
                .order('nome'),
            fetch('/api/flags').then(r => r.json()).catch(() => []),
            supabase.from('plano_punicao').select('colaborador_id').eq('ativo', true),
        ])

        const flagsPorColab = new Map<string, Linha['flags']>()
        if (Array.isArray(flagsRes)) {
            for (const f of flagsRes as any[]) {
                const atual = flagsPorColab.get(f.colaborador_id) || { azul: 0, amarela: 0, vermelha: 0 }
                if (f.cor === 'azul' || f.cor === 'amarela' || f.cor === 'vermelha') atual[f.cor as keyof Linha['flags']]++
                flagsPorColab.set(f.colaborador_id, atual)
            }
        }
        const emPlano = new Set((planoRes.data || []).map((p: any) => p.colaborador_id))

        const lista: Linha[] = (colabRes.data || []).map((c: any) => ({
            id: c.id,
            nome: c.nome,
            cargo_atual: c.cargo_atual,
            nucleo_atual: c.nucleo_atual,
            pontos: c.pontos_negativos || 0,
            flags: flagsPorColab.get(c.id) || { azul: 0, amarela: 0, vermelha: 0 },
            emPlano: emPlano.has(c.id),
        }))
        // Mais pontos primeiro; empate, mais flags primeiro.
        lista.sort((a, b) => {
            if (b.pontos !== a.pontos) return b.pontos - a.pontos
            const fa = a.flags.azul + a.flags.amarela + a.flags.vermelha
            const fb = b.flags.azul + b.flags.amarela + b.flags.vermelha
            if (fb !== fa) return fb - fa
            return a.nome.localeCompare(b.nome)
        })
        setLinhas(lista)
        setLoading(false)
    }

    useEffect(() => {
        carregar()
        window.addEventListener('refreshPointsData', carregar)
        return () => window.removeEventListener('refreshPointsData', carregar)
    }, [])

    const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

    const filtradas = linhas.filter(l => {
        const totalFlags = l.flags.azul + l.flags.amarela + l.flags.vermelha
        if (soComAlgo && l.pontos === 0 && totalFlags === 0 && !l.emPlano) return false
        if (search.trim() && !normalize(l.nome).includes(normalize(search))) return false
        return true
    })

    return (
        <Card className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-none rounded-3xl shadow-sm">
            <CardHeader className="border-b border-slate-100 dark:border-white/5 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="bg-rose-50 dark:bg-rose-500/10 p-2 rounded-xl border border-rose-100 dark:border-rose-500/20">
                            <Users className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                        </div>
                        <div>
                            <CardTitle className="text-base font-bold text-slate-900 dark:text-white">Pontos e Flags por Membro</CardTitle>
                            <p className="text-xs text-slate-500">Pontos negativos atuais e flags de cada membro ativo.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="relative w-56">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <Input
                                placeholder="Buscar membro..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-8 h-9 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                            />
                        </div>
                        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-0.5">
                            <button onClick={() => setSoComAlgo(true)}
                                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg uppercase tracking-wider ${soComAlgo ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-sm' : 'text-slate-500'}`}>
                                Com pontos/flags
                            </button>
                            <button onClick={() => setSoComAlgo(false)}
                                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg uppercase tracking-wider ${!soComAlgo ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-sm' : 'text-slate-500'}`}>
                                Todos
                            </button>
                        </div>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pt-4">
                {loading ? (
                    <p className="text-sm text-slate-400 italic text-center py-8">Carregando...</p>
                ) : filtradas.length === 0 ? (
                    <p className="text-sm text-slate-400 italic text-center py-8">Nenhum membro encontrado.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-white/5">
                                    <th className="text-left font-bold py-2 px-2">Nome</th>
                                    <th className="text-left font-bold py-2 px-2 hidden md:table-cell">Núcleo / Cargo</th>
                                    <th className="text-center font-bold py-2 px-2">Pontos atuais</th>
                                    <th className="text-left font-bold py-2 px-2">Flags</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtradas.map(l => {
                                    const totalFlags = l.flags.azul + l.flags.amarela + l.flags.vermelha
                                    return (
                                        <tr key={l.id} className="border-b border-slate-50 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5">
                                            <td className="py-2.5 px-2">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-bold text-slate-900 dark:text-white">{l.nome}</span>
                                                    {l.emPlano && (
                                                        <Badge className="bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 border-none text-[9px] font-bold uppercase tracking-wider">
                                                            Em plano
                                                        </Badge>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-2 text-xs text-slate-500 hidden md:table-cell">
                                                {l.nucleo_atual || '—'} · {l.cargo_atual || '—'}
                                            </td>
                                            <td className="py-2.5 px-2 text-center">
                                                <span className={`inline-block min-w-[2.5rem] rounded-lg px-2 py-0.5 font-black ${l.pontos > 0 ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400' : 'text-slate-400'}`}>
                                                    {l.pontos}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-2">
                                                {totalFlags === 0 ? (
                                                    <span className="text-xs text-slate-400">—</span>
                                                ) : (
                                                    <div className="flex items-center gap-3">
                                                        {(['vermelha', 'amarela', 'azul'] as const).map(cor => l.flags[cor] > 0 && (
                                                            <span key={cor} className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300" title={`Flag ${cor}`}>
                                                                <Flag className={`h-3.5 w-3.5 text-white rounded-sm p-0.5 ${FLAG_COR[cor]}`} />
                                                                {l.flags[cor]}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
