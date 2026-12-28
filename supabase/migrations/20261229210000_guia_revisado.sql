-- Revisão do guia em 28/12/2026, com fontes de 2024 a 2026.
-- Cada mudança exige o texto anterior: se a ficha foi editada no painel, a migração para em vez de sobrescrever.
do $$
declare
  n int;
  total int := 0;
begin
  update public.beaches set
    characteristics = 'Grandes barracas, entre elas a Barramares, com refeições, bebidas e estacionamento por perto.',
    source = source || E'\nhttps://www.fuiserviajante.com/bahia/o-que-fazer-em-porto-seguro/\nhttps://emportoseguro.com.br/blog/barracas-de-praia-porto-seguro-10-melhores-guia',
    reviewed_at = '2026-12-28 12:00-03'
  where slug = 'taperapua' and characteristics = 'Grandes barracas, com refeições, bebidas e estacionamento por perto.';
  get diagnostics n = row_count; total := total + n;

  update public.beaches set
    how_to_get_there = 'De carro, pela estrada de terra entre Arraial e Trancoso, até perto das barracas. Há um estacionamento pequeno e outro pago. Também dá para ir a pé pela areia desde a Pitinga, na maré baixa.',
    characteristics = 'Algumas barracas perto do acesso e quase nada no resto da praia.',
    tips = 'Leve água, planeje a caminhada pela maré e fique longe da base das falésias. Depois de chuva, confira a estrada antes de sair.',
    source = source || E'\nhttps://guia.melhoresdestinos.com.br/taipe-arraial-dajuda-54-254-l.html\nhttps://www.bahiaterra.com/posts/melhores-praias-de-trancoso',
    reviewed_at = '2026-12-28 12:00-03'
  where slug = 'taipe' and characteristics = 'Quase nenhuma.'
    and how_to_get_there = 'Caminhando pela areia desde a Pitinga, na maré baixa, ou por estrada de terra.'
    and tips = 'Leve água e comida, planeje a volta pela maré e fique longe da base das falésias.';
  get diagnostics n = row_count; total := total + n;

  update public.beaches set
    how_to_get_there = 'A pé pela areia, desde Itapororoca ou Itaquena. Guias mais antigos citam uma entrada de carro por estrada de terra: confirme no local se está liberada.',
    tips = 'Leve água e proteção para o sol. Não há placas, e a estrada da região tem portaria com cancela.',
    source = source || E'\nhttps://partiutrancoso.com.br/index.php/melhores-praias-barracas-trancoso/',
    reviewed_at = '2026-12-28 12:00-03'
  where slug = 'patimirim' and how_to_get_there = 'A pé pela areia desde Itapororoca, ou de carro por estrada de terra e uma trilha curta.'
    and tips = 'Leve água e proteção para o sol. Não há placas, e pode haver cancelas no caminho.';
  get diagnostics n = row_count; total := total + n;

  update public.beaches set
    characteristics = 'Poucas barracas, como Satu Beach Club, Corais do Mar e Mangaba Satu. Elas abrem conforme a temporada e podem cobrar consumação mínima: confirme antes de ir. Leve água.',
    source = source || E'\nhttps://ateondeeupuderir.com/praia-do-satu/\nhttps://www.bahiaterra.com/posts/praia-do-satu',
    reviewed_at = '2026-12-28 12:00-03'
  where slug = 'satu' and characteristics = 'Pouca. Leve água.';
  get diagnostics n = row_count; total := total + n;

  update public.attractions set
    visiting_info = 'A Casa de Câmara e Cadeia, sede do museu, passou por reforma e recebeu uma exposição em agosto de 2026. Não achamos confirmação oficial de que o museu reabriu: confirme antes de ir.',
    source = source || E'\nhttps://falamara.com/abertura-do-salao-de-artes-destaca-talentos-de-porto-seguro-na-cidade-historica/',
    reviewed_at = '2026-12-28 12:00-03'
  where slug = 'centro-historico' and visiting_info = 'A Casa de Câmara e Cadeia, onde funciona o museu, aparecia fechada para reforma na nossa última conferência.';
  get diagnostics n = row_count; total := total + n;

  update public.attractions set
    visiting_info = visiting_info || ' Há sinal de celular e internet, mas podem falhar: baixe mapas e reservas antes.',
    source = source || E'\nhttps://www.essemundoenosso.com.br/dicas-de-caraiva-o-que-fazer-praias/\nhttps://www.temqueir.com.br/2023/10/caraiva-bahia-dicas-de-viagem.html',
    reviewed_at = '2026-12-28 12:00-03'
  where slug = 'vila-de-caraiva' and visiting_info = 'O carro fica do outro lado do rio, e a travessia é de canoa. Leve dinheiro em espécie: não conte com caixa eletrônico.';
  get diagnostics n = row_count; total := total + n;

  update public.attractions set
    visiting_info = 'De segunda a sábado, das 9h às 13h, segundo o Instagram da comunidade, @portodoboi. Confirme por lá antes de ir e pergunte o que pode ser fotografado.',
    source = source || E'\nhttps://www.instagram.com/portodoboi/',
    reviewed_at = '2026-12-28 12:00-03'
  where slug = 'reserva-pataxo-porto-do-boi' and visiting_info = 'Combine antes com a comunidade e pergunte o que pode ser fotografado.';
  get diagnostics n = row_count; total := total + n;

  if total <> 7 then
    raise exception 'Esperava mudar 7 fichas, mudaria %.', total;
  end if;
end $$;
