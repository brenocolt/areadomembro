"use client"

// Estado único do módulo Estratégia. Todas as abas leem e escrevem aqui, por
// isso uma atualização feita no espaço do núcleo aparece na hora no
// Planejamento Estratégico e na Constelação.
//
// MVP: sem banco de dados e sem login real. Os dados demonstrativos ficam no
// navegador (localStorage) e o perfil é apenas simulado.

import * as React from 'react'
import { criarDadosDemo, VERSAO_DADOS_DEMO } from './dados-demo'
import type {
    Acao, Atualizacao, ContribuicaoIniciativa, DadosEstrategia, Entrega, Indicador, Iniciativa,
    NivelQualitativo, Nucleo, Objetivo, ObjetivoNucleo, Perfil, Proposta, Status, StatusAcao,
} from './types'
import { hojeISO, novoId } from './utils'

const CHAVE_DADOS = 'estrategia-demo:dados'
const CHAVE_PERFIL = 'estrategia-demo:perfil'

interface Ctx {
    dados: DadosEstrategia
    perfil: Perfil
    setPerfil: (p: Perfil) => void
    ehDiretoria: boolean
    podeVerNucleo: (nucleoId: string) => boolean
    restaurarDemo: () => void

    salvarObjetivo: (o: Objetivo, nucleosEnvolvidos?: string[]) => void
    salvarObjetivoNucleo: (o: ObjetivoNucleo) => void
    removerObjetivoNucleo: (id: string) => void
    salvarIndicador: (i: Indicador) => void
    removerIndicador: (id: string) => void
    atualizarResultado: (id: string, v: { valor?: number | null; nivel?: NivelQualitativo; nota?: string; autor: string }) => void
    salvarIniciativa: (i: Iniciativa) => void
    salvarContribuicaoIniciativa: (c: ContribuicaoIniciativa) => void
    salvarEntrega: (e: Entrega) => void
    definirStatusEntrega: (id: string, s: StatusAcao) => void
    salvarAcao: (a: Acao) => void
    removerAcao: (id: string) => void
    definirStatusAcao: (id: string, s: StatusAcao) => void
    salvarProposta: (p: Proposta) => void
    decidirProposta: (id: string, status: Proposta['status'], parecer?: string) => void
    incorporarProposta: (id: string, destino: { tipo: 'objetivo'; objetivoId: string } | { tipo: 'iniciativa' }) => void
    salvarNucleo: (n: Nucleo) => void
    removerNucleo: (id: string) => void
}

const StoreCtx = React.createContext<Ctx | null>(null)

function upsert<T extends { id: string }>(lista: T[], item: T): T[] {
    return lista.some(x => x.id === item.id) ? lista.map(x => (x.id === item.id ? item : x)) : [...lista, item]
}

const PERFIL_PADRAO: Perfil = { tipo: 'diretoria', nucleoId: 'gestao-pessoas' }

export function EstrategiaProvider({ children }: { children: React.ReactNode }) {
    const [dados, setDados] = React.useState<DadosEstrategia>(() => criarDadosDemo())
    const [perfil, setPerfilState] = React.useState<Perfil>(PERFIL_PADRAO)
    const [pronto, setPronto] = React.useState(false)

    // Carrega do navegador depois da hidratação (evita divergência servidor/cliente).
    React.useEffect(() => {
        try {
            const d = localStorage.getItem(CHAVE_DADOS)
            if (d) {
                const lido = JSON.parse(d) as DadosEstrategia
                if (lido.versao === VERSAO_DADOS_DEMO) setDados(lido)
            }
            const p = localStorage.getItem(CHAVE_PERFIL)
            if (p) setPerfilState(JSON.parse(p) as Perfil)
        } catch { /* dados corrompidos: segue com a demonstração */ }
        setPronto(true)
    }, [])

    React.useEffect(() => {
        if (!pronto) return
        try { localStorage.setItem(CHAVE_DADOS, JSON.stringify(dados)) } catch { /* sem espaço: ignora */ }
    }, [dados, pronto])

    const setPerfil = React.useCallback((p: Perfil) => {
        setPerfilState(p)
        try { localStorage.setItem(CHAVE_PERFIL, JSON.stringify(p)) } catch { /* ignora */ }
    }, [])

    const mudar = React.useCallback((fn: (d: DadosEstrategia) => DadosEstrategia) => setDados(fn), [])

    const ctx = React.useMemo<Ctx>(() => {
        const ehDiretoria = perfil.tipo === 'diretoria'
        return {
            dados, perfil, setPerfil, ehDiretoria,
            podeVerNucleo: (id) => ehDiretoria || id === perfil.nucleoId,
            restaurarDemo: () => setDados(criarDadosDemo()),

            salvarObjetivo: (o, nucleosEnvolvidos) => mudar(d => {
                let objetivosNucleo = d.objetivosNucleo
                if (nucleosEnvolvidos) {
                    // Vincula cada núcleo escolhido que ainda não contribui.
                    const ja = new Set(objetivosNucleo.filter(x => x.objetivoId === o.id).map(x => x.nucleoId))
                    const novos = nucleosEnvolvidos.filter(n => !ja.has(n)).map((nucleoId): ObjetivoNucleo => {
                        const nuc = d.nucleos.find(n => n.id === nucleoId)
                        return {
                            id: novoId('on'), nucleoId, objetivoId: o.id, origem: 'top-down',
                            nome: `Contribuição ao objetivo: ${o.nome}`, descricao: 'Defina o objetivo específico deste núcleo.',
                            responsavel: nuc?.gerente ?? '', prazo: o.prazo, status: 'nao_iniciado',
                        }
                    })
                    objetivosNucleo = [...objetivosNucleo, ...novos]
                }
                return { ...d, objetivos: upsert(d.objetivos, o), objetivosNucleo }
            }),
            salvarObjetivoNucleo: (o) => mudar(d => ({ ...d, objetivosNucleo: upsert(d.objetivosNucleo, o) })),
            removerObjetivoNucleo: (id) => mudar(d => ({
                ...d,
                objetivosNucleo: d.objetivosNucleo.filter(x => x.id !== id),
                acoes: d.acoes.filter(a => a.objetivoNucleoId !== id),
                indicadores: d.indicadores.filter(i => !(i.dono.tipo === 'objetivo_nucleo' && i.dono.id === id)),
            })),
            salvarIndicador: (i) => mudar(d => ({ ...d, indicadores: upsert(d.indicadores, i) })),
            removerIndicador: (id) => mudar(d => ({ ...d, indicadores: d.indicadores.filter(i => i.id !== id) })),
            atualizarResultado: (id, v) => mudar(d => ({
                ...d,
                indicadores: d.indicadores.map(i => {
                    if (i.id !== id) return i
                    const reg: Atualizacao = { data: hojeISO(), valor: v.valor ?? null, nivel: v.nivel, nota: v.nota, autor: v.autor }
                    return {
                        ...i,
                        atual: i.tipo === 'quantitativo' ? (v.valor ?? i.atual) : i.atual,
                        atualNivel: i.tipo === 'qualitativo' ? (v.nivel ?? i.atualNivel) : i.atualNivel,
                        historico: [...i.historico, reg],
                    }
                }),
            })),
            salvarIniciativa: (i) => mudar(d => ({ ...d, iniciativas: upsert(d.iniciativas, i) })),
            salvarContribuicaoIniciativa: (c) => mudar(d => ({ ...d, contribuicoesIniciativa: upsert(d.contribuicoesIniciativa, c) })),
            salvarEntrega: (e) => mudar(d => ({ ...d, entregas: upsert(d.entregas, e) })),
            definirStatusEntrega: (id, s) => mudar(d => ({ ...d, entregas: d.entregas.map(e => (e.id === id ? { ...e, status: s } : e)) })),
            salvarAcao: (a) => mudar(d => ({ ...d, acoes: upsert(d.acoes, a) })),
            removerAcao: (id) => mudar(d => ({ ...d, acoes: d.acoes.filter(a => a.id !== id) })),
            definirStatusAcao: (id, s) => mudar(d => ({ ...d, acoes: d.acoes.map(a => (a.id === id ? { ...a, status: s } : a)) })),
            salvarProposta: (p) => mudar(d => ({ ...d, propostas: upsert(d.propostas, p) })),
            decidirProposta: (id, status, parecer) => mudar(d => ({
                ...d, propostas: d.propostas.map(p => (p.id === id ? { ...p, status, parecer: parecer ?? p.parecer } : p)),
            })),
            incorporarProposta: (id, destino) => mudar(d => {
                const p = d.propostas.find(x => x.id === id)
                if (!p) return d
                const nuc = d.nucleos.find(n => n.id === p.nucleoId)
                if (destino.tipo === 'objetivo') {
                    // Vira objetivo específico (bottom-up) do núcleo, ligado ao objetivo institucional.
                    const novo: ObjetivoNucleo = {
                        id: novoId('on'), nucleoId: p.nucleoId, objetivoId: destino.objetivoId, origem: 'bottom-up',
                        propostaId: p.id, nome: p.nome, descricao: p.descricao,
                        responsavel: p.responsavel || nuc?.gerente || '', prazo: p.prazoEstimado, status: 'nao_iniciado',
                    }
                    return {
                        ...d,
                        objetivosNucleo: [...d.objetivosNucleo, novo],
                        propostas: d.propostas.map(x => (x.id === id ? { ...x, status: 'incorporada', objetivoVinculadoId: destino.objetivoId, parecer: x.parecer ?? 'Vinculada a um objetivo institucional.' } : x)),
                    }
                }
                const iniciativa: Iniciativa = {
                    id: novoId('ini'), objetivoId: null, propostaId: p.id, nome: p.nome, descricao: p.descricao,
                    responsavel: p.responsavel, prazo: p.prazoEstimado, status: 'nao_iniciado',
                }
                const contrib: ContribuicaoIniciativa = {
                    id: novoId('ci'), iniciativaId: iniciativa.id, nucleoId: p.nucleoId,
                    descricao: p.resultadoEsperado || p.descricao, responsavel: p.responsavel, prazo: p.prazoEstimado, status: 'nao_iniciado',
                }
                return {
                    ...d,
                    iniciativas: [...d.iniciativas, iniciativa],
                    contribuicoesIniciativa: [...d.contribuicoesIniciativa, contrib],
                    propostas: d.propostas.map(x => (x.id === id ? { ...x, status: 'incorporada', iniciativaGeradaId: iniciativa.id, parecer: x.parecer ?? 'Transformada em nova iniciativa estratégica.' } : x)),
                }
            }),
            salvarNucleo: (n) => mudar(d => ({ ...d, nucleos: upsert(d.nucleos, n) })),
            removerNucleo: (id) => mudar(d => {
                // Só remove núcleos sem nada vinculado, para não deixar registros órfãos.
                const emUso = d.objetivosNucleo.some(o => o.nucleoId === id)
                    || d.contribuicoesIniciativa.some(c => c.nucleoId === id)
                    || d.propostas.some(p => p.nucleoId === id)
                return emUso ? d : { ...d, nucleos: d.nucleos.filter(n => n.id !== id) }
            }),
        }
    }, [dados, perfil, setPerfil, mudar])

    return <StoreCtx.Provider value={ctx}>{children}</StoreCtx.Provider>
}

export function useEstrategia(): Ctx {
    const c = React.useContext(StoreCtx)
    if (!c) throw new Error('useEstrategia fora do EstrategiaProvider')
    return c
}

export type { Status }
