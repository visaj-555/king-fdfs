-- KING FDFS — Supabase schema (INOX Himalaya Mall, 266 seats)
-- Run manually in Supabase SQL Editor. Do not auto-execute.
-- One show, one theatre. Admin-only via email allowlist (max 2).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE public.admin_allowlist (
  email text PRIMARY KEY CHECK (email = lower(trim(email))),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.enforce_admin_allowlist_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF (SELECT count(*) FROM public.admin_allowlist) >= 2 THEN
    RAISE EXCEPTION 'Exactly two admins allowed';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_admin_allowlist_limit
BEFORE INSERT ON public.admin_allowlist
FOR EACH ROW EXECUTE FUNCTION public.enforce_admin_allowlist_limit();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_allowlist a
    WHERE a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE TABLE public.show (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT 'KING',
  venue text NOT NULL DEFAULT 'INOX Himalaya Mall · Ahmedabad',
  show_date date NOT NULL DEFAULT '2026-12-24',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX show_singleton ON public.show ((true));

INSERT INTO public.show (title, venue, show_date)
VALUES ('KING', 'INOX Himalaya Mall · Ahmedabad', '2026-12-24');

CREATE TABLE public.seats (
  id text PRIMARY KEY,
  row_label text NOT NULL,
  seat_number text NOT NULL,
  section text NOT NULL CHECK (section IN ('left', 'center', 'right')),
  bestseller boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'allocated', 'sold')),
  booking_id uuid NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX seats_status_idx ON public.seats (status);
CREATE INDEX seats_booking_id_idx ON public.seats (booking_id);

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_name text NOT NULL,
  contact text NULL,
  allocation_date date NOT NULL DEFAULT CURRENT_DATE,
  payment_status text NOT NULL DEFAULT 'Pending'
    CHECK (payment_status IN ('Pending', 'Paid', 'Not Applicable')),
  beverages boolean NOT NULL DEFAULT false,
  merchandise boolean NOT NULL DEFAULT false,
  screen_number text NULL,
  show_time text NULL,
  notes text NULL,
  created_by uuid NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz NULL
);

CREATE INDEX bookings_active_idx ON public.bookings (cancelled_at) WHERE cancelled_at IS NULL;
CREATE INDEX bookings_created_at_idx ON public.bookings (created_at DESC);

ALTER TABLE public.seats
  ADD CONSTRAINT seats_booking_id_fkey
  FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE SET NULL;

CREATE TABLE public.booking_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('created', 'updated', 'sold', 'cancelled')),
  actor_email text NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX booking_history_booking_id_idx ON public.booking_history (booking_id);
CREATE INDEX booking_history_created_at_idx ON public.booking_history (created_at DESC);

INSERT INTO public.seats (id, row_label, seat_number, section, bestseller)
VALUES
