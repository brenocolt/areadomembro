// Módulo Estratégia — modelo de dados único.
//
// As três abas (Constelação, Planejamento Estratégico, Meu Núcleo) leem
// exatamente as mesmas listas abaixo. Nada é copiado de uma aba para outra:
// quando um indicador é atualizado no espaço do núcleo, as demais telas
// passam a mostrar o novo valor porque apontam para o mesmo registro.
//
// MVP demonstrativo: os dados ficam no navegador (ver store.tsx) e todos os
// números são fictícios.

export type Status = 'nao_iniciado' | 'em_andamento' | 'em_risco' | 'concluido'
export type StatusAcao = 'nao_iniciada' | 'em_andamento' | 'concluida'
export type StatusProposta = 'enviada' | 'em_analise' | 'aprovada' | 'nao_aprovada' | 'incorporada'
export type Origem = 'top-down' | 'bottom-up'
export type Frequencia = 'semanal' | 'quinzenal' | 'mensal' | 'trimestral' | 'por_evento'
export type TipoIndicador = 'quantitativo' | 'qualitativo'

// Indicadores qualitativos usam uma escala fixa em vez de número.
export type NivelQualitativo = 'nao_atingido' | 'parcial' | 'atingido'

export interface Nucleo {
    id: string
    nome: string
    descricao: string
    gerente: string
    gestao: string
}

export interface Objetivo {
    id: string
    nome: string
    descricao: string
    justificativa: string
    resultadosEsperados: string[]
    responsavel: string
    prazo: string // AAAA-MM-DD
    status: Status
}

// "Objetivo específico de um núcleo". Quando objetivoId existe é um
// desdobramento (top-down); quando não existe nasceu no próprio núcleo
// (bottom-up).
export interface ObjetivoNucleo {
    id: string
    nucleoId: string
    objetivoId: string | null
    origem: Origem
    propostaId?: string
    nome: string
    descricao: string
    responsavel: string
    prazo: string
    status: Status
}

export type DonoIndicador =
    | { tipo: 'objetivo'; id: string }
    | { tipo: 'objetivo_nucleo'; id: string }
    | { tipo: 'iniciativa'; id: string }
    | { tipo: 'contribuicao_iniciativa'; id: string }

export interface Atualizacao {
    data: string
    valor: number | null
    nivel?: NivelQualitativo
    nota?: string
    autor: string
}

export interface Indicador {
    id: string
    dono: DonoIndicador
    nome: string
    descricao: string
    tipo: TipoIndicador
    unidade: string // ex.: "membros", "%", "inscrições" (quantitativo)
    meta: number | null // a meta é editável; null = ainda não definida
    atual: number | null
    metaNivel?: NivelQualitativo
    atualNivel?: NivelQualitativo
    responsavel: string
    prazo: string
    frequencia: Frequencia
    status: Status
    historico: Atualizacao[]
}

export interface Iniciativa {
    id: string
    objetivoId: string | null
    propostaId?: string
    nome: string
    descricao: string
    responsavel: string
    prazo: string
    status: Status
}

// Quanto cada núcleo contribui para uma iniciativa (apresentado separado).
export interface ContribuicaoIniciativa {
    id: string
    iniciativaId: string
    nucleoId: string
    descricao: string
    responsavel: string
    prazo: string
    status: Status
}

export interface Entrega {
    id: string
    contribuicaoIniciativaId: string
    nome: string
    responsavel: string
    prazo: string
    status: StatusAcao
}

export interface Acao {
    id: string
    objetivoNucleoId: string
    nome: string
    descricao: string
    responsavel: string
    prazo: string
    entregavel: string
    status: StatusAcao
    observacoes: string
}

export interface Proposta {
    id: string
    nome: string
    nucleoId: string
    descricao: string
    problema: string
    justificativa: string
    resultadoEsperado: string
    indicadoresSugeridos: string
    responsavel: string
    prazoEstimado: string
    status: StatusProposta
    enviadaEm: string
    parecer?: string
    objetivoVinculadoId?: string | null
    iniciativaGeradaId?: string
}

export interface CicloEstrategico {
    gestao: string
    ciclo: string
    inicio: string
    fim: string
}

export interface DadosEstrategia {
    versao: number
    ciclo: CicloEstrategico
    nucleos: Nucleo[]
    objetivos: Objetivo[]
    objetivosNucleo: ObjetivoNucleo[]
    indicadores: Indicador[]
    iniciativas: Iniciativa[]
    contribuicoesIniciativa: ContribuicaoIniciativa[]
    entregas: Entrega[]
    acoes: Acao[]
    propostas: Proposta[]
}

// Perfis simulados (sem autenticação real neste MVP).
export type PerfilTipo = 'diretoria' | 'membro'

export interface Perfil {
    tipo: PerfilTipo
    nucleoId: string // núcleo ao qual o membro está vinculado
}
