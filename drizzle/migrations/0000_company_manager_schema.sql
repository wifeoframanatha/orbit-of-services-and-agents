create type public.app_role as enum ('admin', 'client', 'vendor');
create type public.request_status as enum (
  'new_request','ai_analysis','missing_documents','under_admin_review','ready_for_assignment',
  'assigned','accepted','in_progress','submitted_for_review','revision_required','approved',
  'delivered','payment_pending','completed','cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, email text, phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Own roles or admin" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Own profile or admin read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Own profile insert" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy "Own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  legal_name text not null,
  registration_no text, pan text, gstin text, cin text,
  address text, contact_email text, contact_phone text,
  verification_status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index companies_owner_idx on public.companies(owner_id);
grant select, insert, update on public.companies to authenticated;
grant all on public.companies to service_role;
alter table public.companies enable row level security;
create policy "Company read" on public.companies for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Company insert" on public.companies for insert to authenticated
  with check (owner_id = (select auth.uid()) and verification_status = 'pending');
create policy "Company update" on public.companies for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  full_name text not null default '',
  category text not null default 'CA',
  qualifications text, experience_years int not null default 0,
  expertise text[] not null default '{}',
  registration_no text, phone text, email text, bio text,
  availability text not null default 'available',
  max_capacity int not null default 5,
  rating numeric(3,2) not null default 0,
  verification_status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.vendors to authenticated;
grant all on public.vendors to service_role;
alter table public.vendors enable row level security;

create or replace function public.my_vendor_id() returns uuid language sql stable security definer set search_path = public as $$
  select id from public.vendors where user_id = auth.uid()
$$;
revoke execute on function public.my_vendor_id() from public, anon;
grant execute on function public.my_vendor_id() to authenticated, service_role;

create policy "Vendor read" on public.vendors for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Vendor update" on public.vendors for update to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.vendors_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') and auth.uid() is not null then
    new.verification_status := old.verification_status;
    new.rating := old.rating;
    new.user_id := old.user_id;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger vendors_guard before update on public.vendors for each row execute function public.vendors_guard();

create or replace function public.companies_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') and auth.uid() is not null then
    new.verification_status := old.verification_status;
    new.owner_id := old.owner_id;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger companies_guard before update on public.companies for each row execute function public.companies_guard();

create table public.vendor_credentials (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  title text not null,
  file_path text, file_name text,
  expires_on date,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
create index vendor_credentials_vendor_idx on public.vendor_credentials(vendor_id);
grant select, insert, update, delete on public.vendor_credentials to authenticated;
grant all on public.vendor_credentials to service_role;
alter table public.vendor_credentials enable row level security;
create policy "Cred read" on public.vendor_credentials for select to authenticated
  using (vendor_id = (select public.my_vendor_id()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Cred insert" on public.vendor_credentials for insert to authenticated
  with check (vendor_id = (select public.my_vendor_id()) and status = 'pending');
create policy "Cred update" on public.vendor_credentials for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Cred delete" on public.vendor_credentials for delete to authenticated
  using (vendor_id = (select public.my_vendor_id()) and status = 'pending');

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  vendor_category text not null default 'CA',
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.service_categories(id) on delete cascade,
  name text not null,
  description text,
  base_price numeric(12,2) not null default 0,
  sla_days int not null default 7,
  required_documents text[] not null default '{}',
  requires_professional_signoff boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index services_category_idx on public.services(category_id);
grant select on public.service_categories, public.services to anon, authenticated;
grant insert, update, delete on public.service_categories, public.services to authenticated;
grant all on public.service_categories, public.services to service_role;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
create policy "Read categories" on public.service_categories for select to anon, authenticated using (true);
create policy "Admin insert categories" on public.service_categories for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update categories" on public.service_categories for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete categories" on public.service_categories for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Read services" on public.services for select to anon, authenticated using (true);
create policy "Admin insert services" on public.services for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin update services" on public.services for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin delete services" on public.services for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create sequence public.request_seq start 1001;
create sequence public.task_seq start 5001;
create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  ref_code text not null unique default ('REQ-' || nextval('public.request_seq')::text),
  task_code text unique,
  company_id uuid references public.companies(id) on delete set null,
  client_id uuid not null,
  service_id uuid references public.services(id) on delete set null,
  title text not null,
  requirements text not null default '',
  urgency text not null default 'normal',
  priority text not null default 'medium',
  status public.request_status not null default 'new_request',
  ai_summary jsonb,
  missing_documents text[] not null default '{}',
  checklist jsonb not null default '[]',
  sla_due date,
  assigned_vendor_id uuid references public.vendors(id) on delete set null,
  vendor_fee numeric(12,2),
  admin_notes text,
  progress int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index sr_client_idx on public.service_requests(client_id, created_at desc);
create index sr_vendor_idx on public.service_requests(assigned_vendor_id);
create index sr_company_idx on public.service_requests(company_id);
create index sr_service_idx on public.service_requests(service_id);
create index sr_status_idx on public.service_requests(status);
grant select, insert, update on public.service_requests to authenticated;
grant all on public.service_requests to service_role;
alter table public.service_requests enable row level security;
create policy "Request read" on public.service_requests for select to authenticated
  using (client_id = (select auth.uid())
    or (assigned_vendor_id is not null and assigned_vendor_id = (select public.my_vendor_id()))
    or (select public.has_role((select auth.uid()), 'admin')));
create policy "Request insert" on public.service_requests for insert to authenticated
  with check (client_id = (select auth.uid()) and status = 'new_request' and assigned_vendor_id is null
    and (select public.has_role((select auth.uid()), 'client')));
create policy "Request admin update" on public.service_requests for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.service_requests(id) on delete cascade,
  company_id uuid references public.companies(id) on delete cascade,
  uploaded_by uuid not null,
  kind text not null default 'supporting',
  doc_type text,
  file_path text not null,
  file_name text not null,
  mime_type text, size_bytes bigint,
  version int not null default 1,
  status text not null default 'uploaded',
  review_note text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index documents_request_idx on public.documents(request_id);
create index documents_company_idx on public.documents(company_id);
create index documents_uploader_idx on public.documents(uploaded_by);
grant select, insert, update on public.documents to authenticated;
grant all on public.documents to service_role;
alter table public.documents enable row level security;

create or replace function public.can_access_request(_request uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.service_requests r where r.id = _request and (
    r.client_id = auth.uid()
    or (r.assigned_vendor_id is not null and r.assigned_vendor_id = public.my_vendor_id())
    or public.has_role(auth.uid(), 'admin')))
$$;
revoke execute on function public.can_access_request(uuid) from public, anon;
grant execute on function public.can_access_request(uuid) to authenticated, service_role;

create policy "Document read" on public.documents for select to authenticated using (
  uploaded_by = (select auth.uid())
  or (select public.has_role((select auth.uid()), 'admin'))
  or (request_id is not null and public.can_access_request(request_id)
      and (kind <> 'deliverable' or status = 'approved'
           or exists (select 1 from public.service_requests r where r.id = request_id and r.assigned_vendor_id = public.my_vendor_id())))
);
create policy "Document insert" on public.documents for insert to authenticated with check (
  uploaded_by = (select auth.uid()) and status = 'uploaded'
  and (
    (request_id is not null and public.can_access_request(request_id))
    or (request_id is null and company_id in (select id from public.companies where owner_id = (select auth.uid())))
  )
);
create policy "Document admin update" on public.documents for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.request_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  author_id uuid not null,
  author_role text not null,
  body text not null,
  visibility text not null default 'all',
  created_at timestamptz not null default now()
);
create index rm_request_idx on public.request_messages(request_id, created_at);
grant select, insert on public.request_messages to authenticated;
grant all on public.request_messages to service_role;
alter table public.request_messages enable row level security;
create policy "Msg read" on public.request_messages for select to authenticated using (
  public.can_access_request(request_id)
  and (visibility = 'all' or (select public.has_role((select auth.uid()), 'admin')) or (select public.has_role((select auth.uid()), 'vendor')))
);
create policy "Msg insert" on public.request_messages for insert to authenticated with check (
  author_id = (select auth.uid()) and public.can_access_request(request_id)
);

create table public.status_history (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  from_status public.request_status,
  to_status public.request_status not null,
  changed_by uuid,
  created_at timestamptz not null default now()
);
create index sh_request_idx on public.status_history(request_id, created_at);
grant select on public.status_history to authenticated;
grant all on public.status_history to service_role;
alter table public.status_history enable row level security;
create policy "History read" on public.status_history for select to authenticated using (public.can_access_request(request_id));

create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  amount numeric(12,2) not null,
  tax_amount numeric(12,2) not null default 0,
  description text,
  status text not null default 'sent',
  created_by uuid,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create index quotations_request_idx on public.quotations(request_id);
grant select, insert, update on public.quotations to authenticated;
grant all on public.quotations to service_role;
alter table public.quotations enable row level security;
create policy "Quote read" on public.quotations for select to authenticated using (
  (select public.has_role((select auth.uid()), 'admin'))
  or exists (select 1 from public.service_requests r where r.id = request_id and r.client_id = (select auth.uid())));
create policy "Quote admin insert" on public.quotations for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Quote admin update" on public.quotations for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create sequence public.invoice_seq start 2001;
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_no text not null unique default ('INV-' || nextval('public.invoice_seq')::text),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  client_id uuid not null,
  amount numeric(12,2) not null,
  tax_amount numeric(12,2) not null default 0,
  status text not null default 'unpaid',
  due_date date,
  paid_at timestamptz,
  payment_ref text,
  payment_mode text,
  created_at timestamptz not null default now()
);
create index invoices_request_idx on public.invoices(request_id);
create index invoices_client_idx on public.invoices(client_id, created_at desc);
grant select, insert, update on public.invoices to authenticated;
grant all on public.invoices to service_role;
alter table public.invoices enable row level security;
create policy "Invoice read" on public.invoices for select to authenticated using (
  client_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Invoice admin insert" on public.invoices for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Invoice admin update" on public.invoices for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.vendor_payouts (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  gross_amount numeric(12,2) not null,
  commission_pct numeric(5,2) not null,
  commission_amount numeric(12,2) not null,
  net_amount numeric(12,2) not null,
  status text not null default 'pending',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index payouts_vendor_idx on public.vendor_payouts(vendor_id, created_at desc);
create index payouts_request_idx on public.vendor_payouts(request_id);
grant select, update on public.vendor_payouts to authenticated;
grant all on public.vendor_payouts to service_role;
alter table public.vendor_payouts enable row level security;
create policy "Payout read" on public.vendor_payouts for select to authenticated using (
  vendor_id = (select public.my_vendor_id()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Payout admin update" on public.vendor_payouts for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.ai_agents (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text not null,
  instructions text not null,
  enabled boolean not null default true,
  allowed_roles text[] not null default '{admin}',
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
grant select, update on public.ai_agents to authenticated;
grant all on public.ai_agents to service_role;
alter table public.ai_agents enable row level security;
create policy "Agents read" on public.ai_agents for select to authenticated using (true);
create policy "Agents admin update" on public.ai_agents for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.ai_execution_logs (
  id uuid primary key default gen_random_uuid(),
  agent_code text not null,
  request_id uuid references public.service_requests(id) on delete set null,
  triggered_by uuid,
  model text,
  input jsonb,
  output jsonb,
  status text not null default 'running',
  validation text,
  error text,
  review_status text not null default 'pending',
  reviewed_by uuid,
  reviewed_at timestamptz,
  duration_ms int,
  created_at timestamptz not null default now()
);
create index ai_logs_request_idx on public.ai_execution_logs(request_id);
create index ai_logs_created_idx on public.ai_execution_logs(created_at desc);
grant select, update on public.ai_execution_logs to authenticated;
grant all on public.ai_execution_logs to service_role;
alter table public.ai_execution_logs enable row level security;
create policy "AI log read" on public.ai_execution_logs for select to authenticated using (
  (select public.has_role((select auth.uid()), 'admin')) or triggered_by = (select auth.uid()));
create policy "AI log admin update" on public.ai_execution_logs for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  body text,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);
grant select, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "Notif read" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "Notif update" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Notif delete" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);
create index audit_created_idx on public.audit_logs(created_at desc);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "Audit admin read" on public.audit_logs for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.system_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
grant select, update on public.system_settings to authenticated;
grant all on public.system_settings to service_role;
alter table public.system_settings enable row level security;
create policy "Settings read" on public.system_settings for select to authenticated using (true);
create policy "Settings admin update" on public.system_settings for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.write_audit(_action text, _entity text, _id uuid, _details jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.audit_logs(actor_id, action, entity, entity_id, details) values (auth.uid(), _action, _entity, _id, _details)
$$;
revoke execute on function public.write_audit(text,text,uuid,jsonb) from public, anon, authenticated;

create or replace function public.notify_admins(_title text, _body text, _link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications(user_id, title, body, link)
  select user_id, _title, _body, _link from public.user_roles where role = 'admin'
$$;
revoke execute on function public.notify_admins(text,text,text) from public, anon, authenticated;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare _role text := coalesce(new.raw_user_meta_data->>'signup_role', 'client');
begin
  insert into public.profiles(id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), new.email);
  if _role = 'vendor' then
    insert into public.user_roles(user_id, role) values (new.id, 'vendor');
    insert into public.vendors(user_id, full_name, email, category)
    values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), new.email,
            coalesce(nullif(new.raw_user_meta_data->>'vendor_category',''), 'CA'));
  else
    insert into public.user_roles(user_id, role) values (new.id, 'client');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.claim_first_admin() returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.user_roles where role = 'admin') then return false; end if;
  insert into public.user_roles(user_id, role) values (auth.uid(), 'admin') on conflict do nothing;
  perform public.write_audit('admin.bootstrap', 'user', auth.uid(), null);
  return true;
end $$;
revoke execute on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;

create or replace function public.admin_exists() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where role = 'admin')
$$;
revoke execute on function public.admin_exists() from public, anon;
grant execute on function public.admin_exists() to authenticated;

create or replace function public.sr_before_update() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.status = 'ready_for_assignment' and new.task_code is null then
    new.task_code := 'TSK-' || nextval('public.task_seq')::text;
  end if;
  return new;
end $$;
create trigger sr_before_update before update on public.service_requests for each row execute function public.sr_before_update();

create or replace function public.sr_after_change() returns trigger language plpgsql security definer set search_path = public as $$
declare _vendor_user uuid;
declare _label text;
begin
  if tg_op = 'INSERT' then
    insert into public.status_history(request_id, from_status, to_status, changed_by) values (new.id, null, new.status, auth.uid());
    perform public.write_audit('request.created', 'service_request', new.id, jsonb_build_object('ref', new.ref_code));
    perform public.notify_admins('New service request ' || new.ref_code, new.title, '/admin/requests/' || new.id);
    return new;
  end if;
  if new.status is distinct from old.status then
    _label := replace(new.status::text, '_', ' ');
    insert into public.status_history(request_id, from_status, to_status, changed_by) values (new.id, old.status, new.status, auth.uid());
    perform public.write_audit('request.status', 'service_request', new.id, jsonb_build_object('from', old.status, 'to', new.status));
    insert into public.notifications(user_id, title, body, link)
      values (new.client_id, new.ref_code || ' is now ' || _label, new.title, '/client/requests/' || new.id);
    if new.assigned_vendor_id is not null then
      select user_id into _vendor_user from public.vendors where id = new.assigned_vendor_id;
      if _vendor_user is not null then
        insert into public.notifications(user_id, title, body, link)
          values (_vendor_user, coalesce(new.task_code, new.ref_code) || ' is now ' || _label, new.title, '/vendor/tasks/' || new.id);
      end if;
    end if;
    if new.status in ('submitted_for_review', 'accepted', 'under_admin_review') then
      perform public.notify_admins(coalesce(new.task_code, new.ref_code) || ' is now ' || _label, new.title, '/admin/requests/' || new.id);
    end if;
  end if;
  return new;
end $$;
create trigger sr_after_insert after insert on public.service_requests for each row execute function public.sr_after_change();
create trigger sr_after_update after update on public.service_requests for each row execute function public.sr_after_change();

create or replace function public.client_submit_for_review(_request uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update public.service_requests set status = 'under_admin_review'
  where id = _request and client_id = auth.uid() and status in ('new_request','ai_analysis','missing_documents');
  if not found then raise exception 'Request cannot be submitted for review now'; end if;
end $$;

create or replace function public.client_cancel_request(_request uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update public.service_requests set status = 'cancelled'
  where id = _request and client_id = auth.uid() and status in ('new_request','ai_analysis','missing_documents','under_admin_review','ready_for_assignment');
  if not found then raise exception 'Request cannot be cancelled at this stage'; end if;
end $$;

create or replace function public.client_respond_quotation(_quote uuid, _accept boolean) returns void language plpgsql security definer set search_path = public as $$
declare q record;
begin
  select q2.*, r.client_id into q from public.quotations q2 join public.service_requests r on r.id = q2.request_id where q2.id = _quote;
  if q is null or q.client_id <> auth.uid() or q.status <> 'sent' then raise exception 'Quotation not available'; end if;
  update public.quotations set status = case when _accept then 'accepted' else 'rejected' end, responded_at = now() where id = _quote;
  perform public.write_audit(case when _accept then 'quotation.accepted' else 'quotation.rejected' end, 'quotation', _quote, null);
  perform public.notify_admins('Quotation ' || case when _accept then 'accepted' else 'rejected' end, null, '/admin/requests/' || q.request_id);
end $$;

create or replace function public.client_pay_invoice(_invoice uuid, _mode text) returns void language plpgsql security definer set search_path = public as $$
declare inv record; r record; pct numeric; fee numeric;
begin
  select * into inv from public.invoices where id = _invoice for update;
  if inv is null or inv.client_id <> auth.uid() then raise exception 'Invoice not found'; end if;
  if inv.status <> 'unpaid' then raise exception 'Invoice is already settled'; end if;
  update public.invoices set status = 'paid', paid_at = now(), payment_mode = _mode,
    payment_ref = 'PAY-' || upper(substr(md5(random()::text), 1, 10)) where id = _invoice;
  select * into r from public.service_requests where id = inv.request_id for update;
  select coalesce((value #>> '{}')::numeric, 20) into pct from public.system_settings where key = 'commission_pct';
  pct := coalesce(pct, 20);
  if r.assigned_vendor_id is not null then
    fee := coalesce(r.vendor_fee, inv.amount);
    insert into public.vendor_payouts(request_id, vendor_id, gross_amount, commission_pct, commission_amount, net_amount)
    values (r.id, r.assigned_vendor_id, fee, pct, round(fee * pct / 100, 2), round(fee - fee * pct / 100, 2));
  end if;
  update public.service_requests set status = 'completed', progress = 100 where id = r.id and status in ('delivered','payment_pending');
  perform public.write_audit('invoice.paid', 'invoice', _invoice, jsonb_build_object('amount', inv.amount));
  perform public.notify_admins('Payment received ' || inv.invoice_no, null, '/admin/finance');
end $$;

create or replace function public.vendor_update_task(_request uuid, _to public.request_status, _progress int) returns void language plpgsql security definer set search_path = public as $$
declare r record; vid uuid := public.my_vendor_id();
begin
  select * into r from public.service_requests where id = _request for update;
  if r is null or vid is null or r.assigned_vendor_id <> vid then raise exception 'Task not assigned to you'; end if;
  if not (
    (r.status = 'assigned' and _to = 'accepted') or
    (r.status = 'accepted' and _to = 'in_progress') or
    (r.status = 'in_progress' and _to in ('in_progress','submitted_for_review')) or
    (r.status = 'revision_required' and _to in ('in_progress','submitted_for_review'))
  ) then raise exception 'Status change not allowed'; end if;
  if _to = 'submitted_for_review' and not exists (select 1 from public.documents where request_id = _request and kind = 'deliverable' and status = 'uploaded') then
    raise exception 'Upload at least one deliverable before submitting';
  end if;
  update public.service_requests set status = _to,
    progress = case when _to = 'submitted_for_review' then greatest(coalesce(_progress, progress), 90) else coalesce(least(greatest(_progress,0),100), progress) end
  where id = _request;
end $$;

create or replace function public.vendor_decline_task(_request uuid, _reason text) returns void language plpgsql security definer set search_path = public as $$
declare vid uuid := public.my_vendor_id(); ref text;
begin
  update public.service_requests set status = 'ready_for_assignment', assigned_vendor_id = null
  where id = _request and assigned_vendor_id = vid and status = 'assigned' returning coalesce(task_code, ref_code) into ref;
  if not found then raise exception 'Task cannot be declined'; end if;
  perform public.write_audit('task.declined', 'service_request', _request, jsonb_build_object('reason', _reason));
  perform public.notify_admins('Task declined ' || ref, _reason, '/admin/requests/' || _request);
end $$;

revoke execute on function public.client_submit_for_review(uuid), public.client_cancel_request(uuid),
  public.client_respond_quotation(uuid, boolean), public.client_pay_invoice(uuid, text),
  public.vendor_update_task(uuid, public.request_status, int), public.vendor_decline_task(uuid, text) from public, anon;
grant execute on function public.client_submit_for_review(uuid), public.client_cancel_request(uuid),
  public.client_respond_quotation(uuid, boolean), public.client_pay_invoice(uuid, text),
  public.vendor_update_task(uuid, public.request_status, int), public.vendor_decline_task(uuid, text) to authenticated;

create or replace function public.vendor_workloads() returns table(vendor_id uuid, active_tasks bigint, completed_tasks bigint)
language sql stable security definer set search_path = public as $$
  select v.id,
    count(r.id) filter (where r.status in ('assigned','accepted','in_progress','submitted_for_review','revision_required')),
    count(r.id) filter (where r.status in ('approved','delivered','payment_pending','completed'))
  from public.vendors v left join public.service_requests r on r.assigned_vendor_id = v.id
  where public.has_role(auth.uid(), 'admin')
  group by v.id
$$;
revoke execute on function public.vendor_workloads() from public, anon;
grant execute on function public.vendor_workloads() to authenticated;

insert into public.system_settings(key, value) values
  ('commission_pct', '20'::jsonb),
  ('auto_allocation', 'false'::jsonb),
  ('payment_gateway', '"not_connected"'::jsonb);

insert into public.service_categories(slug, name, description, vendor_category, sort) values
  ('accounting', 'Accounting and Bookkeeping', 'Monthly books, reconciliations and MIS reports.', 'CA', 1),
  ('gst', 'GST Registration and Returns', 'GST registration, GSTR-1/3B filings and notices.', 'Tax Practitioner', 2),
  ('income-tax', 'Income Tax Services', 'ITR filing, TDS returns and tax planning.', 'CA', 3),
  ('company-registration', 'Company Registration', 'Private limited, LLP and OPC incorporation.', 'CS', 4),
  ('compliance', 'Corporate Compliance', 'ROC filings, board meetings and statutory registers.', 'CS', 5),
  ('legal', 'Legal Documentation', 'Agreements, NDAs, founder and employment contracts.', 'Advocate', 6),
  ('advisory', 'Business Advisory', 'Valuation, fundraising readiness and structuring.', 'CA', 7);

insert into public.services(category_id, name, description, base_price, sla_days, required_documents)
select c.id, s.name, s.description, s.price, s.sla, s.docs from public.service_categories c
join (values
  ('accounting','Monthly Bookkeeping','Recording of transactions and monthly reconciliation.',4999,10,array['Bank statements','Sales invoices','Purchase invoices']),
  ('accounting','Annual Financial Statements','Balance sheet, P&L and notes to accounts.',14999,21,array['Trial balance','Bank statements','Fixed asset register']),
  ('gst','GST Registration','New GSTIN registration for a business.',2499,7,array['PAN of business','Address proof','Director ID proof','Bank details']),
  ('gst','Monthly GST Returns','GSTR-1 and GSTR-3B preparation and filing.',1999,5,array['Sales register','Purchase register','Previous returns']),
  ('income-tax','Company ITR Filing','Income tax return for companies (ITR-6).',9999,14,array['Audited financials','Form 26AS','TDS certificates']),
  ('income-tax','TDS Return Filing','Quarterly TDS returns (24Q/26Q).',2999,7,array['TDS challans','Deductee details']),
  ('company-registration','Private Limited Incorporation','End-to-end company incorporation with MCA.',11999,15,array['Director PAN','Director Aadhaar','Office address proof','NOC from owner']),
  ('company-registration','LLP Registration','Limited liability partnership incorporation.',8999,15,array['Partner PAN','Partner ID proof','Office address proof']),
  ('compliance','Annual ROC Filing','AOC-4 and MGT-7 filings.',7999,20,array['Audited financials','Shareholding details','Board resolutions']),
  ('compliance','Director KYC','DIR-3 KYC for directors.',999,3,array['Director PAN','Director Aadhaar']),
  ('legal','Founders Agreement','Agreement between co-founders.',9999,10,array['Founder details','Equity split','Vesting terms']),
  ('legal','Non-Disclosure Agreement','Mutual or one-way NDA.',2999,4,array['Party details','Purpose of disclosure']),
  ('advisory','Startup Valuation Report','Valuation for fundraising or ESOPs.',24999,21,array['Financial projections','Past financials','Cap table']),
  ('advisory','Fundraising Readiness Review','Review of documents ahead of an investment round.',14999,14,array['Pitch deck','Cap table','Financials'])
) as s(slug, name, description, price, sla, docs) on s.slug = c.slug;

insert into public.ai_agents(code, name, description, instructions, allowed_roles, sort) values
 ('A01','Requirement Analysis Agent','Understands client requests, identifies service category, urgency and missing information.','Analyse the client requirement. Identify the service category, key business requirements, urgency, and any missing information or documents compared with the service''s required documents. Build a document checklist.', '{admin,client}', 1),
 ('A02','Document Extraction Agent','Extracts structured information from uploaded documents.','From the document list and any provided text, extract structured company, invoice and statement details. Only report values actually present; mark everything else as not found.', '{admin,vendor}', 2),
 ('A03','Document Classification Agent','Classifies documents and routes them to the right task.','Classify each uploaded document by type (e.g. PAN, bank statement, invoice, agreement) and say which checklist item it satisfies.', '{admin}', 3),
 ('A04','Vendor Matching Agent','Recommends suitable professionals for a task.','Given the task and the list of verified professionals with category, expertise, availability, workload and rating, rank the best matches and explain why.', '{admin}', 4),
 ('A05','Accounting Assistant Agent','Assists bookkeeping, categorisation and reconciliation.','Assist the accountant: propose transaction categories, reconciliation steps and flag inconsistencies. Output is a draft for professional review.', '{admin,vendor}', 5),
 ('A06','GST / Income Tax Assistant Agent','Prepares draft tax data, exception lists and checklists.','Prepare draft GST/income tax working notes, exception lists and a professional review checklist. Never state a final tax position; the professional decides.', '{admin,vendor}', 6),
 ('A07','Legal Drafting Assistant Agent','Prepares first drafts for advocate review.','Prepare a structured first draft outline and key clauses for the requested legal document. Clearly mark it as a draft that requires advocate review.', '{admin,vendor}', 7),
 ('A08','Corporate Compliance Assistant Agent','Prepares compliance checklists and tracks required documents.','Prepare a corporate compliance checklist with forms, due dates and required documents for this task.', '{admin,vendor}', 8),
 ('A09','Deadline Monitoring Agent','Monitors deadlines, flags overdue tasks and drafts escalations.','Review the task timeline and SLA. Identify risk of delay, overdue status and recommend escalation or reminders.', '{admin}', 9),
 ('A10','Quality Checking Agent','Checks completeness and consistency of deliverables.','Check the deliverables against the requirement and checklist. Report missing attachments, missing fields and inconsistencies as a quality report.', '{admin}', 10),
 ('A11','Communication Agent','Drafts client notifications and vendor clarification messages.','Draft a short, professional message suitable to send to the client or professional about the current state of this task.', '{admin,vendor}', 11),
 ('A12','Workflow Orchestration Agent','Coordinates the next workflow step and approval checkpoints.','Given the current status and history, state the next workflow step, which agent or person should act, and which human approvals are required.', '{admin}', 12);