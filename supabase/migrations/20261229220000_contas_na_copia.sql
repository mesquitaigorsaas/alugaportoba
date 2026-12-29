-- E-mails de login para a cópia de segurança. Sem eles, uma restauração não
-- devolveria o acesso às contas. Só o administrador principal lê. Senhas nunca saem.
create function public.backup_accounts()
returns table (id uuid, email text, confirmed_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, u.email_confirmed_at, u.created_at
    from auth.users u join public.profiles p on p.id = u.id
    order by u.id;
end $$;
revoke all on function public.backup_accounts() from public, anon;
grant execute on function public.backup_accounts() to authenticated;
