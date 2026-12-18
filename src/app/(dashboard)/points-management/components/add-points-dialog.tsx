"use client"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, AlertTriangle, Settings2 } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import { supabase } from "@/lib/supabase"
import { CARGO_FANTASMA, NUCLEO_GESTAO_DE_PESSOAS } from "@/lib/cargos"
import { useColaborador } from "@/hooks/use-supabase"
import { ManagePointsTypesDialog } from "./manage-points-types-dialog"

interface PunishmentType {
    id: string
    grupo: string
    titulo: string
    pontos: number
    disponivel: boolean
}

const GRUPO_COLORS: Record<string, string> = {
    'Observação': 'text-amber-600 dark:text-amber-400',
    'Agravante': 'text-orange-600 dark:text-orange-400',
    'Alerta': 'text-rose-600 dark:text-rose-400',
}

export function AddPointsDialog() {
    const { colaboradorId: proprioColaboradorId, colaborador: proprioColaborador } = useColaborador()
    // Estratégico, a conta Admin e qualquer perfil do núcleo Gestão de Pessoas
    // pontuam direto. Os demais (Operacional e Tático) ficam pendentes até
    // alguém de Gestão de Pessoas aprovar (ver addition-requests.tsx).
    const pontuaDireto = proprioColaborador?.cargo_atual === 'Estratégico'
        || proprioColaborador?.cargo_atual === CARGO_FANTASMA
        || (proprioColaborador?.nucleo_atual || '').trim() === NUCLEO_GESTAO_DE_PESSOAS
    const requerAprovacao = !pontuaDireto
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [colaboradores, setColaboradores] = useState<any[]>([])
    const [nucleos, setNucleos] = useState<string[]>([])
    const [motivoTypes, setMotivoTypes] = useState<PunishmentType[]>([])

    // Form state
    const [selectedNucleo, setSelectedNucleo] = useState<string>("")
    const [selectedColaboradorId, setSelectedColaboradorId] = useState<string>("")
    const [selectedPontos, setSelectedPontos] = useState<number | null>(null)
    const [selectedMotivoId, setSelectedMotivoId] = useState<string>("")
    const [descricao, setDescricao] = useState<string>("")

    const selectedMotivo = motivoTypes.find(m => m.id === selectedMotivoId)

    useEffect(() => {
        if (!open) return

        async function fetchData() {
            const [colabRes, motivoRes] = await Promise.all([
                supabase.from('colaboradores').select('id, nome, nucleo_atual, cargo_atual, users!inner(id)').eq('status', 'Ativo').neq('cargo_atual', CARGO_FANTASMA),
                supabase.from('pontos_motivos_punicao').select('*').eq('disponivel', true).order('pontos').order('titulo'),
            ])

            if (colabRes.data) {
                setColaboradores(colabRes.data)
                const uniqueNucleos = Array.from(new Set(colabRes.data.map(c => c.nucleo_atual))).filter(Boolean) as string[]
                setNucleos(uniqueNucleos)
            }

            if (motivoRes.data && motivoRes.data.length > 0) {
                setMotivoTypes(motivoRes.data.map((t: any) => ({
                    id: t.id,
                    grupo: t.grupo,
                    titulo: t.titulo,
                    pontos: t.pontos,
                    disponivel: t.disponivel,
                })))
            }
        }

        fetchData()
    }, [open])

    useEffect(() => { setSelectedColaboradorId("") }, [selectedNucleo])
    // Trocou a quantidade de pontos: o motivo escolhido pode não valer mais.
    useEffect(() => { setSelectedMotivoId("") }, [selectedPontos])

    // Quantidades de pontos que existem entre os motivos ativos (ex.: 1, 2, 3).
    const opcoesPontos = Array.from(new Set(motivoTypes.map(m => m.pontos))).sort((a, b) => a - b)

    // Ninguém pode se auto-pontuar.
    const filteredColaboradores = colaboradores
        .filter(c => c.nucleo_atual === selectedNucleo)
        .filter(c => c.id !== proprioColaboradorId)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedColaboradorId || !selectedMotivoId || !selectedMotivo || !descricao.trim()) return
        if (selectedColaboradorId === proprioColaboradorId) return
        if (!proprioColaboradorId) return

        setLoading(true)
        try {
            const colab = colaboradores.find(c => c.id === selectedColaboradorId)

            if (requerAprovacao) {
                // Operacional: fica pendente, não mexe em pontos_negativos ainda.
                const { error: insertError } = await supabase
                    .from('solicitacoes_pontuacao')
                    .insert({
                        colaborador_id: selectedColaboradorId,
                        solicitado_por_id: proprioColaboradorId,
                        cargo_solicitante: proprioColaborador?.cargo_atual || null,
                        motivo: selectedMotivo.titulo,
                        descricao: descricao.trim(),
                        pontuacao: selectedMotivo.pontos,
                        status: 'PENDENTE',
                    })

                if (insertError) throw insertError
            } else {
                // Estratégico/Gestão de Pessoas: vale na hora.
                const { error: insertError } = await supabase
                    .from('ocorrencias')
                    .insert({
                        colaborador_id: selectedColaboradorId,
                        data: new Date().toISOString(),
                        cargo_na_epoca: colab?.cargo_atual || 'Colaborador',
                        motivo: selectedMotivo.titulo,
                        descricao: descricao.trim(),
                        pontuacao: selectedMotivo.pontos,
                    })

                if (insertError) throw insertError

                const { data: currentData } = await supabase
                    .from('colaboradores')
                    .select('pontos_negativos')
                    .eq('id', selectedColaboradorId)
                    .single()

                const currentPoints = currentData?.pontos_negativos || 0

                await supabase
                    .from('colaboradores')
                    .update({ pontos_negativos: currentPoints + selectedMotivo.pontos })
                    .eq('id', selectedColaboradorId)
            }

            setOpen(false)
            setSelectedNucleo("")
            setSelectedColaboradorId("")
            setSelectedPontos(null)
            setSelectedMotivoId("")
            setDescricao("")

            window.dispatchEvent(new Event('refreshPointsData'))
            window.location.reload()
        } catch (error) {
            console.error(error)
            alert("Erro ao adicionar pontuação")
        } finally {
            setLoading(false)
        }
    }

    // Só aparecem os motivos que valem exatamente a quantidade escolhida.
    const motivosDaQuantidade = selectedPontos == null ? [] : motivoTypes.filter(m => m.pontos === selectedPontos)
    const grupos = Array.from(new Set(motivosDaQuantidade.map(m => m.grupo)))
    const motivosByGrupo = grupos.reduce((acc, g) => {
        acc[g] = motivosDaQuantidade.filter(m => m.grupo === g)
        return acc
    }, {} as Record<string, PunishmentType[]>)

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25">
                    <Plus className="mr-2 h-4 w-4" />
                    Adicionar Pontuação
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[460px] max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <DialogHeader>
                    <DialogTitle className="text-slate-900 dark:text-white font-display text-xl flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                        Adicionar Pontuação de Punição
                    </DialogTitle>
                    <DialogDescription className="text-slate-500 dark:text-slate-400">
                        Lance ocorrências e pontos negativos para um colaborador.
                    </DialogDescription>
                </DialogHeader>

                {/* O formulário rola dentro da janela e o rodapé (Cancelar / Enviar) fica sempre visível: sem isso, em telas baixas o botão de envio saía da tela. */}
                <form onSubmit={handleSubmit} className="min-w-0 flex flex-col flex-1 min-h-0 gap-4 mt-4">
                    <div className="space-y-4 flex-1 min-h-0 overflow-y-auto pr-1">
                        {/* Nucleo */}
                        <div className="space-y-2">
                            <Label className="text-slate-900 dark:text-slate-200">1. Núcleo</Label>
                            <Select value={selectedNucleo} onValueChange={setSelectedNucleo} required>
                                <SelectTrigger className="w-full bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700">
                                    <SelectValue placeholder="Selecione o núcleo..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {nucleos.map(n => (
                                        <SelectItem key={n} value={n}>{n}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Colaborador */}
                        <div className="space-y-2">
                            <Label className="text-slate-900 dark:text-slate-200">2. Colaborador</Label>
                            <Select value={selectedColaboradorId} onValueChange={setSelectedColaboradorId} disabled={!selectedNucleo} required>
                                <SelectTrigger className="w-full bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700">
                                    <SelectValue placeholder="Selecione o colaborador..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {filteredColaboradores.map(c => (
                                        <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Quantidade de pontos */}
                        <div className="space-y-2">
                            <Label className="text-slate-900 dark:text-slate-200">3. Quantos pontos?</Label>
                            <div className="flex flex-wrap gap-2">
                                {opcoesPontos.map(p => (
                                    <button
                                        key={p}
                                        type="button"
                                        onClick={() => setSelectedPontos(p)}
                                        className={`flex-1 min-w-[90px] rounded-xl border px-3 py-2 text-sm font-bold transition-all ${selectedPontos === p
                                            ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-primary/50'}`}
                                    >
                                        +{p} ponto{p > 1 ? 's' : ''}
                                    </button>
                                ))}
                                {opcoesPontos.length === 0 && (
                                    <p className="text-xs text-slate-400">Nenhum motivo de punição cadastrado.</p>
                                )}
                            </div>
                        </div>

                        {/* Motivo (só os da quantidade escolhida) */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label className="text-slate-900 dark:text-slate-200">4. Motivo da Ocorrência</Label>
                                <ManagePointsTypesDialog
                                    trigger={
                                        <button type="button" className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-amber-500 transition-colors font-medium">
                                            <Settings2 className="h-3 w-3" />
                                            Configurar
                                        </button>
                                    }
                                />
                            </div>
                            <Select value={selectedMotivoId} onValueChange={setSelectedMotivoId} disabled={selectedPontos == null} required>
                                <SelectTrigger className="w-full min-w-0 bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700 *:data-[slot=select-value]:truncate *:data-[slot=select-value]:block">
                                    <SelectValue placeholder={selectedPontos == null ? "Escolha primeiro a quantidade de pontos" : `Motivos de ${selectedPontos} ponto${selectedPontos > 1 ? 's' : ''}...`} />
                                </SelectTrigger>
                                <SelectContent className="max-h-72">
                                    {grupos.map(grupo => {
                                        const items = motivosByGrupo[grupo] || []
                                        if (items.length === 0) return null
                                        const pontos = items[0]?.pontos || 0
                                        return (
                                            <div key={grupo}>
                                                <div className={`px-2 py-1.5 text-[10px] font-bold uppercase tracking-widest ${GRUPO_COLORS[grupo] || 'text-slate-500'}`}>
                                                    {grupo} — {pontos} ponto{pontos > 1 ? 's' : ''}
                                                </div>
                                                {items.map(m => (
                                                    <SelectItem key={m.id} value={m.id} className="pl-4 text-sm">
                                                        {m.titulo}
                                                    </SelectItem>
                                                ))}
                                            </div>
                                        )
                                    })}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Descrição (obrigatória, visível ao colaborador) */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label className="text-slate-900 dark:text-slate-200">5. Descrição <span className="text-slate-400 font-normal text-xs">(obrigatória — visível ao colaborador)</span></Label>
                            </div>
                            <Textarea
                                placeholder="Detalhe o ocorrido para que o colaborador entenda o motivo..."
                                className="bg-slate-50 border-slate-200 dark:bg-slate-800/50 dark:border-slate-700 resize-none h-20 text-sm"
                                value={descricao}
                                onChange={(e) => setDescricao(e.target.value)}
                                required
                            />
                        </div>

                        {requerAprovacao && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl px-3 py-2">
                                Esse lançamento fica pendente até alguém de Gestão de Pessoas aprovar — não entra direto no saldo do colaborador. Só Estratégico e Gestão de Pessoas pontuam direto.
                            </p>
                        )}

                        {/* Points preview */}
                        {selectedMotivo && (
                            <div className={`flex items-center gap-3 p-3 rounded-xl border ${
                                selectedMotivo.grupo === 'Observação'
                                    ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20'
                                    : selectedMotivo.grupo === 'Agravante'
                                        ? 'bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/20'
                                        : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20'
                            }`}>
                                <AlertTriangle className={`h-5 w-5 shrink-0 ${
                                    selectedMotivo.grupo === 'Observação' ? 'text-amber-500'
                                        : selectedMotivo.grupo === 'Agravante' ? 'text-orange-500'
                                            : 'text-rose-500'
                                }`} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{selectedMotivo.grupo}</p>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">{selectedMotivo.titulo}</p>
                                </div>
                                <div className="shrink-0 text-center">
                                    <div className="text-xl font-black text-slate-900 dark:text-white leading-none">
                                        +{selectedMotivo.pontos}
                                    </div>
                                    <div className="text-[10px] text-slate-500 uppercase tracking-wider">pt{selectedMotivo.pontos > 1 ? 's' : ''}</div>
                                </div>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="shrink-0">
                        <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="text-slate-600 dark:text-slate-400">
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading || !selectedColaboradorId || !selectedMotivoId || !descricao.trim()}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                            {loading ? "Enviando..." : requerAprovacao ? "Enviar para Aprovação" : "Confirmar Pontuação"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
