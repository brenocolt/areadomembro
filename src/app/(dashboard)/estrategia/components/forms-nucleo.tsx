"use client"

import * as React from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useEstrategia } from "@/lib/estrategia/store"
import type { Acao, Nucleo, Objetivo, ObjetivoNucleo, Origem, Status, StatusAcao } from "@/lib/estrategia/types"
import { STATUS_ACAO_LABEL, novoId } from "@/lib/estrategia/utils"
import { Campo, FormDialog, OpcoesStatus, SelectNativo } from "./comuns"

export function ObjetivoFormDialog({ aberto, onFechar, objetivo }: { aberto: boolean; onFechar: () => void; objetivo?: Objetivo | null }) {
    const { dados, salvarObjetivo } = useEstrategia()
    const vazio = React.useCallback((): Objetivo => ({
        id: novoId('obj'), nome: '', descricao: '', justificativa: '', resultadosEsperados: [], responsavel: '', prazo: '', status: 'nao_iniciado',
    }), [])
    const [f, setF] = React.useState<Objetivo>(vazio)
    const [resultados, setResultados] = React.useState('')
    const [nucleos, setNucleos] = React.useState<string[]>([])
    React.useEffect(() => {
        if (!aberto) return
        const base = objetivo ?? vazio()
        setF(base)
        setResultados(base.resultadosEsperados.join('\n'))
        setNucleos([])
    }, [aberto, objetivo, vazio])
    const jaVinculados = new Set(dados.objetivosNucleo.filter(o => o.objetivoId === f.id).map(o => o.nucleoId))
    return (
        <FormDialog aberto={aberto} onFechar={onFechar} largo
            titulo={objetivo ? "Editar objetivo institucional" : "Novo objetivo institucional"}
            descricao="O planejamento parte dos objetivos da empresa; cada núcleo entra conforme a sua contribuição."
            desabilitado={!f.nome.trim()}
            onSalvar={() => {
                salvarObjetivo({ ...f, nome: f.nome.trim(), resultadosEsperados: resultados.split('\n').map(s => s.trim()).filter(Boolean) }, nucleos)
                onFechar()
            }}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Nome" className="sm:col-span-2"><Input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} /></Campo>
                <Campo label="Descrição" className="sm:col-span-2"><Textarea rows={2} value={f.descricao} onChange={e => setF({ ...f, descricao: e.target.value })} /></Campo>
                <Campo label="Justificativa" className="sm:col-span-2"><Textarea rows={2} value={f.justificativa} onChange={e => setF({ ...f, justificativa: e.target.value })} /></Campo>
                <Campo label="Resultados esperados" dica="Um resultado por linha" className="sm:col-span-2">
                    <Textarea rows={3} value={resultados} onChange={e => setResultados(e.target.value)} />
                </Campo>
                <Campo label="Responsável pelo acompanhamento geral"><Input value={f.responsavel} onChange={e => setF({ ...f, responsavel: e.target.value })} /></Campo>
                <Campo label="Prazo"><Input type="date" value={f.prazo} onChange={e => setF({ ...f, prazo: e.target.value })} /></Campo>
                <Campo label="Status"><SelectNativo value={f.status} onChange={v => setF({ ...f, status: v as Status })}><OpcoesStatus /></SelectNativo></Campo>
                <Campo label="Núcleos envolvidos" dica="Nem todo núcleo precisa participar de todo objetivo" className="sm:col-span-2">
                    <div className="flex flex-wrap gap-2">
                        {dados.nucleos.map(n => {
                            const ja = jaVinculados.has(n.id)
                            const marcado = ja || nucleos.includes(n.id)
                            return (
                                <label key={n.id} className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${marcado ? 'border-cyan-500/50 bg-cyan-500/10' : ''} ${ja ? 'opacity-70' : ''}`}>
                                    <input type="checkbox" className="accent-cyan-500" checked={marcado} disabled={ja}
                                        onChange={e => setNucleos(e.target.checked ? [...nucleos, n.id] : nucleos.filter(x => x !== n.id))} />
                                    {n.nome}
                                </label>
                            )
                        })}
                    </div>
                </Campo>
            </div>
        </FormDialog>
    )
}

export function ObjetivoNucleoFormDialog({ aberto, onFechar, item, nucleoId, objetivoIdPadrao, origemPadrao }: {
    aberto: boolean; onFechar: () => void; item?: ObjetivoNucleo | null; nucleoId?: string
    objetivoIdPadrao?: string | null; origemPadrao?: Origem
}) {
    const { dados, salvarObjetivoNucleo, ehDiretoria } = useEstrategia()
    const vazio = React.useCallback((): ObjetivoNucleo => {
        const nid = nucleoId ?? dados.nucleos[0]?.id ?? ''
        return {
            id: novoId('on'), nucleoId: nid, objetivoId: objetivoIdPadrao ?? null, origem: origemPadrao ?? (objetivoIdPadrao ? 'top-down' : 'bottom-up'),
            nome: '', descricao: '', responsavel: dados.nucleos.find(n => n.id === nid)?.gerente ?? '', prazo: '', status: 'nao_iniciado',
        }
    }, [nucleoId, objetivoIdPadrao, origemPadrao, dados.nucleos])
    const [f, setF] = React.useState<ObjetivoNucleo>(vazio)
    React.useEffect(() => { if (aberto) setF(item ?? vazio()) }, [aberto, item, vazio])
    const vinculados = new Set(dados.objetivosNucleo.filter(o => o.objetivoId === (f.objetivoId ?? '__') && o.id !== f.id).map(o => o.nucleoId))
    return (
        <FormDialog aberto={aberto} onFechar={onFechar} largo
            titulo={item ? "Editar objetivo do núcleo" : "Novo objetivo do núcleo"}
            descricao={f.objetivoId ? "Desdobramento de um objetivo institucional (top-down)." : "Objetivo próprio do núcleo (bottom-up). Para propor algo à diretoria, use Propostas."}
            desabilitado={!f.nome.trim() || !f.nucleoId}
            onSalvar={() => { salvarObjetivoNucleo({ ...f, nome: f.nome.trim(), origem: f.objetivoId ? 'top-down' : f.origem === 'top-down' ? 'bottom-up' : f.origem }); onFechar() }}>
            <div className="grid gap-4 sm:grid-cols-2">
                {!nucleoId && (
                    <Campo label="Núcleo">
                        <SelectNativo value={f.nucleoId} onChange={v => setF({ ...f, nucleoId: v })}>
                            {dados.nucleos.filter(n => !vinculados.has(n.id) || n.id === f.nucleoId).map(n => <option key={n.id} value={n.id}>{n.nome}</option>)}
                        </SelectNativo>
                    </Campo>
                )}
                {ehDiretoria && (
                    <Campo label="Objetivo institucional relacionado" className={nucleoId ? 'sm:col-span-2' : ''}>
                        <SelectNativo value={f.objetivoId ?? ''} onChange={v => setF({ ...f, objetivoId: v || null })}>
                            <option value="">Nenhum (objetivo próprio do núcleo)</option>
                            {dados.objetivos.map(o => <option key={o.id} value={o.id}>{o.nome}</option>)}
                        </SelectNativo>
                    </Campo>
                )}
                <Campo label="Nome" className="sm:col-span-2"><Input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} /></Campo>
                <Campo label="Descrição" className="sm:col-span-2"><Textarea rows={2} value={f.descricao} onChange={e => setF({ ...f, descricao: e.target.value })} /></Campo>
                <Campo label="Responsável"><Input value={f.responsavel} onChange={e => setF({ ...f, responsavel: e.target.value })} /></Campo>
                <Campo label="Prazo"><Input type="date" value={f.prazo} onChange={e => setF({ ...f, prazo: e.target.value })} /></Campo>
                <Campo label="Status"><SelectNativo value={f.status} onChange={v => setF({ ...f, status: v as Status })}><OpcoesStatus /></SelectNativo></Campo>
            </div>
        </FormDialog>
    )
}

export function AcaoFormDialog({ aberto, onFechar, acao, objetivoNucleoId, responsavelPadrao }: {
    aberto: boolean; onFechar: () => void; acao?: Acao | null; objetivoNucleoId: string; responsavelPadrao: string
}) {
    const { salvarAcao } = useEstrategia()
    const vazio = React.useCallback((): Acao => ({
        id: novoId('a'), objetivoNucleoId, nome: '', descricao: '', responsavel: responsavelPadrao, prazo: '', entregavel: '', status: 'nao_iniciada', observacoes: '',
    }), [objetivoNucleoId, responsavelPadrao])
    const [f, setF] = React.useState<Acao>(vazio)
    React.useEffect(() => { if (aberto) setF(acao ?? vazio()) }, [aberto, acao, vazio])
    return (
        <FormDialog aberto={aberto} onFechar={onFechar} largo titulo={acao ? "Editar ação" : "Nova ação"}
            desabilitado={!f.nome.trim()} onSalvar={() => { salvarAcao({ ...f, nome: f.nome.trim() }); onFechar() }}>
            <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Nome da ação" className="sm:col-span-2"><Input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} /></Campo>
                <Campo label="Descrição" className="sm:col-span-2"><Textarea rows={2} value={f.descricao} onChange={e => setF({ ...f, descricao: e.target.value })} /></Campo>
                <Campo label="Responsável"><Input value={f.responsavel} onChange={e => setF({ ...f, responsavel: e.target.value })} /></Campo>
                <Campo label="Prazo"><Input type="date" value={f.prazo} onChange={e => setF({ ...f, prazo: e.target.value })} /></Campo>
                <Campo label="Entregável esperado"><Input value={f.entregavel} onChange={e => setF({ ...f, entregavel: e.target.value })} /></Campo>
                <Campo label="Status">
                    <SelectNativo value={f.status} onChange={v => setF({ ...f, status: v as StatusAcao })}>
                        {(Object.keys(STATUS_ACAO_LABEL) as StatusAcao[]).map(s => <option key={s} value={s}>{STATUS_ACAO_LABEL[s]}</option>)}
                    </SelectNativo>
                </Campo>
                <Campo label="Observações" className="sm:col-span-2"><Textarea rows={2} value={f.observacoes} onChange={e => setF({ ...f, observacoes: e.target.value })} /></Campo>
            </div>
        </FormDialog>
    )
}

export function NucleoFormDialog({ aberto, onFechar, nucleo }: { aberto: boolean; onFechar: () => void; nucleo?: Nucleo | null }) {
    const { dados, salvarNucleo } = useEstrategia()
    const vazio = React.useCallback((): Nucleo => ({ id: novoId('nuc'), nome: '', descricao: '', gerente: '', gestao: dados.ciclo.gestao }), [dados.ciclo.gestao])
    const [f, setF] = React.useState<Nucleo>(vazio)
    React.useEffect(() => { if (aberto) setF(nucleo ?? vazio()) }, [aberto, nucleo, vazio])
    return (
        <FormDialog aberto={aberto} onFechar={onFechar} titulo={nucleo ? "Editar núcleo" : "Novo núcleo"}
            descricao="Cadastre apenas áreas que existem na estrutura da Produtiva Jr."
            desabilitado={!f.nome.trim()} onSalvar={() => { salvarNucleo({ ...f, nome: f.nome.trim() }); onFechar() }}>
            <Campo label="Nome do núcleo"><Input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} /></Campo>
            <Campo label="Descrição"><Textarea rows={2} value={f.descricao} onChange={e => setF({ ...f, descricao: e.target.value })} /></Campo>
            <div className="grid gap-4 sm:grid-cols-2">
                <Campo label="Gerente ou responsável"><Input value={f.gerente} onChange={e => setF({ ...f, gerente: e.target.value })} /></Campo>
                <Campo label="Gestão atual"><Input value={f.gestao} onChange={e => setF({ ...f, gestao: e.target.value })} /></Campo>
            </div>
        </FormDialog>
    )
}
