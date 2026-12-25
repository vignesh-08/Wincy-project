-- WISHE CLOSET — initial Supabase schema
-- Apply with: supabase db push (or run in the Supabase SQL editor).
create extension if not exists pgcrypto;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

create or replace function public.adjust_variant_stock(p_variant_id uuid, p_change integer, p_reason text default 'manual_adjustment', p_note text default null)
returns integer language plpgsql security invoker set search_path = '' as $$
declare next_quantity integer;
begin
  if not (select public.is_admin()) then raise exception 'Administrator access is required.' using errcode = '42501'; end if;
  if p_change = 0 or abs(p_change) > 10000 then raise exception 'Stock adjustment is invalid.' using errcode = '22023'; end if;
  update public.product_variants
    set stock_quantity = stock_quantity + p_change
    where id = p_variant_id and stock_quantity + p_change >= 0
    returning stock_quantity into next_quantity;
  if next_quantity is null then raise exception 'Variant is missing or stock cannot be negative.' using errcode = '22023'; end if;
  insert into public.inventory (product_variant_id, change_quantity, quantity_after, reason, note, changed_by)
    values (p_variant_id, p_change, next_quantity, p_reason, p_note, (select auth.uid()));
  return next_quantity;
end;
$$;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text not null default '',
  image_url text,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  sku text not null unique,
  name text not null,
  slug text unique,
  description text not null default '',
  category text not null,
  price integer not null check (price > 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price >= price),
  cover_image_url text not null,
  colors text[] not null default '{}',
  fabric text not null default '',
  status text not null default 'active' check (status in ('active','draft','archived')),
  is_new boolean not null default false,
  is_bestseller boolean not null default false,
  popularity integer not null default 0,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (product_id, position)
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  size text not null,
  color text not null default 'Default',
  sku_suffix text,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size, color)
);

-- Every stock adjustment is auditable; the current quantity lives on each variant.
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  product_variant_id uuid not null references public.product_variants(id) on delete cascade,
  change_quantity integer not null,
  quantity_after integer not null check (quantity_after >= 0),
  reason text not null default 'manual_adjustment',
  note text,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_variant_id uuid not null references public.product_variants(id) on delete cascade,
  color text not null default 'Default',
  quantity integer not null check (quantity between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_variant_id, color)
);

create table if not exists public.order_inquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('WI-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  address text,
  status text not null default 'pending' check (status in ('pending','confirmed','shipped','completed','cancelled')),
  source text not null default 'whatsapp' check (source in ('whatsapp','manual')),
  is_confirmed_purchase boolean not null default false,
  subtotal integer not null default 0 check (subtotal >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inquiry_items (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.order_inquiries(id) on delete cascade,
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  product_sku text not null,
  product_url text,
  image_url text,
  size text not null,
  color text not null,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  reviewer_name text not null,
  rating integer not null check (rating between 1 and 5),
  body text not null,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percentage','fixed')),
  discount_value integer not null check (discount_value > 0),
  minimum_order integer not null default 0,
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit integer,
  usage_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists products_category_status_idx on public.products (category, status);
create index if not exists products_created_at_idx on public.products (created_at desc);
create index if not exists products_search_idx on public.products using gin (to_tsvector('english', name || ' ' || sku || ' ' || category));
create index if not exists variants_product_size_idx on public.product_variants (product_id, size);
create index if not exists inventory_variant_date_idx on public.inventory (product_variant_id, created_at desc);
create index if not exists inquiries_status_date_idx on public.order_inquiries (status, created_at desc);
create index if not exists inquiry_items_inquiry_idx on public.inquiry_items (inquiry_id);
create index if not exists reviews_product_approved_idx on public.reviews (product_id, is_approved);

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at before update on public.profiles for each row execute procedure public.touch_updated_at();
drop trigger if exists categories_touch_updated_at on public.categories;
create trigger categories_touch_updated_at before update on public.categories for each row execute procedure public.touch_updated_at();
drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at before update on public.products for each row execute procedure public.touch_updated_at();
drop trigger if exists variants_touch_updated_at on public.product_variants;
create trigger variants_touch_updated_at before update on public.product_variants for each row execute procedure public.touch_updated_at();
drop trigger if exists cart_touch_updated_at on public.cart_items;
create trigger cart_touch_updated_at before update on public.cart_items for each row execute procedure public.touch_updated_at();
drop trigger if exists inquiries_touch_updated_at on public.order_inquiries;
create trigger inquiries_touch_updated_at before update on public.order_inquiries for each row execute procedure public.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory enable row level security;
alter table public.wishlists enable row level security;
alter table public.cart_items enable row level security;
alter table public.order_inquiries enable row level security;
alter table public.inquiry_items enable row level security;
alter table public.store_settings enable row level security;
alter table public.reviews enable row level security;
alter table public.coupons enable row level security;

create policy "Profiles: read own or admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "Profiles: customer updates own non-role fields" on public.profiles for update to authenticated using (id = (select auth.uid()) and role = 'customer') with check (id = (select auth.uid()) and role = 'customer');
create policy "Profiles: admins manage" on public.profiles for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Categories: public reads active" on public.categories for select to anon, authenticated using (is_active or (select public.is_admin()));
create policy "Categories: admins manage" on public.categories for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Products: public reads active" on public.products for select to anon, authenticated using (status = 'active' or (select public.is_admin()));
create policy "Products: admins manage" on public.products for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Product images: public reads active products" on public.product_images for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and (p.status = 'active' or (select public.is_admin()))));
create policy "Product images: admins manage" on public.product_images for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Variants: public reads active products" on public.product_variants for select to anon, authenticated using (exists (select 1 from public.products p where p.id = product_id and (p.status = 'active' or (select public.is_admin()))));
create policy "Variants: admins manage" on public.product_variants for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Inventory history: admins only" on public.inventory for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Wishlist: owner reads and manages" on public.wishlists for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Cart: owner reads and manages" on public.cart_items for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Inquiries: customer creates own" on public.order_inquiries for insert to authenticated with check (user_id = (select auth.uid()) and source = 'whatsapp' and not is_confirmed_purchase);
create policy "Inquiries: owner reads own or admin manages" on public.order_inquiries for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Inquiries: admins manage" on public.order_inquiries for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Inquiries: admins create" on public.order_inquiries for insert to authenticated with check ((select public.is_admin()));
create policy "Inquiries: admins delete" on public.order_inquiries for delete to authenticated using ((select public.is_admin()));
create policy "Inquiry items: owner or admin reads" on public.inquiry_items for select to authenticated using (exists (select 1 from public.order_inquiries i where i.id = inquiry_id and (i.user_id = (select auth.uid()) or (select public.is_admin()))));
create policy "Inquiry items: owner creates inquiry items" on public.inquiry_items for insert to authenticated with check (exists (select 1 from public.order_inquiries i where i.id = inquiry_id and i.user_id = (select auth.uid()) and i.source = 'whatsapp'));
create policy "Inquiry items: admins manage" on public.inquiry_items for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Settings: public settings are readable" on public.store_settings for select to anon, authenticated using (is_public or (select public.is_admin()));
create policy "Settings: admins manage" on public.store_settings for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Reviews: public reads approved" on public.reviews for select to anon, authenticated using (is_approved or (select public.is_admin()));
create policy "Reviews: authenticated customers submit" on public.reviews for insert to authenticated with check (user_id = (select auth.uid()) and not is_approved);
create policy "Reviews: admins moderate" on public.reviews for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Coupons: public reads active non-expired" on public.coupons for select to anon, authenticated using (is_active and (expires_at is null or expires_at > now()) or (select public.is_admin()));
create policy "Coupons: admins manage" on public.coupons for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Public catalog images; uploads and mutations are restricted to administrator profiles.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 6291456, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;
create policy "Product images: public can view" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
create policy "Product images: admins can upload" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "Product images: admins can update" on storage.objects for update to authenticated using (bucket_id = 'product-images' and (select public.is_admin())) with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "Product images: admins can delete" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and (select public.is_admin()));

-- Bootstrap an administrator only after a trusted user has registered:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'admin@example.com');