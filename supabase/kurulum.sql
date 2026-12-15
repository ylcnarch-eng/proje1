-- =====================================================================
-- YLCN Architecture — Supabase veritabanı kurulumu
-- Supabase'de: SQL Editor → New query → bu dosyanın TAMAMINI yapıştırın → Run.
-- Yeni (boş) bir projede BİR KEZ çalıştırın. En altta çıkan sonuç,
-- yönetici (mimar) hesabınızın 8 haneli giriş kodudur.
-- =====================================================================

create extension if not exists pgcrypto;

-- 8 haneli, tahmin edilmesi zor giriş kodu üretir
create or replace function public.new_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare c text;
begin
  loop
    c := lpad((('x' || encode(gen_random_bytes(4), 'hex'))::bit(32)::bigint % 100000000)::text, 8, '0');
    exit when not exists (select 1 from public.profiles where code = c);
  end loop;
  return c;
end $$;

-- ---------------------------------------------------------------------
-- Tablolar
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  role text not null check (role in ('admin', 'client', 'worker')),
  trade text not null default '',
  phone text not null default '',
  code text not null unique default public.new_code(),
  created_at timestamptz not null default now()
);

-- Hangi cihaz (oturum) hangi kişiye ait
create table public.devices (
  user_id uuid primary key references auth.users on delete cascade,
  profile_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);

-- Hatalı kod denemeleri (kaba kuvvet denemelerini durdurmak için)
create table public.login_attempts (
  user_id uuid,
  at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  client_id uuid references public.profiles on delete set null,
  address text not null default '',
  start_date date not null default current_date,
  end_date date not null default (current_date + 90),
  budget numeric not null default 0,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table public.phases (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  name text not null,
  weight int not null default 10 check (weight between 1 and 100),
  start_date date,
  end_date date,
  position int not null default 0
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  phase_id uuid not null references public.phases on delete cascade,
  title text not null,
  worker_id uuid references public.profiles on delete set null,
  due date not null default (current_date + 7),
  status text not null default 'todo' check (status in ('todo', 'doing', 'review', 'done')),
  size int not null default 2 check (size between 1 and 3),
  descr text not null default '',
  checklist jsonb not null default '[]',
  photos text[] not null default '{}',
  note text not null default '',
  reject text not null default '',
  done_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  title text not null,
  amount numeric not null default 0,
  due date not null,
  paid boolean not null default false
);

create table public.changes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  title text not null,
  descr text not null default '',
  cost numeric not null default 0,
  days int not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  user_id uuid references public.profiles on delete set null,
  text text not null check (length(text) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table public.issues (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  user_id uuid references public.profiles on delete set null,
  kind text not null default 'Sorun',
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  text text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  approval boolean not null default true
);
insert into public.settings default values;

create index on public.tasks (project_id);
create index on public.tasks (worker_id);
create index on public.phases (project_id);
create index on public.notes (user_id, created_at desc);
create index on public.messages (project_id, created_at);

-- ---------------------------------------------------------------------
-- Yardımcı fonksiyonlar: oturumdaki kişi kim, neyi görebilir
-- ---------------------------------------------------------------------
create or replace function public.me() returns uuid
language sql stable security definer set search_path = public as $$
  select profile_id from devices where user_id = auth.uid()
$$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from profiles where id = public.me()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create or replace function public.client_of(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from projects where id = p and client_id = public.me())
$$;

create or replace function public.worker_on(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tasks where project_id = p and worker_id = public.me())
$$;

create or replace function public.can_see(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or public.client_of(p) or public.worker_on(p)
$$;

create or replace function public.project_progress(p uuid) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(round(100 * sum(f.weight * coalesce(x.prog, 0)) / nullif(sum(f.weight), 0)), 0)::int
  from phases f
  left join lateral (
    select sum(case when t.status = 'done' then t.size else 0 end)::numeric / nullif(sum(t.size), 0) as prog
    from tasks t where t.phase_id = f.id
  ) x on true
  where f.project_id = p
$$;

-- ---------------------------------------------------------------------
-- Erişim kuralları (Row Level Security)
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;

alter table public.profiles enable row level security;
alter table public.devices enable row level security;
alter table public.login_attempts enable row level security;
alter table public.projects enable row level security;
alter table public.phases enable row level security;
alter table public.tasks enable row level security;
alter table public.payments enable row level security;
alter table public.changes enable row level security;
alter table public.messages enable row level security;
alter table public.issues enable row level security;
alter table public.logs enable row level security;
alter table public.notes enable row level security;
alter table public.settings enable row level security;

-- Kişiler: herkes ad/rol görür; kod ve telefon yalnızca people() ile, yalnızca mimara
revoke select on public.profiles from authenticated;
grant select (id, name, role, trade) on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated using (public.me() is not null);
create policy profiles_admin on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- devices ve login_attempts: doğrudan erişim yok (yalnızca fonksiyonlar)

create policy projects_read on public.projects for select to authenticated using (public.can_see(id));
create policy projects_admin on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy phases_read on public.phases for select to authenticated using (public.can_see(project_id));
create policy phases_admin on public.phases for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy tasks_read on public.tasks for select to authenticated
  using (public.is_admin() or worker_id = public.me() or public.client_of(project_id));
create policy tasks_admin on public.tasks for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy tasks_worker on public.tasks for update to authenticated
  using (worker_id = public.me()) with check (worker_id = public.me());

create policy payments_read on public.payments for select to authenticated using (public.is_admin() or public.client_of(project_id));
create policy payments_admin on public.payments for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy changes_read on public.changes for select to authenticated using (public.is_admin() or public.client_of(project_id));
create policy changes_admin on public.changes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy changes_client on public.changes for update to authenticated
  using (public.client_of(project_id)) with check (public.client_of(project_id));

create policy messages_read on public.messages for select to authenticated using (public.is_admin() or public.client_of(project_id));
create policy messages_write on public.messages for insert to authenticated
  with check (user_id = public.me() and (public.is_admin() or public.client_of(project_id)));
create policy messages_admin on public.messages for delete to authenticated using (public.is_admin());

create policy issues_read on public.issues for select to authenticated using (public.is_admin() or user_id = public.me());
create policy issues_write on public.issues for insert to authenticated
  with check (user_id = public.me() and (public.is_admin() or public.worker_on(project_id)));
create policy issues_admin on public.issues for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy logs_read on public.logs for select to authenticated using (public.is_admin() or public.client_of(project_id));

create policy notes_read on public.notes for select to authenticated using (user_id = public.me());
create policy notes_update on public.notes for update to authenticated using (user_id = public.me()) with check (user_id = public.me());
create policy notes_delete on public.notes for delete to authenticated using (user_id = public.me());

create policy settings_read on public.settings for select to authenticated using (public.me() is not null);
create policy settings_admin on public.settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Koruma: usta ve müşteri yalnızca kendilerine izin verilen alanı değiştirebilir
-- ---------------------------------------------------------------------
create or replace function public.tasks_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then
    if new.status = 'done' and old.status <> 'done' then new.approved_at := coalesce(new.approved_at, now()); new.reject := ''; end if;
    if new.status = 'review' and old.status <> 'review' then new.done_at := coalesce(new.done_at, now()); end if;
    return new;
  end if;
  if new.project_id <> old.project_id or new.phase_id <> old.phase_id or new.title <> old.title
     or new.worker_id is distinct from old.worker_id or new.due <> old.due or new.size <> old.size
     or new.descr <> old.descr or new.reject <> old.reject or new.approved_at is distinct from old.approved_at
     or new.done_at is distinct from old.done_at then
    raise exception 'Bu bilgiyi yalnızca mimar değiştirebilir.';
  end if;
  if new.status <> old.status then
    if not ((old.status = 'todo' and new.status = 'doing')
         or (old.status = 'doing' and new.status = 'review')
         or (old.status = 'doing' and new.status = 'done' and not (select approval from settings where id = 1))) then
      raise exception 'Bu durum değişikliğine izin yok.';
    end if;
    if new.status in ('review', 'done') then new.done_at := now(); end if;
    if new.status = 'done' then new.approved_at := now(); new.reject := ''; end if;
  end if;
  return new;
end $$;
create trigger tasks_guard before update on public.tasks for each row execute function public.tasks_guard();

create or replace function public.changes_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if old.status <> 'pending' or new.status not in ('approved', 'declined')
     or new.title <> old.title or new.descr <> old.descr or new.cost <> old.cost
     or new.days <> old.days or new.project_id <> old.project_id then
    raise exception 'Bu ek iş için karar zaten verilmiş.';
  end if;
  return new;
end $$;
create trigger changes_guard before update on public.changes for each row execute function public.changes_guard();

-- ---------------------------------------------------------------------
-- Otomatik bildirimler ve proje günlüğü
-- ---------------------------------------------------------------------
create or replace function public.notify(p_user uuid, p_text text) returns void
language sql security definer set search_path = public as $$
  insert into notes (user_id, text) select p_user, p_text where p_user is not null
$$;

create or replace function public.notify_admins(p_text text) returns void
language sql security definer set search_path = public as $$
  insert into notes (user_id, text) select id, p_text from profiles where role = 'admin'
$$;

create or replace function public.add_log(p uuid, p_text text) returns void
language sql security definer set search_path = public as $$
  insert into logs (project_id, text) values (p, p_text)
$$;
revoke execute on function public.notify(uuid, text), public.notify_admins(text), public.add_log(uuid, text) from public, authenticated;

create or replace function public.tasks_events() returns trigger
language plpgsql security definer set search_path = public as $$
declare pname text; pclient uuid; wname text;
begin
  select name, client_id into pname, pclient from projects where id = new.project_id;
  select name into wname from profiles where id = new.worker_id;
  if tg_op = 'INSERT' then
    perform public.notify(new.worker_id, format('Yeni görev: %s (%s), termin %s.', new.title, pname, to_char(new.due, 'DD.MM.YYYY')));
    return new;
  end if;
  if new.worker_id is distinct from old.worker_id then
    perform public.notify(new.worker_id, format('Yeni görev: %s (%s), termin %s.', new.title, pname, to_char(new.due, 'DD.MM.YYYY')));
  end if;
  if new.status <> old.status then
    if new.status = 'doing' and old.status = 'todo' then
      perform public.add_log(new.project_id, new.title || ' başladı.');
    elsif new.status = 'review' then
      perform public.notify_admins(format('%s "%s" işini bitirdi, onayınızı bekliyor.', coalesce(wname, 'Usta'), new.title));
      perform public.add_log(new.project_id, new.title || ' bitirildi, kontrol ediliyor.');
    elsif new.status = 'done' then
      perform public.add_log(new.project_id, new.title || ' tamamlandı.');
      if public.me() is distinct from new.worker_id then
        perform public.notify(new.worker_id, format('"%s" işin onaylandı. Eline sağlık!', new.title));
      end if;
      perform public.notify(pclient, format('%s: "%s" tamamlandı. Proje %%%s oldu.', pname, new.title, public.project_progress(new.project_id)));
    elsif new.status = 'doing' and old.status = 'review' then
      perform public.notify(new.worker_id, format('"%s" için düzeltme istendi: %s', new.title, new.reject));
    end if;
  end if;
  return new;
end $$;
create trigger tasks_events after insert or update on public.tasks for each row execute function public.tasks_events();

create or replace function public.changes_events() returns trigger
language plpgsql security definer set search_path = public as $$
declare pname text; pclient uuid; cname text;
begin
  select p.name, p.client_id, c.name into pname, pclient, cname
  from projects p left join profiles c on c.id = p.client_id where p.id = new.project_id;
  if tg_op = 'INSERT' then
    perform public.notify(pclient, format('Yeni ek iş teklifi: %s. Kararınızı bekliyor.', new.title));
  elsif new.status <> old.status and new.status in ('approved', 'declined') then
    perform public.add_log(new.project_id, format('Ek iş %s: %s.', case when new.status = 'approved' then 'onaylandı' else 'istenmedi' end, new.title));
    perform public.notify_admins(format('%s ek işi %s: %s', coalesce(cname, 'Müşteri'), case when new.status = 'approved' then 'onayladı' else 'istemedi' end, new.title));
  end if;
  return new;
end $$;
create trigger changes_events after insert or update on public.changes for each row execute function public.changes_events();

create or replace function public.payments_events() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.paid and not old.paid then
    perform public.add_log(new.project_id, new.title || ' ödemesi alındı.');
    perform public.notify((select client_id from projects where id = new.project_id), new.title || ' ödemeniz alındı, teşekkür ederiz.');
  end if;
  return new;
end $$;
create trigger payments_events after update on public.payments for each row execute function public.payments_events();

create or replace function public.messages_events() returns trigger
language plpgsql security definer set search_path = public as $$
declare sender text; srole text;
begin
  select name, role into sender, srole from profiles where id = new.user_id;
  if srole = 'admin' then
    perform public.notify((select client_id from projects where id = new.project_id), format('%s: %s', sender, left(new.text, 80)));
  else
    perform public.notify_admins(format('%s: %s', coalesce(sender, 'Müşteri'), left(new.text, 80)));
  end if;
  return new;
end $$;
create trigger messages_events after insert on public.messages for each row execute function public.messages_events();

create or replace function public.issues_events() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.notify_admins(format('%s %s bildirdi: %s', coalesce((select name from profiles where id = new.user_id), 'Usta'), lower(new.kind), left(new.text, 80)));
  elsif new.done and not old.done then
    perform public.notify(new.user_id, 'Talebin halledildi: ' || left(new.text, 80));
  end if;
  return new;
end $$;
create trigger issues_events after insert or update on public.issues for each row execute function public.issues_events();

create or replace function public.projects_events() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.add_log(new.id, 'Proje oluşturuldu.');
  perform public.notify(new.client_id, new.name || ' projeniz açıldı. İlerlemeyi buradan takip edebilirsiniz.');
  return new;
end $$;
create trigger projects_events after insert on public.projects for each row execute function public.projects_events();

-- ---------------------------------------------------------------------
-- Uygulamanın çağırdığı fonksiyonlar
-- ---------------------------------------------------------------------
-- Giriş: 8 haneli kodu bu cihaza bağlar
create or replace function public.claim(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare pid uuid; n int; total int;
begin
  if auth.uid() is null then raise exception 'Oturum açılamadı.'; end if;
  select count(*) into n from login_attempts where user_id = auth.uid() and at > now() - interval '15 minutes';
  select count(*) into total from login_attempts where at > now() - interval '10 minutes';
  if n >= 5 or total >= 200 then raise exception 'Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin.'; end if;
  select id into pid from profiles where code = p_code;
  if pid is null then
    insert into login_attempts (user_id) values (auth.uid());
    return null;
  end if;
  insert into devices (user_id, profile_id) values (auth.uid(), pid)
    on conflict (user_id) do update set profile_id = excluded.profile_id, created_at = now();
  delete from login_attempts where at < now() - interval '1 day';
  return pid;
end $$;

create or replace function public.whoami() returns uuid
language sql stable security definer set search_path = public as $$ select public.me() $$;

create or replace function public.leave() returns void
language sql security definer set search_path = public as $$
  delete from devices where user_id = auth.uid()
$$;

-- Kişi listesi: kod ve telefon yalnızca mimara gösterilir
create or replace function public.people() returns table (id uuid, name text, role text, trade text, phone text, code text)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.role, p.trade,
         case when public.is_admin() or p.id = public.me() then p.phone end,
         case when public.is_admin() then p.code end
  from profiles p where public.me() is not null order by p.created_at
$$;

create or replace function public.add_person(p_name text, p_role text, p_trade text default '', p_phone text default '') returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.is_admin() then raise exception 'Yalnızca mimar kişi ekleyebilir.'; end if;
  insert into profiles (name, role, trade, phone) values (trim(p_name), p_role, coalesce(p_trade, ''), coalesce(p_phone, '')) returning code into c;
  return c;
end $$;

-- Yeni giriş kodu ver (telefon kaybolursa): eski cihazların oturumu kapanır
create or replace function public.new_login_code(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.is_admin() then raise exception 'Yalnızca mimar yeni kod verebilir.'; end if;
  update profiles set code = public.new_code() where id = p_id returning code into c;
  delete from devices where profile_id = p_id and user_id <> auth.uid();
  return c;
end $$;

grant execute on function public.claim(text), public.whoami(), public.leave(), public.people(),
  public.add_person(text, text, text, text), public.new_login_code(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Fotoğraf deposu
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "ylcn photos upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.me() is not null);
create policy "ylcn photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and public.is_admin());

-- ---------------------------------------------------------------------
-- Canlı güncelleme: değişiklikler diğer telefonlara anında düşsün
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['projects', 'phases', 'tasks', 'payments', 'changes', 'messages', 'issues', 'logs', 'notes', 'settings'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- İlk yönetici hesabı. Aşağıda çıkan 8 haneli kod sizin giriş kodunuzdur.
-- ---------------------------------------------------------------------
insert into public.profiles (name, role) values ('YLCN Mimarlık', 'admin');
select name as "Hesap", code as "Giriş kodunuz" from public.profiles where role = 'admin';
