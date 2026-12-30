-- NULL distinguishes a legacy save from a player who chose the default loadout.
-- Keep the existing row and import that account's browser settings on first join.
ALTER TABLE public.travelers
    ADD COLUMN preferences jsonb,
    ADD CONSTRAINT travelers_preferences_object CHECK (jsonb_typeof(preferences) = 'object');
