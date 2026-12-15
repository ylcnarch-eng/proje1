-- =====================================================================
-- YLCN Architecture · Teklifler (şantiye öncesi usta teklifleri)
--
-- Yalnızca mimar ve davet edilen ustalar görür. Ustalar birbirinin
-- fiyatını göremez, müşteriler bu bölümü hiç görmez.
--
-- kurulum.sql bu bölümü zaten içerir. kurulum.sql'i bu bölüm eklenmeden
-- önce çalıştırdıysanız yalnızca bu dosyayı SQL Editor'de çalıştırın.
-- Tekrar çalıştırmak zararsızdır.
-- =====================================================================

create table if not exists public.tenders (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 200),
  project_id uuid references public.projects (id) on delete set null,
  site text not null default '' check (length(site) <= 300),
  trade text not null default '' check (length(trade) <= 100),
  descr text not null default '' check (length(descr) <= 4000),
  -- iş kalemleri: [{id, name, material, qty, unit, supply: 'ylcn' | 'usta'}]
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 200),
  deadline date,
  status text not null default 'open' check (status in ('open', 'closed', 'awarded', 'cancelled')),
  awarded_bid uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.tender_invites (
  tender_id uuid not null references public.tenders (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tender_id, worker_id)
);
create index if not exists tender_invites_worker on public.tender_invites (worker_id);

create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  tender_id uuid not null references public.tenders (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  -- kalem başına birim fiyat: {kalemId: fiyat}
  prices jsonb not null default '{}'::jsonb check (jsonb_typeof(prices) = 'object'),
  total numeric(14, 2) not null default 0,
  days int not null default 0 check (days between 0 and 3650),
  note text not null default '' check (length(note) <= 2000),
  status text not null default 'submitted' check (status in ('submitted', 'declined', 'won', 'lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tender_id, worker_id)
);

alter table public.tenders enable row level security;
alter table public.tender_invites enable row level security;
alter table public.bids enable row level security;

-- Oturumdaki usta bu talebe davet edildi mi?
create or replace function public.invited_to(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tender_invites where tender_id = t and worker_id = public.me())
$$;

-- ---------------------------------------------------------------------
-- Erişim kuralları: müşteri için hiçbir kural yok, yani hiçbir şey göremez
-- ---------------------------------------------------------------------
drop policy if exists tenders_read on public.tenders;
drop policy if exists tenders_admin on public.tenders;
create policy tenders_read on public.tenders for select to authenticated using (public.is_admin() or public.invited_to(id));
create policy tenders_admin on public.tenders for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists invites_read on public.tender_invites;
drop policy if exists invites_admin on public.tender_invites;
create policy invites_read on public.tender_invites for select to authenticated using (public.is_admin() or worker_id = public.me());
create policy invites_admin on public.tender_invites for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists bids_read on public.bids;
drop policy if exists bids_insert on public.bids;
drop policy if exists bids_update on public.bids;
drop policy if exists bids_admin on public.bids;
create policy bids_read on public.bids for select to authenticated using (public.is_admin() or worker_id = public.me());
create policy bids_insert on public.bids for insert to authenticated with check (worker_id = public.me() and public.invited_to(tender_id));
create policy bids_update on public.bids for update to authenticated using (worker_id = public.me()) with check (worker_id = public.me() and public.invited_to(tender_id));
create policy bids_admin on public.bids for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Koruma: usta yalnızca açık talebe, kendi adına teklif verebilir.
-- Toplam tutar sunucuda hesaplanır (miktar × birim fiyat).
-- ---------------------------------------------------------------------
create or replace function public.bids_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare t tenders;
begin
  select * into t from tenders where id = new.tender_id;
  if not public.is_admin() then
    if tg_op = 'UPDATE' and (new.tender_id <> old.tender_id or new.worker_id <> old.worker_id) then
      raise exception 'Bu teklif değiştirilemez.';
    end if;
    if new.worker_id is distinct from public.me() then raise exception 'Yalnızca kendi teklifinizi verebilirsiniz.'; end if;
    if new.status not in ('submitted', 'declined') then raise exception 'Bu durum değişikliğine izin yok.'; end if;
    if t.status <> 'open' or (t.deadline is not null and t.deadline < current_date) then
      raise exception 'Bu iş için teklif alımı kapandı.';
    end if;
  end if;
  if exists (select 1 from jsonb_each(new.prices) e where jsonb_typeof(e.value) <> 'number' or (e.value #>> '{}')::numeric < 0) then
    raise exception 'Fiyatlar sıfır ya da pozitif bir sayı olmalı.';
  end if;
  select coalesce(sum(
           case when jsonb_typeof(i -> 'qty') = 'number' then (i ->> 'qty')::numeric else 0 end
           * coalesce((new.prices ->> (i ->> 'id'))::numeric, 0)), 0)
    into new.total
  from jsonb_array_elements(t.items) i;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists bids_guard on public.bids;
create trigger bids_guard before insert or update on public.bids for each row execute function public.bids_guard();

-- Kabul edilen teklif bu talebe ait olmalı
create or replace function public.tenders_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'awarded' then
    if new.awarded_bid is null or not exists (select 1 from bids where id = new.awarded_bid and tender_id = new.id and status <> 'declined') then
      raise exception 'Kabul edilecek teklif bulunamadı.';
    end if;
  else
    new.awarded_bid := null;
  end if;
  return new;
end $$;
drop trigger if exists tenders_guard on public.tenders;
create trigger tenders_guard before insert or update on public.tenders for each row execute function public.tenders_guard();

-- ---------------------------------------------------------------------
-- Otomatik bildirimler (fiyatlar yalnızca mimara gider)
-- ---------------------------------------------------------------------
create or replace function public.tenders_events() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status or new.awarded_bid is distinct from old.awarded_bid then
    if new.status = 'awarded' then
      update bids set status = case when id = new.awarded_bid then 'won' else 'lost' end
       where tender_id = new.id and status <> 'declined';
      perform public.notify(worker_id, case when id = new.awarded_bid
               then format('Teklifin kabul edildi: %s. Eline sağlık!', new.title)
               else format('%s için başka bir teklif seçildi. Teklifin için teşekkürler.', new.title) end)
        from bids where tender_id = new.id and status <> 'declined';
    elsif old.status = 'awarded' then
      update bids set status = 'submitted' where tender_id = new.id and status in ('won', 'lost');
    end if;
  end if;
  return null;
end $$;
drop trigger if exists tenders_events on public.tenders;
create trigger tenders_events after update on public.tenders for each row execute function public.tenders_events();

create or replace function public.invites_events() returns trigger
language plpgsql security definer set search_path = public as $$
declare t tenders;
begin
  select * into t from tenders where id = new.tender_id;
  if t.status = 'open' then
    perform public.notify(new.worker_id, format('Yeni teklif talebi: %s.%s', t.title,
      case when t.deadline is not null then ' Son gün ' || to_char(t.deadline, 'DD.MM.YYYY') || '.' else '' end));
  end if;
  return null;
end $$;
drop trigger if exists invites_events on public.tender_invites;
create trigger invites_events after insert on public.tender_invites for each row execute function public.invites_events();

create or replace function public.bids_events() returns trigger
language plpgsql security definer set search_path = public as $$
declare tname text; wname text;
begin
  if new.status not in ('submitted', 'declined') then return null; end if;
  if tg_op = 'UPDATE' and old.status in ('won', 'lost') then return null; end if;  -- karar geri alındı
  select title into tname from tenders where id = new.tender_id;
  select name into wname from profiles where id = new.worker_id;
  if new.status = 'declined' then
    if tg_op = 'INSERT' or old.status <> 'declined' then
      perform public.notify_admins(format('%s "%s" için teklif vermeyeceğini bildirdi.', wname, tname));
    end if;
  elsif tg_op = 'INSERT' or old.status <> 'submitted' or new.total <> old.total or new.days <> old.days or new.note <> old.note then
    perform public.notify_admins(format('%s "%s" için %s: ₺%s.', wname, tname,
      case when tg_op = 'UPDATE' and old.status = 'submitted' then 'teklifini güncelledi' else 'teklif verdi' end,
      replace(to_char(round(new.total), 'FM999,999,999,990'), ',', '.')));
  end if;
  return null;
end $$;
drop trigger if exists bids_events on public.bids;
create trigger bids_events after insert or update on public.bids for each row execute function public.bids_events();

revoke execute on function public.bids_guard(), public.tenders_guard(), public.tenders_events(), public.invites_events(), public.bids_events() from public, authenticated;

-- ---------------------------------------------------------------------
-- Canlı güncelleme
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['tenders', 'tender_invites', 'bids'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
