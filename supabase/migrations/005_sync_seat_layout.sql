-- Sync public.seats with the frontend layout in src/data/seatingConfig.ts (266 seats).
--   A: 01–24 · B–E: 01–19 · F–M: 01–16 · N–O: 01–19
--   Sections: 01–05 left, 06–16 center, 17+ right
--   Bestseller: rows H–M, seats 08–11
-- Idempotent. Seat status / booking_id are never overwritten.

DO $fn$
DECLARE
  v_booked_stale text;
BEGIN
  CREATE TEMP TABLE seat_layout ON COMMIT DROP AS
  SELECT
    r.row_label || lpad(n::text, 2, '0') AS id,
    r.row_label,
    lpad(n::text, 2, '0') AS seat_number,
    CASE WHEN n <= 5 THEN 'left' WHEN n <= 16 THEN 'center' ELSE 'right' END AS section,
    (r.row_label IN ('H', 'I', 'J', 'K', 'L', 'M') AND n BETWEEN 8 AND 11) AS bestseller
  FROM (VALUES
    ('A', 24),
    ('B', 19), ('C', 19), ('D', 19), ('E', 19),
    ('F', 16), ('G', 16), ('H', 16), ('I', 16), ('J', 16), ('K', 16), ('L', 16), ('M', 16),
    ('N', 19), ('O', 19)
  ) AS r(row_label, last_seat)
  CROSS JOIN LATERAL generate_series(1, r.last_seat) AS n;

  SELECT string_agg(s.id, ', ' ORDER BY s.id) INTO v_booked_stale
  FROM public.seats s
  WHERE NOT EXISTS (SELECT 1 FROM seat_layout l WHERE l.id = s.id)
    AND (s.booking_id IS NOT NULL OR s.status <> 'available');

  IF v_booked_stale IS NOT NULL THEN
    RAISE EXCEPTION 'seats not in frontend layout are still booked: %. Cancel or move those bookings first.', v_booked_stale;
  END IF;

  DELETE FROM public.seats s
  WHERE NOT EXISTS (SELECT 1 FROM seat_layout l WHERE l.id = s.id);

  INSERT INTO public.seats (id, row_label, seat_number, section, bestseller)
  SELECT id, row_label, seat_number, section, bestseller FROM seat_layout
  ON CONFLICT (id) DO UPDATE SET
    row_label = EXCLUDED.row_label,
    seat_number = EXCLUDED.seat_number,
    section = EXCLUDED.section,
    bestseller = EXCLUDED.bestseller
  WHERE (public.seats.row_label, public.seats.seat_number, public.seats.section, public.seats.bestseller)
    IS DISTINCT FROM (EXCLUDED.row_label, EXCLUDED.seat_number, EXCLUDED.section, EXCLUDED.bestseller);
END;
$fn$;
