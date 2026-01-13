-- Car inspection for rentals

create table if not exists rental_inspections (
  id uuid primary key default gen_random_uuid(),
  rental_id uuid not null references rentals(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id),
  type text not null check (type in ('check_out','check_in')),
  odometer numeric,
  fuel_level_percent int check (fuel_level_percent between 0 and 100),
  exterior_condition text,              -- summary
  interior_condition text,
  tyre_condition text,
  notes text,
  damages jsonb,                        -- array of damages [{area,description,severity,...}]
  photos jsonb,                         -- store media ids or URLs
  created_by uuid references profiles(id),
  created_at timestamptz default now()
);

create index if not exists rental_inspections_rental_id_idx
  on rental_inspections(rental_id);

-- Optional: ensure only one check_out and one check_in per rental
create unique index if not exists rental_inspections_unique_out
  on rental_inspections(rental_id, type)
  where type = 'check_out';

create unique index if not exists rental_inspections_unique_in
  on rental_inspections(rental_id, type)
  where type = 'check_in';
