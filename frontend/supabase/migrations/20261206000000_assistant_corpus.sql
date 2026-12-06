-- Lung health assistant: curated corpus passages with embeddings.
-- Server access only. No questions, answers or other user data are stored.

create extension if not exists vector with schema extensions;

create table if not exists public.assistant_passages (
  id text primary key,
  source_id text not null,
  section text not null,
  content text not null,
  source jsonb not null,
  embedding extensions.halfvec(2048) not null,
  updated_at timestamptz not null default now()
);

create index if not exists assistant_passages_embedding_idx
  on public.assistant_passages using hnsw (embedding extensions.halfvec_cosine_ops);

-- No policies: only the service role, which bypasses RLS, can reach the table.
alter table public.assistant_passages enable row level security;
revoke all on public.assistant_passages from anon, authenticated;

create or replace function public.match_assistant_passages(
  query_embedding extensions.halfvec(2048),
  match_count int default 6
)
returns table (id text, source_id text, section text, content text, source jsonb, similarity float)
language sql
stable
set search_path = public, extensions
as $$
  select p.id, p.source_id, p.section, p.content, p.source,
         1 - (p.embedding <=> query_embedding) as similarity
  from public.assistant_passages p
  order by p.embedding <=> query_embedding
  limit greatest(1, least(coalesce(match_count, 6), 20));
$$;

revoke execute on function public.match_assistant_passages(extensions.halfvec, int) from public, anon, authenticated;
grant execute on function public.match_assistant_passages(extensions.halfvec, int) to service_role;
