"use client"
import { useCallback, useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Plus, Settings2, Trash2 } from "lucide-react"
import { toast } from "sonner"

interface Carater {
    id: string
    nome: string
    motivo_atraso_id: string | null
    motivo_falta_id: string | null
}

interface Motivo {
    id: string
    grupo: string
    titulo: string
    pontos: number
}

const NENHUM = "nenhum"

// Define, para cada caráter de reunião (RN, RG, Evento MEJ...), qual motivo
// do catálogo de pontuação vale para atraso e para falta. Os pontos vêm do
// próprio motivo — para mudar a quantidade, edite o motivo em Gestão de
// Pontos. Mudanças só valem para reuniões criadas depois.
export function CaracteresDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
    const [caracteres, setCaracteres] = useState<Carater[]>([])
    const [motivos, setMotivos] = useState<Motivo[]>([])
    const [loading, setLoading] = useState(false)
    const [novoNome, setNovoNome] = useState("")
    const [salvando, setSalvando] = useState(false)

    const carregar = useCallback(async () => {
        setLoading(true)
        const res = await fetch('/api/reunioes/caracteres', { cache: 'no-store' })
        const json = await res.json().catch(() => ({}))
        setLoading(false)
        if (!res.ok) return toast.error(json.error || 'Erro ao carregar caracteres.')
        setCaracteres(json.caracteres)
        setMotivos(json.motivos)
    }, [])

    useEffect(() => { if (open) carregar() }, [open, carregar])

    const atualizar = async (c: Carater, campo: 'motivo_atraso_id' | 'motivo_falta_id', valor: string) => {
        const novo = { ...c, [campo]: valor === NENHUM ? null : valor }
        setCaracteres(lista => lista.map(x => x.id === c.id ? novo : x))
        const res = await fetch('/api/reunioes/caracteres', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: c.id, motivo_atraso_id: novo.motivo_atraso_id, motivo_falta_id: novo.motivo_falta_id }),
        })
        if (!res.ok) {
            const json = await res.json().catch(() => ({}))
            toast.error(json.error || 'Erro ao salvar.')
            carregar()
            return
        }
        toast.success('Salvo. Vale para as próximas reuniões.')
    }

    const criar = async () => {
        if (!novoNome.trim()) return toast.error('Informe o nome do caráter.')
        setSalvando(true)
        const res = await fetch('/api/reunioes/caracteres', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome: novoNome }),
        })
        const json = await res.json().catch(() => ({}))
        setSalvando(false)
        if (!res.ok) return toast.error(json.error || 'Erro ao criar.')
        setNovoNome("")
        carregar()
    }

    const remover = async (c: Carater) => {
        if (!confirm(`Remover o caráter "${c.nome}"? Reuniões já criadas não mudam.`)) return
        const res = await fetch(`/api/reunioes/caracteres?id=${c.id}`, { method: 'DELETE' })
        if (!res.ok) {
            const json = await res.json().catch(() => ({}))
            return toast.error(json.error || 'Erro ao remover.')
        }
        carregar()
    }

    const seletor = (c: Carater, campo: 'motivo_atraso_id' | 'motivo_falta_id') => (
        <Select value={c[campo] ?? NENHUM} onValueChange={v => atualizar(c, campo, v)}>
            <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
                <SelectItem value={NENHUM}>Não pontua</SelectItem>
                {motivos.map(m => (
                    <SelectItem key={m.id} value={m.id}>{m.titulo} — {m.pontos} pt{m.pontos > 1 ? 's' : ''}</SelectItem>
                ))}
            </SelectContent>
        </Select>
    )

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[680px] max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <DialogHeader>
                    <DialogTitle className="text-slate-900 dark:text-white font-display text-xl flex items-center gap-2">
                        <Settings2 className="h-5 w-5 text-primary" /> Caracteres de reunião
                    </DialogTitle>
                    <DialogDescription>
                        Para cada caráter, escolha qual motivo do catálogo de pontos vale para <strong>atraso</strong> e para <strong>falta</strong>. Os pontos vêm do motivo escolhido (edite em Gestão de Pontos). Mudanças valem só para reuniões criadas depois.
                    </DialogDescription>
                </DialogHeader>

                {loading && caracteres.length === 0 ? (
                    <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
                ) : (
                    <div className="space-y-3">
                        {caracteres.map(c => (
                            <div key={c.id} className="rounded-2xl border border-slate-100 dark:border-white/5 p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-900 dark:text-white">{c.nome}</span>
                                    <Button size="icon" variant="ghost" className="h-8 w-8 text-rose-600" onClick={() => remover(c)}><Trash2 className="h-4 w-4" /></Button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5"><Label className="text-xs">Atraso</Label>{seletor(c, 'motivo_atraso_id')}</div>
                                    <div className="space-y-1.5"><Label className="text-xs">Falta</Label>{seletor(c, 'motivo_falta_id')}</div>
                                </div>
                            </div>
                        ))}
                        {caracteres.length === 0 && <p className="text-sm text-slate-400 text-center py-6">Nenhum caráter cadastrado.</p>}

                        <div className="flex gap-2 pt-2">
                            <Input value={novoNome} onChange={e => setNovoNome(e.target.value)} placeholder="Novo caráter (ex.: Evento externo)" maxLength={60} onKeyDown={e => e.key === 'Enter' && criar()} />
                            <Button onClick={criar} disabled={salvando}>
                                {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />} Adicionar
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
