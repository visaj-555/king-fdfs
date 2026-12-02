-- KING FDFS — Supabase schema (INOX Himalaya Mall, 266 seats)
-- Idempotent: safe if objects already exist from a manual SQL Editor run.
-- One show, one theatre. Admin-only via email allowlist (max 2).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.admin_allowlist (
  email text PRIMARY KEY CHECK (email = lower(trim(email))),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.enforce_admin_allowlist_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $fn$
BEGIN
  IF (SELECT count(*) FROM public.admin_allowlist) >= 2 THEN
    RAISE EXCEPTION 'Exactly two admins allowed';
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_admin_allowlist_limit ON public.admin_allowlist;
CREATE TRIGGER trg_admin_allowlist_limit
BEFORE INSERT ON public.admin_allowlist
FOR EACH ROW EXECUTE FUNCTION public.enforce_admin_allowlist_limit();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $fn$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_allowlist a
    WHERE a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$fn$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE TABLE IF NOT EXISTS public.show (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT 'KING',
  venue text NOT NULL DEFAULT 'INOX Himalaya Mall · Ahmedabad',
  show_date date NOT NULL DEFAULT '2026-12-24',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS show_singleton ON public.show ((true));

INSERT INTO public.show (title, venue, show_date)
SELECT 'KING', 'INOX Himalaya Mall · Ahmedabad', DATE '2026-12-24'
WHERE NOT EXISTS (SELECT 1 FROM public.show);

CREATE TABLE IF NOT EXISTS public.seats (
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

CREATE INDEX IF NOT EXISTS seats_status_idx ON public.seats (status);
CREATE INDEX IF NOT EXISTS seats_booking_id_idx ON public.seats (booking_id);

CREATE TABLE IF NOT EXISTS public.bookings (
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

CREATE INDEX IF NOT EXISTS bookings_active_idx ON public.bookings (cancelled_at) WHERE cancelled_at IS NULL;
CREATE INDEX IF NOT EXISTS bookings_created_at_idx ON public.bookings (created_at DESC);

DO $fn$
BEGIN
  ALTER TABLE public.seats
    ADD CONSTRAINT seats_booking_id_fkey
    FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$fn$;

CREATE TABLE IF NOT EXISTS public.booking_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('created', 'updated', 'sold', 'cancelled')),
  actor_email text NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS booking_history_booking_id_idx ON public.booking_history (booking_id);
CREATE INDEX IF NOT EXISTS booking_history_created_at_idx ON public.booking_history (created_at DESC);

INSERT INTO public.seats (id, row_label, seat_number, section, bestseller)
VALUES
  ('A01', 'A', '01', 'left', false),
  ('A02', 'A', '02', 'left', false),
  ('A03', 'A', '03', 'left', false),
  ('A04', 'A', '04', 'left', false),
  ('A05', 'A', '05', 'left', false),
  ('A06', 'A', '06', 'left', false),
  ('A07', 'A', '07', 'left', false),
  ('A08', 'A', '08', 'left', false),
  ('A09', 'A', '09', 'left', false),
  ('A10', 'A', '10', 'center', false),
  ('A11', 'A', '11', 'center', false),
  ('A12', 'A', '12', 'center', false),
  ('A13', 'A', '13', 'center', false),
  ('A14', 'A', '14', 'center', false),
  ('A15', 'A', '15', 'right', false),
  ('A16', 'A', '16', 'right', false),
  ('A17', 'A', '17', 'right', false),
  ('A18', 'A', '18', 'right', false),
  ('A19', 'A', '19', 'right', false),
  ('A20', 'A', '20', 'right', false),
  ('A21', 'A', '21', 'right', false),
  ('A22', 'A', '22', 'right', false),
  ('A23', 'A', '23', 'right', false),
  ('A24', 'A', '24', 'right', false),
  ('B01', 'B', '01', 'left', false),
  ('B02', 'B', '02', 'left', false),
  ('B03', 'B', '03', 'left', false),
  ('B04', 'B', '04', 'center', false),
  ('B05', 'B', '05', 'center', false),
  ('B06', 'B', '06', 'center', false),
  ('B07', 'B', '07', 'center', false),
  ('B08', 'B', '08', 'center', false),
  ('B09', 'B', '09', 'center', false),
  ('B10', 'B', '10', 'center', false),
  ('B11', 'B', '11', 'center', false),
  ('B12', 'B', '12', 'center', false),
  ('B13', 'B', '13', 'center', false),
  ('B14', 'B', '14', 'center', false),
  ('B15', 'B', '15', 'right', false),
  ('B16', 'B', '16', 'right', false),
  ('B17', 'B', '17', 'right', false),
  ('B18', 'B', '18', 'right', false),
  ('B19', 'B', '19', 'right', false),
  ('C01', 'C', '01', 'left', false),
  ('C02', 'C', '02', 'left', false),
  ('C03', 'C', '03', 'left', false),
  ('C04', 'C', '04', 'center', false),
  ('C05', 'C', '05', 'center', false),
  ('C06', 'C', '06', 'center', false),
  ('C07', 'C', '07', 'center', false),
  ('C08', 'C', '08', 'center', false),
  ('C09', 'C', '09', 'center', false),
  ('C10', 'C', '10', 'center', false),
  ('C11', 'C', '11', 'center', false),
  ('C12', 'C', '12', 'center', false),
  ('C13', 'C', '13', 'center', false),
  ('C14', 'C', '14', 'center', false),
  ('C15', 'C', '15', 'right', false),
  ('C16', 'C', '16', 'right', false),
  ('C17', 'C', '17', 'right', false),
  ('C18', 'C', '18', 'right', false),
  ('C19', 'C', '19', 'right', false),
  ('D01', 'D', '01', 'left', false),
  ('D02', 'D', '02', 'left', false),
  ('D03', 'D', '03', 'left', false),
  ('D04', 'D', '04', 'center', false),
  ('D05', 'D', '05', 'center', false),
  ('D06', 'D', '06', 'center', false),
  ('D07', 'D', '07', 'center', false),
  ('D08', 'D', '08', 'center', false),
  ('D09', 'D', '09', 'center', false),
  ('D10', 'D', '10', 'center', false),
  ('D11', 'D', '11', 'center', false),
  ('D12', 'D', '12', 'center', false),
  ('D13', 'D', '13', 'center', false),
  ('D14', 'D', '14', 'center', false),
  ('D15', 'D', '15', 'right', false),
  ('D16', 'D', '16', 'right', false),
  ('D17', 'D', '17', 'right', false),
  ('D18', 'D', '18', 'right', false),
  ('D19', 'D', '19', 'right', false),
  ('E01', 'E', '01', 'left', false),
  ('E02', 'E', '02', 'left', false),
  ('E03', 'E', '03', 'left', false),
  ('E04', 'E', '04', 'center', false),
  ('E05', 'E', '05', 'center', false),
  ('E06', 'E', '06', 'center', false),
  ('E07', 'E', '07', 'center', false),
  ('E08', 'E', '08', 'center', false),
  ('E09', 'E', '09', 'center', false),
  ('E10', 'E', '10', 'center', false),
  ('E11', 'E', '11', 'center', false),
  ('E12', 'E', '12', 'center', false),
  ('E13', 'E', '13', 'center', false),
  ('E14', 'E', '14', 'center', false),
  ('E15', 'E', '15', 'right', false),
  ('E16', 'E', '16', 'right', false),
  ('E17', 'E', '17', 'right', false),
  ('E18', 'E', '18', 'right', false),
  ('E19', 'E', '19', 'right', false),
  ('F04', 'F', '04', 'center', false),
  ('F05', 'F', '05', 'center', false),
  ('F06', 'F', '06', 'center', false),
  ('F07', 'F', '07', 'center', false),
  ('F08', 'F', '08', 'center', false),
  ('F09', 'F', '09', 'center', false),
  ('F10', 'F', '10', 'center', false),
  ('F11', 'F', '11', 'center', false),
  ('F12', 'F', '12', 'center', false),
  ('F13', 'F', '13', 'center', false),
  ('F14', 'F', '14', 'center', false),
  ('F15', 'F', '15', 'right', false),
  ('F16', 'F', '16', 'right', false),
  ('F17', 'F', '17', 'right', false),
  ('F18', 'F', '18', 'right', false),
  ('F19', 'F', '19', 'right', false),
  ('G04', 'G', '04', 'center', false),
  ('G05', 'G', '05', 'center', false),
  ('G06', 'G', '06', 'center', false),
  ('G07', 'G', '07', 'center', false),
  ('G08', 'G', '08', 'center', false),
  ('G09', 'G', '09', 'center', false),
  ('G10', 'G', '10', 'center', false),
  ('G11', 'G', '11', 'center', false),
  ('G12', 'G', '12', 'center', false),
  ('G13', 'G', '13', 'center', false),
  ('G14', 'G', '14', 'center', false),
  ('G15', 'G', '15', 'right', false),
  ('G16', 'G', '16', 'right', false),
  ('G17', 'G', '17', 'right', false),
  ('G18', 'G', '18', 'right', false),
  ('G19', 'G', '19', 'right', false),
  ('H04', 'H', '04', 'center', false),
  ('H05', 'H', '05', 'center', false),
  ('H06', 'H', '06', 'center', false),
  ('H07', 'H', '07', 'center', false),
  ('H08', 'H', '08', 'center', true),
  ('H09', 'H', '09', 'center', true),
  ('H10', 'H', '10', 'center', true),
  ('H11', 'H', '11', 'center', true),
  ('H12', 'H', '12', 'center', false),
  ('H13', 'H', '13', 'center', false),
  ('H14', 'H', '14', 'center', false),
  ('H15', 'H', '15', 'right', false),
  ('H16', 'H', '16', 'right', false),
  ('H17', 'H', '17', 'right', false),
  ('H18', 'H', '18', 'right', false),
  ('H19', 'H', '19', 'right', false),
  ('I04', 'I', '04', 'center', false),
  ('I05', 'I', '05', 'center', false),
  ('I06', 'I', '06', 'center', false),
  ('I07', 'I', '07', 'center', false),
  ('I08', 'I', '08', 'center', true),
  ('I09', 'I', '09', 'center', true),
  ('I10', 'I', '10', 'center', true),
  ('I11', 'I', '11', 'center', true),
  ('I12', 'I', '12', 'center', false),
  ('I13', 'I', '13', 'center', false),
  ('I14', 'I', '14', 'center', false),
  ('I15', 'I', '15', 'right', false),
  ('I16', 'I', '16', 'right', false),
  ('I17', 'I', '17', 'right', false),
  ('I18', 'I', '18', 'right', false),
  ('I19', 'I', '19', 'right', false),
  ('J04', 'J', '04', 'center', false),
  ('J05', 'J', '05', 'center', false),
  ('J06', 'J', '06', 'center', false),
  ('J07', 'J', '07', 'center', false),
  ('J08', 'J', '08', 'center', true),
  ('J09', 'J', '09', 'center', true),
  ('J10', 'J', '10', 'center', true),
  ('J11', 'J', '11', 'center', true),
  ('J12', 'J', '12', 'center', false),
  ('J13', 'J', '13', 'center', false),
  ('J14', 'J', '14', 'center', false),
  ('J15', 'J', '15', 'right', false),
  ('J16', 'J', '16', 'right', false),
  ('J17', 'J', '17', 'right', false),
  ('J18', 'J', '18', 'right', false),
  ('J19', 'J', '19', 'right', false),
  ('K04', 'K', '04', 'center', false),
  ('K05', 'K', '05', 'center', false),
  ('K06', 'K', '06', 'center', false),
  ('K07', 'K', '07', 'center', false),
  ('K08', 'K', '08', 'center', true),
  ('K09', 'K', '09', 'center', true),
  ('K10', 'K', '10', 'center', true),
  ('K11', 'K', '11', 'center', true),
  ('K12', 'K', '12', 'center', false),
  ('K13', 'K', '13', 'center', false),
  ('K14', 'K', '14', 'center', false),
  ('K15', 'K', '15', 'right', false),
  ('K16', 'K', '16', 'right', false),
  ('K17', 'K', '17', 'right', false),
  ('K18', 'K', '18', 'right', false),
  ('K19', 'K', '19', 'right', false),
  ('L04', 'L', '04', 'center', false),
  ('L05', 'L', '05', 'center', false),
  ('L06', 'L', '06', 'center', false),
  ('L07', 'L', '07', 'center', false),
  ('L08', 'L', '08', 'center', true),
  ('L09', 'L', '09', 'center', true),
  ('L10', 'L', '10', 'center', true),
  ('L11', 'L', '11', 'center', true),
  ('L12', 'L', '12', 'center', false),
  ('L13', 'L', '13', 'center', false),
  ('L14', 'L', '14', 'center', false),
  ('L15', 'L', '15', 'right', false),
  ('L16', 'L', '16', 'right', false),
  ('L17', 'L', '17', 'right', false),
  ('L18', 'L', '18', 'right', false),
  ('L19', 'L', '19', 'right', false),
  ('M04', 'M', '04', 'center', false),
  ('M05', 'M', '05', 'center', false),
  ('M06', 'M', '06', 'center', false),
  ('M07', 'M', '07', 'center', false),
  ('M08', 'M', '08', 'center', true),
  ('M09', 'M', '09', 'center', true),
  ('M10', 'M', '10', 'center', true),
  ('M11', 'M', '11', 'center', true),
  ('M12', 'M', '12', 'center', false),
  ('M13', 'M', '13', 'center', false),
  ('M14', 'M', '14', 'center', false),
  ('M15', 'M', '15', 'right', true),
  ('M16', 'M', '16', 'right', true),
  ('M17', 'M', '17', 'right', true),
  ('M18', 'M', '18', 'right', true),
  ('M19', 'M', '19', 'right', true),
  ('N01', 'N', '01', 'left', false),
  ('N02', 'N', '02', 'left', false),
  ('N03', 'N', '03', 'left', false),
  ('N04', 'N', '04', 'center', false),
  ('N05', 'N', '05', 'center', false),
  ('N06', 'N', '06', 'center', false),
  ('N07', 'N', '07', 'center', false),
  ('N08', 'N', '08', 'center', false),
  ('N09', 'N', '09', 'center', false),
  ('N10', 'N', '10', 'center', false),
  ('N11', 'N', '11', 'center', false),
  ('N12', 'N', '12', 'center', false),
  ('N13', 'N', '13', 'center', false),
  ('N14', 'N', '14', 'center', false),
  ('N15', 'N', '15', 'right', false),
  ('N16', 'N', '16', 'right', false),
  ('N17', 'N', '17', 'right', false),
  ('N18', 'N', '18', 'right', false),
  ('N19', 'N', '19', 'right', false),
  ('O01', 'O', '01', 'left', false),
  ('O02', 'O', '02', 'left', false),
  ('O03', 'O', '03', 'left', false),
  ('O04', 'O', '04', 'center', false),
  ('O05', 'O', '05', 'center', false),
  ('O06', 'O', '06', 'center', false),
  ('O07', 'O', '07', 'center', false),
  ('O08', 'O', '08', 'center', false),
  ('O09', 'O', '09', 'center', false),
  ('O10', 'O', '10', 'center', false),
  ('O11', 'O', '11', 'center', false),
  ('O12', 'O', '12', 'center', false),
  ('O13', 'O', '13', 'center', false),
  ('O14', 'O', '14', 'center', false),
  ('O15', 'O', '15', 'right', false),
  ('O16', 'O', '16', 'right', false),
  ('O17', 'O', '17', 'right', false),
  ('O18', 'O', '18', 'right', false),
  ('O19', 'O', '19', 'right', false)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $fn$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_bookings_updated ON public.bookings;
CREATE TRIGGER trg_bookings_updated
BEFORE UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_seats_updated ON public.seats;
CREATE TRIGGER trg_seats_updated
BEFORE UPDATE ON public.seats
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.allocate_seats(
  p_person_name text,
  p_seat_ids text[],
  p_contact text DEFAULT NULL,
  p_allocation_date date DEFAULT CURRENT_DATE,
  p_payment_status text DEFAULT 'Pending',
  p_beverages boolean DEFAULT false,
  p_merchandise boolean DEFAULT false,
  p_screen_number text DEFAULT NULL,
  p_show_time text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_status text DEFAULT 'allocated'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_booking_id uuid;
  v_count int;
  v_available int;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF p_person_name IS NULL OR length(trim(p_person_name)) = 0 THEN
    RAISE EXCEPTION 'name is required';
  END IF;
  IF p_seat_ids IS NULL OR array_length(p_seat_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'select at least one seat';
  END IF;
  IF p_status NOT IN ('allocated', 'sold') THEN
    RAISE EXCEPTION 'invalid status';
  END IF;

  SELECT count(*) INTO v_count FROM unnest(p_seat_ids) AS s(id);
  IF v_count <> (SELECT count(DISTINCT id) FROM unnest(p_seat_ids) AS s(id)) THEN
    RAISE EXCEPTION 'duplicate seat ids in request';
  END IF;

  PERFORM 1 FROM public.seats WHERE id = ANY(p_seat_ids) FOR UPDATE;
  SELECT count(*) INTO v_available
  FROM public.seats
  WHERE id = ANY(p_seat_ids) AND status = 'available';

  IF v_available <> v_count THEN
    RAISE EXCEPTION 'one or more seats are not available';
  END IF;

  INSERT INTO public.bookings (
    person_name, contact, allocation_date, payment_status,
    beverages, merchandise, screen_number, show_time, notes, created_by
  ) VALUES (
    trim(p_person_name), nullif(trim(coalesce(p_contact, '')), ''), p_allocation_date, p_payment_status,
    coalesce(p_beverages, false), coalesce(p_merchandise, false),
    nullif(trim(coalesce(p_screen_number, '')), ''), nullif(trim(coalesce(p_show_time, '')), ''),
    nullif(trim(coalesce(p_notes, '')), ''), auth.uid()
  ) RETURNING id INTO v_booking_id;

  UPDATE public.seats
  SET status = p_status, booking_id = v_booking_id
  WHERE id = ANY(p_seat_ids);

  INSERT INTO public.booking_history (booking_id, action, actor_email, details)
  VALUES (
    v_booking_id, 'created', lower(coalesce(auth.jwt() ->> 'email', '')),
    jsonb_build_object('seat_ids', to_jsonb(p_seat_ids), 'status', p_status)
  );

  RETURN v_booking_id;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.update_booking(
  p_booking_id uuid,
  p_person_name text DEFAULT NULL,
  p_seat_ids text[] DEFAULT NULL,
  p_contact text DEFAULT NULL,
  p_allocation_date date DEFAULT NULL,
  p_payment_status text DEFAULT NULL,
  p_beverages boolean DEFAULT NULL,
  p_merchandise boolean DEFAULT NULL,
  p_screen_number text DEFAULT NULL,
  p_show_time text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_status text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_count int;
  v_available int;
  v_cancelled timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT cancelled_at INTO v_cancelled FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'booking not found'; END IF;
  IF v_cancelled IS NOT NULL THEN RAISE EXCEPTION 'booking cancelled'; END IF;

  IF p_seat_ids IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM unnest(p_seat_ids) AS s(id);
    IF v_count = 0 THEN RAISE EXCEPTION 'select at least one seat'; END IF;
    IF v_count <> (SELECT count(DISTINCT id) FROM unnest(p_seat_ids) AS s(id)) THEN
      RAISE EXCEPTION 'duplicate seat ids in request';
    END IF;

    UPDATE public.seats
    SET status = 'available', booking_id = NULL
    WHERE booking_id = p_booking_id;

    PERFORM 1 FROM public.seats WHERE id = ANY(p_seat_ids) FOR UPDATE;
    SELECT count(*) INTO v_available
    FROM public.seats
    WHERE id = ANY(p_seat_ids) AND status = 'available';
    IF v_available <> v_count THEN
      RAISE EXCEPTION 'one or more seats are not available';
    END IF;

    UPDATE public.seats
    SET status = coalesce(p_status, 'allocated'), booking_id = p_booking_id
    WHERE id = ANY(p_seat_ids);
  ELSIF p_status IS NOT NULL THEN
    UPDATE public.seats SET status = p_status WHERE booking_id = p_booking_id;
  END IF;

  UPDATE public.bookings SET
    person_name = coalesce(nullif(trim(coalesce(p_person_name, '')), ''), person_name),
    contact = CASE WHEN p_contact IS NULL THEN contact ELSE nullif(trim(p_contact), '') END,
    allocation_date = coalesce(p_allocation_date, allocation_date),
    payment_status = coalesce(p_payment_status, payment_status),
    beverages = coalesce(p_beverages, beverages),
    merchandise = coalesce(p_merchandise, merchandise),
    screen_number = CASE WHEN p_screen_number IS NULL THEN screen_number ELSE nullif(trim(p_screen_number), '') END,
    show_time = CASE WHEN p_show_time IS NULL THEN show_time ELSE nullif(trim(p_show_time), '') END,
    notes = CASE WHEN p_notes IS NULL THEN notes ELSE nullif(trim(p_notes), '') END
  WHERE id = p_booking_id;

  INSERT INTO public.booking_history (booking_id, action, actor_email, details)
  VALUES (
    p_booking_id, 'updated', lower(coalesce(auth.jwt() ->> 'email', '')),
    jsonb_build_object('seat_ids', to_jsonb(p_seat_ids), 'status', p_status)
  );
END;
$fn$;

CREATE OR REPLACE FUNCTION public.mark_booking_sold(p_booking_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.bookings WHERE id = p_booking_id AND cancelled_at IS NULL) THEN
    RAISE EXCEPTION 'booking not found';
  END IF;
  UPDATE public.seats SET status = 'sold' WHERE booking_id = p_booking_id;
  UPDATE public.bookings SET updated_at = now() WHERE id = p_booking_id;
  INSERT INTO public.booking_history (booking_id, action, actor_email)
  VALUES (p_booking_id, 'sold', lower(coalesce(auth.jwt() ->> 'email', '')));
END;
$fn$;

CREATE OR REPLACE FUNCTION public.cancel_booking(p_booking_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.bookings WHERE id = p_booking_id AND cancelled_at IS NULL) THEN
    RAISE EXCEPTION 'booking not found';
  END IF;
  UPDATE public.seats
  SET status = 'available', booking_id = NULL
  WHERE booking_id = p_booking_id;
  UPDATE public.bookings SET cancelled_at = now() WHERE id = p_booking_id;
  INSERT INTO public.booking_history (booking_id, action, actor_email)
  VALUES (p_booking_id, 'cancelled', lower(coalesce(auth.jwt() ->> 'email', '')));
END;
$fn$;

REVOKE ALL ON FUNCTION public.allocate_seats(text, text[], text, date, text, boolean, boolean, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_booking(uuid, text, text[], text, date, text, boolean, boolean, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.mark_booking_sold(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_booking(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.allocate_seats(text, text[], text, date, text, boolean, boolean, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_booking(uuid, text, text[], text, date, text, boolean, boolean, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_booking_sold(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_booking(uuid) TO authenticated;

ALTER TABLE public.admin_allowlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_allowlist_select ON public.admin_allowlist;
CREATE POLICY admin_allowlist_select ON public.admin_allowlist
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS show_select ON public.show;
CREATE POLICY show_select ON public.show
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS seats_select ON public.seats;
CREATE POLICY seats_select ON public.seats
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS bookings_select ON public.bookings;
CREATE POLICY bookings_select ON public.bookings
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS booking_history_select ON public.booking_history;
CREATE POLICY booking_history_select ON public.booking_history
  FOR SELECT TO authenticated USING (public.is_admin());

REVOKE INSERT, UPDATE, DELETE ON public.seats FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.bookings FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.booking_history FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.admin_allowlist FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.show FROM authenticated, anon;
GRANT SELECT ON public.seats, public.bookings, public.booking_history, public.show, public.admin_allowlist TO authenticated;

DO $fn$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.seats;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$fn$;

DO $fn$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$fn$;

-- If this migration was already run in SQL Editor, mark it applied instead of re-running:
--   supabase migration repair --status applied 001
-- Or in SQL:
--   INSERT INTO supabase_migrations.schema_migrations (version)
--   VALUES ('001') ON CONFLICT DO NOTHING;

-- MANUAL SETUP:
-- 1) Auth: disable public sign-ups; create exactly 2 users (you + Mizan).
-- 2) Allowlist emails:
--    INSERT INTO public.admin_allowlist (email) VALUES ('you@example.com');
--    INSERT INTO public.admin_allowlist (email) VALUES ('mizan@example.com');
