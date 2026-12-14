"use client"

import * as React from "react"
import { Info, Lock, MousePointerClick } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useEstrategia } from "@/lib/estrategia/store"
import {
    STATUS_COR, STATUS_LABEL, indicadoresDe, nucleosDoObjetivo, piorStatus, resumoAcoes, resumoMetas,
} from "@/lib/estrategia/utils"
import { Bloqueado, SeloDemo } from "./comuns"

const r2 = (n: number) => Math.round(n * 100) / 100
const W = 1000
const H = 600
const CX = W / 2
const CY = H / 2 + 5

// Estrelas de fundo determinísticas (sem Math.random, para não divergir entre servidor e navegador).
const ESTRELAS = (() => {
    let s = 42
    const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
    return Array.from({ length: 130 }, () => ({ x: r2(rnd() * W), y: r2(rnd() * H), r: r2(0.4 + rnd() * 1.1), o: r2(0.15 + rnd() * 0.55) }))
})()

function quebrar(texto: string, max = 22, linhas = 3): string[] {
    const palavras = texto.split(' ')
    const out: string[] = []
    let atual = ''
    for (const p of palavras) {
        if ((atual + ' ' + p).trim().length > max) { out.push(atual); atual = p } else atual = (atual + ' ' + p).trim()
    }
    if (atual) out.push(atual)
    if (out.length > linhas) {
        const corte = out.slice(0, linhas)
        corte[linhas - 1] = corte[linhas - 1].replace(/.{0,2}$/, '') + '…'
        return corte
    }
    return out
}

type Foco = { tipo: 'nucleo' | 'objetivo' | 'iniciativa'; id: string } | null

export function Constelacao({ onAbrirNucleo, onAbrirObjetivo }: {
    onAbrirNucleo: (id: string) => void
    onAbrirObjetivo: (id: string) => void
}) {
    const { dados, perfil, ehDiretoria, podeVerNucleo } = useEstrategia()
    const [foco, setFoco] = React.useState<Foco>(null)
    const [legenda, setLegenda] = React.useState(false)

    const pos = React.useMemo(() => {
        const obj = new Map<string, { x: number; y: number }>()
        const n = dados.objetivos.length
        dados.objetivos.forEach((o, i) => {
            const a = -Math.PI / 2 + (i / n) * Math.PI * 2
            obj.set(o.id, { x: r2(CX + Math.cos(a) * 170), y: r2(CY + Math.sin(a) * 100) })
        })
        const nuc = new Map<string, { x: number; y: number; a: number }>()
        const m = dados.nucleos.length
        dados.nucleos.forEach((c, i) => {
            const a = -Math.PI / 2 + ((i + 0.5) / m) * Math.PI * 2
            nuc.set(c.id, { x: r2(CX + Math.cos(a) * 405), y: r2(CY + Math.sin(a) * 232), a })
        })
        return { obj, nuc }
    }, [dados.objetivos, dados.nucleos])

    // Ligações núcleo → objetivo (uma por par, não por contribuição).
    const ligacoes = React.useMemo(() => {
        const pares = new Set<string>()
        dados.objetivos.forEach(o => nucleosDoObjetivo(dados, o.id).forEach(n => pares.add(`${n}|${o.id}`)))
        return [...pares].map(p => { const [nucleoId, objetivoId] = p.split('|'); return { nucleoId, objetivoId } })
    }, [dados])

    // Iniciativas conjuntas (2+ núcleos). Membro só enxerga as que seu núcleo integra.
    const iniciativas = React.useMemo(() => {
        return dados.iniciativas
            .map(i => ({ ini: i, nucleos: dados.contribuicoesIniciativa.filter(c => c.iniciativaId === i.id).map(c => c.nucleoId) }))
            .filter(x => x.nucleos.length >= 2)
            .filter(x => ehDiretoria || x.nucleos.includes(perfil.nucleoId))
    }, [dados, ehDiretoria, perfil.nucleoId])

    const ativoNucleo = (id: string) => !foco
        || (foco.tipo === 'nucleo' && foco.id === id)
        || (foco.tipo === 'objetivo' && ligacoes.some(l => l.objetivoId === foco.id && l.nucleoId === id))
        || (foco.tipo === 'iniciativa' && iniciativas.find(x => x.ini.id === foco.id)?.nucleos.includes(id))
    const ligacaoAtiva = (l: { nucleoId: string; objetivoId: string }) => foco
        ? (foco.tipo === 'nucleo' && foco.id === l.nucleoId) || (foco.tipo === 'objetivo' && foco.id === l.objetivoId)
        : false

    // ----- painel de detalhe (respeita as permissões) -----
    const detalhe = (() => {
        if (!foco) return null
        if (foco.tipo === 'nucleo') {
            const n = dados.nucleos.find(x => x.id === foco.id)
            if (!n) return null
            if (!podeVerNucleo(n.id)) {
                return { titulo: n.nome, corpo: <Bloqueado>Acesso restrito. Você só abre os detalhes do núcleo ao qual está vinculado.</Bloqueado> }
            }
            const ons = dados.objetivosNucleo.filter(o => o.nucleoId === n.id)
            const inds = ons.flatMap(o => indicadoresDe(dados, 'objetivo_nucleo', o.id))
            const m = resumoMetas(inds)
            const a = resumoAcoes(dados, ons.map(o => o.id))
            return {
                titulo: n.nome,
                corpo: (
                    <div className="space-y-2 text-sm">
                        <p className="text-slate-300">{n.descricao}</p>
                        <p className="text-slate-400">{ons.length} objetivos · {m.atingidas} de {m.total} metas atingidas · {a.concluidas} de {a.total} ações concluídas</p>
                        <p className="flex items-center gap-1.5 text-cyan-300"><MousePointerClick className="size-3.5" /> Clique para abrir o espaço do núcleo</p>
                    </div>
                ),
            }
        }
        if (foco.tipo === 'objetivo') {
            const o = dados.objetivos.find(x => x.id === foco.id)
            if (!o) return null
            const ns = nucleosDoObjetivo(dados, o.id).map(id => dados.nucleos.find(n => n.id === id)?.nome).filter(Boolean)
            return {
                titulo: o.nome,
                corpo: (
                    <div className="space-y-2 text-sm">
                        <p className="text-slate-400">{STATUS_LABEL[o.status]} · Núcleos envolvidos: {ns.join(', ')}</p>
                        <p className="flex items-center gap-1.5 text-cyan-300"><MousePointerClick className="size-3.5" /> Clique para abrir no Planejamento Estratégico</p>
                    </div>
                ),
            }
        }
        const x = iniciativas.find(i => i.ini.id === foco.id)
        if (!x) return null
        return {
            titulo: `Iniciativa conjunta: ${x.ini.nome}`,
            corpo: <p className="text-sm text-slate-400">{STATUS_LABEL[x.ini.status]} · Núcleos: {x.nucleos.map(id => dados.nucleos.find(n => n.id === id)?.nome).join(', ')}</p>,
        }
    })()

    return (
        <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#050b18]">
                <style>{`
                    @keyframes const-pulso { 0%,100% { opacity:.55 } 50% { opacity:1 } }
                    .const-halo { animation: const-pulso 4.5s ease-in-out infinite; }
                    @media (prefers-reduced-motion: reduce) { .const-halo { animation: none } }
                `}</style>
                <div className="overflow-x-auto">
                    <svg viewBox={`0 0 ${W} ${H}`} className="block min-w-[760px] w-full" role="img" aria-label="Mapa da constelação estratégica">
                        <defs>
                            <radialGradient id="const-fundo" cx="50%" cy="48%" r="70%">
                                <stop offset="0%" stopColor="#0b2545" stopOpacity="0.85" />
                                <stop offset="55%" stopColor="#06122a" stopOpacity="0.6" />
                                <stop offset="100%" stopColor="#050b18" stopOpacity="0" />
                            </radialGradient>
                            <radialGradient id="const-brilho">
                                <stop offset="0%" stopColor="#00D1FF" stopOpacity="0.55" />
                                <stop offset="100%" stopColor="#00D1FF" stopOpacity="0" />
                            </radialGradient>
                        </defs>
                        <rect width={W} height={H} fill="url(#const-fundo)" />
                        {ESTRELAS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#cfe8ff" opacity={s.o} />)}

                        {/* ligações núcleo -> objetivo */}
                        {ligacoes.map(l => {
                            const a = pos.nuc.get(l.nucleoId)!, b = pos.obj.get(l.objetivoId)!
                            const minha = !ehDiretoria && l.nucleoId === perfil.nucleoId
                            const destaque = ligacaoAtiva(l)
                            return (
                                <line key={`${l.nucleoId}-${l.objetivoId}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                                    stroke={destaque || minha ? '#00D1FF' : '#7aa7d6'}
                                    strokeOpacity={destaque ? 0.85 : minha ? 0.55 : foco ? 0.05 : 0.16}
                                    strokeWidth={destaque ? 1.4 : 0.8} />
                            )
                        })}

                        {/* iniciativas conjuntas: losango perto do objetivo + linhas tracejadas */}
                        {iniciativas.map(x => {
                            const o = x.ini.objetivoId ? pos.obj.get(x.ini.objetivoId) : { x: CX, y: CY }
                            if (!o) return null
                            const dx = o.x - CX, dy = o.y - CY
                            const norm = Math.hypot(dx, dy) || 1
                            const px = o.x + (dx >= 0 ? 52 : -52), py = o.y + (dy / norm) * 6
                            const ativo = foco?.tipo === 'iniciativa' && foco.id === x.ini.id
                            return (
                                <g key={x.ini.id} onMouseEnter={() => setFoco({ tipo: 'iniciativa', id: x.ini.id })} onMouseLeave={() => setFoco(null)} className="cursor-default">
                                    {x.nucleos.map(nid => {
                                        const n = pos.nuc.get(nid)
                                        if (!n) return null
                                        return <line key={nid} x1={px} y1={py} x2={n.x} y2={n.y} stroke="#c4b5fd" strokeDasharray="3 4" strokeOpacity={ativo ? 0.85 : foco ? 0.07 : 0.28} strokeWidth="0.9" />
                                    })}
                                    <rect x={px - 6} y={py - 6} width="12" height="12" transform={`rotate(45 ${px} ${py})`} fill="#1e1b4b" stroke="#c4b5fd" strokeWidth="1.2" />
                                    <rect x={px - 14} y={py - 14} width="28" height="28" fill="transparent" />
                                    {ativo && <text x={px} y={py - 14} textAnchor="middle" fontSize="10" fill="#ddd6fe" style={{ paintOrder: 'stroke', stroke: '#050b18', strokeWidth: 3 }}>{x.ini.nome}</text>}
                                </g>
                            )
                        })}

                        {/* núcleos */}
                        {dados.nucleos.map(n => {
                            const p = pos.nuc.get(n.id)!
                            const livre = podeVerNucleo(n.id)
                            const ons = dados.objetivosNucleo.filter(o => o.nucleoId === n.id)
                            const st = piorStatus(ons.map(o => o.status))
                            const ativo = ativoNucleo(n.id)
                            const sat = livre ? ons : []
                            const baixo = p.y > CY
                            const label = baixo ? p.y - 26 : p.y + 30
                            const sentido = r2(Math.atan2(p.y - CY, p.x - CX) * 1000) / 1000
                            return (
                                <g key={n.id}
                                    opacity={ativo ? 1 : 0.22}
                                    className={livre ? "cursor-pointer" : "cursor-not-allowed"}
                                    onMouseEnter={() => setFoco({ tipo: 'nucleo', id: n.id })} onMouseLeave={() => setFoco(null)}
                                    onClick={() => { if (livre) onAbrirNucleo(n.id) }}
                                    role="button" aria-label={livre ? `Abrir núcleo ${n.nome}` : `${n.nome} (acesso restrito)`}>
                                    {sat.map((o, i) => {
                                        const span = Math.min(Math.PI * 1.1, 0.5 * sat.length)
                                        const ang = sentido + (sat.length === 1 ? 0 : (i / (sat.length - 1) - 0.5) * span)
                                        const sx = r2(p.x + Math.cos(ang) * 27), sy = r2(p.y + Math.sin(ang) * 27)
                                        return (
                                            <g key={o.id}>
                                                <line x1={p.x} y1={p.y} x2={sx} y2={sy} stroke="#7aa7d6" strokeOpacity="0.3" strokeWidth="0.7" />
                                                {o.origem === 'bottom-up'
                                                    ? <circle cx={sx} cy={sy} r="4" fill="#050b18" stroke="#c4b5fd" strokeWidth="1.5" />
                                                    : <circle cx={sx} cy={sy} r="3.2" fill={STATUS_COR[o.status]} />}
                                            </g>
                                        )
                                    })}
                                    <circle cx={p.x} cy={p.y} r="22" fill="transparent" />
                                    {livre
                                        ? <>
                                            <circle cx={p.x} cy={p.y} r="9" fill="#e2efff" />
                                            <circle cx={p.x} cy={p.y} r="12.5" fill="none" stroke={STATUS_COR[st]} strokeOpacity="0.9" strokeWidth="1.3" />
                                        </>
                                        : <>
                                            <circle cx={p.x} cy={p.y} r="7" fill="#334155" />
                                            <path d={`M ${p.x - 2.5} ${p.y - 0.5} v -1.8 a 2.5 2.5 0 0 1 5 0 v 1.8 M ${p.x - 3.5} ${p.y - 0.5} h 7 v 4.5 h -7 z`} fill="none" stroke="#94a3b8" strokeWidth="0.9" transform={`translate(0 -1)`} />
                                        </>}
                                    <text x={p.x} y={label} textAnchor="middle" fontSize="11" fontWeight="600" fill={livre ? '#e2efff' : '#94a3b8'}
                                        style={{ paintOrder: 'stroke', stroke: '#050b18', strokeWidth: 3, letterSpacing: '.02em' }}>{n.nome}</text>
                                </g>
                            )
                        })}

                        {/* objetivos institucionais (centro do mapa) */}
                        {dados.objetivos.map(o => {
                            const p = pos.obj.get(o.id)!
                            const cor = STATUS_COR[o.status]
                            const ativo = !foco
                                || (foco.tipo === 'objetivo' && foco.id === o.id)
                                || (foco.tipo === 'nucleo' && ligacoes.some(l => l.nucleoId === foco.id && l.objetivoId === o.id))
                                || (foco.tipo === 'iniciativa' && iniciativas.find(x => x.ini.id === foco.id)?.ini.objetivoId === o.id)
                            const linhas = quebrar(o.nome, 24, 3)
                            const acima = p.y < CY - 10
                            const y0 = acima ? p.y - 22 - (linhas.length - 1) * 11 : p.y + 27
                            return (
                                <g key={o.id} opacity={ativo ? 1 : 0.25} className="cursor-pointer"
                                    onMouseEnter={() => setFoco({ tipo: 'objetivo', id: o.id })} onMouseLeave={() => setFoco(null)}
                                    onClick={() => onAbrirObjetivo(o.id)} role="button" aria-label={`Abrir objetivo ${o.nome}`}>
                                    <circle className="const-halo" cx={p.x} cy={p.y} r="22" fill="url(#const-brilho)" />
                                    <circle cx={p.x} cy={p.y} r="8" fill="#ffffff" />
                                    <circle cx={p.x} cy={p.y} r="12" fill="none" stroke={cor} strokeWidth="1.6" />
                                    <text textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#e8f3ff" style={{ paintOrder: 'stroke', stroke: '#050b18', strokeWidth: 3 }}>
                                        {linhas.map((t, i) => <tspan key={i} x={p.x} y={y0 + i * 12}>{t}</tspan>)}
                                    </text>
                                </g>
                            )
                        })}
                    </svg>
                </div>

                <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
                    <SeloDemo />
                </div>
                <div className="absolute bottom-3 left-3">
                    <Button type="button" size="sm" variant="ghost" className="h-7 gap-1.5 bg-slate-900/70 text-xs text-slate-300 hover:bg-slate-800 hover:text-white" onClick={() => setLegenda(v => !v)}>
                        <Info className="size-3.5" /> Legenda
                    </Button>
                    {legenda && (
                        <div className="mt-2 w-64 space-y-1.5 rounded-xl border border-slate-700 bg-slate-950/95 p-3 text-xs text-slate-300 shadow-xl">
                            <p><span className="mr-2 inline-block size-2.5 rounded-full bg-white align-middle" />Objetivo institucional (centro)</p>
                            <p><span className="mr-2 inline-block size-2.5 rounded-full border border-cyan-300 bg-slate-200 align-middle" />Núcleo (o anel mostra o andamento)</p>
                            <p><span className="mr-2 inline-block size-2 rounded-full bg-cyan-300 align-middle" />Objetivo do núcleo (top-down)</p>
                            <p><span className="mr-2 inline-block size-2.5 rounded-full border-2 border-violet-300 align-middle" />Objetivo proposto pelo núcleo (bottom-up)</p>
                            <p><span className="mr-2 inline-block size-2 rotate-45 border border-violet-300 bg-indigo-950 align-middle" />Iniciativa conjunta</p>
                            <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-slate-800 pt-2">
                                {(Object.keys(STATUS_LABEL) as Array<keyof typeof STATUS_LABEL>).map(s => (
                                    <span key={s}><span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ background: STATUS_COR[s] }} />{STATUS_LABEL[s]}</span>
                                ))}
                            </div>
                            <p className="flex items-center gap-1.5 border-t border-slate-800 pt-2"><Lock className="size-3" />Núcleo com cadeado: acesso restrito</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="min-h-[64px] rounded-xl border bg-card/60 p-4">
                {detalhe ? (
                    <>
                        <p className="mb-1 font-display text-sm font-semibold">{detalhe.titulo}</p>
                        {detalhe.corpo}
                    </>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        Passe o mouse sobre um objetivo ou núcleo para ver as conexões.
                        {ehDiretoria ? ' Clique em um núcleo para abrir o espaço dele.' : ' Você só consegue abrir o seu próprio núcleo.'}
                    </p>
                )}
            </div>
        </div>
    )
}
