-- 云端保存的表结构草稿（Postgres / Supabase 风格）。
-- 注意：这是设计草稿，没有在真实数据库里运行验证过；上线前要在测试库里跑一遍并核对行级权限。
create table designs (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  title text not null,
  state jsonb not null,                 -- 与页面里 getState() 的结构一致
  engine_version int not null default 1,-- 规则升级后据此提示用户重算
  is_public boolean not null default false,
  share_token text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table designs enable row level security;
create policy "owner full access" on designs for all
  using (owner = auth.uid()) with check (owner = auth.uid());
create policy "public read" on designs for select using (is_public);
