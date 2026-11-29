-- Rejoindre l'autre carnet depuis un carnet créé par erreur.
-- Si l'on a déjà un carnet mais qu'il est vide (aucun café, aucune tasse, personne d'autre dedans),
-- on le quitte : il est supprimé et l'on rejoint celui du code. Un carnet qui contient quelque chose
-- n'est jamais remplacé (NOTEBOOK_NOT_EMPTY).
create or replace function public.join_notebook(p_code text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_id uuid;
  v_old uuid;
  v_taken text;
  v_person text;
begin
  if v_me is null then raise exception 'AUTH_REQUIRED'; end if;
  select n.id into v_id from public.notebooks n
    where n.code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'))
    for update;
  if v_id is null then raise exception 'INVALID_CODE'; end if;

  select m.notebook_id, m.person into v_old, v_person from public.members m where m.user_id = v_me;
  if v_old = v_id then return v_person; end if;
  if v_old is not null and (
    exists (select 1 from public.members m where m.notebook_id = v_old and m.user_id <> v_me)
    or exists (select 1 from public.coffees c where c.notebook_id = v_old)
    or exists (select 1 from public.cups u where u.notebook_id = v_old)
  ) then raise exception 'NOTEBOOK_NOT_EMPTY'; end if;

  select string_agg(m.person, ',') into v_taken from public.members m where m.notebook_id = v_id;
  if v_taken like '%,%' then raise exception 'NOTEBOOK_FULL'; end if;
  v_person := case when v_taken = 'valentin' then 'manon' else 'valentin' end;

  -- Le carnet vide part avec son appartenance (members.notebook_id … on delete cascade).
  if v_old is not null then delete from public.notebooks n where n.id = v_old; end if;
  insert into public.members (user_id, notebook_id, person) values (v_me, v_id, v_person);
  return v_person;
end $$;

revoke execute on function public.join_notebook(text) from public, anon;
grant execute on function public.join_notebook(text) to authenticated;
