// Reuniões com presença por QR code — regras compartilhadas pelas rotas de
// API e pelo agendador. Só roda no servidor (usa AUTH_SECRET).
// Ver supabase/migrations/20260924_reunioes_presenca_qr.sql e
// 20261214_reunioes_carater_responsaveis.sql.
//
// Fases de uma reunião (sempre comparadas no servidor, nunca no relógio do
// celular do membro):
//   antes de (início − 30 min)  → agendada: QR code ainda não liberado
//   até limite_chegada          → QR code aceito, membro fica "presente"
//                                 (limite_chegada = início + 10 min)
//   depois do limite            → só o código de atraso, membro fica
//                                 "atrasado"; o responsável também pode
//                                 mudar a situação de cada pessoa à mão
//   encerrada                   → só o responsável encerra (não há horário
//                                 de encerramento). Ao encerrar, quem não
//                                 confirmou vira falta e atrasos/faltas
//                                 são pontuados automaticamente.
import { createHmac, timingSafeEqual } from 'crypto'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { createAdminSupabaseClient } from '@/lib/supabase-admin'
import { CARGO_FANTASMA } from '@/lib/cargos'
import { paginaPermitida } from '@/lib/access-control'
import { isSchemaDesatualizado, type ErroPostgrest } from '@/lib/db-compat'

export const PAGINA_GESTAO_REUNIOES = '/reunioes-management'

// O QR muda a cada 30s: uma foto do QR mandada no grupo para quem não está
// na sala para de funcionar em pouco tempo. A tolerância de algumas janelas
// cobre quem leu o QR e precisou fazer login antes de confirmar.
export const JANELA_QR_MS = 30_000
const JANELAS_TOLERADAS = 4

// QR code liberado 30 min antes do início; tolerância de 10 min depois.
export const ABERTURA_ANTECIPADA_MS = 30 * 60_000
export const TOLERANCIA_MS = 10 * 60_000

const FUSO = 'America/Sao_Paulo'

export type FaseReuniao = 'agendada' | 'qr' | 'codigo' | 'encerrada' | 'cancelada'

export interface Reuniao {
    id: string
    titulo: string
    descricao: string | null
    local: string | null
    inicio: string
    limite_chegada: string
    // Só preenchido em reuniões criadas antes do encerramento manual.
    encerramento: string | null
    status: 'agendada' | 'cancelada'
    criado_por: string | null
    faltas_processadas_em: string | null
    criado_em: string
    carater_id: string | null
    carater_nome: string | null
    motivo_atraso: string | null
    pontos_atraso: number
    motivo_falta: string | null
    pontos_falta: number
    encerrada_em: string | null
    encerrada_por: string | null
}

function segredo(): string {
    const s = process.env.AUTH_SECRET
    if (!s) throw new Error('AUTH_SECRET não configurado — necessário para gerar o QR code das reuniões.')
    return s
}

function hmac(mensagem: string): Buffer {
    return createHmac('sha256', segredo()).update(mensagem).digest()
}

function janelaAtual(agora = Date.now()): number {
    return Math.floor(agora / JANELA_QR_MS)
}

function tokenDaJanela(reuniaoId: string, janela: number): string {
    return hmac(`reuniao-qr:${reuniaoId}:${janela}`).toString('base64url').slice(0, 22)
}

export function tokenQrAtual(reuniaoId: string, agora = Date.now()) {
    const janela = janelaAtual(agora)
    return {
        token: tokenDaJanela(reuniaoId, janela),
        expiraEm: (janela + 1) * JANELA_QR_MS,
    }
}

function iguais(a: string, b: string): boolean {
    const ba = Buffer.from(a)
    const bb = Buffer.from(b)
    return ba.length === bb.length && timingSafeEqual(ba, bb)
}

export function tokenQrValido(reuniaoId: string, token: string, agora = Date.now()): boolean {
    const janela = janelaAtual(agora)
    for (let i = 0; i <= JANELAS_TOLERADAS; i++) {
        if (iguais(tokenDaJanela(reuniaoId, janela - i), token)) return true
    }
    return false
}

// Código numérico de 6 dígitos, fixo por reunião, exibido na tela do
// organizador só depois do limite de chegada.
export function codigoAtraso(reuniaoId: string): string {
    const n = hmac(`reuniao-codigo:${reuniaoId}`).readUInt32BE(0) % 1_000_000
    return String(n).padStart(6, '0')
}

export function codigoAtrasoValido(reuniaoId: string, codigo: string): boolean {
    return iguais(codigoAtraso(reuniaoId), codigo.replace(/\D/g, ''))
}

export function faseReuniao(
    r: Pick<Reuniao, 'status' | 'inicio' | 'limite_chegada' | 'encerramento' | 'encerrada_em'>,
    agora = Date.now(),
): FaseReuniao {
    if (r.status === 'cancelada') return 'cancelada'
    if (r.encerrada_em) return 'encerrada'
    // Reuniões antigas ainda encerram sozinhas no horário gravado.
    if (r.encerramento && agora >= new Date(r.encerramento).getTime()) return 'encerrada'
    if (agora < new Date(r.inicio).getTime() - ABERTURA_ANTECIPADA_MS) return 'agendada'
    if (agora < new Date(r.limite_chegada).getTime()) return 'qr'
    return 'codigo'
}

export function dataReuniaoLabel(iso: string): string {
    return new Date(iso).toLocaleDateString('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit', year: 'numeric' })
}

// YYYY-MM-DD no fuso de Brasília — mesmo formato de ausencias.data_ida/volta.
function dataIso(iso: string): string {
    return new Date(iso).toLocaleDateString('en-CA', { timeZone: FUSO })
}

export function descricaoPrePontuacao(r: Pick<Reuniao, 'titulo' | 'inicio'>, tipo: 'atraso' | 'falta'): string {
    const rotulo = tipo === 'atraso' ? 'Atraso na reunião' : 'Falta na reunião'
    return `${rotulo}: ${r.titulo} - ${dataReuniaoLabel(r.inicio)}`
}

// Sem a migração, o erro cru do PostgREST não diz o que fazer — este diz.
export function mensagemErroBanco(error: ErroPostgrest, acao: string): string {
    if (isSchemaDesatualizado(error)) {
        return 'O banco ainda não tem as tabelas/colunas de reuniões. Aplique as migrações supabase/migrations/20260924_reunioes_presenca_qr.sql e 20261214_reunioes_carater_responsaveis.sql e tente de novo.'
    }
    return `Erro ao ${acao}: ${error.message}`
}

// Mesmo corte do RouteGuard/AppSidebar: admin vê tudo, paginas_permitidas
// null significa "sem restrição", senão a página precisa estar liberada.
export async function podeGerenciarReunioes(colaboradorId: string | undefined, role: string | undefined): Promise<boolean> {
    if ((role || '').toUpperCase() === 'ADMIN') return true
    if (!colaboradorId) return false
    const supabase = createServerSupabaseClient()
    const { data } = await supabase
        .from('colaboradores')
        .select('cargo_atual, nucleo_atual, paginas_permitidas')
        .eq('id', colaboradorId)
        .single()
    return paginaPermitida(PAGINA_GESTAO_REUNIOES, data, role)
}

// pontos_pre_pontuacao e ocorrencias têm RLS que recusa gravação com a chave
// anon ("nova linha viola a política de segurança em nível de linha"). As
// gravações feitas pelo servidor usam a chave service_role quando ela está
// configurada (SUPABASE_SERVICE_ROLE_KEY no Coolify); sem ela, cai na anon.
export function clientePrePontuacao() {
    return createAdminSupabaseClient() ?? createServerSupabaseClient()
}

// Quem pode abrir o QR code, ajustar presenças e encerrar: gestão de
// reuniões (admin/liderança/Gestão de Pessoas) ou um dos responsáveis
// escolhidos na criação da reunião.
export async function podeConduzirReuniao(reuniaoId: string, colaboradorId: string | undefined, role: string | undefined): Promise<boolean> {
    if (await podeGerenciarReunioes(colaboradorId, role)) return true
    if (!colaboradorId) return false
    const { data } = await createServerSupabaseClient()
        .from('reuniao_responsaveis')
        .select('colaborador_id')
        .eq('reuniao_id', reuniaoId)
        .eq('colaborador_id', colaboradorId)
        .maybeSingle()
    return !!data
}

export interface ResultadoEncerramento {
    presentes: number
    atrasados: number
    faltas: number
    justificados: number
    // Pessoas que deveriam ter sido pontuadas mas a gravação falhou — o
    // responsável precisa pontuar à mão em Gestão de Pontos.
    falhas: string[]
}

async function lancarOcorrencia(
    supabase: ReturnType<typeof clientePrePontuacao>,
    colaboradorId: string,
    cargo: string | null,
    motivo: string,
    descricao: string,
    pontos: number,
): Promise<boolean> {
    const { error } = await supabase.from('ocorrencias').insert({
        colaborador_id: colaboradorId,
        data: new Date().toISOString(),
        cargo_na_epoca: cargo || 'Colaborador',
        motivo,
        descricao,
        pontuacao: pontos,
    })
    if (error) {
        console.error('[reunioes] Falha ao lançar ocorrência', colaboradorId, error.message)
        return false
    }
    // Mesmo acerto que a tela de pontuação faz: o saldo do membro sobe junto.
    const { data: colab } = await supabase.from('colaboradores').select('pontos_negativos').eq('id', colaboradorId).single()
    const { error: saldoErr } = await supabase
        .from('colaboradores')
        .update({ pontos_negativos: (colab?.pontos_negativos || 0) + pontos })
        .eq('id', colaboradorId)
    if (saldoErr) console.error('[reunioes] Ocorrência lançada, mas o saldo não foi atualizado', colaboradorId, saldoErr.message)
    return true
}

// Fecha a reunião: quem não confirmou vira falta (ou "justificado", se tem
// ausência aprovada no dia) e atrasos/faltas são pontuados de acordo com o
// caráter da reunião. Idempotente: a reunião é "reivindicada" com um UPDATE
// condicional antes de qualquer gravação, então dois cliques/execuções
// simultâneas não pontuam em dobro. Devolve null se já estava processada.
export async function fecharReuniao(reuniao: Reuniao, encerradaPor: string | null): Promise<ResultadoEncerramento | null> {
    const supabase = clientePrePontuacao()
    const agoraIso = new Date().toISOString()

    const { data: reivindicada } = await supabase
        .from('reunioes')
        .update({
            faltas_processadas_em: agoraIso,
            encerrada_em: reuniao.encerrada_em ?? reuniao.encerramento ?? agoraIso,
            encerrada_por: encerradaPor,
        })
        .eq('id', reuniao.id)
        .is('faltas_processadas_em', null)
        .select('id')
    if (!reivindicada?.length) return null

    const dia = dataIso(reuniao.inicio)
    const [{ data: participantes }, { data: presencas }, { data: ausencias }] = await Promise.all([
        supabase
            .from('reuniao_participantes')
            .select('colaborador_id, colaboradores(status, cargo_atual)')
            .eq('reuniao_id', reuniao.id),
        supabase.from('reuniao_presencas').select('colaborador_id, situacao').eq('reuniao_id', reuniao.id),
        // Ausência aprovada cobrindo o dia da reunião não gera falta.
        supabase
            .from('ausencias')
            .select('colaborador_id')
            .eq('status', 'APROVADA')
            .lte('data_ida', dia)
            .gte('data_volta', dia),
    ])

    const situacaoPor = new Map((presencas || []).map((p: any) => [p.colaborador_id, p.situacao as string]))
    const ausentesJustificados = new Set((ausencias || []).map((a: any) => a.colaborador_id))
    const elegiveis = (participantes || []).filter(
        (p: any) => p.colaboradores?.status !== 'Desligado' && p.colaboradores?.cargo_atual !== CARGO_FANTASMA,
    ) as any[]

    const resultado: ResultadoEncerramento = { presentes: 0, atrasados: 0, faltas: 0, justificados: 0, falhas: [] }
    // Reuniões criadas antes do caráter seguem o fluxo antigo: pré-pontuação
    // pendente para a gestão confirmar.
    const modoAntigo = !reuniao.carater_id
    const rotulo = (tipo: 'atraso' | 'falta') => descricaoPrePontuacao(reuniao, tipo)
    const linhasFalta: any[] = []
    const preFaltas: any[] = []

    for (const p of elegiveis) {
        const id = p.colaborador_id as string
        const cargo = p.colaboradores?.cargo_atual ?? null
        const situacao = situacaoPor.get(id)

        if (situacao === 'presente') { resultado.presentes++; continue }

        if (situacao === 'atrasado') {
            resultado.atrasados++
            if (!modoAntigo && reuniao.pontos_atraso > 0 && reuniao.motivo_atraso) {
                const ok = await lancarOcorrencia(supabase, id, cargo, reuniao.motivo_atraso, rotulo('atraso'), reuniao.pontos_atraso)
                if (ok) await supabase.from('reuniao_presencas').update({ pontos_aplicados: reuniao.pontos_atraso }).eq('reuniao_id', reuniao.id).eq('colaborador_id', id)
                else resultado.falhas.push(id)
            }
            continue
        }

        if (ausentesJustificados.has(id)) {
            resultado.justificados++
            if (!modoAntigo) linhasFalta.push({ reuniao_id: reuniao.id, colaborador_id: id, situacao: 'justificado', metodo: 'sistema', registrado_em: agoraIso })
            continue
        }

        resultado.faltas++
        if (modoAntigo) {
            preFaltas.push({ colaborador_id: id, reuniao_id: reuniao.id, descricao: rotulo('falta'), origem: 'auto', status: 'PENDENTE' })
            continue
        }
        let aplicados = 0
        if (reuniao.pontos_falta > 0 && reuniao.motivo_falta) {
            const ok = await lancarOcorrencia(supabase, id, cargo, reuniao.motivo_falta, rotulo('falta'), reuniao.pontos_falta)
            if (ok) aplicados = reuniao.pontos_falta
            else resultado.falhas.push(id)
        }
        linhasFalta.push({ reuniao_id: reuniao.id, colaborador_id: id, situacao: 'falta', metodo: 'sistema', registrado_em: agoraIso, pontos_aplicados: aplicados })
    }

    if (linhasFalta.length > 0) {
        const { error } = await supabase.from('reuniao_presencas').upsert(linhasFalta)
        if (error) console.error('[reunioes] Falha ao registrar faltas da reunião', reuniao.id, error.message)
    }
    if (preFaltas.length > 0) {
        const { error } = await supabase.from('pontos_pre_pontuacao').insert(preFaltas)
        if (error) console.error('[reunioes] Falha ao gerar faltas da reunião', reuniao.id, error.message)
    }
    return resultado
}

// Reuniões antigas (com horário de encerramento gravado) continuam se
// encerrando sozinhas; as novas só encerram pelo responsável.
export async function processarReunioesEncerradas(): Promise<number> {
    const supabase = clientePrePontuacao()
    const { data: pendentes, error } = await supabase
        .from('reunioes')
        .select('*')
        .eq('status', 'agendada')
        .is('faltas_processadas_em', null)
        .is('carater_id', null)
        .lt('encerramento', new Date().toISOString())
    if (error || !pendentes?.length) return 0

    let total = 0
    for (const reuniao of pendentes as Reuniao[]) {
        const r = await fecharReuniao(reuniao, null)
        if (r) total += r.faltas
    }
    return total
}
