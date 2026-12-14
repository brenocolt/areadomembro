// DADOS DEMONSTRATIVOS — todos os nomes, números, metas e prazos abaixo são
// fictícios e existem só para mostrar o funcionamento do módulo. Nenhuma meta
// aqui é oficial: todas são editáveis dentro da própria tela.
//
// A lista de núcleos também é editável (Estratégia > Meu Núcleo > Gerenciar
// núcleos) e propositalmente NÃO tem Marketing: a gestão do Instagram é
// terceirizada e não é uma área interna da Produtiva Jr.

import type {
    Acao, Atualizacao, ContribuicaoIniciativa, DadosEstrategia, DonoIndicador, Entrega,
    Frequencia, Indicador, Iniciativa, NivelQualitativo, Nucleo, Objetivo, ObjetivoNucleo,
    Proposta, Status, StatusAcao,
} from './types'

export const VERSAO_DADOS_DEMO = 1

const nucleos: Nucleo[] = [
    { id: 'presidencia', nome: 'Presidência', descricao: 'Direção geral da empresa, articulações institucionais e acompanhamento da estratégia.', gerente: 'Helena Duarte', gestao: 'Gestão 2026/2027' },
    { id: 'vice-presidencia', nome: 'Vice-Presidência', descricao: 'Finanças, orçamento, infraestrutura e suporte administrativo.', gerente: 'Rafael Moura', gestao: 'Gestão 2026/2027' },
    { id: 'gestao-pessoas', nome: 'Gestão de Pessoas', descricao: 'Processos seletivos, desenvolvimento, clima e composição do quadro de membros.', gerente: 'Camila Teixeira', gestao: 'Gestão 2026/2027' },
    { id: 'comercial', nome: 'Comercial', descricao: 'Relacionamento com clientes, prospecção e fechamento de novos projetos.', gerente: 'Lucas Andrade', gestao: 'Gestão 2026/2027' },
    { id: 'projetos', nome: 'Projetos', descricao: 'Execução e entrega dos projetos contratados pelos clientes.', gerente: 'Beatriz Nogueira', gestao: 'Gestão 2026/2027' },
    { id: 'customer-success', nome: 'Customer Success', descricao: 'Acompanhamento pós-entrega, satisfação e recorrência dos clientes.', gerente: 'Thiago Farias', gestao: 'Gestão 2026/2027' },
    { id: 'inovacao', nome: 'Inovação', descricao: 'Melhoria contínua, experimentação e novas formas de trabalhar.', gerente: 'Marina Lopes', gestao: 'Gestão 2026/2027' },
    { id: 'tecnologia', nome: 'Tecnologia', descricao: 'Sistemas internos, automações e soluções digitais da empresa.', gerente: 'Gabriel Rocha', gestao: 'Gestão 2026/2027' },
    { id: 'escopos-produtos', nome: 'Escopos & Produtos', descricao: 'Desenho dos escopos de projeto e do portfólio de produtos.', gerente: 'Isadora Campos', gestao: 'Gestão 2026/2027' },
]

const objetivos: Objetivo[] = [
    {
        id: 'obj-presenca-diversidade',
        nome: 'Fortalecer a presença e a diversidade na Produtiva Jr.',
        descricao: 'Ampliar a presença da empresa entre estudantes de diferentes cursos e aumentar a variedade de cursos representados no quadro de membros.',
        justificativa: 'Equipes com formações variadas enxergam mais soluções para os clientes e deixam a empresa mais conhecida e acessível dentro da universidade.',
        resultadosEsperados: [
            'Mais cursos diferentes representados entre os membros',
            'Metas de diversidade incorporadas aos processos seletivos',
            'Empresa conhecida por estudantes de diferentes cursos',
        ],
        responsavel: 'Helena Duarte',
        prazo: '2027-02-26',
        status: 'em_andamento',
    },
    {
        id: 'obj-conexao-estudantes',
        nome: 'Fortalecer a conexão da Produtiva Jr. com estudantes de diferentes cursos',
        descricao: 'Criar ações que aproximem estudantes de todos os cursos da empresa, usando eventos e iniciativas de formação de carreira.',
        justificativa: 'A aproximação gera candidatos mais diversos, parcerias e uma imagem positiva da empresa fora dos cursos mais tradicionais.',
        resultadosEsperados: [
            'Participação expressiva de estudantes de outros cursos nos eventos',
            'Evento Turbinar Carreiras realizado com palestrantes confirmados',
            'Base de contatos de estudantes interessados na empresa',
        ],
        responsavel: 'Rafael Moura',
        prazo: '2027-01-29',
        status: 'em_andamento',
    },
    {
        id: 'obj-satisfacao-clientes',
        nome: 'Elevar a satisfação e a recorrência dos clientes',
        descricao: 'Melhorar a experiência do cliente durante e depois do projeto para aumentar a satisfação e a chance de novos projetos.',
        justificativa: 'Clientes satisfeitos voltam e indicam a empresa; hoje o pós-entrega ainda é pouco acompanhado.',
        resultadosEsperados: [
            'Acompanhamento pós-entrega em todos os projetos',
            'Mais respostas às pesquisas de satisfação',
            'Escopos com menos retrabalho',
        ],
        responsavel: 'Beatriz Nogueira',
        prazo: '2027-02-12',
        status: 'em_risco',
    },
    {
        id: 'obj-sustentabilidade-financeira',
        nome: 'Fortalecer a sustentabilidade financeira da empresa',
        descricao: 'Manter o orçamento sob controle e ampliar a carteira de clientes de forma consistente.',
        justificativa: 'Uma base financeira estável permite investir em pessoas, eventos e melhorias sem sobressaltos.',
        resultadosEsperados: [
            'Fechamentos financeiros mensais no prazo',
            'Novos clientes fechados no período',
        ],
        responsavel: 'Rafael Moura',
        prazo: '2027-02-26',
        status: 'em_andamento',
    },
    {
        id: 'obj-padronizacao',
        nome: 'Padronizar processos e a base de conhecimento',
        descricao: 'Documentar e padronizar os processos mais usados para facilitar a transição entre gestões e o trabalho dos novos membros.',
        justificativa: 'Boa parte do conhecimento hoje está na cabeça de poucas pessoas e se perde a cada troca de gestão.',
        resultadosEsperados: [
            'Processos prioritários mapeados e documentados',
            'Indicadores da empresa reunidos em um único painel',
        ],
        responsavel: 'Marina Lopes',
        prazo: '2027-02-26',
        status: 'nao_iniciado',
    },
]

const objetivosNucleo: ObjetivoNucleo[] = [
    // Presença e diversidade
    { id: 'on-gp-diversidade', nucleoId: 'gestao-pessoas', objetivoId: 'obj-presenca-diversidade', origem: 'top-down', nome: 'Aumentar a diversidade de cursos entre os membros', descricao: 'Ampliar a variedade de cursos no quadro de membros por meio dos processos seletivos e da divulgação direcionada.', responsavel: 'Camila Teixeira', prazo: '2027-02-12', status: 'em_andamento' },
    { id: 'on-gp-composicao', nucleoId: 'gestao-pessoas', objetivoId: 'obj-presenca-diversidade', origem: 'top-down', nome: 'Acompanhar a composição e a representatividade dos cursos', descricao: 'Manter um painel mensal com a composição dos membros e a representatividade de cada curso.', responsavel: 'Camila Teixeira', prazo: '2027-02-26', status: 'em_andamento' },
    { id: 'on-pres-articulacao', nucleoId: 'presidencia', objetivoId: 'obj-presenca-diversidade', origem: 'top-down', nome: 'Desenvolver articulações institucionais para ampliar a presença da empresa', descricao: 'Aproximar a empresa de centros acadêmicos, coordenações e entidades estudantis.', responsavel: 'Helena Duarte', prazo: '2027-02-26', status: 'em_andamento' },
    { id: 'on-com-aproximacao', nucleoId: 'comercial', objetivoId: 'obj-presenca-diversidade', origem: 'top-down', nome: 'Aproximar-se de estudantes de diferentes cursos', descricao: 'Usar a rede de relacionamento comercial para criar contato com estudantes de outros cursos.', responsavel: 'Lucas Andrade', prazo: '2027-01-29', status: 'em_risco' },

    // Conexão com estudantes (Turbinar Carreiras)
    { id: 'on-gp-mobilizacao', nucleoId: 'gestao-pessoas', objetivoId: 'obj-conexao-estudantes', origem: 'top-down', nome: 'Mobilizar estudantes de outros cursos para os encontros', descricao: 'Divulgar o Turbinar Carreiras em turmas e grupos de cursos variados.', responsavel: 'Camila Teixeira', prazo: '2027-01-22', status: 'em_andamento' },
    { id: 'on-com-pagantes', nucleoId: 'comercial', objetivoId: 'obj-conexao-estudantes', origem: 'top-down', nome: 'Captar participantes pagantes e apoiadores', descricao: 'Viabilizar a receita do evento com ingressos pagantes e apoio de empresas.', responsavel: 'Lucas Andrade', prazo: '2027-01-22', status: 'em_andamento' },
    { id: 'on-pres-palestrantes', nucleoId: 'presidencia', objetivoId: 'obj-conexao-estudantes', origem: 'top-down', nome: 'Articular convites a palestrantes e instituições parceiras', descricao: 'Conduzir o contato institucional com palestrantes e organizações convidadas.', responsavel: 'Helena Duarte', prazo: '2027-01-15', status: 'em_andamento' },

    // Satisfação de clientes
    { id: 'on-cs-posentrega', nucleoId: 'customer-success', objetivoId: 'obj-satisfacao-clientes', origem: 'top-down', nome: 'Acompanhar a satisfação dos clientes no pós-entrega', descricao: 'Contatar os clientes após a entrega e coletar respostas às pesquisas de satisfação.', responsavel: 'Thiago Farias', prazo: '2027-02-12', status: 'em_risco' },
    { id: 'on-proj-prazos', nucleoId: 'projetos', objetivoId: 'obj-satisfacao-clientes', origem: 'top-down', nome: 'Cumprir os prazos de entrega dos projetos', descricao: 'Reduzir atrasos na entrega por meio de acompanhamento semanal dos projetos.', responsavel: 'Beatriz Nogueira', prazo: '2027-02-12', status: 'em_andamento' },
    { id: 'on-esc-revisao', nucleoId: 'escopos-produtos', objetivoId: 'obj-satisfacao-clientes', origem: 'top-down', nome: 'Revisar escopos com maior risco de retrabalho', descricao: 'Reavaliar escopos que costumam gerar alterações durante a execução.', responsavel: 'Isadora Campos', prazo: '2027-02-05', status: 'em_risco' },

    // Sustentabilidade financeira
    { id: 'on-vp-fluxo', nucleoId: 'vice-presidencia', objetivoId: 'obj-sustentabilidade-financeira', origem: 'top-down', nome: 'Acompanhar o orçamento e o fluxo de caixa mensal', descricao: 'Fechar as contas todo mês e validar a previsão orçamentária do período.', responsavel: 'Rafael Moura', prazo: '2027-02-26', status: 'em_andamento' },
    { id: 'on-com-carteira', nucleoId: 'comercial', objetivoId: 'obj-sustentabilidade-financeira', origem: 'top-down', nome: 'Ampliar a carteira de clientes', descricao: 'Prospectar e fechar novos projetos no período.', responsavel: 'Lucas Andrade', prazo: '2027-02-26', status: 'em_andamento' },
    { id: 'on-pres-alinhamento', nucleoId: 'presidencia', objetivoId: 'obj-sustentabilidade-financeira', origem: 'top-down', nome: 'Alinhar prioridades financeiras com a diretoria', descricao: 'Reuniões periódicas para decidir onde investir e onde economizar.', responsavel: 'Helena Duarte', prazo: '2027-01-29', status: 'concluido' },

    // Padronização (inclui propostas bottom-up incorporadas)
    { id: 'on-inov-mapeamento', nucleoId: 'inovacao', objetivoId: 'obj-padronizacao', origem: 'top-down', nome: 'Mapear os processos prioritários para padronização', descricao: 'Levantar os processos mais usados e definir a ordem de documentação.', responsavel: 'Marina Lopes', prazo: '2027-02-26', status: 'nao_iniciado' },
    { id: 'on-esc-modelos', nucleoId: 'escopos-produtos', objetivoId: 'obj-padronizacao', origem: 'top-down', nome: 'Catalogar os modelos de escopo mais usados', descricao: 'Organizar modelos de escopo em um catálogo consultável.', responsavel: 'Isadora Campos', prazo: '2027-02-26', status: 'nao_iniciado' },
    { id: 'on-tec-painel', nucleoId: 'tecnologia', objetivoId: 'obj-padronizacao', origem: 'bottom-up', propostaId: 'prop-painel-indicadores', nome: 'Painel automático de indicadores da empresa', descricao: 'Reunir em um só painel os indicadores hoje espalhados em planilhas. Nasceu de proposta do núcleo.', responsavel: 'Gabriel Rocha', prazo: '2027-02-19', status: 'em_andamento' },

    // Bottom-up sem objetivo institucional (objetivo próprio do núcleo)
    { id: 'on-proj-kickoff', nucleoId: 'projetos', objetivoId: null, origem: 'bottom-up', propostaId: 'prop-kickoff', nome: 'Padronizar o kickoff de projetos', descricao: 'Checklist único de abertura de projeto, proposto pelo próprio núcleo.', responsavel: 'Beatriz Nogueira', prazo: '2027-01-29', status: 'em_andamento' },
]

const dia = (d: string) => d

function ind(
    id: string, dono: DonoIndicador, nome: string, unidade: string,
    meta: number | null, atual: number | null, responsavel: string, prazo: string,
    frequencia: Frequencia, status: Status, descricao: string,
    historico: Array<[string, number, string?]> = [],
): Indicador {
    return {
        id, dono, nome, descricao, tipo: 'quantitativo', unidade, meta, atual,
        responsavel, prazo, frequencia, status,
        historico: historico.map(([data, valor, nota]): Atualizacao => ({ data: dia(data), valor, nota, autor: responsavel })),
    }
}

function indQual(
    id: string, dono: DonoIndicador, nome: string, metaNivel: NivelQualitativo, atualNivel: NivelQualitativo,
    responsavel: string, prazo: string, frequencia: Frequencia, status: Status, descricao: string,
    historico: Array<[string, NivelQualitativo, string?]> = [],
): Indicador {
    return {
        id, dono, nome, descricao, tipo: 'qualitativo', unidade: 'nível', meta: null, atual: null,
        metaNivel, atualNivel, responsavel, prazo, frequencia, status,
        historico: historico.map(([data, nivel, nota]): Atualizacao => ({ data: dia(data), valor: null, nivel, nota, autor: responsavel })),
    }
}

const obj = (id: string): DonoIndicador => ({ tipo: 'objetivo', id })
const on = (id: string): DonoIndicador => ({ tipo: 'objetivo_nucleo', id })
const ini = (id: string): DonoIndicador => ({ tipo: 'iniciativa', id })
const ci = (id: string): DonoIndicador => ({ tipo: 'contribuicao_iniciativa', id })

const indicadores: Indicador[] = [
    // Institucionais
    ind('ind-cursos-representados', obj('obj-presenca-diversidade'), 'Cursos diferentes representados entre os membros', 'cursos', 14, 11, 'Helena Duarte', '2027-02-26', 'mensal', 'em_andamento', 'Quantidade de cursos de graduação distintos entre os membros ativos.', [['2026-09-30', 8], ['2026-10-31', 9], ['2026-11-30', 11]]),
    indQual('ind-percepcao-outros-cursos', obj('obj-conexao-estudantes'), 'Percepção de estudantes de outros cursos sobre a Produtiva Jr.', 'atingido', 'parcial', 'Rafael Moura', '2027-01-29', 'por_evento', 'em_andamento', 'Avaliação qualitativa a partir das respostas abertas dos participantes dos eventos.', [['2026-11-20', 'parcial', 'Primeiras respostas ainda poucas.']]),
    ind('ind-nps-clientes', obj('obj-satisfacao-clientes'), 'NPS dos clientes', 'pontos', 70, 62, 'Beatriz Nogueira', '2027-02-12', 'trimestral', 'em_risco', 'Nota de recomendação obtida nas pesquisas de satisfação com clientes.', [['2026-06-30', 66], ['2026-09-30', 62]]),

    // Gestão de Pessoas — presença e diversidade
    ind('ind-gp-subrep', on('on-gp-diversidade'), 'Representatividade de cursos fora das áreas de maior presença', '%', 30, 24, 'Camila Teixeira', '2027-02-12', 'mensal', 'em_andamento', 'Percentual de membros de cursos hoje pouco representados na empresa.', [['2026-09-30', 18], ['2026-10-31', 21], ['2026-11-30', 24]]),
    ind('ind-gp-candidatos', on('on-gp-diversidade'), 'Candidatos de cursos diversos no processo seletivo', 'candidatos', 120, 96, 'Camila Teixeira', '2027-01-31', 'por_evento', 'em_andamento', 'Número de inscritos no processo seletivo vindos de cursos distintos.', [['2026-10-15', 54], ['2026-11-15', 96]]),
    indQual('ind-gp-meta-diversidade', on('on-gp-diversidade'), 'Metas de diversidade definidas para os processos seletivos', 'atingido', 'parcial', 'Camila Teixeira', '2027-01-15', 'mensal', 'em_andamento', 'Metas propostas pelo núcleo e validadas com a diretoria.', [['2026-10-31', 'nao_atingido'], ['2026-11-30', 'parcial', 'Rascunho de metas em validação.']]),
    ind('ind-gp-painel', on('on-gp-composicao'), 'Atualizações mensais do painel de composição', 'atualizações', 4, 3, 'Camila Teixeira', '2027-02-26', 'mensal', 'em_andamento', 'Quantas vezes o painel de composição dos membros foi atualizado no ciclo.', [['2026-10-05', 1], ['2026-11-05', 2], ['2026-12-05', 3]]),

    // Presidência — presença e diversidade
    ind('ind-pres-articulacoes', on('on-pres-articulacao'), 'Articulações institucionais realizadas', 'articulações', 6, 4, 'Helena Duarte', '2027-02-26', 'mensal', 'em_andamento', 'Reuniões ou acordos com centros acadêmicos, coordenações e entidades.', [['2026-10-31', 2], ['2026-11-30', 4]]),
    ind('ind-pres-acomp', on('on-pres-articulacao'), 'Reuniões de acompanhamento do objetivo', 'reuniões', 6, 5, 'Helena Duarte', '2027-02-26', 'quinzenal', 'em_andamento', 'Encontros de acompanhamento do objetivo institucional, conforme atribuição da Presidência.'),

    // Comercial — presença e diversidade
    ind('ind-com-contatos', on('on-com-aproximacao'), 'Contatos com estudantes de outros cursos', 'contatos', 80, 35, 'Lucas Andrade', '2027-01-29', 'quinzenal', 'em_risco', 'Conversas iniciadas pelo núcleo com estudantes de cursos diferentes do perfil habitual.', [['2026-11-15', 12], ['2026-12-01', 35]]),

    // Conexão — contribuições de GP / Comercial / Presidência
    ind('ind-gp-alcance', on('on-gp-mobilizacao'), 'Turmas e grupos de cursos diversos alcançados', 'turmas', 30, 22, 'Camila Teixeira', '2027-01-22', 'semanal', 'em_andamento', 'Divulgação direta em turmas, grupos e centros acadêmicos.', [['2026-11-30', 9], ['2026-12-07', 22]]),
    ind('ind-com-patrocinio', on('on-com-pagantes'), 'Empresas apoiadoras contatadas', 'empresas', 15, 11, 'Lucas Andrade', '2027-01-15', 'semanal', 'em_andamento', 'Empresas abordadas para apoiar ou patrocinar o evento.', [['2026-11-30', 6], ['2026-12-07', 11]]),
    ind('ind-pres-convidados', on('on-pres-palestrantes'), 'Palestrantes convidados', 'palestrantes', 12, 9, 'Helena Duarte', '2027-01-08', 'semanal', 'em_andamento', 'Convites enviados a palestrantes para os encontros.'),

    // Satisfação de clientes
    ind('ind-cs-contatados', on('on-cs-posentrega'), 'Clientes contatados no pós-entrega', '%', 100, 82, 'Thiago Farias', '2027-02-12', 'quinzenal', 'em_andamento', 'Percentual de projetos entregues que receberam contato de acompanhamento.', [['2026-10-31', 60], ['2026-11-30', 82]]),
    ind('ind-cs-pesquisas', on('on-cs-posentrega'), 'Pesquisas de satisfação respondidas', 'respostas', 40, 22, 'Thiago Farias', '2027-02-12', 'mensal', 'em_risco', 'Respostas recebidas às pesquisas enviadas após a entrega.', [['2026-10-31', 12], ['2026-11-30', 22]]),
    ind('ind-proj-prazo', on('on-proj-prazos'), 'Projetos entregues no prazo', '%', 90, 76, 'Beatriz Nogueira', '2027-02-12', 'mensal', 'em_andamento', 'Percentual de projetos encerrados dentro do prazo combinado.', [['2026-10-31', 70], ['2026-11-30', 76]]),
    ind('ind-esc-revisados', on('on-esc-revisao'), 'Escopos revisados', 'escopos', 12, 5, 'Isadora Campos', '2027-02-05', 'quinzenal', 'em_risco', 'Escopos reavaliados quanto ao risco de retrabalho.', [['2026-11-20', 2], ['2026-12-05', 5]]),

    // Financeiro
    ind('ind-vp-fechamentos', on('on-vp-fluxo'), 'Fechamentos mensais concluídos no prazo', 'fechamentos', 3, 2, 'Rafael Moura', '2027-02-26', 'mensal', 'em_andamento', 'Fechamento financeiro mensal entregue até o prazo interno.', [['2026-10-31', 1], ['2026-11-30', 2]]),
    indQual('ind-vp-previsao', on('on-vp-fluxo'), 'Previsão orçamentária do período validada', 'atingido', 'atingido', 'Rafael Moura', '2026-12-10', 'por_evento', 'concluido', 'Previsão de receitas e despesas aprovada pela diretoria.', [['2026-12-10', 'atingido', 'Aprovada em reunião de diretoria.']]),
    ind('ind-com-novos', on('on-com-carteira'), 'Novos clientes fechados', 'clientes', 8, 5, 'Lucas Andrade', '2027-02-26', 'mensal', 'em_andamento', 'Clientes que assinaram novos projetos no período.', [['2026-10-31', 2], ['2026-11-30', 5]]),
    ind('ind-com-propostas', on('on-com-carteira'), 'Propostas comerciais enviadas', 'propostas', 25, 21, 'Lucas Andrade', '2027-02-26', 'quinzenal', 'em_andamento', 'Propostas enviadas a potenciais clientes.'),
    ind('ind-pres-alinhamentos', on('on-pres-alinhamento'), 'Reuniões de alinhamento financeiro', 'reuniões', 3, 3, 'Helena Duarte', '2027-01-29', 'mensal', 'concluido', 'Reuniões entre diretoria e Vice-Presidência sobre prioridades financeiras.', [['2026-10-20', 1], ['2026-11-20', 2], ['2026-12-10', 3]]),

    // Padronização
    ind('ind-inov-mapeados', on('on-inov-mapeamento'), 'Processos mapeados', 'processos', 10, 0, 'Marina Lopes', '2027-02-26', 'mensal', 'nao_iniciado', 'Processos prioritários com fluxo documentado.'),
    ind('ind-esc-catalogados', on('on-esc-modelos'), 'Modelos de escopo catalogados', 'modelos', 8, 0, 'Isadora Campos', '2027-02-26', 'mensal', 'nao_iniciado', 'Modelos de escopo disponíveis no catálogo.'),
    ind('ind-tec-integrados', on('on-tec-painel'), 'Indicadores integrados ao painel', 'indicadores', 12, 4, 'Gabriel Rocha', '2027-02-19', 'quinzenal', 'em_andamento', 'Indicadores que passaram a alimentar o painel de forma automática.', [['2026-11-30', 1], ['2026-12-10', 4]]),
    ind('ind-proj-kickoff', on('on-proj-kickoff'), 'Projetos novos com checklist de kickoff aplicado', '%', 100, 60, 'Beatriz Nogueira', '2027-01-29', 'mensal', 'em_andamento', 'Percentual dos projetos iniciados que usaram o checklist.', [['2026-11-30', 40], ['2026-12-10', 60]]),

    // Iniciativa Turbinar Carreiras — indicadores da iniciativa como um todo
    ind('ind-tc-participantes', ini('ini-turbinar'), 'Número total de participantes', 'participantes', 300, 188, 'Lucas Andrade', '2027-01-29', 'por_evento', 'em_andamento', 'Presenças acumuladas até o último encontro realizado.', [['2026-11-26', 74], ['2026-12-03', 131], ['2026-12-10', 188]]),
    ind('ind-tc-outros-cursos', ini('ini-turbinar'), 'Participantes de outros cursos', 'participantes', 120, 71, 'Lucas Andrade', '2027-01-29', 'por_evento', 'em_andamento', 'Parte dos participantes vinda de cursos fora do perfil habitual da empresa.', [['2026-11-26', 26], ['2026-12-03', 49], ['2026-12-10', 71]]),
    ind('ind-tc-inscricoes', ini('ini-turbinar'), 'Inscrições realizadas', 'inscrições', 450, 362, 'Lucas Andrade', '2027-01-29', 'semanal', 'em_andamento', 'Inscrições recebidas pelo formulário do evento.', [['2026-11-26', 240], ['2026-12-03', 318], ['2026-12-10', 362]]),
    ind('ind-tc-palestrantes', ini('ini-turbinar'), 'Palestrantes confirmados', 'palestrantes', 8, 6, 'Helena Duarte', '2027-01-15', 'semanal', 'em_andamento', 'Palestrantes com presença confirmada.', [['2026-11-26', 3], ['2026-12-10', 6]]),
    ind('ind-tc-pagantes', ini('ini-turbinar'), 'Participantes pagantes', 'participantes', 60, 34, 'Lucas Andrade', '2027-01-29', 'por_evento', 'em_risco', 'Participantes que pagaram ingresso (a meta é editável conforme o planejamento do evento).', [['2026-12-03', 21], ['2026-12-10', 34]]),
    ind('ind-tc-conversao', ini('ini-turbinar'), 'Inscrições convertidas em presença', '%', 60, 52, 'Camila Teixeira', '2027-01-29', 'por_evento', 'em_andamento', 'Participantes presentes divididos pelo total de inscrições (188 de 362).', [['2026-11-26', 31], ['2026-12-03', 41], ['2026-12-10', 52]]),

    // Contribuições dos núcleos na iniciativa
    ind('ind-ci-com', ci('ci-tc-comercial'), 'Empresas apoiadoras confirmadas', 'empresas', 6, 3, 'Lucas Andrade', '2027-01-15', 'semanal', 'em_andamento', 'Empresas que confirmaram apoio ao evento.'),
    ind('ind-ci-gp', ci('ci-tc-gp'), 'Estudantes alcançados em turmas de outros cursos', 'estudantes', 400, 260, 'Camila Teixeira', '2027-01-22', 'semanal', 'em_andamento', 'Estudantes impactados pela divulgação direta.', [['2026-11-30', 120], ['2026-12-10', 260]]),
    ind('ind-ci-pres', ci('ci-tc-presidencia'), 'Instituições parceiras envolvidas', 'instituições', 4, 3, 'Helena Duarte', '2027-01-08', 'mensal', 'em_andamento', 'Organizações que apoiam a divulgação ou cedem espaço.'),
    ind('ind-ci-vp', ci('ci-tc-vp'), 'Itens de logística contratados', 'itens', 10, 8, 'Rafael Moura', '2027-01-15', 'semanal', 'em_andamento', 'Espaço, som, coffee break e demais itens contratados.'),
    indQual('ind-ci-tec', ci('ci-tc-tecnologia'), 'Fluxo digital de inscrição e credenciamento', 'atingido', 'atingido', 'Gabriel Rocha', '2026-11-20', 'por_evento', 'concluido', 'Inscrição, confirmação e credenciamento por QR code funcionando.', [['2026-11-20', 'atingido', 'Fluxo testado nos dois primeiros encontros.']]),

    // Iniciativa: Programa de Diversidade no PS
    ind('ind-pd-divulgacao', ini('ini-diversidade-ps'), 'Canais de divulgação do processo seletivo utilizados', 'canais', 8, 6, 'Camila Teixeira', '2027-01-15', 'quinzenal', 'em_andamento', 'Canais usados para chegar a cursos variados.'),
    ind('ind-pd-gp', ci('ci-pd-gp'), 'Cursos alcançados na divulgação', 'cursos', 20, 15, 'Camila Teixeira', '2027-01-15', 'quinzenal', 'em_andamento', 'Cursos de graduação alcançados pelos materiais de divulgação.'),
    ind('ind-pd-pres', ci('ci-pd-presidencia'), 'Coordenações de curso contatadas', 'coordenações', 8, 4, 'Helena Duarte', '2027-01-15', 'mensal', 'em_andamento', 'Coordenações que receberam a apresentação do processo seletivo.'),

    // Iniciativa: Semana do Cliente
    ind('ind-sc-clientes', ini('ini-semana-cliente'), 'Clientes participantes', 'clientes', 15, 5, 'Thiago Farias', '2027-02-05', 'por_evento', 'em_risco', 'Clientes presentes nas atividades da semana.'),
    ind('ind-sc-cs', ci('ci-sc-cs'), 'Convites enviados a clientes', 'convites', 40, 18, 'Thiago Farias', '2027-01-29', 'semanal', 'em_risco', 'Convites individuais para a Semana do Cliente.'),
    ind('ind-sc-proj', ci('ci-sc-projetos'), 'Apresentações de projetos preparadas', 'apresentações', 6, 2, 'Beatriz Nogueira', '2027-02-03', 'semanal', 'em_andamento', 'Cases apresentados aos clientes.'),
    ind('ind-sc-com', ci('ci-sc-comercial'), 'Reuniões comerciais agendadas durante a semana', 'reuniões', 8, 3, 'Lucas Andrade', '2027-02-05', 'semanal', 'em_andamento', 'Reuniões de relacionamento com clientes durante o evento.'),
]

const iniciativas: Iniciativa[] = [
    { id: 'ini-turbinar', objetivoId: 'obj-conexao-estudantes', nome: 'Turbinar Carreiras', descricao: 'Série de encontros de formação de carreira aberta a estudantes de todos os cursos, com palestrantes convidados e oficinas práticas.', responsavel: 'Lucas Andrade', prazo: '2027-01-29', status: 'em_andamento' },
    { id: 'ini-diversidade-ps', objetivoId: 'obj-presenca-diversidade', nome: 'Programa de Diversidade no Processo Seletivo', descricao: 'Conjunto de ações para chegar a cursos variados antes e durante o processo seletivo.', responsavel: 'Camila Teixeira', prazo: '2027-01-15', status: 'em_andamento' },
    { id: 'ini-semana-cliente', objetivoId: 'obj-satisfacao-clientes', nome: 'Semana do Cliente', descricao: 'Semana de atividades de relacionamento com clientes atuais e antigos.', responsavel: 'Thiago Farias', prazo: '2027-02-05', status: 'em_risco' },
]

const contribuicoesIniciativa: ContribuicaoIniciativa[] = [
    { id: 'ci-tc-comercial', iniciativaId: 'ini-turbinar', nucleoId: 'comercial', descricao: 'Captar participantes pagantes e empresas apoiadoras para financiar o evento.', responsavel: 'Lucas Andrade', prazo: '2027-01-22', status: 'em_andamento' },
    { id: 'ci-tc-gp', iniciativaId: 'ini-turbinar', nucleoId: 'gestao-pessoas', descricao: 'Mobilizar estudantes de outros cursos e acompanhar a presença nos encontros.', responsavel: 'Camila Teixeira', prazo: '2027-01-22', status: 'em_andamento' },
    { id: 'ci-tc-presidencia', iniciativaId: 'ini-turbinar', nucleoId: 'presidencia', descricao: 'Convidar palestrantes e articular instituições parceiras.', responsavel: 'Helena Duarte', prazo: '2027-01-08', status: 'em_andamento' },
    { id: 'ci-tc-vp', iniciativaId: 'ini-turbinar', nucleoId: 'vice-presidencia', descricao: 'Garantir orçamento, espaço e logística dos encontros.', responsavel: 'Rafael Moura', prazo: '2027-01-15', status: 'em_andamento' },
    { id: 'ci-tc-tecnologia', iniciativaId: 'ini-turbinar', nucleoId: 'tecnologia', descricao: 'Manter o fluxo digital de inscrição e credenciamento.', responsavel: 'Gabriel Rocha', prazo: '2026-11-20', status: 'concluido' },

    { id: 'ci-pd-gp', iniciativaId: 'ini-diversidade-ps', nucleoId: 'gestao-pessoas', descricao: 'Definir metas de diversidade e planejar a divulgação do processo seletivo.', responsavel: 'Camila Teixeira', prazo: '2027-01-15', status: 'em_andamento' },
    { id: 'ci-pd-presidencia', iniciativaId: 'ini-diversidade-ps', nucleoId: 'presidencia', descricao: 'Abrir portas junto às coordenações de curso.', responsavel: 'Helena Duarte', prazo: '2027-01-15', status: 'em_andamento' },

    { id: 'ci-sc-cs', iniciativaId: 'ini-semana-cliente', nucleoId: 'customer-success', descricao: 'Convidar clientes e conduzir as atividades de relacionamento.', responsavel: 'Thiago Farias', prazo: '2027-01-29', status: 'em_risco' },
    { id: 'ci-sc-projetos', iniciativaId: 'ini-semana-cliente', nucleoId: 'projetos', descricao: 'Preparar as apresentações dos projetos entregues.', responsavel: 'Beatriz Nogueira', prazo: '2027-02-03', status: 'em_andamento' },
    { id: 'ci-sc-comercial', iniciativaId: 'ini-semana-cliente', nucleoId: 'comercial', descricao: 'Aproveitar a semana para reuniões de relacionamento.', responsavel: 'Lucas Andrade', prazo: '2027-02-05', status: 'nao_iniciado' },
]

const ent = (id: string, c: string, nome: string, responsavel: string, prazo: string, status: StatusAcao): Entrega =>
    ({ id, contribuicaoIniciativaId: c, nome, responsavel, prazo, status })

const entregas: Entrega[] = [
    ent('e1', 'ci-tc-comercial', 'Kit de apresentação para apoiadores', 'Lucas Andrade', '2026-12-05', 'concluida'),
    ent('e2', 'ci-tc-comercial', 'Lista de empresas abordadas com retorno', 'Lucas Andrade', '2026-12-28', 'em_andamento'),
    ent('e3', 'ci-tc-comercial', 'Fechamento da venda de ingressos', 'Lucas Andrade', '2027-01-22', 'nao_iniciada'),
    ent('e4', 'ci-tc-gp', 'Plano de divulgação em turmas', 'Camila Teixeira', '2026-11-25', 'concluida'),
    ent('e5', 'ci-tc-gp', 'Registro de presença por curso', 'Camila Teixeira', '2026-12-20', 'em_andamento'),
    ent('e6', 'ci-tc-presidencia', 'Carta-convite aos palestrantes', 'Helena Duarte', '2026-11-20', 'concluida'),
    ent('e7', 'ci-tc-presidencia', 'Confirmação dos palestrantes restantes', 'Helena Duarte', '2027-01-08', 'em_andamento'),
    ent('e8', 'ci-tc-vp', 'Contratação de espaço e som', 'Rafael Moura', '2026-12-01', 'concluida'),
    ent('e9', 'ci-tc-vp', 'Prestação de contas do evento', 'Rafael Moura', '2027-02-05', 'nao_iniciada'),
    ent('e10', 'ci-tc-tecnologia', 'Formulário de inscrição no ar', 'Gabriel Rocha', '2026-11-05', 'concluida'),
    ent('e11', 'ci-tc-tecnologia', 'Credenciamento por QR code', 'Gabriel Rocha', '2026-11-20', 'concluida'),
    ent('e12', 'ci-pd-gp', 'Proposta de metas de diversidade', 'Camila Teixeira', '2026-12-18', 'em_andamento'),
    ent('e13', 'ci-pd-gp', 'Calendário de divulgação do processo seletivo', 'Camila Teixeira', '2026-12-30', 'nao_iniciada'),
    ent('e14', 'ci-pd-presidencia', 'Apresentação institucional para coordenações', 'Helena Duarte', '2026-12-22', 'em_andamento'),
    ent('e15', 'ci-sc-cs', 'Lista de clientes convidados', 'Thiago Farias', '2026-12-20', 'em_andamento'),
    ent('e16', 'ci-sc-cs', 'Roteiro das atividades da semana', 'Thiago Farias', '2027-01-15', 'nao_iniciada'),
    ent('e17', 'ci-sc-projetos', 'Cases selecionados', 'Beatriz Nogueira', '2026-12-18', 'concluida'),
    ent('e18', 'ci-sc-projetos', 'Apresentações finalizadas', 'Beatriz Nogueira', '2027-02-03', 'nao_iniciada'),
    ent('e19', 'ci-sc-comercial', 'Agenda de reuniões de relacionamento', 'Lucas Andrade', '2027-01-29', 'nao_iniciada'),
]

const ac = (
    id: string, o: string, nome: string, descricao: string, responsavel: string,
    prazo: string, entregavel: string, status: StatusAcao, observacoes = '',
): Acao => ({ id, objetivoNucleoId: o, nome, descricao, responsavel, prazo, entregavel, status, observacoes })

const acoes: Acao[] = [
    ac('a1', 'on-gp-diversidade', 'Levantar a composição atual por curso', 'Consolidar quantos membros há em cada curso.', 'Camila Teixeira', '2026-10-15', 'Planilha de composição por curso', 'concluida', 'Base usada também no painel mensal.'),
    ac('a2', 'on-gp-diversidade', 'Definir metas de diversidade para o próximo processo seletivo', 'Propor metas e validar com a diretoria.', 'Camila Teixeira', '2026-12-18', 'Documento de metas validado', 'em_andamento', 'Aguardando retorno da Presidência.'),
    ac('a3', 'on-gp-diversidade', 'Divulgar o processo seletivo em cursos pouco representados', 'Montar calendário e materiais por curso.', 'Camila Teixeira', '2026-12-30', 'Calendário de divulgação', 'nao_iniciada'),
    ac('a4', 'on-gp-diversidade', 'Revisar o formulário de inscrição para não excluir cursos', 'Garantir que todos os cursos apareçam na lista de opções.', 'Gabriel Rocha', '2026-11-28', 'Formulário revisado', 'concluida'),
    ac('a5', 'on-gp-composicao', 'Atualizar o painel de composição de dezembro', 'Incluir novos membros e desligamentos.', 'Camila Teixeira', '2026-12-20', 'Painel de dezembro', 'em_andamento'),
    ac('a6', 'on-gp-composicao', 'Compartilhar resumo da composição com a diretoria', 'Apresentar a evolução do ciclo.', 'Camila Teixeira', '2027-01-15', 'Resumo para a diretoria', 'nao_iniciada'),
    ac('a7', 'on-pres-articulacao', 'Reunião com centros acadêmicos', 'Apresentar a empresa e ouvir demandas.', 'Helena Duarte', '2026-12-12', 'Ata da reunião', 'concluida'),
    ac('a8', 'on-pres-articulacao', 'Reunião com coordenações de curso', 'Apresentar o processo seletivo e o Turbinar Carreiras.', 'Helena Duarte', '2027-01-20', 'Ata e contatos', 'em_andamento'),
    ac('a9', 'on-com-aproximacao', 'Mapear estudantes de outros cursos na base de contatos', 'Identificar contatos que não sejam do perfil habitual.', 'Lucas Andrade', '2026-12-10', 'Lista de contatos', 'concluida'),
    ac('a10', 'on-com-aproximacao', 'Convidar contatos para o Turbinar Carreiras', 'Mensagens individuais a estudantes de cursos diversos.', 'Lucas Andrade', '2027-01-15', 'Convites enviados', 'em_andamento', 'Ritmo abaixo do esperado.'),
    ac('a11', 'on-com-pagantes', 'Fechar apoio de empresas', 'Negociar apoio e ingressos corporativos.', 'Lucas Andrade', '2027-01-15', 'Apoios confirmados', 'em_andamento'),
    ac('a12', 'on-pres-palestrantes', 'Confirmar os últimos palestrantes', 'Contato direto com convidados pendentes.', 'Helena Duarte', '2027-01-08', 'Palestrantes confirmados', 'em_andamento'),
    ac('a13', 'on-gp-mobilizacao', 'Passar em turmas de cursos variados', 'Divulgação presencial em salas de aula.', 'Camila Teixeira', '2027-01-15', 'Registro de turmas visitadas', 'em_andamento'),
    ac('a14', 'on-cs-posentrega', 'Contatar clientes dos projetos entregues em outubro', 'Ligações de acompanhamento.', 'Thiago Farias', '2026-12-05', 'Registro de contatos', 'concluida'),
    ac('a15', 'on-cs-posentrega', 'Reenviar pesquisa de satisfação', 'Reforçar a pesquisa para quem não respondeu.', 'Thiago Farias', '2026-12-22', 'Pesquisa reenviada', 'em_andamento', 'Baixa taxa de resposta — risco para a meta.'),
    ac('a16', 'on-proj-prazos', 'Reunião semanal de acompanhamento de prazos', 'Revisar status dos projetos em andamento.', 'Beatriz Nogueira', '2027-02-12', 'Ata semanal', 'em_andamento'),
    ac('a17', 'on-esc-revisao', 'Listar escopos com histórico de aditivos', 'Levantar quais escopos mais mudaram.', 'Isadora Campos', '2026-12-12', 'Lista priorizada', 'concluida'),
    ac('a18', 'on-esc-revisao', 'Revisar os escopos priorizados', 'Reescrever pontos ambíguos.', 'Isadora Campos', '2027-02-05', 'Escopos revisados', 'em_andamento'),
    ac('a19', 'on-vp-fluxo', 'Fechar o caixa de dezembro', 'Conciliação e relatório mensal.', 'Rafael Moura', '2027-01-08', 'Relatório de fechamento', 'nao_iniciada'),
    ac('a20', 'on-com-carteira', 'Enviar propostas aos leads quentes', 'Priorizar contatos com maior chance de fechar.', 'Lucas Andrade', '2027-01-15', 'Propostas enviadas', 'em_andamento'),
    ac('a21', 'on-pres-alinhamento', 'Reunião de alinhamento financeiro de dezembro', 'Decidir prioridades de investimento.', 'Helena Duarte', '2026-12-10', 'Ata da reunião', 'concluida'),
    ac('a22', 'on-inov-mapeamento', 'Listar processos candidatos à padronização', 'Ouvir os núcleos sobre os processos mais usados.', 'Marina Lopes', '2027-01-10', 'Lista de processos', 'nao_iniciada'),
    ac('a23', 'on-esc-modelos', 'Reunir modelos de escopo existentes', 'Coletar modelos usados nos últimos projetos.', 'Isadora Campos', '2027-01-20', 'Pasta com modelos', 'nao_iniciada'),
    ac('a24', 'on-tec-painel', 'Conectar as planilhas de indicadores ao painel', 'Integração das fontes de dados.', 'Gabriel Rocha', '2027-01-20', 'Fontes integradas', 'em_andamento'),
    ac('a25', 'on-tec-painel', 'Publicar a primeira versão do painel', 'Versão inicial para a diretoria.', 'Gabriel Rocha', '2027-02-05', 'Painel publicado', 'nao_iniciada'),
    ac('a26', 'on-proj-kickoff', 'Criar o checklist de kickoff', 'Reunir boas práticas dos projetos anteriores.', 'Beatriz Nogueira', '2026-11-20', 'Checklist em PDF', 'concluida'),
    ac('a27', 'on-proj-kickoff', 'Aplicar o checklist nos novos projetos', 'Garantir uso em todo kickoff.', 'Beatriz Nogueira', '2027-01-29', 'Registro de uso por projeto', 'em_andamento'),
]

const propostas: Proposta[] = [
    {
        id: 'prop-painel-indicadores', nome: 'Painel automático de indicadores da empresa', nucleoId: 'tecnologia',
        descricao: 'Criar um painel único que se atualize sozinho com os indicadores de cada núcleo.',
        problema: 'Os indicadores estão em planilhas diferentes e demoram dias para serem consolidados.',
        justificativa: 'Com dados centralizados, a diretoria decide mais rápido e os núcleos economizam tempo.',
        resultadoEsperado: 'Consolidação dos indicadores em minutos, sem trabalho manual.',
        indicadoresSugeridos: 'Indicadores integrados ao painel; tempo de consolidação mensal.',
        responsavel: 'Gabriel Rocha', prazoEstimado: '2027-02-19', status: 'incorporada', enviadaEm: '2026-10-08',
        parecer: 'Aprovada e vinculada ao objetivo de padronização.', objetivoVinculadoId: 'obj-padronizacao',
    },
    {
        id: 'prop-kickoff', nome: 'Checklist de kickoff padronizado', nucleoId: 'projetos',
        descricao: 'Um roteiro único para abrir todo projeto, com responsáveis e combinados com o cliente.',
        problema: 'Cada projeto começa de um jeito diferente e alguns combinados se perdem.',
        justificativa: 'Padronizar a abertura reduz retrabalho e melhora a primeira impressão do cliente.',
        resultadoEsperado: 'Todos os projetos novos iniciados com o mesmo checklist.',
        indicadoresSugeridos: 'Percentual de projetos com checklist aplicado.',
        responsavel: 'Beatriz Nogueira', prazoEstimado: '2027-01-29', status: 'incorporada', enviadaEm: '2026-10-22',
        parecer: 'Incorporada como objetivo próprio do núcleo de Projetos.', objetivoVinculadoId: null,
    },
    {
        id: 'prop-regua-relacionamento', nome: 'Régua de relacionamento pós-projeto', nucleoId: 'customer-success',
        descricao: 'Sequência de contatos programados com o cliente nos 90 dias seguintes à entrega.',
        problema: 'Depois da entrega, o contato com o cliente depende de lembrança individual.',
        justificativa: 'Contatos regulares aumentam a chance de novos projetos e dão informação sobre a satisfação.',
        resultadoEsperado: 'Todo cliente com pelo menos três contatos no pós-entrega.',
        indicadoresSugeridos: 'Clientes com régua completa; respostas às pesquisas.',
        responsavel: 'Thiago Farias', prazoEstimado: '2027-02-12', status: 'aprovada', enviadaEm: '2026-11-18',
        parecer: 'Aprovada. Falta vincular a um objetivo institucional.',
    },
    {
        id: 'prop-trilha-acolhimento', nome: 'Trilha de acolhimento para membros de cursos pouco representados', nucleoId: 'gestao-pessoas',
        descricao: 'Programa de acolhimento nos primeiros meses para quem entra vindo de cursos menos comuns na empresa.',
        problema: 'Membros de cursos pouco representados relatam mais dificuldade de se sentir parte do grupo.',
        justificativa: 'Acolhimento melhora a permanência e reforça a diversidade conquistada no processo seletivo.',
        resultadoEsperado: 'Maior permanência e satisfação desses membros.',
        indicadoresSugeridos: 'Permanência após 6 meses; satisfação com o acolhimento (qualitativo).',
        responsavel: 'Camila Teixeira', prazoEstimado: '2027-02-26', status: 'em_analise', enviadaEm: '2026-12-02',
    },
    {
        id: 'prop-laboratorio-ideias', nome: 'Laboratório de ideias trimestral', nucleoId: 'inovacao',
        descricao: 'Encontro trimestral aberto para testar ideias de melhoria com qualquer membro.',
        problema: 'Boas ideias de membros de outros núcleos não têm um espaço claro para serem testadas.',
        justificativa: 'Cria um canal de experimentação e aproxima os núcleos.',
        resultadoEsperado: 'Duas ideias testadas por ciclo.',
        indicadoresSugeridos: 'Ideias apresentadas; ideias testadas.',
        responsavel: 'Marina Lopes', prazoEstimado: '2027-02-26', status: 'enviada', enviadaEm: '2026-12-11',
    },
    {
        id: 'prop-ligas', nome: 'Parceria com ligas acadêmicas', nucleoId: 'comercial',
        descricao: 'Aproximar a empresa de ligas acadêmicas para divulgar projetos e eventos.',
        problema: 'Pouco contato com grupos estudantis fora dos cursos tradicionais.',
        justificativa: 'Ligas concentram estudantes engajados de vários cursos.',
        resultadoEsperado: 'Parcerias formalizadas com ligas de diferentes áreas.',
        indicadoresSugeridos: 'Ligas contatadas; parcerias firmadas.',
        responsavel: 'Lucas Andrade', prazoEstimado: '2027-02-12', status: 'nao_aprovada', enviadaEm: '2026-11-05',
        parecer: 'Já coberta pelas articulações da Presidência. Sugerido apoiar a frente existente.',
    },
]

export function criarDadosDemo(): DadosEstrategia {
    return {
        versao: VERSAO_DADOS_DEMO,
        ciclo: { gestao: 'Gestão 2026/2027', ciclo: 'Ciclo 2', inicio: '2026-09-01', fim: '2027-02-28' },
        nucleos, objetivos, objetivosNucleo, indicadores, iniciativas,
        contribuicoesIniciativa, entregas, acoes, propostas,
    }
}
