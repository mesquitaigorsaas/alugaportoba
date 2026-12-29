# Aluga Porto

Portal de hospedagens e turismo do Litoral Sul da Bahia. Next.js, TypeScript, Tailwind CSS e Supabase.

Etapa atual: 8, Google, segurança e desempenho. O painel fica em `/admin`: resumo, anúncios e denúncias, anunciantes, guia, avaliações, destinos, planos e equipe. Cada papel vê só a sua parte. O anunciante cadastra em `/conta`, ou a equipe cadastra por ele em `/admin/anunciantes`. Os planos da página inicial vêm da tabela `plans`. O aviso de avaliação nova sai por e-mail (Resend), com a chave guardada no Vault do Supabase.

- `npm install` e `npm run dev`: rodar no computador
- `npm run build`: gerar o site em `out/`
- Cada envio para `main` monta, testa e publica a prévia no GitHub Pages. Branches `etapa-*` só montam e testam

Páginas do guia e dos anúncios são montadas com o que está publicado no banco (precisa das duas variáveis `NEXT_PUBLIC_SUPABASE_*`). O que mudar depois aparece na hora para quem visita, e entra na página pronta na montagem diária. Enquanto `SITE_NO_AR` não for `1`, o site inteiro fica fora do Google.

`vigia.yml` confere o site e o banco a cada 6 horas. A cópia de segurança sai de `/admin`, só para o administrador principal: um ZIP com `dados/` (uma tabela por arquivo JSON) e `fotos/`. Para restaurar, aplique as migrações em um projeto novo, recrie as contas, insira os dados na ordem das migrações e envie as fotos para as pastas `anuncios` e `turismo`.

Banco: `supabase/migrations` guarda as tabelas, as permissões e as listas iniciais. Os testes de `tests/` rodam no GitHub contra um Supabase temporário, nunca contra o banco real.

O site usa só o endereço e a chave **pública** do Supabase (`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_KEY`). A chave secreta (`service_role` ou `sb_secret_`) e senhas nunca entram neste repositório, que é público.

A logo e o Cabralzinho são os originais da marca e não devem ser alterados sem autorização.
