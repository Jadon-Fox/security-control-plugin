-- Scan results and human triage for the security console.
-- Scans are produced by the `scc` CLI; the app only stores and shows them.
-- Triage is keyed by the scanner's stable fingerprint. The scanner never marks
-- a finding mitigated or accepted; only a signed-in person does, with a note.

create table if not exists scans (
  id          text primary key,
  user_id     text not null,
  root_label  text not null,
  kind        text not null check (kind in ('app', 'host', 'both')),
  online      boolean not null default false,
  status      text not null check (status in ('running', 'done', 'error')),
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  error       text,
  report      jsonb
);

create index if not exists scans_user_started_idx on scans (user_id, started_at desc);

create table if not exists triage (
  user_id     text not null,
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{32}$'),
  status      text not null check (status in ('open', 'accepted', 'false_positive')),
  note        text not null default '' check (char_length(note) <= 500),
  updated_at  timestamptz not null default now(),
  primary key (user_id, fingerprint)
);
