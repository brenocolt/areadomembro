"use client"

// Tela que o organizador projeta na reunião. Fica fora do layout do
// dashboard (sem menu lateral) para ocupar a tela toda. O QR code muda a
// cada 30s (ver src/lib/reunioes.ts); depois da tolerância de 10 min a tela
// troca o QR pelo código de atraso e mostra a lista para o responsável
// ajustar quem chegou. Só o responsável encerra a reunião.
import { use, useCallback, useEffect, useRef, useState } from "react"
import QRCode from "qrcode"
import { Clock, Loader2, Lock, Maximize, Minimize, UserCheck, Users } from "lucide-react"
import { toast } from "sonner"
import { ResumoReuniao, type ParticipanteResumo } from "@/components/reunioes/resumo-reuniao"
import { SituacaoBadge } from "@/components/reunioes/situacao-badge"

interface EstadoApresentacao {
    reuniao: { titulo: string, local: string | null, inicio: string, limite_chegada: string, carater_id: string | null }
    fase: 'agendada' | 'qr' | 'codigo' | 'encerrada' | 'cancelada'
    agora: number
    token: string | null
    tokenExpiraEm: number | null
    codigo: string | null
    totalParticipantes: number
    totalPresentes: number
    totalAtrasados: number
}

const INTERVALO_MS = 3000
const ABERTURA_ANTECIPADA_MS = 30 * 60_000

interface DetalheReuniao {
    reuniao: { fase: string, carater_id: string | null, pontos_atraso: number, pontos_falta: number, motivo_atraso: string | null, motivo_falta: string | null }
    participantes: (ParticipanteResumo & { cargo_atual: string | null, nucleo_atual: string | null })[]
}

function hora(iso: string) {
    return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

function contagem(ms: number) {
    const s = Math.max(0, Math.floor(ms / 1000))
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const seg = s % 60
    const mmss = `${String(m).padStart(2, '0')}:${String(seg).padStart(2, '0')}`
    return h > 0 ? `${h}:${mmss}` : mmss
}

export default function ApresentacaoReuniaoPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params)
    const [estado, setEstado] = useState<EstadoApresentacao | null>(null)
    const [erro, setErro] = useState<string | null>(null)
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
    const [telaCheia, setTelaCheia] = useState(false)
    // Diferença entre o relógio do servidor e o deste computador — a
    // contagem regressiva segue o servidor, que é quem decide o prazo.
    const [offset, setOffset] = useState(0)
    const [relogio, setRelogio] = useState(() => Date.now())
    const ultimoToken = useRef<string | null>(null)
    const [detalhe, setDetalhe] = useState<DetalheReuniao | null>(null)
    const [marcando, setMarcando] = useState<string | null>(null)
    const [encerrando, setEncerrando] = useState(false)

    const atualizar = useCallback(async () => {
        const res = await fetch(`/api/reunioes/${id}/apresentacao`, { cache: 'no-store' })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) {
            setErro(json.error || 'Erro ao carregar a reunião.')
            return
        }
        setErro(null)
        setOffset(json.agora - Date.now())
        setEstado(json)
        if (json.token && json.token !== ultimoToken.current) {
            ultimoToken.current = json.token
            const url = `${window.location.origin}/presenca?r=${id}&t=${encodeURIComponent(json.token)}`
            setQrDataUrl(await QRCode.toDataURL(url, { width: 640, margin: 1, errorCorrectionLevel: 'M' }))
        }
        if (!json.token) {
            ultimoToken.current = null
            setQrDataUrl(null)
        }
        // Lista de participantes: usada para ajustar quem chegou depois da
        // tolerância e para o resumo final.
        if (json.fase === 'codigo' || json.fase === 'encerrada') {
            const det = await fetch(`/api/reunioes/${id}`, { cache: 'no-store' })
            if (det.ok) setDetalhe(await det.json())
        }
    }, [id])

    const marcar = async (colaboradorId: string, situacao: 'presente' | 'atrasado') => {
        setMarcando(colaboradorId)
        const res = await fetch(`/api/reunioes/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ acao: 'marcar_presenca', colaborador_id: colaboradorId, situacao }),
        })
        const json = await res.json().catch(() => ({}))
        setMarcando(null)
        if (!res.ok) return toast.error(json.error || 'Erro ao atualizar.')
        atualizar()
    }

    const encerrar = async () => {
        const aguardando = detalhe?.participantes.filter(p => p.situacao === 'pendente').length
        const aviso = aguardando ? `${aguardando} pessoa(s) ainda não confirmaram e ficarão com FALTA. ` : ''
        if (!confirm(`Encerrar a reunião? ${aviso}Atrasos e faltas serão pontuados automaticamente agora.`)) return
        setEncerrando(true)
        const res = await fetch(`/api/reunioes/${id}/encerrar`, { method: 'POST' })
        const json = await res.json().catch(() => ({}))
        setEncerrando(false)
        if (!res.ok) return toast.error(json.error || 'Erro ao encerrar.')
        if (json.resultado?.falhas?.length) toast.warning(`${json.resultado.falhas.length} pontuação(ões) falharam — confira em Gestão de Pontos.`)
        else toast.success('Reunião encerrada e pontuação lançada.')
        atualizar()
    }

    useEffect(() => {
        atualizar()
        const poll = setInterval(atualizar, INTERVALO_MS)
        const tick = setInterval(() => setRelogio(Date.now()), 1000)
        return () => { clearInterval(poll); clearInterval(tick) }
    }, [atualizar])

    useEffect(() => {
        const onChange = () => setTelaCheia(!!document.fullscreenElement)
        document.addEventListener('fullscreenchange', onChange)
        return () => document.removeEventListener('fullscreenchange', onChange)
    }, [])

    const alternarTelaCheia = () => {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen().catch(() => {})
    }

    const agora = relogio + offset

    if (erro && !estado) {
        return <div className="min-h-screen flex items-center justify-center bg-[#0B1120] text-rose-300 p-6 text-center">{erro}</div>
    }
    if (!estado) {
        return <div className="min-h-screen flex items-center justify-center bg-[#0B1120]"><div className="h-10 w-10 rounded-full border-2 border-violet-400 border-t-transparent animate-spin" /></div>
    }

    const { reuniao, fase } = estado
    const confirmados = estado.totalPresentes + estado.totalAtrasados

    return (
        <div className="min-h-screen bg-[#0B1120] text-white flex flex-col">
            <header className="flex items-center justify-between gap-4 px-6 md:px-10 py-5">
                <div className="flex items-center gap-3 min-w-0">
                    <img src="/logo-produtiva.png" alt="" className="h-9 w-9 object-contain" />
                    <div className="min-w-0">
                        <h1 className="text-xl md:text-2xl font-display font-bold truncate">{reuniao.titulo}</h1>
                        <p className="text-sm text-slate-400 truncate">
                            Início {hora(reuniao.inicio)} · tolerância até {hora(reuniao.limite_chegada)}{reuniao.local ? ` · ${reuniao.local}` : ''}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                    <div className="flex items-center gap-2 text-slate-300">
                        <Users className="h-5 w-5" />
                        <span className="text-lg font-bold tabular-nums">{confirmados}/{estado.totalParticipantes}</span>
                    </div>
                    {(fase === 'qr' || fase === 'codigo') && (
                        <button onClick={encerrar} disabled={encerrando} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-60">
                            {encerrando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} Encerrar reunião
                        </button>
                    )}
                    <button onClick={alternarTelaCheia} title="Tela cheia" className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10">
                        {telaCheia ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
                    </button>
                </div>
            </header>

            <main className="flex-1 flex flex-col items-center justify-center px-6 pb-10 text-center">
                {fase === 'agendada' && (
                    <>
                        <p className="text-lg md:text-2xl text-slate-300">O QR code será liberado às <strong className="text-white">{hora(new Date(new Date(reuniao.inicio).getTime() - ABERTURA_ANTECIPADA_MS).toISOString())}</strong> (30 minutos antes do início)</p>
                        <p className="text-5xl md:text-7xl font-bold tabular-nums mt-4 text-violet-300">
                            {contagem(new Date(reuniao.inicio).getTime() - ABERTURA_ANTECIPADA_MS - agora)}
                        </p>
                    </>
                )}

                {fase === 'qr' && (
                    <>
                        <p className="text-lg md:text-2xl text-slate-300 mb-6">
                            Abra a <strong className="text-white">Área do Membro → Presença em Reuniões</strong> ou aponte a câmera do celular
                        </p>
                        <div className="bg-white p-4 md:p-6 rounded-3xl shadow-2xl shadow-violet-500/20">
                            {qrDataUrl
                                ? <img src={qrDataUrl} alt="QR code de presença" className="w-[min(70vw,60vh)] h-[min(70vw,60vh)]" />
                                : <div className="w-[min(70vw,60vh)] h-[min(70vw,60vh)]" />}
                        </div>
                        <p className="mt-6 text-slate-400">Tolerância de chegada até <strong className="text-white">{hora(reuniao.limite_chegada)}</strong></p>
                        <p className="text-5xl md:text-7xl font-bold tabular-nums mt-2 text-emerald-400">
                            {contagem(new Date(reuniao.limite_chegada).getTime() - agora)}
                        </p>
                        {estado.tokenExpiraEm && (
                            <p className="text-xs text-slate-500 mt-3">O QR code muda em {contagem(estado.tokenExpiraEm - agora)}</p>
                        )}
                    </>
                )}

                {fase === 'codigo' && (
                    <>
                        <p className="text-amber-400 font-bold uppercase tracking-widest text-sm md:text-base">Tolerância de 10 minutos encerrada</p>
                        <p className="text-lg md:text-2xl text-slate-300 mt-4">Chegou agora? Confirme em <strong className="text-white">Presença em Reuniões</strong> com o código (conta como atraso):</p>
                        <p className="font-mono font-bold tracking-[0.2em] text-[min(18vw,11rem)] leading-none mt-6 text-white">
                            {estado.codigo}
                        </p>

                        <div className="w-full max-w-3xl mt-10 text-left">
                            <p className="text-sm text-slate-400 mb-2">
                                Chegou na hora mas não deu tempo de ler o QR code? Marque <strong className="text-white">Presente</strong>. A reunião só termina quando você clicar em <strong className="text-white">Encerrar reunião</strong>.
                            </p>
                            <div className="rounded-2xl bg-white/5 divide-y divide-white/5 max-h-[40vh] overflow-y-auto">
                                {(detalhe?.participantes || [])
                                    .slice()
                                    .sort((a, b) => Number(a.situacao === 'presente') - Number(b.situacao === 'presente') || a.nome.localeCompare(b.nome, 'pt-BR'))
                                    .map(p => (
                                        <div key={p.colaborador_id} className="flex items-center gap-3 px-4 py-2.5">
                                            <span className="flex-1 min-w-0 truncate text-slate-100">{p.nome}</span>
                                            <SituacaoBadge situacao={p.situacao} />
                                            {p.situacao !== 'presente' && (
                                                <button disabled={marcando === p.colaborador_id} onClick={() => marcar(p.colaborador_id, 'presente')} className="flex items-center gap-1 text-xs font-bold text-emerald-300 hover:text-emerald-200 disabled:opacity-50">
                                                    {marcando === p.colaborador_id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5" />} Presente
                                                </button>
                                            )}
                                            {p.situacao !== 'atrasado' && detalhe?.reuniao.carater_id && (
                                                <button disabled={marcando === p.colaborador_id} onClick={() => marcar(p.colaborador_id, 'atrasado')} className="flex items-center gap-1 text-xs font-bold text-amber-300 hover:text-amber-200 disabled:opacity-50">
                                                    <Clock className="h-3.5 w-3.5" /> Atrasado
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                {!detalhe && <p className="px-4 py-6 text-center text-slate-500 text-sm">Carregando participantes...</p>}
                            </div>
                        </div>
                    </>
                )}

                {fase === 'encerrada' && (
                    <div className="w-full max-w-3xl text-left">
                        <p className="text-3xl md:text-5xl font-display font-bold text-center mb-6">Reunião encerrada</p>
                        {detalhe && detalhe.reuniao.carater_id ? (
                            <div className="rounded-3xl bg-white text-slate-900 p-5">
                                <ResumoReuniao
                                    participantes={detalhe.participantes}
                                    pontosAtraso={detalhe.reuniao.pontos_atraso}
                                    pontosFalta={detalhe.reuniao.pontos_falta}
                                    motivoAtraso={detalhe.reuniao.motivo_atraso}
                                    motivoFalta={detalhe.reuniao.motivo_falta}
                                />
                            </div>
                        ) : (
                            <p className="text-slate-400 text-center">{estado.totalPresentes} presentes · {estado.totalAtrasados} atrasados · {estado.totalParticipantes - confirmados} sem confirmação</p>
                        )}
                    </div>
                )}

                {fase === 'cancelada' && (
                    <p className="text-3xl md:text-5xl font-display font-bold text-rose-400">Reunião cancelada</p>
                )}

                {erro && <p className="text-rose-300 text-sm mt-6">{erro} — tentando de novo...</p>}
            </main>
        </div>
    )
}
