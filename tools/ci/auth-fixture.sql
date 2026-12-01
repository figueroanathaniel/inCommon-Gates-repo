-- A disposable subset of the Supabase auth schema for the PostgreSQL CI service.
create role anon;
create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
create table auth.mfa_factors (user_id uuid references auth.users, status text);
create function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as
$$ select jsonb_build_object('aal', current_setting('test.aal', true)) $$;
grant usage on schema auth to authenticated;
