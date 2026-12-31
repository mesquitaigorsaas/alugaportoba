-- Nova ficha em O que fazer: a fonte e a Escadaria da Santa. Conferida em fontes públicas em 30/12/2026.
insert into public.attractions (destination_id, category_id, name, slug, description, location, visiting_info, source, status, reviewed_at, display_order)
select d.id, c.id, 'Fonte Nossa Senhora d’Ajuda', 'fonte-nossa-senhora-dajuda',
  'Casinha azul com jeito de igrejinha e uma fonte com fama de milagrosa desde o século XVI. Ao lado começa a Escadaria da Santa, com 146 degraus e mosaicos coloridos do artista Gabriel Güyrá.',
  'Na Estrada da Balsa, ao pé do morro. A escadaria liga a fonte ao Mirante das Fitas, atrás da Igreja Nossa Senhora d’Ajuda.',
  'A subida é longa e íngreme: vá com calma e use calçado firme, principalmente se o chão estiver molhado. Para descer a pé, comece pela praça da igreja. De 6 a 15 de agosto, os festejos de Nossa Senhora d’Ajuda atraem muitos romeiros.',
  E'https://www.facebook.com/PortoSeguroTur/posts/2001378696685507/\nhttps://guia.melhoresdestinos.com.br/igreja-nossa-senhora-d-ajuda-54-249-l.html\nhttps://www.correiobraziliense.com.br/cbradar/a-vila-onde-uma-fonte-de-1551-virou-destino-de-romeiros-e-hoje-divide-espaco-com-praias-de-falesias-e-noites-agitadas/',
  'published', '2026-12-30 12:00-03', 2
from public.destinations d, public.tourism_categories c
where d.slug = 'arraial-dajuda' and c.slug = 'cultura-e-historia';
