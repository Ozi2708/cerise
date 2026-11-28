-- Cerise : un carnet partagé par deux personnes, Valentin et Manon.

create table public.notebooks (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  machine text not null default 'De''Longhi',
  grind_steps int not null default 13 check (grind_steps between 3 and 40),
  created_at timestamptz not null default now()
);

create table public.members (
  user_id uuid primary key references auth.users on delete cascade,
  notebook_id uuid not null references public.notebooks on delete cascade,
  person text not null check (person in ('valentin', 'manon')),
  created_at timestamptz not null default now(),
  unique (notebook_id, person)
);
create index members_notebook_idx on public.members (notebook_id);

create table public.coffees (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references public.notebooks on delete cascade,
  name text not null check (length(trim(name)) > 0),
  roaster text not null default '',
  origin text not null default '',
  region text not null default '',
  producer text not null default '',
  variety text not null default '',
  process text not null default '',
  altitude text not null default '',
  roast text not null default '' check (roast in ('', 'claire', 'moyenne', 'foncée')),
  roast_for text not null default '' check (roast_for in ('', 'espresso', 'filtre', 'omni')),
  roaster_notes text[] not null default '{}',
  flecks text[] not null default '{}',
  intensity jsonb,
  flavored boolean not null default false,
  roasted_on date,
  price numeric(8, 2),
  weight_g int,
  url text not null default '',
  rebuy boolean not null default false,
  favorite boolean not null default false,
  wishlist boolean not null default false,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  unique (id, notebook_id)
);
create index coffees_notebook_idx on public.coffees (notebook_id);
create index coffees_created_by_idx on public.coffees (created_by);

create table public.cups (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null,
  coffee_id uuid not null,
  person text not null check (person in ('valentin', 'manon')),
  verdict int not null check (verdict between 1 and 9),
  drink text not null,
  milk text,
  grind int not null check (grind between 1 and 40),
  strength int not null check (strength between 1 and 5),
  volume int not null check (volume between 15 and 300),
  temp text not null check (temp in ('basse', 'normale', 'haute', 'max')),
  intensity jsonb,
  jar jsonb,
  flecks text[],
  note text not null default '',
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  foreign key (coffee_id, notebook_id) references public.coffees (id, notebook_id) on delete cascade
);
create index cups_notebook_idx on public.cups (notebook_id);
create index cups_coffee_idx on public.cups (coffee_id, notebook_id);
create index cups_created_by_idx on public.cups (created_by);

-- Le carnet de la personne connectée.
create function public.my_notebook() returns uuid
language sql stable security definer set search_path = ''
as $$ select notebook_id from public.members where user_id = (select auth.uid()) $$;

-- Créer le carnet : la personne choisit qui elle est, reçoit un code à donner à l'autre.
create function public.create_notebook(p_person text) returns table (notebook_id uuid, code text)
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_code text;
  v_alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if (select auth.uid()) is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_person not in ('valentin', 'manon') then raise exception 'BAD_PERSON'; end if;
  if exists (select 1 from public.members m where m.user_id = (select auth.uid())) then raise exception 'ALREADY_MEMBER'; end if;
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.notebooks n where n.code = v_code);
  end loop;
  insert into public.notebooks (code) values (v_code) returning id into v_id;
  insert into public.members (user_id, notebook_id, person) values ((select auth.uid()), v_id, p_person);
  return query select v_id, v_code;
end $$;

-- Rejoindre avec le code : on prend la place restante.
create function public.join_notebook(p_code text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_taken text;
  v_person text;
begin
  if (select auth.uid()) is null then raise exception 'AUTH_REQUIRED'; end if;
  if exists (select 1 from public.members m where m.user_id = (select auth.uid())) then raise exception 'ALREADY_MEMBER'; end if;
  select n.id into v_id from public.notebooks n where n.code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
  if v_id is null then raise exception 'INVALID_CODE'; end if;
  select string_agg(m.person, ',') into v_taken from public.members m where m.notebook_id = v_id;
  if v_taken like '%,%' then raise exception 'NOTEBOOK_FULL'; end if;
  v_person := case when v_taken = 'valentin' then 'manon' else 'valentin' end;
  insert into public.members (user_id, notebook_id, person) values ((select auth.uid()), v_id, v_person);
  return v_person;
end $$;

revoke execute on function public.my_notebook() from public, anon;
revoke execute on function public.create_notebook(text) from public, anon;
revoke execute on function public.join_notebook(text) from public, anon;
grant execute on function public.my_notebook() to authenticated;
grant execute on function public.create_notebook(text) to authenticated;
grant execute on function public.join_notebook(text) to authenticated;

alter table public.notebooks enable row level security;
alter table public.members enable row level security;
alter table public.coffees enable row level security;
alter table public.cups enable row level security;

create policy "voir son carnet" on public.notebooks for select to authenticated using (id = (select public.my_notebook()));
create policy "régler son carnet" on public.notebooks for update to authenticated
  using (id = (select public.my_notebook())) with check (id = (select public.my_notebook()));
create policy "voir les membres" on public.members for select to authenticated using (notebook_id = (select public.my_notebook()));
create policy "cafés du carnet" on public.coffees for all to authenticated
  using (notebook_id = (select public.my_notebook())) with check (notebook_id = (select public.my_notebook()));
create policy "tasses du carnet" on public.cups for all to authenticated
  using (notebook_id = (select public.my_notebook())) with check (notebook_id = (select public.my_notebook()));

-- Le code ne se change pas depuis l'app.
revoke update on public.notebooks from authenticated;
grant update (machine, grind_steps) on public.notebooks to authenticated;

-- Mises à jour en direct entre les deux téléphones.
alter publication supabase_realtime add table public.coffees, public.cups, public.members;
