-- Replace beverages/merchandise booleans with celebration_package text.

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS celebration_package text NOT NULL DEFAULT '';

DO $migrate$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'bookings'
      AND column_name = 'beverages'
  ) AND EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'bookings'
      AND column_name = 'merchandise'
  ) THEN
    UPDATE public.bookings
    SET celebration_package = CASE
      WHEN merchandise IS TRUE THEN '600'
      WHEN beverages IS TRUE THEN '400'
      ELSE coalesce(nullif(celebration_package, ''), '')
    END;
  END IF;
END;
$migrate$;

UPDATE public.bookings
SET celebration_package = ''
WHERE celebration_package IS NULL
   OR celebration_package NOT IN ('', '400', '600');

DO $chk$
BEGIN
  ALTER TABLE public.bookings
    ADD CONSTRAINT bookings_celebration_package_check
    CHECK (celebration_package IN ('', '400', '600'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$chk$;

ALTER TABLE public.bookings DROP COLUMN IF EXISTS beverages;
ALTER TABLE public.bookings DROP COLUMN IF EXISTS merchandise;

DROP FUNCTION IF EXISTS public.allocate_seats(
  text, text[], text, date, text, boolean, boolean, text, text, text, text
);

DROP FUNCTION IF EXISTS public.update_booking(
  uuid, text, text[], text, date, text, boolean, boolean, text, text, text, text
);

CREATE OR REPLACE FUNCTION public.allocate_seats(
  p_person_name text,
  p_seat_ids text[],
  p_contact text DEFAULT NULL,
  p_allocation_date date DEFAULT CURRENT_DATE,
  p_payment_status text DEFAULT 'Pending',
  p_celebration_package text DEFAULT '',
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
  v_package text;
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

  v_package := coalesce(nullif(trim(p_celebration_package), ''), '');
  IF v_package NOT IN ('', '400', '600') THEN
    RAISE EXCEPTION 'invalid celebration package';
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
    celebration_package, screen_number, show_time, notes, created_by
  ) VALUES (
    trim(p_person_name), nullif(trim(coalesce(p_contact, '')), ''), p_allocation_date, p_payment_status,
    v_package,
    nullif(trim(coalesce(p_screen_number, '')), ''), nullif(trim(coalesce(p_show_time, '')), ''),
    nullif(trim(coalesce(p_notes, '')), ''), auth.uid()
  ) RETURNING id INTO v_booking_id;

  UPDATE public.seats
  SET status = p_status, booking_id = v_booking_id
  WHERE id = ANY(p_seat_ids);

  INSERT INTO public.booking_history (booking_id, action, actor_email, details)
  VALUES (
    v_booking_id, 'created', lower(coalesce(auth.jwt() ->> 'email', '')),
    jsonb_build_object(
      'seat_ids', to_jsonb(p_seat_ids),
      'status', p_status,
      'celebration_package', v_package
    )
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
  p_celebration_package text DEFAULT NULL,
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
  v_package text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT cancelled_at INTO v_cancelled FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'booking not found'; END IF;
  IF v_cancelled IS NOT NULL THEN RAISE EXCEPTION 'booking cancelled'; END IF;

  IF p_celebration_package IS NOT NULL THEN
    v_package := coalesce(nullif(trim(p_celebration_package), ''), '');
    IF v_package NOT IN ('', '400', '600') THEN
      RAISE EXCEPTION 'invalid celebration package';
    END IF;
  END IF;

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
    celebration_package = coalesce(v_package, celebration_package),
    screen_number = CASE WHEN p_screen_number IS NULL THEN screen_number ELSE nullif(trim(p_screen_number), '') END,
    show_time = CASE WHEN p_show_time IS NULL THEN show_time ELSE nullif(trim(p_show_time), '') END,
    notes = CASE WHEN p_notes IS NULL THEN notes ELSE nullif(trim(p_notes), '') END
  WHERE id = p_booking_id;

  INSERT INTO public.booking_history (booking_id, action, actor_email, details)
  VALUES (
    p_booking_id, 'updated', lower(coalesce(auth.jwt() ->> 'email', '')),
    jsonb_build_object(
      'seat_ids', to_jsonb(p_seat_ids),
      'status', p_status,
      'celebration_package', v_package
    )
  );
END;
$fn$;

REVOKE ALL ON FUNCTION public.allocate_seats(
  text, text[], text, date, text, text, text, text, text, text
) FROM PUBLIC;

REVOKE ALL ON FUNCTION public.update_booking(
  uuid, text, text[], text, date, text, text, text, text, text, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.allocate_seats(
  text, text[], text, date, text, text, text, text, text, text
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.update_booking(
  uuid, text, text[], text, date, text, text, text, text, text, text
) TO authenticated;
