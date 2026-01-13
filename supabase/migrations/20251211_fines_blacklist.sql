alter table fines
    add column if not exists external_id text,
    add column if not exists source text,
    add column if not exists plate_number text,
    add column if not exists plate_code text,
    add column if not exists emirate text,
    add column if not exists vehicle_id uuid references vehicles(id),
    add column if not exists rental_id uuid references rentals(id),
    add column if not exists amount numeric,
    add column if not exists currency text default 'AED',
    add column if not exists violation_code text,
    add column if not exists violation_text text,
    add column if not exists issued_at timestamptz,
    add column if not exists due_date timestamptz,
    add column if not exists status text default 'unassigned',
    add column if not exists raw_payload jsonb,
    add column if not exists created_at timestamptz default now(),
    add column if not exists updated_at timestamptz default now();

create unique index if not exists fines_external_unique
    on fines(source, external_id);

create or replace function trg_fines_set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists fines_set_updated_at on fines;

create trigger fines_set_updated_at
before update on fines
for each row execute procedure trg_fines_set_updated_at();
