// Skema persis plan.md "Model Data". Semua waktu disimpan ISO 8601 UTC.
export const SKEMA_SQL = `
create table if not exists magma_token (
  id integer primary key check (id = 1),
  token text,
  expired_at text,
  last_login_at text,
  last_login_ok integer,
  tidak_aktif integer not null default 0
);
create table if not exists magma_snapshot (
  id integer primary key,
  request_key text unique not null,
  endpoint text not null,
  params_json text not null,
  volcano_code text,
  http_status integer not null,
  retrieved_at text not null,
  payload_json text not null
);
create table if not exists magma_usage (
  day_utc text primary key,
  request_count integer not null default 0
);
create table if not exists facilitator_code (
  id integer primary key,
  label text not null,
  code_hash text not null,
  salt text not null,
  expires_at text not null,
  revoked_at text,
  created_at text not null
);
create table if not exists auth_session (
  token_hash text primary key,
  role text not null check (role in ('admin', 'fasil')),
  facilitator_code_id integer,
  expires_at text not null
);
create table if not exists scenario_state (
  scenario_id text primary key,
  file_hash text not null,
  published integer not null default 0,
  validated_at text,
  validation_json text
);
create table if not exists session (
  id text primary key,
  room_code text unique not null,
  scenario_id text not null,
  facilitator_code_id integer,
  stage_index integer not null default 0,
  phase text not null,
  phase_deadline text,
  created_at text not null,
  last_active_at text not null,
  closed_at text
);
create table if not exists participant (
  id text primary key,
  session_id text not null,
  device_id text not null,
  role text not null,
  joined_at text not null,
  unique (session_id, device_id)
);
-- Kapan voting tiap tahap dikunci. Dipakai agar peserta yang gabung sesudahnya tidak dihitung "tidak menjawab".
-- Tabel baru (create if not exists): aman untuk db lama; tahap tanpa catatan menghitung semua peserta.
create table if not exists stage_lock (
  session_id text not null,
  stage_index integer not null,
  locked_at text not null,
  primary key (session_id, stage_index)
);
create table if not exists vote (
  session_id text not null,
  stage_index integer not null,
  participant_id text not null,
  option_id text not null,
  updated_at text not null,
  primary key (session_id, stage_index, participant_id)
);
`;
