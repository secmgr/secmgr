create table device_codes (
  id text primary key,
  device_code text not null unique,
  user_code text not null unique,
  user_id text references users (id) on delete cascade,
  expires_at timestamptz not null,
  status text not null,
  last_polled_at timestamptz,
  polling_interval integer,
  client_id text,
  scope text
);
