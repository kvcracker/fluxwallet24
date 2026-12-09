
create type public.app_role as enum ('admin','moderator','user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text not null unique,
  wallet_number text not null unique,
  full_name text not null default '',
  balance numeric(14,2) not null default 0 check (balance >= 0),
  status text not null default 'active' check (status in ('active','frozen')),
  created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "own or admin read profiles" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own or admin read roles" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  tx_ref text not null unique,
  type text not null check (type in ('transfer','deposit','withdraw','adjustment','refund')),
  from_user uuid, to_user uuid,
  from_wallet text, to_wallet text,
  amount numeric(14,2) not null check (amount > 0),
  status text not null default 'completed',
  note text,
  method_name text,
  idempotency_key uuid unique,
  created_at timestamptz not null default now()
);
create index on public.transactions(from_user, created_at desc);
create index on public.transactions(to_user, created_at desc);
grant select on public.transactions to authenticated;
grant all on public.transactions to service_role;
alter table public.transactions enable row level security;
create policy "party or admin read tx" on public.transactions for select to authenticated
  using (from_user = auth.uid() or to_user = auth.uid() or public.has_role(auth.uid(),'admin'));

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null default 'info',
  title text not null,
  body text not null default '',
  tx_id uuid,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.notifications(user_id, created_at desc);
grant select, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "own notif read" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "own notif update" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notif delete" on public.notifications for delete to authenticated using (user_id = auth.uid());
alter publication supabase_realtime add table public.notifications;

create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'both' check (kind in ('deposit','withdraw','both')),
  logo_url text,
  account_info text not null default '',
  instructions text not null default '',
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.payment_methods to authenticated;
grant all on public.payment_methods to service_role;
alter table public.payment_methods enable row level security;
create policy "read methods" on public.payment_methods for select to authenticated using (is_active or public.has_role(auth.uid(),'admin'));
create policy "admin insert methods" on public.payment_methods for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin update methods" on public.payment_methods for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "admin delete methods" on public.payment_methods for delete to authenticated using (public.has_role(auth.uid(),'admin'));
insert into public.payment_methods (name, kind, account_info, instructions, sort_order) values
 ('bKash','both','01XXXXXXXXX (Merchant)','Send money to this number and enter the TrxID.',1),
 ('Nagad','both','01XXXXXXXXX (Merchant)','Send money to this number and enter the TrxID.',2),
 ('Binance','deposit','Binance Pay ID: 000000000','Pay via Binance Pay and enter the Order ID.',3),
 ('Rocket','withdraw','','Enter your Rocket account number.',4),
 ('Bank Transfer','withdraw','','Enter bank name, account name and account number.',5);

create table public.money_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null check (kind in ('deposit','withdraw')),
  method_id uuid references public.payment_methods(id) on delete set null,
  method_name text not null,
  amount numeric(14,2) not null check (amount > 0),
  account text not null default '',
  reference text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid, reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.money_requests(user_id, created_at desc);
create index on public.money_requests(status);
create index on public.money_requests(method_id);
grant select on public.money_requests to authenticated;
grant all on public.money_requests to service_role;
alter table public.money_requests enable row level security;
create policy "own or admin read requests" on public.money_requests for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

create table public.wallet_settings (
  id int primary key default 1 check (id = 1),
  min_transfer numeric(14,2) not null default 1,
  max_transfer numeric(14,2) not null default 50000,
  min_deposit numeric(14,2) not null default 10,
  min_withdraw numeric(14,2) not null default 50,
  transfers_enabled boolean not null default true,
  deposits_enabled boolean not null default true,
  withdrawals_enabled boolean not null default true,
  announcement text not null default ''
);
insert into public.wallet_settings (id) values (1);
grant select on public.wallet_settings to authenticated;
grant all on public.wallet_settings to service_role;
alter table public.wallet_settings enable row level security;
create policy "read settings" on public.wallet_settings for select to authenticated using (true);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  target text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.audit_logs(created_at desc);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "admin read audit" on public.audit_logs for select to authenticated using (public.has_role(auth.uid(),'admin'));

-- helpers
create or replace function public._gen_ref(prefix text) returns text language sql volatile as $$
  select prefix || to_char(now(),'YYMMDD') || upper(substr(md5(gen_random_uuid()::text),1,8))
$$;

create or replace function public._audit(_action text, _target text, _details jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_logs(actor_id, action, target, details) values (auth.uid(), _action, _target, coalesce(_details,'{}'));
$$;

create or replace function public._notify(_user uuid, _kind text, _title text, _body text, _tx uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.notifications(user_id, kind, title, body, tx_id) values (_user, _kind, _title, _body, _tx);
$$;

create or replace function public._check_pin(_pin text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  if _pin !~ '^\d{6}$' then return false; end if;
  select encrypted_password into h from auth.users where id = auth.uid();
  return h is not null and h = extensions.crypt('FXW-' || _pin, h);
end $$;

revoke execute on function public._gen_ref(text), public._audit(text,text,jsonb), public._notify(uuid,text,text,text,uuid), public._check_pin(text) from public, anon, authenticated;

-- signup trigger
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare wn text; ph text;
begin
  ph := coalesce(new.raw_user_meta_data->>'phone', split_part(new.email,'@',1));
  loop
    wn := lpad((floor(random()*9000000000)+1000000000)::bigint::text,10,'0');
    exit when not exists (select 1 from public.profiles where wallet_number = wn);
  end loop;
  insert into public.profiles(id, phone, wallet_number, full_name)
    values (new.id, ph, wn, coalesce(new.raw_user_meta_data->>'full_name',''));
  lock table public.user_roles in exclusive mode;
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  insert into public.user_roles(user_id, role) values (new.id, 'user');
  insert into public.audit_logs(actor_id, action, target, details) values (new.id, 'user.registered', wn, '{}');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- lookup recipient
create or replace function public.lookup_wallet(_wallet text) returns table(wallet_number text, display_name text)
language sql stable security definer set search_path = public as $$
  select p.wallet_number,
    case when p.full_name <> '' then split_part(p.full_name,' ',1) else 'Flux User' end
  from public.profiles p where p.wallet_number = _wallet and p.status = 'active' and auth.uid() is not null
$$;

-- send money
create or replace function public.send_money(_to_wallet text, _amount numeric, _pin text, _idem uuid, _note text default null)
returns json language plpgsql security definer set search_path = public as $$
declare me public.profiles; rcpt public.profiles; s public.wallet_settings; tx public.transactions; existing public.transactions;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into existing from public.transactions where idempotency_key = _idem;
  if found then
    if existing.from_user <> auth.uid() then raise exception 'Invalid request'; end if;
    return json_build_object('id',existing.id,'tx_ref',existing.tx_ref,'duplicate',true);
  end if;
  select * into s from public.wallet_settings where id = 1;
  if not s.transfers_enabled then raise exception 'Transfers are temporarily disabled'; end if;
  if _amount is null or _amount <= 0 or round(_amount,2) <> _amount then raise exception 'Invalid amount'; end if;
  if _amount < s.min_transfer or _amount > s.max_transfer then raise exception 'Amount must be between % and %', s.min_transfer, s.max_transfer; end if;
  if _to_wallet !~ '^\d{10}$' then raise exception 'Wallet number must be 10 digits'; end if;
  if not public._check_pin(_pin) then
    perform public._audit('transfer.pin_failed', _to_wallet, json_build_object('amount',_amount)::jsonb);
    raise exception 'Incorrect PIN';
  end if;
  select * into rcpt from public.profiles where wallet_number = _to_wallet;
  if not found or rcpt.status <> 'active' then raise exception 'Recipient wallet not found'; end if;
  if rcpt.id = auth.uid() then raise exception 'You cannot send money to yourself'; end if;
  -- lock in consistent order
  if auth.uid() < rcpt.id then
    perform 1 from public.profiles where id = auth.uid() for update;
    perform 1 from public.profiles where id = rcpt.id for update;
  else
    perform 1 from public.profiles where id = rcpt.id for update;
    perform 1 from public.profiles where id = auth.uid() for update;
  end if;
  select * into me from public.profiles where id = auth.uid();
  if me.status <> 'active' then raise exception 'Your wallet is frozen'; end if;
  if me.balance < _amount then raise exception 'Insufficient balance'; end if;
  update public.profiles set balance = balance - _amount where id = me.id;
  update public.profiles set balance = balance + _amount where id = rcpt.id;
  insert into public.transactions(tx_ref,type,from_user,to_user,from_wallet,to_wallet,amount,note,idempotency_key)
    values (public._gen_ref('TX'),'transfer',me.id,rcpt.id,me.wallet_number,rcpt.wallet_number,_amount,nullif(left(_note,140),''),_idem)
    returning * into tx;
  perform public._notify(me.id,'sent','Money Sent','You sent ৳'||_amount||' to '||rcpt.wallet_number||'. TrxID '||tx.tx_ref,tx.id);
  perform public._notify(rcpt.id,'received','Money Received','You received ৳'||_amount||' from '||me.wallet_number||'. TrxID '||tx.tx_ref,tx.id);
  perform public._audit('transfer.completed', tx.tx_ref, json_build_object('amount',_amount,'to',rcpt.wallet_number)::jsonb);
  return json_build_object('id',tx.id,'tx_ref',tx.tx_ref,'duplicate',false);
end $$;

-- deposit request
create or replace function public.request_deposit(_method uuid, _amount numeric, _account text, _reference text)
returns uuid language plpgsql security definer set search_path = public as $$
declare m public.payment_methods; s public.wallet_settings; rid uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into s from public.wallet_settings where id=1;
  if not s.deposits_enabled then raise exception 'Deposits are temporarily disabled'; end if;
  select * into m from public.payment_methods where id=_method and is_active and kind in ('deposit','both');
  if not found then raise exception 'Payment method unavailable'; end if;
  if _amount is null or _amount < s.min_deposit then raise exception 'Minimum deposit is %', s.min_deposit; end if;
  if coalesce(trim(_reference),'') = '' then raise exception 'Transaction reference is required'; end if;
  if exists (select 1 from public.money_requests where kind='deposit' and method_id=_method and reference=trim(_reference) and status<>'rejected') then
    raise exception 'This reference was already submitted'; end if;
  insert into public.money_requests(user_id,kind,method_id,method_name,amount,account,reference)
    values (auth.uid(),'deposit',m.id,m.name,round(_amount,2),left(coalesce(_account,''),120),left(trim(_reference),120)) returning id into rid;
  perform public._notify(auth.uid(),'info','Deposit submitted','Your ৳'||round(_amount,2)||' deposit via '||m.name||' is awaiting approval.',null);
  perform public._audit('deposit.requested', rid::text, json_build_object('amount',_amount,'method',m.name)::jsonb);
  return rid;
end $$;

-- withdraw request (holds funds)
create or replace function public.request_withdraw(_method uuid, _amount numeric, _account text, _pin text)
returns uuid language plpgsql security definer set search_path = public as $$
declare m public.payment_methods; s public.wallet_settings; me public.profiles; rid uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into s from public.wallet_settings where id=1;
  if not s.withdrawals_enabled then raise exception 'Withdrawals are temporarily disabled'; end if;
  select * into m from public.payment_methods where id=_method and is_active and kind in ('withdraw','both');
  if not found then raise exception 'Payment method unavailable'; end if;
  if _amount is null or _amount < s.min_withdraw or round(_amount,2) <> _amount then raise exception 'Minimum withdrawal is %', s.min_withdraw; end if;
  if coalesce(trim(_account),'') = '' then raise exception 'Account details are required'; end if;
  if not public._check_pin(_pin) then raise exception 'Incorrect PIN'; end if;
  select * into me from public.profiles where id=auth.uid() for update;
  if me.status <> 'active' then raise exception 'Your wallet is frozen'; end if;
  if me.balance < _amount then raise exception 'Insufficient balance'; end if;
  update public.profiles set balance = balance - _amount where id = me.id;
  insert into public.money_requests(user_id,kind,method_id,method_name,amount,account)
    values (me.id,'withdraw',m.id,m.name,_amount,left(trim(_account),200)) returning id into rid;
  perform public._notify(me.id,'info','Withdrawal submitted','৳'||_amount||' via '||m.name||' is on hold awaiting approval.',null);
  perform public._audit('withdraw.requested', rid::text, json_build_object('amount',_amount,'method',m.name)::jsonb);
  return rid;
end $$;

-- admin review
create or replace function public.admin_review_request(_id uuid, _approve boolean, _note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r public.money_requests; p public.profiles; tx public.transactions;
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Not authorized'; end if;
  select * into r from public.money_requests where id=_id for update;
  if not found then raise exception 'Request not found'; end if;
  if r.status <> 'pending' then raise exception 'Request already reviewed'; end if;
  select * into p from public.profiles where id = r.user_id for update;
  update public.money_requests set status = case when _approve then 'approved' else 'rejected' end,
    admin_note = _note, reviewed_by = auth.uid(), reviewed_at = now() where id=_id;
  if r.kind = 'deposit' and _approve then
    update public.profiles set balance = balance + r.amount where id = p.id;
    insert into public.transactions(tx_ref,type,to_user,to_wallet,amount,method_name,note)
      values (public._gen_ref('DP'),'deposit',p.id,p.wallet_number,r.amount,r.method_name,'Deposit approved') returning * into tx;
    perform public._notify(p.id,'received','Deposit approved','৳'||r.amount||' via '||r.method_name||' was added. TrxID '||tx.tx_ref,tx.id);
  elsif r.kind = 'withdraw' and _approve then
    insert into public.transactions(tx_ref,type,from_user,from_wallet,amount,method_name,note)
      values (public._gen_ref('WD'),'withdraw',p.id,p.wallet_number,r.amount,r.method_name,'Withdrawal approved') returning * into tx;
    perform public._notify(p.id,'sent','Withdrawal approved','৳'||r.amount||' was sent via '||r.method_name||'. TrxID '||tx.tx_ref,tx.id);
  elsif r.kind = 'withdraw' and not _approve then
    update public.profiles set balance = balance + r.amount where id = p.id;
    perform public._notify(p.id,'info','Withdrawal rejected','৳'||r.amount||' was returned to your wallet.'||coalesce(' Note: '||_note,''),null);
  else
    perform public._notify(p.id,'info','Deposit rejected','Your ৳'||r.amount||' deposit via '||r.method_name||' was rejected.'||coalesce(' Note: '||_note,''),null);
  end if;
  perform public._audit(r.kind||case when _approve then '.approved' else '.rejected' end, _id::text, json_build_object('amount',r.amount,'user',p.wallet_number)::jsonb);
end $$;

create or replace function public.admin_set_user_status(_user uuid, _status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Not authorized'; end if;
  if _status not in ('active','frozen') then raise exception 'Invalid status'; end if;
  if _user = auth.uid() then raise exception 'You cannot change your own status'; end if;
  update public.profiles set status=_status where id=_user;
  perform public._audit('user.status', _user::text, json_build_object('status',_status)::jsonb);
end $$;

create or replace function public.admin_update_settings(_s jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Not authorized'; end if;
  update public.wallet_settings set
    min_transfer = coalesce((_s->>'min_transfer')::numeric, min_transfer),
    max_transfer = coalesce((_s->>'max_transfer')::numeric, max_transfer),
    min_deposit = coalesce((_s->>'min_deposit')::numeric, min_deposit),
    min_withdraw = coalesce((_s->>'min_withdraw')::numeric, min_withdraw),
    transfers_enabled = coalesce((_s->>'transfers_enabled')::boolean, transfers_enabled),
    deposits_enabled = coalesce((_s->>'deposits_enabled')::boolean, deposits_enabled),
    withdrawals_enabled = coalesce((_s->>'withdrawals_enabled')::boolean, withdrawals_enabled),
    announcement = coalesce(_s->>'announcement', announcement)
  where id=1;
  perform public._audit('settings.updated', null, _s);
end $$;

create or replace function public.admin_broadcast(_title text, _body text)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Not authorized'; end if;
  insert into public.notifications(user_id,kind,title,body) select id,'info',left(_title,100),left(_body,500) from public.profiles;
  get diagnostics n = row_count;
  perform public._audit('notification.broadcast', null, json_build_object('title',_title)::jsonb);
  return n;
end $$;

create or replace function public.admin_stats() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Not authorized'; end if;
  return json_build_object(
    'users',(select count(*) from public.profiles),
    'total_balance',(select coalesce(sum(balance),0) from public.profiles),
    'pending_deposits',(select count(*) from public.money_requests where kind='deposit' and status='pending'),
    'pending_withdrawals',(select count(*) from public.money_requests where kind='withdraw' and status='pending'),
    'tx_today',(select count(*) from public.transactions where created_at > now() - interval '1 day'));
end $$;

create or replace function public.audit_method_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public._audit('payment_method.'||lower(tg_op), coalesce(new.name, old.name), '{}');
  return coalesce(new, old);
end $$;
create trigger audit_payment_methods after insert or update or delete on public.payment_methods for each row execute function public.audit_method_change();

revoke execute on function public.lookup_wallet(text), public.send_money(text,numeric,text,uuid,text), public.request_deposit(uuid,numeric,text,text), public.request_withdraw(uuid,numeric,text,text), public.admin_review_request(uuid,boolean,text), public.admin_set_user_status(uuid,text), public.admin_update_settings(jsonb), public.admin_broadcast(text,text), public.admin_stats() from public, anon;
grant execute on function public.lookup_wallet(text), public.send_money(text,numeric,text,uuid,text), public.request_deposit(uuid,numeric,text,text), public.request_withdraw(uuid,numeric,text,text), public.admin_review_request(uuid,boolean,text), public.admin_set_user_status(uuid,text), public.admin_update_settings(jsonb), public.admin_broadcast(text,text), public.admin_stats() to authenticated;
