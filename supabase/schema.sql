-- Echo Garden Database Schema
-- Run this in the Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. PROFILES TABLE (Stores user info)
create table public.profiles (
  id uuid references auth.users not null primary key,
  username text unique,
  color_theme text default 'soft_blue',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. PLOTS TABLE (The Garden Items)
create table public.plots (
  id uuid default uuid_generate_v4() primary key,
  owner_id uuid references public.profiles(id) not null,
  x_coord int not null,
  y_coord int not null,
  growth_level int default 0 check (growth_level >= 0 and growth_level <= 100),
  plant_type text default 'seed',
  color text default '#ffffff',
  last_watered timestamp with time zone default timezone('utc'::text, now()),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. WATERINGS TABLE (The Connection Log)
create table public.waterings (
  id uuid default uuid_generate_v4() primary key,
  plot_id uuid references public.plots(id) on delete cascade not null,
  waterer_id uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. SECURITY (Row Level Security)
alter table public.profiles enable row level security;
alter table public.plots enable row level security;
alter table public.waterings enable row level security;

-- Profiles: Anyone can read, only owner can update
create policy "Public profiles are viewable by everyone" on public.profiles for select using (true);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- Plots: Anyone can read, only owner can insert, anyone can update (watering)
create policy "Public plots are viewable by everyone" on public.plots for select using (true);
create policy "Users can claim own plots" on public.plots for insert with check (auth.uid() = owner_id);
create policy "Users can water any plot" on public.plots for update using (true);

-- Waterings: Anyone can read, authenticated users can insert
create policy "Public waterings are viewable by everyone" on public.waterings for select using (true);
create policy "Authenticated users can log waterings" on public.waterings for insert with check (auth.uid() = waterer_id);

-- 5. TRIGGER (Create profile automatically on signup)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, color_theme)
  values (new.id, new.raw_user_meta_data->>'username', new.raw_user_meta_data->>'color_theme');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 6. INDEXES (For performance)
create index plots_coords_idx on public.plots(x_coord, y_coord);
create index waterings_plot_idx on public.waterings(plot_id);

-- 7. ENABLE REALTIME
alter publication supabase_realtime add table public.plots;
