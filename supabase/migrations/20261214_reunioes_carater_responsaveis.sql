-- Reuniões — caráter, responsáveis e encerramento manual.
--
-- O que muda em relação a 20260924_reunioes_presenca_qr.sql:
--   * Cada reunião tem um CARÁTER (RN, RG, Evento MEJ...). O caráter diz qual
--     motivo do catálogo de pontuação vale para atraso e para falta — e,
--     portanto, quantos pontos a pessoa leva.
--   * A reunião tem RESPONSÁVEIS: quem pode abrir o QR code, ajustar quem
--     chegou e encerrar. A reunião não tem mais horário de encerramento:
--     quem encerra é o responsável.
--   * Ao encerrar, presentes/atrasados/faltas são fechados e a pontuação é
--     lançada automaticamente (ocorrência direta, sem passar pela aba de
--     pré-pontuados).
--   * O QR code abre 30 min antes do início; a tolerância é de 10 min
--     (limite_chegada = inicio + 10 min, calculado pelo servidor).

-- ── Caracteres ───────────────────────────────────────────────────────────
-- Cada caráter aponta para dois motivos do catálogo pontos_motivos_punicao
-- (um para atraso, outro para falta). Sem motivo configurado = não pontua.
create table if not exists reuniao_caracteres (
    id uuid primary key default gen_random_uuid(),
    nome text not null unique,
    motivo_atraso_id uuid null,
    motivo_falta_id uuid null,
    ativo boolean not null default true,
    criado_em timestamptz not null default now()
);

insert into reuniao_caracteres (nome) values ('RN'), ('RG'), ('Evento MEJ')
on conflict (nome) do nothing;

-- ── Reuniões ─────────────────────────────────────────────────────────────
alter table reunioes alter column encerramento drop not null;

-- O check original amarrava inicio <= limite_chegada < encerramento.
do $$
declare c record;
begin
    for c in
        select conname from pg_constraint
        where conrelid = 'reunioes'::regclass
          and contype = 'c'
          and pg_get_constraintdef(oid) ilike '%encerramento%'
    loop
        execute format('alter table reunioes drop constraint %I', c.conname);
    end loop;
end $$;

alter table reunioes drop constraint if exists reunioes_limite_apos_inicio;
alter table reunioes add constraint reunioes_limite_apos_inicio check (inicio <= limite_chegada);

alter table reunioes add column if not exists carater_id uuid null references reuniao_caracteres(id) on delete set null;
-- Cópia do que valia na criação: mudar o catálogo depois não altera
-- reuniões já marcadas nem as já encerradas.
alter table reunioes add column if not exists carater_nome text null;
alter table reunioes add column if not exists motivo_atraso text null;
alter table reunioes add column if not exists pontos_atraso integer not null default 0;
alter table reunioes add column if not exists motivo_falta text null;
alter table reunioes add column if not exists pontos_falta integer not null default 0;
alter table reunioes add column if not exists encerrada_em timestamptz null;
alter table reunioes add column if not exists encerrada_por uuid null references colaboradores(id) on delete set null;

-- ── Responsáveis ─────────────────────────────────────────────────────────
create table if not exists reuniao_responsaveis (
    reuniao_id uuid not null references reunioes(id) on delete cascade,
    colaborador_id uuid not null references colaboradores(id) on delete cascade,
    primary key (reuniao_id, colaborador_id)
);

create index if not exists idx_reuniao_responsaveis_colaborador on reuniao_responsaveis(colaborador_id);

-- ── Presenças ────────────────────────────────────────────────────────────
-- Ao encerrar, quem não confirmou ganha uma linha 'falta' (ou 'justificado',
-- quando tem ausência aprovada), para o histórico não depender de inferência.
alter table reuniao_presencas drop constraint if exists reuniao_presencas_situacao_check;
alter table reuniao_presencas add constraint reuniao_presencas_situacao_check
    check (situacao in ('presente','atrasado','falta','justificado'));

alter table reuniao_presencas drop constraint if exists reuniao_presencas_metodo_check;
alter table reuniao_presencas add constraint reuniao_presencas_metodo_check
    check (metodo in ('qr','codigo','manual','sistema'));

-- Quantos pontos a linha rendeu no encerramento (0 = não pontuou).
alter table reuniao_presencas add column if not exists pontos_aplicados integer not null default 0;
