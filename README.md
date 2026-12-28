# Aluga Porto

Portal de hospedagens e turismo do Litoral Sul da Bahia. Next.js, TypeScript, Tailwind CSS e Supabase.

Etapa atual: 5, guia turístico. A equipe edita o guia em `/admin/guia` e aprova as avaliações em `/admin/avaliacoes`. O aviso de avaliação nova sai por e-mail (Resend), com a chave guardada no Vault do Supabase. O anunciante cadastra em `/conta`, a equipe aprova em `/admin` e o anúncio aparece em `/hospedagens`.

- `npm install` e `npm run dev`: rodar no computador
- `npm run build`: gerar o site em `out/`
- Cada envio para `main` monta, testa e publica a prévia no GitHub Pages. Branches `etapa-*` só montam e testam

Banco: `supabase/migrations` guarda as tabelas, as permissões e as listas iniciais. Os testes de `tests/` rodam no GitHub contra um Supabase temporário, nunca contra o banco real.

O site usa só o endereço e a chave **pública** do Supabase (`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_KEY`). A chave secreta (`service_role` ou `sb_secret_`) e senhas nunca entram neste repositório, que é público.

A logo e o Cabralzinho são os originais da marca e não devem ser alterados sem autorização.
