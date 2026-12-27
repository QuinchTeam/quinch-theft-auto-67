-- Only the game server writes gameplay data. Authenticated browsers have no direct access.
create table public.travelers (
    user_id uuid primary key references auth.users(id) on delete cascade,
    x real not null,
    z real not null
);

create table public.world (
    id smallint primary key default 1 check (id = 1),
    fire_lit boolean not null default true
);

insert into public.world default values;
alter table public.travelers enable row level security;
alter table public.world enable row level security;
revoke all on public.travelers, public.world from public, anon, authenticated;
grant select, insert, update on public.travelers to service_role;
grant select, update on public.world to service_role;
