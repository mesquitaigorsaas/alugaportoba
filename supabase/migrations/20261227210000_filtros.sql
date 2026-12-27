-- Por enquanto, só Porto Seguro, Arraial d’Ajuda, Trancoso e Caraíva.
-- As outras localidades ficam guardadas como rascunho e podem voltar.
update public.destinations set status = 'draft'
where slug in ('coroa-vermelha', 'mogiquicaba', 'mutari', 'santa-cruz-cabralia', 'santo-andre', 'santo-antonio');

-- Comodidades e itens, e acessibilidade: as opções do filtro e do cadastro.
alter table public.amenities
  add column kind text not null default 'amenity' check (kind in ('amenity', 'accessibility')),
  add column status public.content_status not null default 'published';
alter policy "publicado" on public.amenities using (status = 'published');

update public.amenities a set name = n.name, slug = n.novo, display_order = n.ordem
from (values
  ('aceita-animais', 'aceita-pet', 'Aceita pet', 1), ('estacionamento', 'garagem', 'Garagem', 2),
  ('wi-fi', 'internet', 'Internet', 3), ('piscina', 'piscina', 'Piscina', 4),
  ('ar-condicionado', 'ar-condicionado', 'Ar condicionado', 6), ('cozinha', 'cozinha-alimentacao', 'Cozinha/Alimentação', 8)
) as n (atual, novo, name, ordem) where a.slug = n.atual;
insert into public.amenities (name, slug, kind, display_order) values
  ('TV', 'tv', 'amenity', 5), ('Ventilador', 'ventilador', 'amenity', 7),
  ('Geladeira/Frigobar', 'geladeira-frigobar', 'amenity', 9),
  ('Rampa de acesso', 'rampa-de-acesso', 'accessibility', 10),
  ('Banheiro adaptado', 'banheiro-adaptado', 'accessibility', 11),
  ('Quarto adaptado', 'quarto-adaptado', 'accessibility', 12),
  ('Elevador', 'elevador', 'accessibility', 13),
  ('Vaga especial', 'vaga-especial', 'accessibility', 14);
-- Ficam guardadas e podem voltar.
update public.amenities set status = 'archived'
where slug in ('cafe-da-manha', 'vista-para-o-mar', 'proximo-a-praia', 'churrasqueira');
