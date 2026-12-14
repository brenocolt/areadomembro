import type {
    DadosEstrategia, Frequencia, Indicador, NivelQualitativo, Status, StatusAcao, StatusProposta,
} from './types'

export const STATUS_LABEL: Record<Status, string> = {
    nao_iniciado: 'Não iniciado',
    em_andamento: 'Em andamento',
    em_risco: 'Em risco',
    concluido: 'Concluído',
}

// Cores com moderação: só "em risco" usa vermelho; o resto é neutro/azul/verde.
export const STATUS_COR: Record<Status, string> = {
    nao_iniciado: '#64748b',
    em_andamento: '#00D1FF',
    em_risco: '#f87171',
    concluido: '#34d399',
}

export const STATUS_CLASSE: Record<Status, string> = {
    nao_iniciado: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
    em_andamento: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20',
    em_risco: 'bg-red-500/10 text-red-600 dark:text-red-300 border-red-500/25',
    concluido: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
}

export const STATUS_ORDEM: Status[] = ['em_risco', 'em_andamento', 'nao_iniciado', 'concluido']

export const STATUS_ACAO_LABEL: Record<StatusAcao, string> = {
    nao_iniciada: 'Não iniciada',
    em_andamento: 'Em andamento',
    concluida: 'Concluída',
}

export const STATUS_PROPOSTA_LABEL: Record<StatusProposta, string> = {
    enviada: 'Enviada',
    em_analise: 'Em análise',
    aprovada: 'Aprovada',
    nao_aprovada: 'Não aprovada',
    incorporada: 'Incorporada ao planejamento',
}

export const STATUS_PROPOSTA_CLASSE: Record<StatusProposta, string> = {
    enviada: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
    em_analise: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    aprovada: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20',
    nao_aprovada: 'bg-red-500/10 text-red-600 dark:text-red-300 border-red-500/25',
    incorporada: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
}

export const FREQUENCIA_LABEL: Record<Frequencia, string> = {
    semanal: 'Semanal',
    quinzenal: 'Quinzenal',
    mensal: 'Mensal',
    trimestral: 'Trimestral',
    por_evento: 'A cada evento',
}

export const NIVEL_LABEL: Record<NivelQualitativo, string> = {
    nao_atingido: 'Não atingido',
    parcial: 'Parcialmente atingido',
    atingido: 'Atingido',
}

const NIVEL_PCT: Record<NivelQualitativo, number> = { nao_atingido: 0, parcial: 50, atingido: 100 }

export function formatarData(iso?: string | null): string {
    if (!iso) return '—'
    const [a, m, d] = iso.split('-')
    if (!a || !m || !d) return iso
    return `${d}/${m}/${a}`
}

export function formatarNumero(n: number | null | undefined): string {
    if (n === null || n === undefined) return '—'
    return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(n)
}

// Valor de um indicador com a unidade (ex.: "11 cursos", "24%").
export function valorComUnidade(valor: number | null, unidade: string): string {
    if (valor === null) return '—'
    const n = formatarNumero(valor)
    return unidade === '%' ? `${n}%` : `${n} ${unidade}`
}

// Progresso (0–100) de UM indicador, sempre em relação à própria meta.
// Nunca é combinado com indicadores de unidades diferentes.
export function progressoIndicador(i: Indicador): number | null {
    if (i.tipo === 'qualitativo') {
        return i.atualNivel ? NIVEL_PCT[i.atualNivel] : null
    }
    if (i.meta === null || i.meta <= 0 || i.atual === null) return null
    return Math.max(0, Math.min(100, Math.round((i.atual / i.meta) * 100)))
}

export function metaAtingida(i: Indicador): boolean {
    const p = progressoIndicador(i)
    return p !== null && p >= 100
}

export function hojeISO(): string {
    const d = new Date()
    const p = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function novoId(prefixo: string): string {
    return `${prefixo}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`
}

// ---------- consultas sobre os dados (sempre derivadas, nunca copiadas) ----------

export function nucleosDoObjetivo(d: DadosEstrategia, objetivoId: string): string[] {
    const ids = new Set<string>()
    d.objetivosNucleo.filter(o => o.objetivoId === objetivoId).forEach(o => ids.add(o.nucleoId))
    d.iniciativas.filter(i => i.objetivoId === objetivoId).forEach(i => {
        d.contribuicoesIniciativa.filter(c => c.iniciativaId === i.id).forEach(c => ids.add(c.nucleoId))
    })
    return d.nucleos.map(n => n.id).filter(id => ids.has(id))
}

export function indicadoresDe(d: DadosEstrategia, tipo: Indicador['dono']['tipo'], id: string): Indicador[] {
    return d.indicadores.filter(i => i.dono.tipo === tipo && i.dono.id === id)
}

export function acoesDe(d: DadosEstrategia, objetivoNucleoId: string) {
    return d.acoes.filter(a => a.objetivoNucleoId === objetivoNucleoId)
}

// "x de y" — contagens simples, sem média entre unidades diferentes.
export function resumoMetas(indicadores: Indicador[]): { atingidas: number; total: number } {
    return { atingidas: indicadores.filter(metaAtingida).length, total: indicadores.length }
}

export function resumoAcoes(d: DadosEstrategia, objetivoNucleoIds: string[]): { concluidas: number; total: number } {
    const lista = d.acoes.filter(a => objetivoNucleoIds.includes(a.objetivoNucleoId))
    return { concluidas: lista.filter(a => a.status === 'concluida').length, total: lista.length }
}

export function percentual(parte: number, total: number): number {
    return total === 0 ? 0 : Math.round((parte / total) * 100)
}

// Status "pior" entre uma lista (usado só como sinalizador visual).
export function piorStatus(lista: Status[]): Status {
    for (const s of STATUS_ORDEM) if (lista.includes(s)) return s
    return 'nao_iniciado'
}

export function iniciais(nome: string): string {
    return nome.split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase()
}
