create table public.sen_social (
 user_id uuid primary key default auth.uid() references auth.users on delete cascade,
 intro text not null default '' check(char_length(intro)<=180),
 cover text not null default '' check(octet_length(cover)<=150000 and (cover='' or cover like 'data:image/jpeg;base64,%')),
 open_chat boolean not null default false
);
create table public.sen_posts (
 id uuid primary key default gen_random_uuid(), author uuid not null default auth.uid() references auth.users on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 1800),
 photo text not null default '' check(octet_length(photo)<=170000 and (photo='' or photo like 'data:image/jpeg;base64,%')),
 created_at timestamptz not null default now()
);
create index sen_posts_latest on public.sen_posts(created_at desc);
create index sen_posts_owner on public.sen_posts(author,created_at desc);
create table public.sen_post_hearts(
 post_id uuid references public.sen_posts on delete cascade,
 user_id uuid default auth.uid() references auth.users on delete cascade,primary key(post_id,user_id)
);
create index sen_heart_owner on public.sen_post_hearts(user_id);
create table public.sen_ios_calls(
 user_id uuid default auth.uid() references auth.users on delete cascade,
 device text check(device ~ '^[a-f0-9]{64,200}$'),primary key(user_id,device)
);
alter table public.sen_social enable row level security;
alter table public.sen_posts enable row level security;
alter table public.sen_post_hearts enable row level security;
alter table public.sen_ios_calls enable row level security;
revoke all on public.sen_social,public.sen_posts,public.sen_post_hearts,public.sen_ios_calls from public,anon,authenticated;
grant select,insert,update on public.sen_social to authenticated;
grant select,delete,insert(author,body,photo) on public.sen_posts to authenticated;
grant select,insert,delete on public.sen_post_hearts,public.sen_ios_calls to authenticated;
grant delete on public.sen_ios_calls to service_role;
grant select on public.sen_ios_calls,public.sen_social to service_role;
create policy social_read on public.sen_social for select to authenticated using(true);
create policy social_add on public.sen_social for insert to authenticated with check((select auth.uid())=user_id);
create policy social_change on public.sen_social for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy posts_read on public.sen_posts for select to authenticated using(true);
create policy posts_add on public.sen_posts for insert to authenticated with check((select auth.uid())=author);
create policy posts_remove on public.sen_posts for delete to authenticated using((select auth.uid())=author);
create policy hearts_read on public.sen_post_hearts for select to authenticated using(true);
create policy hearts_add on public.sen_post_hearts for insert to authenticated with check((select auth.uid())=user_id);
create policy hearts_remove on public.sen_post_hearts for delete to authenticated using((select auth.uid())=user_id);
create policy own_device on public.sen_ios_calls for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create function public.sen_post_limit() returns trigger language plpgsql set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtext(new.author::text));
 if (select count(*) from public.sen_posts where author=new.author and created_at>now()-interval '1 hour')>=20 then
 raise exception 'Tối đa 20 bài viết mỗi giờ.';
 end if;
 return new;
end $$;
revoke all on function public.sen_post_limit() from public,anon,authenticated;
create trigger sen_post_guard before insert on public.sen_posts for each row execute function public.sen_post_limit();
