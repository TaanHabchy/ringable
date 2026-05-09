create extension if not exists pgcrypto;

create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  name text not null,
  phone_number text not null,
  phone_digits text not null,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists friends_device_id_created_at_idx
  on public.friends (device_id, created_at desc);