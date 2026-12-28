-- Avisa a equipe por e-mail quando chega avaliação para aprovar.
-- A chave do Resend e o e-mail de destino ficam no Vault do projeto (resend_api_key e aviso_email),
-- nunca aqui. Sem os dois, nada é enviado e as avaliações continuam funcionando.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

create table private.review_alert (
  only_row boolean primary key default true check (only_row),
  notified_until timestamptz not null default '-infinity',
  request_id bigint,
  request_until timestamptz,
  requested_at timestamptz
);
insert into private.review_alert default values;
revoke all on private.review_alert from public, anon, authenticated;
alter table private.review_alert enable row level security;

create function private.notify_reviews() returns void
language plpgsql security definer set search_path = '' as $$
declare
  a private.review_alert;
  chave text;
  destino text;
  resposta integer;
  ultima timestamptz;
  total integer;
begin
  select * into a from private.review_alert for update skip locked;
  if not found then return; end if;

  -- Só conta como avisado depois que o serviço de e-mail aceita. Se falhar, tenta de novo.
  if a.request_id is not null then
    select r.status_code into resposta from net._http_response r where r.id = a.request_id;
    if not found and a.requested_at > now() - interval '30 minutes' then return; end if;
    if resposta between 200 and 299 then a.notified_until := a.request_until; end if;
    update private.review_alert set notified_until = a.notified_until, request_id = null, request_until = null, requested_at = null
    where only_row;
  end if;

  select max(created_at) into ultima from public.reviews where status = 'pending' and created_at > a.notified_until;
  if ultima is null then return; end if;
  select decrypted_secret into chave from vault.decrypted_secrets where name = 'resend_api_key';
  select decrypted_secret into destino from vault.decrypted_secrets where name = 'aviso_email';
  if chave is null or destino is null then return; end if;
  select count(*) into total from public.reviews where status = 'pending';

  update private.review_alert set request_until = ultima, requested_at = now(), request_id = net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || trim(chave)),
    body := jsonb_build_object(
      'from', 'Aluga Porto <onboarding@resend.dev>',
      'to', jsonb_build_array(trim(destino)),
      'subject', case when total = 1 then '1 avaliação para aprovar no Aluga Porto' else total || ' avaliações para aprovar no Aluga Porto' end,
      'text', E'Chegou avaliação nova no guia.\n\nPara ler e aprovar, entre na sua conta:\nhttps://mesquitaigorsaas.github.io/alugaportoba/admin/avaliacoes/'
    ),
    timeout_milliseconds := 10000
  ) where only_row;
end $$;

revoke all on function private.notify_reviews() from public, anon, authenticated;
select cron.schedule('avisar-avaliacoes', '*/10 * * * *', 'select private.notify_reviews()');
