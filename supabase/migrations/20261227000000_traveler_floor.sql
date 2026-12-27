-- The same x/z can be on the covered street or the balcony above it.
-- NULL keeps the previous ground, deck and rooftop behavior for existing saves.
alter table public.travelers add column floor_y real;
