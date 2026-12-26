-- Só listas do Documento Mestre. Planos ficam de fora: os preços são hipóteses.
insert into public.destinations (name, slug, status, display_order) values
  ('Porto Seguro', 'porto-seguro', 'published', 1),
  ('Arraial d’Ajuda', 'arraial-dajuda', 'published', 2),
  ('Trancoso', 'trancoso', 'published', 3),
  ('Caraíva', 'caraiva', 'published', 4);

insert into public.accommodation_categories (name, slug, display_order) values
  ('Pousadas', 'pousadas', 1), ('Hotéis', 'hoteis', 2),
  ('Casas de temporada', 'casas-de-temporada', 3), ('Apartamentos', 'apartamentos', 4),
  ('Flats', 'flats', 5), ('Chalés', 'chales', 6), ('Resorts', 'resorts', 7), ('Villas', 'villas', 8);

insert into public.amenities (name, slug, display_order) values
  ('Piscina', 'piscina', 1), ('Ar-condicionado', 'ar-condicionado', 2), ('Wi-Fi', 'wi-fi', 3),
  ('Estacionamento', 'estacionamento', 4), ('Café da manhã', 'cafe-da-manha', 5),
  ('Aceita animais', 'aceita-animais', 6), ('Vista para o mar', 'vista-para-o-mar', 7),
  ('Próximo à praia', 'proximo-a-praia', 8), ('Cozinha', 'cozinha', 9), ('Churrasqueira', 'churrasqueira', 10);

insert into public.tourism_categories (name, slug, display_order) values
  ('Praias', 'praias', 1), ('Passeios', 'passeios', 2), ('Natureza', 'natureza', 3),
  ('Gastronomia', 'gastronomia', 4), ('Cultura e história', 'cultura-e-historia', 5),
  ('Vida noturna', 'vida-noturna', 6), ('Compras', 'compras', 7),
  ('Atividades em família', 'atividades-em-familia', 8), ('Experiências', 'experiencias', 9);
