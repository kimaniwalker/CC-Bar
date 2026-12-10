# User-supplied availability RPC bodies

Captured December 9, 2026. These are reference bodies, not migrations.
The user supplied no `CREATE FUNCTION` signatures, grants, constraints, or
database session timezone configuration. Verify deployed definitions before
changing SQL.

## get_available_timeslots

The application passes `selected_date`. The body generates noon through 8 PM
Chicago starts and includes only starts at least two hours in the future.
It returns booked guest counts, not a party-specific availability decision.

```sql
declare
  start_hour int := 12;
  end_hour int := 21;
  slot_start timestamptz;
  slot_end timestamptz;
  total_guests int;
  results jsonb := '[]'::jsonb;
begin
  for hour in start_hour..end_hour - 1 loop
    slot_start := (
      (selected_date::timestamp + make_interval(hours => hour))
      AT TIME ZONE 'America/Chicago'
    );

    slot_end := slot_start + interval '1 hour';

    select coalesce(sum(guest), 0)
    into total_guests
    from reservations
    where datetime >= slot_start
      and datetime < slot_end;

    if slot_start >= now() + interval '2 hours' then
      results := results || jsonb_build_array(
        jsonb_build_object(
          'label',
          to_char(slot_start AT TIME ZONE 'America/Chicago', 'HH12:MI AM'),
          'value',
          slot_start,
          'total_guests',
          total_guests
        )
      );
    end if;
  end loop;

  return coalesce(results, '[]'::jsonb);
end;
```

Example excerpt, assuming the lead-time condition is satisfied:

```json
[
  {
    "label": "12:00 PM",
    "value": "2026-12-10T18:00:00+00:00",
    "total_guests": 8
  },
  {
    "label": "01:00 PM",
    "value": "2026-12-10T19:00:00+00:00",
    "total_guests": 16
  }
]
```

Timestamp text offsets depend on database serialization/session timezone;
the examples use UTC. No eligible starts yields `[]`.

## validate_available_timeslots

The application passes `selected_date`, `slot_start_utc`, `requested_guests`,
and `max_capacity: 20`.

```sql
declare
  slot_start_chicago timestamptz;
  slot_end_utc timestamptz;
  current_reserved int := 0;
  available boolean;
begin
  if requested_guests is null or requested_guests <= 0 then
    return jsonb_build_object(
      'available', false,
      'reason', 'requested_guests must be > 0'
    );
  end if;

  slot_start_chicago := slot_start_utc at time zone 'America/Chicago';
  slot_end_utc := slot_start_utc + interval '1 hour';

  if slot_start_chicago::date <> selected_date then
    return jsonb_build_object(
      'available', false,
      'reason', 'slot_start does not fall on selected_date'
    );
  end if;

  select coalesce(sum(r.guest), 0)
    into current_reserved
  from public.reservations r
  where r.datetime >= slot_start_utc
    and r.datetime < slot_end_utc;

  available := (current_reserved + requested_guests) <= max_capacity;

  return jsonb_build_object(
    'available', available,
    'slot_start_utc', slot_start_utc,
    'slot_end_utc', slot_end_utc,
    'max_capacity', max_capacity,
    'current_reserved', current_reserved,
    'requested_guests', requested_guests,
    'remaining_capacity', (max_capacity - current_reserved)
  );
end;
```

Example capacity response:

```json
{
  "available": true,
  "slot_start_utc": "2026-12-10T18:00:00+00:00",
  "slot_end_utc": "2026-12-10T19:00:00+00:00",
  "max_capacity": 20,
  "current_reserved": 8,
  "requested_guests": 4,
  "remaining_capacity": 12
}
```

If a party does not fit, the same shape has `available: false`. Early rejections
instead return only `available: false` and `reason`.

### Caveats to retain when reasoning about this SQL

- Assuming `slot_start_utc` is `timestamptz`, `AT TIME ZONE 'America/Chicago'`
  produces a timestamp **without** time zone. Assigning it to the declared
  `timestamptz` variable reinterprets it in the database session timezone.
  Casting that variable to `date` is also session-timezone dependent. Do not
  assume the variable reliably represents Chicago time without verifying the
  signature/configuration; a Chicago-local timestamp/date is the intended
  comparison.
- There are no explicit null checks for the selected date, slot timestamp, or
  capacity. SQL null comparisons do not behave as explicit false rejections.
- Counts are based on reservation **start timestamps** inside the window,
  not duration-overlap calculations. No status/cancellation predicate is shown.
- `remaining_capacity` is before the request is added and is not clamped at
  zero. Equality with capacity is accepted.
- Neither function creates a hold or performs an atomic capacity-constrained
  reservation insert.
