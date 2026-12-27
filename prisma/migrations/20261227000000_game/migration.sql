-- A player may authenticate against a different database.
CREATE TABLE public.travelers (
    user_id uuid PRIMARY KEY,
    x real NOT NULL,
    z real NOT NULL,
    floor_y real
);

CREATE TABLE public.world (
    id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    fire_lit boolean NOT NULL DEFAULT true
);

INSERT INTO public.world DEFAULT VALUES;

-- Only the owning server role should have access by default.
REVOKE ALL ON public.travelers, public.world FROM PUBLIC;
ALTER TABLE public.travelers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.world ENABLE ROW LEVEL SECURITY;
