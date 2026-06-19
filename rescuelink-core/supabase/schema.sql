-- Run this in Supabase SQL Editor

create table sos_alerts (
  id uuid default gen_random_uuid() primary key,
  latitude float not null,
  longitude float not null,
  phone_numbers text[] default '{}',
  emails text[] default '{}',
  notification_targets jsonb default '{"channels":[],"phoneNumbers":[],"emails":[]}'::jsonb,
  status text default 'active' check (status in ('active', 'dispatched', 'resolved')),
  created_at timestamp with time zone default now()
);

-- Enable RLS with permissive policies for demo/hackathon use
alter table sos_alerts enable row level security;

create policy "Allow public read" on sos_alerts for select using (true);
create policy "Allow public insert" on sos_alerts for insert with check (true);
create policy "Allow public update" on sos_alerts for update using (true);

-- After running this SQL:
-- 1. Go to Database → Replication and enable Realtime on sos_alerts
-- 2. Copy Project URL and anon key to .env.local
