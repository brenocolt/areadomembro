"use client"
import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CalendarPlus, Loader2, Search } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { CARGO_FANTASMA } from "@/lib/cargos"
import { useColaborador } from "@/hooks/use-supabase"
import { toast } from "sonner"

interface Membro {
    id: string
    nome: string
    nucleo_atual: string | null
    cargo_atual: string | null
}

function hoje(): string {
    return new Date().toLocaleDateString('en-CA')
}

// data + hora digitadas no fuso do navegador → instante ISO.
function paraIso(data: string, hora: string): string {
    return new Date(`${data}T${hora}`).toISOString()
}

interface Carater {
    id: string
    nome: string
    motivo_atraso_id: string | null
    motivo_falta_id: string | null
}

interface Motivo {
    id: string
    titulo: string
    pontos: number
}

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

export function CreateReuniaoDialog({ open, onOpenChange, onCreated }: {
    open: boolean
    onOpenChange: (open: boolean) => void
    onCreated: () => void
}) {
    const [titulo, setTitulo] = useState("")
    const [local, setLocal] = useState("")
    const [descricao, setDescricao] = useState("")
    const { colaboradorId: meuId } = useColaborador()
    const [data, setData] = useState(hoje())
    const [inicio, setInicio] = useState("19:00")
    const [caracteres, setCaracteres] = useState<Carater[]>([])
    const [motivos, setMotivos] = useState<Motivo[]>([])
    const [caraterId, setCaraterId] = useState("")
    const [membros, setMembros] = useState<Membro[]>([])
    const [selecionados, setSelecionados] = useState<Set<string>>(new Set())
    const [responsaveis, setResponsaveis] = useState<Set<string>>(new Set())
    const [busca, setBusca] = useState("")
    const [buscaResp, setBuscaResp] = useState("")
    const [salvando, setSalvando] = useState(false)

    useEffect(() => {
        if (!open) return
        setTitulo(""); setLocal(""); setDescricao(""); setBusca(""); setBuscaResp("")
        setData(hoje()); setInicio("19:00"); setCaraterId("")
        fetch('/api/reunioes/caracteres', { cache: 'no-store' })
            .then(r => r.json())
            .then(j => { setCaracteres(j.caracteres || []); setMotivos(j.motivos || []) })
            .catch(() => {})
        supabase
            .from('colaboradores')
            .select('id, nome, nucleo_atual, cargo_atual, users!inner(id)')
            .eq('status', 'Ativo')
            .neq('cargo_atual', CARGO_FANTASMA)
            .order('nome')
            .then(({ data }) => {
                const lista = (data || []) as unknown as Membro[]
                setMembros(lista)
                // Por padrão todo mundo é esperado; o organizador desmarca quem não é.
                setSelecionados(new Set(lista.map(m => m.id)))
            })
    }, [open])

    // O criador já vem como responsável; dá para trocar/adicionar.
    useEffect(() => {
        if (open && meuId) setResponsaveis(new Set([meuId]))
    }, [open, meuId])

    const carater = caracteres.find(c => c.id === caraterId)
    const motivoDe = (id: string | null | undefined) => motivos.find(m => m.id === id)
    const resumoPontos = (id: string | null | undefined, vazio: string) => {
        const m = motivoDe(id)
        return m ? `${m.pontos} ponto${m.pontos > 1 ? 's' : ''} (${m.titulo})` : vazio
    }

    const responsaveisFiltrados = useMemo(
        () => membros.filter(m => !buscaResp || normalize(m.nome).includes(normalize(buscaResp))),
        [membros, buscaResp],
    )

    const porNucleo = useMemo(() => {
        const grupos = new Map<string, Membro[]>()
        for (const m of membros) {
            if (busca && !normalize(m.nome).includes(normalize(busca))) continue
            const nucleo = m.nucleo_atual?.trim() || 'Sem núcleo'
            grupos.set(nucleo, [...(grupos.get(nucleo) || []), m])
        }
        return [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
    }, [membros, busca])

    const alternar = (ids: string[], marcar: boolean) => {
        setSelecionados(prev => {
            const novo = new Set(prev)
            for (const id of ids) {
                if (marcar) novo.add(id)
                else novo.delete(id)
            }
            return novo
        })
    }

    const salvar = async () => {
        if (!titulo.trim()) return toast.error('Informe o título da reunião.')
        if (!data || !inicio) return toast.error('Preencha a data e o horário de início.')
        if (!caraterId) return toast.error('Escolha o caráter da reunião (RN, RG, evento...).')
        if (responsaveis.size === 0) return toast.error('Escolha ao menos um responsável pela reunião.')
        if (selecionados.size === 0) return toast.error('Selecione ao menos um participante.')

        setSalvando(true)
        const res = await fetch('/api/reunioes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                titulo, local, descricao,
                inicio: paraIso(data, inicio),
                carater_id: caraterId,
                responsaveis: [...responsaveis],
                participantes: [...selecionados],
            }),
        })
        const json = await res.json().catch(() => ({}))
        setSalvando(false)
        if (!res.ok) return toast.error(json.error || 'Erro ao criar reunião.')
        toast.success('Reunião agendada. O QR code libera 30 minutos antes do início.')
        onOpenChange(false)
        onCreated()
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <DialogHeader>
                    <DialogTitle className="text-slate-900 dark:text-white font-display text-xl flex items-center gap-2">
                        <CalendarPlus className="h-5 w-5 text-primary" /> Nova reunião
                    </DialogTitle>
                    <DialogDescription>
                        O QR code libera 30 minutos antes do início. Quem chega até 10 minutos depois do início confirma pelo QR code; depois disso só com o código (atraso). Quem encerra a reunião é o responsável — e aí atrasos e faltas são pontuados automaticamente.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label>Título</Label>
                            <Input value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Ex.: Reunião Geral" maxLength={120} />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label>Local <span className="text-slate-400 font-normal text-xs">(opcional)</span></Label>
                            <Input value={local} onChange={e => setLocal(e.target.value)} placeholder="Ex.: Sala 3 — Bloco B" />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Data</Label>
                            <Input type="date" value={data} onChange={e => setData(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Início</Label>
                            <Input type="time" value={inicio} onChange={e => setInicio(e.target.value)} />
                            <p className="text-[11px] text-slate-500">Tolerância de 10 min para chegar.</p>
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label>Caráter da reunião</Label>
                            <Select value={caraterId} onValueChange={setCaraterId}>
                                <SelectTrigger><SelectValue placeholder="Escolha: RN, RG, evento..." /></SelectTrigger>
                                <SelectContent>
                                    {caracteres.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            {carater && (
                                <p className="text-[11px] text-slate-500">
                                    Atraso: {resumoPontos(carater.motivo_atraso_id, 'não pontua')} · Falta: {resumoPontos(carater.motivo_falta_id, 'não pontua')}
                                </p>
                            )}
                            {caracteres.length === 0 && <p className="text-[11px] text-amber-600">Nenhum caráter cadastrado — use "Caracteres" na tela de Gestão de Reuniões.</p>}
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label>Descrição <span className="text-slate-400 font-normal text-xs">(opcional)</span></Label>
                            <Textarea value={descricao} onChange={e => setDescricao(e.target.value)} rows={2} />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Responsáveis pelo QR code ({responsaveis.size})</Label>
                        <p className="text-[11px] text-slate-500 -mt-1">Só eles (e a gestão) abrem o QR code, ajustam quem chegou e encerram a reunião.</p>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <Input value={buscaResp} onChange={e => setBuscaResp(e.target.value)} placeholder="Buscar responsável..." className="pl-8 h-9 text-xs" />
                        </div>
                        <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {responsaveisFiltrados.map(m => (
                                <label key={m.id} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                                    <Checkbox
                                        checked={responsaveis.has(m.id)}
                                        onCheckedChange={v => setResponsaveis(prev => {
                                            const novo = new Set(prev)
                                            if (v) novo.add(m.id)
                                            else novo.delete(m.id)
                                            return novo
                                        })}
                                    />
                                    <span className="truncate">{m.nome}</span>
                                </label>
                            ))}
                            {responsaveisFiltrados.length === 0 && <p className="text-xs text-slate-400 italic col-span-full text-center py-2">Nenhum membro encontrado.</p>}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <Label>Participantes ({selecionados.size}/{membros.length})</Label>
                            <div className="flex gap-1">
                                <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={() => alternar(membros.map(m => m.id), true)}>Todos</Button>
                                <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSelecionados(new Set())}>Nenhum</Button>
                            </div>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <Input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar membro..." className="pl-8 h-9 text-xs" />
                        </div>
                        <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                            {porNucleo.map(([nucleo, lista]) => {
                                const todosMarcados = lista.every(m => selecionados.has(m.id))
                                return (
                                    <div key={nucleo} className="p-3 space-y-2">
                                        <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 cursor-pointer">
                                            <Checkbox checked={todosMarcados} onCheckedChange={v => alternar(lista.map(m => m.id), !!v)} />
                                            {nucleo}
                                        </label>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-6">
                                            {lista.map(m => (
                                                <label key={m.id} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                                                    <Checkbox checked={selecionados.has(m.id)} onCheckedChange={v => alternar([m.id], !!v)} />
                                                    <span className="truncate">{m.nome}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )
                            })}
                            {porNucleo.length === 0 && <p className="text-xs text-slate-400 italic text-center py-6">Nenhum membro encontrado.</p>}
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
                    <Button onClick={salvar} disabled={salvando}>
                        {salvando && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Agendar reunião
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
