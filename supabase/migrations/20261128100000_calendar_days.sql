-- Calendrier de l'Avent : chaque café garde ses numéros de case, chaque tasse le sachet d'où elle vient.
alter table public.coffees
  add column days int[] not null default '{}',
  add column collection text not null default '';
alter table public.cups
  add column day int check (day between 1 and 31);
