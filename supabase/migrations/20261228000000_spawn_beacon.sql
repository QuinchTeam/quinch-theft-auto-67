-- Existing characters start without a beacon. Keep its coordinates separate
-- from the last safe logout position, including the supporting floor.
ALTER TABLE public.travelers
    ADD COLUMN beacon_x double precision,
    ADD COLUMN beacon_y double precision,
    ADD COLUMN beacon_z double precision,
    ADD COLUMN beacon_health integer,
    ADD CONSTRAINT travelers_beacon_complete CHECK (
        num_nonnulls(beacon_x, beacon_y, beacon_z, beacon_health) IN (0, 4)
        AND (beacon_health IS NULL OR beacon_health > 0)
    );
