create or replace function public.ensure_workspace()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_org uuid;
  new_org uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select organization_id into existing_org from public.memberships where user_id = auth.uid() limit 1;
  if existing_org is not null then return existing_org; end if;

  insert into public.organizations (name) values ('My Workspace') returning id into new_org;
  insert into public.memberships (organization_id, user_id, role) values (new_org, auth.uid(), 'owner');
  return new_org;
end;
$$;

revoke all on function public.ensure_workspace() from public;
grant execute on function public.ensure_workspace() to authenticated;
