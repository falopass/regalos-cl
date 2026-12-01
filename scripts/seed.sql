-- Seed inicial completo para Chile: configuracion, catalogo representativo (todas las edades/ocasiones/presupuestos),
-- colecciones TikTok/IG (#01-#04), listas oficiales ML, 3 ofertas pendientes en Bandeja de Scraping y eventos de muestra.

INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES
  ('site_name', 'RegaloJusto', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('site_tagline', 'Regalos reales en Mercado Libre Chile según edad, ocasión y presupuesto', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('season_mode', 'navidad', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('hero_badge', 'Especial Navidad 2026 · Chile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('hero_title', 'Regalos que sí gustan. Al presupuesto que elijas.', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('hero_subtitle', 'Encuentra ideas filtradas por edad, ocasión y precio en pesos chilenos. Sin perder horas scrolleando y con vendedores bien evaluados en Mercado Libre.', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('tiktok_url', 'https://www.tiktok.com/@regalojusto.cl', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('instagram_url', 'https://www.instagram.com/regalojusto.cl', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('affiliate_disclosure', 'Algunos enlaces de este sitio son de afiliado de Mercado Libre Chile: si compras a través de ellos, recibimos una comisión sin costo adicional para ti. Los precios, descuentos y disponibilidad corresponden a la última verificación y pueden cambiar directamente en Mercado Libre.', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('scraper_targets_json', '["https://www.mercadolibre.cl/ofertas","https://www.mercadolibre.cl/mas-vendidos/MLC1132","https://www.mercadolibre.cl/mas-vendidos/MLC1384","https://www.mercadolibre.cl/mas-vendidos/MLC1574","https://www.mercadolibre.cl/mas-vendidos/MLC1246"]', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

-- 18 productos publicados de ejemplo (cubre niños, bebés, adultos, todas las ocasiones y todos los tramos CLP)
-- Nota: Reemplaza affiliate_url desde el Panel Admin con tus enlaces exactos de la Central de Afiliados de Mercado Libre Chile.
INSERT OR REPLACE INTO products (
  id, ml_item_id, slug, title, short_pitch, watch_out,
  public_ml_url, affiliate_url, image_url, price_clp, original_price_clp, discount_pct,
  is_full, seller_reputation, rating, reviews_count, ml_category, commission_tier,
  occasions_json, audiences_json, is_deal, is_featured, deal_expires_at,
  status, source, last_checked_at, created_at, updated_at
) VALUES
  (
    'prod-01', 'MLC2410000001', 'bloques-magneticos-64-piezas',
    'Set 64 Bloques Magnéticos Translúcidos de Construcción',
    'Ideal para niños de 3 a 8 años: entretiene horas sin pantallas, desarrolla motricidad y sirve para jugar entre hermanos.',
    'Revisa que sea el pack de 64 piezas y no el mini de 32 si quieres armar castillos grandes.',
    'https://listado.mercadolibre.cl/bloques-magneticos-64-piezas',
    'https://listado.mercadolibre.cl/bloques-magneticos-64-piezas',
    '/img/card/juguetes?label=Bloques+Magneticos&accent=10b981',
    14990, 24990, 40, 1, 'green', 4.8, 342, 'Juegos y Juguetes', 8,
    '["navidad","cumpleanos","dia-del-nino","regalo-sorpresa"]',
    '["ninos-3-5","ninos-6-8"]',
    1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+22 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-25 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-02', 'MLC2410000002', 'lego-creator-3-en-1-animales',
    'LEGO Creator 3 en 1 Animales Salvajes (31171)',
    'Un clásico seguro para 6 a 12 años: trae instrucciones para armar 3 animales distintos con las mismas piezas.',
    'Contiene piezas pequeñas; no recomendado para menores de 3 años.',
    'https://listado.mercadolibre.cl/lego-creator-3-en-1',
    'https://listado.mercadolibre.cl/lego-creator-3-en-1',
    '/img/card/juguetes?label=LEGO+Creator+3+en+1&accent=f59e0b',
    26990, 39990, 33, 1, 'green', 4.9, 518, 'Juegos y Juguetes', 8,
    '["navidad","cumpleanos","dia-del-nino"]',
    '["ninos-6-8","ninos-9-12"]',
    1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+20 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-30 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-03', 'MLC2410000003', 'juego-mesa-dobble-clasico',
    'Juego de Mesa Dobble Clásico en Lata Metálica',
    'Rápido de explicar en 1 minuto y funciona igual de bien en cumpleaños infantiles que en sobremesas con adultos.',
    'Fíjate que la caja indique versión en español y lata metálica original.',
    'https://listado.mercadolibre.cl/juego-mesa-dobble',
    'https://listado.mercadolibre.cl/juego-mesa-dobble',
    '/img/card/juegos?label=Dobble+Clasico&accent=8b5cf6',
    12990, 17990, 28, 1, 'green', 4.9, 620, 'Juegos y Juguetes', 8,
    '["navidad","cumpleanos","amigo-secreto","regalo-sorpresa"]',
    '["ninos-6-8","ninos-9-12","adolescentes","oficina-amigo-secreto","pareja"]',
    1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+18 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-40 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-04', 'MLC2410000004', 'pizarra-magica-lcd-10-pulgadas',
    'Pizarra Mágica LCD a Color 10 Pulgadas con Lápiz',
    'Regalo salvador bajo $10.000 para viajes en auto, restaurantes o cumpleaños del curso sin manchar nada.',
    'Usa pila botón CR2025 (viene incluida) con seguro de tornillo para niños.',
    'https://listado.mercadolibre.cl/pizarra-magica-lcd-10-pulgadas',
    'https://listado.mercadolibre.cl/pizarra-magica-lcd-10-pulgadas',
    '/img/card/juguetes?label=Pizarra+LCD+10%22&accent=f43f5e',
    7990, 12990, 38, 1, 'green', 4.7, 890, 'Juegos y Juguetes', 8,
    '["navidad","cumpleanos","regalo-sorpresa","dia-del-nino"]',
    '["ninos-3-5","ninos-6-8"]',
    1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+21 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-15 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-05', 'MLC2410000005', 'gimnasio-piano-pataditas-bebe',
    'Gimnasio Piano Pataditas Musical 3 en 1 para Bebé',
    'Uno de los regalos más agradecidos en baby shower y bautizo: se usa desde recién nacido hasta que se sienta.',
    'Requiere 3 pilas AA no incluidas; ideal incluirlas en la bolsa de regalo.',
    'https://listado.mercadolibre.cl/gimnasio-piano-pataditas-bebe',
    'https://listado.mercadolibre.cl/gimnasio-piano-pataditas-bebe',
    '/img/card/bebes?label=Gimnasio+Piano+Bebe&accent=06b6d4',
    24990, 36990, 32, 1, 'green', 4.8, 415, 'Bebés', 8,
    '["bautizo-baby-shower","navidad","cumpleanos"]',
    '["bebes-0-2"]',
    1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+19 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-35 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-06', 'MLC2410000006', 'set-alimentacion-silicona-bebe-bpa-free',
    'Set Alimentación Silicona Libre de BPA con Plato Ventosa (8 Piezas)',
    'Regalo súper práctico y lindo para bautizo o primer cumpleaños; la ventosa evita que el plato termine en el suelo.',
    'Verifica elegir colores neutros (beige, salvia o terracota) si no conoces los gustos de los papás.',
    'https://listado.mercadolibre.cl/set-alimentacion-silicona-bebe',
    'https://listado.mercadolibre.cl/set-alimentacion-silicona-bebe',
    '/img/card/bebes?label=Set+Silicona+Bebe&accent=14b8a6',
    15990, 21990, 27, 1, 'green', 4.8, 280, 'Bebés', 8,
    '["bautizo-baby-shower","cumpleanos","navidad"]',
    '["bebes-0-2"]',
    0, 1, NULL,
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-4 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-07', 'MLC2410000007', 'vaso-termico-acero-inoxidable-1200ml',
    'Vaso Térmico Acero Inoxidable 1.2L con Bombilla y Asa',
    'Acertadísimo para amigo secreto, mujeres, mamá o adolescentes: mantiene agua fría todo el día y cabe en el auto.',
    'Confirma que la tapa tenga sello de goma antiderrame antes de elegir color.',
    'https://listado.mercadolibre.cl/vaso-termico-1200ml-con-asa',
    'https://listado.mercadolibre.cl/vaso-termico-1200ml-con-asa',
    '/img/card/hogar?label=Vaso+Termico+1.2L&accent=ec4899',
    13990, 22990, 39, 1, 'green', 4.8, 1240, 'Hogar y Muebles', 8,
    '["navidad","amigo-secreto","cumpleanos","dia-de-la-madre"]',
    '["mujeres","mama","adolescentes","oficina-amigo-secreto"]',
    1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+23 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-20 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-08', 'MLC2410000008', 'lampara-luna-3d-led-recargable',
    'Lámpara Luna 3D LED 15cm Recargable con Base de Madera',
    'Detalle sorpresa bajo $10.000 con excelente presentación para oficina, adolescentes o decoración de velador.',
    'Comprueba el diámetro (15cm luce mucho mejor que la versión mini de 8cm).',
    'https://listado.mercadolibre.cl/lampara-luna-3d-15cm',
    'https://listado.mercadolibre.cl/lampara-luna-3d-15cm',
    '/img/card/hogar?label=Lampara+Luna+3D&accent=f59e0b',
    8990, 14990, 40, 1, 'green', 4.6, 530, 'Hogar y Muebles', 8,
    '["amigo-secreto","navidad","regalo-sorpresa","cumpleanos"]',
    '["adolescentes","oficina-amigo-secreto","pareja","mujeres","hogar-mascotas"]',
    1, 0, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+16 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-50 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-09', 'MLC2410000009', 'cafetera-prensa-francesa-vidrio-borosilicato',
    'Cafetera Prensa Francesa 600ml Vidrio Borosilicato + Cuchara',
    'Regalo elegante y útil bajo $15.000 para amantes del café, compañeros de oficina, mamá o abuelos.',
    'El vidrio borosilicato resiste bien el calor, pero conviene lavar el filtro metálico tras cada uso.',
    'https://listado.mercadolibre.cl/prensa-francesa-600ml',
    'https://listado.mercadolibre.cl/prensa-francesa-600ml',
    '/img/card/hogar?label=Prensa+Francesa&accent=78716c',
    11990, 16990, 29, 1, 'green', 4.8, 390, 'Hogar y Muebles', 8,
    '["amigo-secreto","navidad","dia-de-la-madre","dia-del-padre","cumpleanos"]',
    '["oficina-amigo-secreto","mama","papa","abuelos","hombres","mujeres"]',
    0, 0, NULL,
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-5 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-10', 'MLC2410000010', 'set-parrillero-acero-maletin-aluminio',
    'Set Parrillero 18 Piezas Acero Inoxidable en Maletín de Aluminio',
    'Para papás o amigos buenos para el asado: llega en maletín rígido listo para regalar sin envolver casi nada.',
    'Las piezas tienen buen largo para no quemarse en parrillas grandes a carbón.',
    'https://listado.mercadolibre.cl/set-parrillero-maletin-aluminio',
    'https://listado.mercadolibre.cl/set-parrillero-maletin-aluminio',
    '/img/card/hogar?label=Set+Parrillero+18p&accent=475569',
    29990, 44990, 33, 1, 'green', 4.7, 265, 'Hogar y Muebles', 8,
    '["navidad","dia-del-padre","cumpleanos"]',
    '["papa","hombres","abuelos"]',
    1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+20 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-45 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-11', 'MLC2410000011', 'kit-skincare-coreano-hidratacion',
    'Kit Skincare Rutina Hidratación Facial (Limpiador + Sérum + Crema)',
    'Regalo muy pedido en TikTok para mujeres y adolescentes: viene en estuche listo para regalo y sirve para todo tipo de piel.',
    'Revisa fecha de vencimiento en comentarios y compra solo en tienda oficial o vendedor Platinum.',
    'https://listado.mercadolibre.cl/kit-skincare-hidratacion',
    'https://listado.mercadolibre.cl/kit-skincare-hidratacion',
    '/img/card/belleza?label=Kit+Skincare&accent=ec4899',
    24990, 34990, 29, 1, 'green', 4.8, 310, 'Belleza y Cuidado Personal', 8,
    '["navidad","cumpleanos","dia-de-la-madre","regalo-sorpresa"]',
    '["mujeres","mama","adolescentes","pareja"]',
    1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+17 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-30 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-12', 'MLC2410000012', 'scooter-infantil-3-ruedas-luces-led',
    'Scooter Plegable 3 Ruedas con Luces LED y Manubrio Ajustable',
    'Regalazo para sacar a los niños al parque en verano: se inclina para doblar y crece con ellos de 3 a 8 años.',
    'Siempre combínalo con casco infantil; soporta hasta 50 kg.',
    'https://listado.mercadolibre.cl/scooter-3-ruedas-luces-led',
    'https://listado.mercadolibre.cl/scooter-3-ruedas-luces-led',
    '/img/card/deportes?label=Scooter+LED+3+Ruedas&accent=0ea5e9',
    31990, 45990, 30, 1, 'green', 4.8, 445, 'Deportes y Fitness', 8,
    '["navidad","cumpleanos","dia-del-nino"]',
    '["ninos-3-5","ninos-6-8"]',
    0, 1, NULL,
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-4 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-13', 'MLC2410000013', 'parlante-bluetooth-portatil-resistente-agua',
    'Parlante Bluetooth Portátil Resistente al Agua IP67 (12h Batería)',
    'Compañero fijo para playa, piscina y paseos: suena fuerte para su tamaño y no sufre con salpicaduras.',
    'Comisión ML 4% (Electrónica), pero tiene altísima tasa de conversión en diciembre.',
    'https://listado.mercadolibre.cl/parlante-bluetooth-ip67',
    'https://listado.mercadolibre.cl/parlante-bluetooth-ip67',
    '/img/card/tech?label=Parlante+IP67&accent=6366f1',
    34990, 49990, 30, 1, 'green', 4.9, 1850, 'Electrónica, Audio y Video', 4,
    '["navidad","cumpleanos","dia-del-padre","regalo-sorpresa"]',
    '["adolescentes","hombres","mujeres","papa","pareja"]',
    1, 0, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+19 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-55 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-14', 'MLC2410000014', 'kit-arte-maletin-150-piezas-ninos',
    'Maletín de Arte 150 Piezas (Plumones, Acuarelas, Lápices y Crayones)',
    'Regalo grande y vistoso bajo $10.000 que impresiona al abrirlo en cumpleaños de compañeros de colegio.',
    'Es un kit inicial entretenido; si buscas calidad profesional para adolescentes, sube al tramo de $25.000.',
    'https://listado.mercadolibre.cl/maletin-arte-150-piezas',
    'https://listado.mercadolibre.cl/maletin-arte-150-piezas',
    '/img/card/juguetes?label=Maletin+Arte+150p&accent=f97316',
    9490, 14990, 37, 1, 'green', 4.6, 710, 'Arte, Librería y Cordonería', 8,
    '["cumpleanos","navidad","amigo-secreto","dia-del-nino"]',
    '["ninos-3-5","ninos-6-8","ninos-9-12"]',
    0, 0, NULL,
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-4 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-5 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-15', 'MLC2410000015', 'mochila-urbana-antirobo-impermeable-usb',
    'Mochila Urbana Impermeable para Notebook 15.6" con Puerto USB',
    'Súper funcional para trabajo, universidad o colegio grande; acolchada, liviana y en tonos sobrios.',
    'El puerto USB requiere conectar tu propio power bank por dentro.',
    'https://listado.mercadolibre.cl/mochila-urbana-notebook-impermeable',
    'https://listado.mercadolibre.cl/mochila-urbana-notebook-impermeable',
    '/img/card/moda?label=Mochila+Urbana+15.6%22&accent=334155',
    22990, 32990, 30, 1, 'green', 4.8, 920, 'Vestuario y Calzado', 8,
    '["navidad","cumpleanos","dia-del-padre"]',
    '["adolescentes","hombres","mujeres","papa","oficina-amigo-secreto"]',
    0, 0, NULL,
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-4 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-16', 'MLC2410000016', 'set-juegos-pareja-cartas-conversacion',
    'Juego de Cartas para Parejas (150 Preguntas y Desafíos)',
    'Regalo original y cercano para aniversario, Navidad en pareja o cita en casa sin pantallas.',
    'Verifica que la edición esté en español latino.',
    'https://listado.mercadolibre.cl/juego-cartas-parejas-preguntas',
    'https://listado.mercadolibre.cl/juego-cartas-parejas-preguntas',
    '/img/card/juegos?label=Cartas+Pareja&accent=e11d48',
    16990, 21990, 23, 1, 'green', 4.8, 195, 'Juegos y Juguetes', 8,
    '["aniversario-pareja","navidad","regalo-sorpresa","cumpleanos"]',
    '["pareja"]',
    0, 0, NULL,
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-5 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-17', 'MLC2410000017', 'fuente-agua-automatica-gatos-perros',
    'Fuente Bebedero Automático Silencioso 2.5L con Filtro para Mascotas',
    'Si le regalas a alguien fanático de sus gatos o perros, queda feliz: motiva a tomar más agua y casi no suena.',
    'Incluye 1 filtro de carbón; recuerda que los repuestos se cambian cada 3-4 semanas.',
    'https://listado.mercadolibre.cl/fuente-agua-gatos-silenciosa',
    'https://listado.mercadolibre.cl/fuente-agua-gatos-silenciosa',
    '/img/card/hogar?label=Fuente+Mascotas+2.5L&accent=65a30d',
    18990, 26990, 30, 1, 'green', 4.7, 460, 'Otras Categorías', 8,
    '["navidad","cumpleanos","regalo-sorpresa"]',
    '["hogar-mascotas","mujeres","hombres","abuelos"]',
    0, 0, NULL,
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-4 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-4 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-18', 'MLC2410000018', 'reloj-inteligente-deportivo-gps-amoled',
    'Smartwatch Deportivo Pantalla AMOLED con GPS y Llamadas',
    'Regalo estrella sobre $60.000 para Navidad o cumpleaños importante: mide sueño, pasos, entrenamientos y notificaciones.',
    'Revisa compatibilidad con iOS/Android según el teléfono de quien lo recibe.',
    'https://listado.mercadolibre.cl/smartwatch-amoled-gps',
    'https://listado.mercadolibre.cl/smartwatch-amoled-gps',
    '/img/card/tech?label=Smartwatch+AMOLED&accent=0f766e',
    74990, 99990, 25, 1, 'green', 4.8, 630, 'Relojes y Joyas', 8,
    '["navidad","cumpleanos","aniversario-pareja","dia-del-padre","dia-de-la-madre"]',
    '["hombres","mujeres","papa","mama","pareja","adolescentes"]',
    1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+22 hours'),
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-20 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-19', 'MLC2410000019', 'cafetera-espresso-automatica-compacta',
    'Cafetera Espresso Compacta 20 Bares con Espumador de Leche',
    'Regalo estrella para amantes del café en casa: prepara espresso y cappuccino con crema real en 2 minutos.',
    'Usa café molido fino (no cápsulas); ideal sumar un paquete de café en grano molido.',
    'https://listado.mercadolibre.cl/cafetera-espresso-20-bares',
    'https://listado.mercadolibre.cl/cafetera-espresso-20-bares',
    '/img/card/hogar?label=Cafetera+Espresso&accent=b45309',
    89990, 119990, 25, 1, 'green', 4.8, 380, 'Electrodomésticos', 4,
    '["navidad","dia-de-la-madre","dia-del-padre","aniversario-pareja"]',
    '["mama","papa","pareja","abuelos","hogar-mascotas"]',
    0, 1, NULL,
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'prod-20', 'MLC2410000020', 'manta-pesada-terapeutica-algodon',
    'Manta con Peso Relajante 7kg de Algodón Respirable',
    'Regalo diferente y muy valorado para abuelos, mamá o personas con estrés: ayuda a descansar mejor.',
    'La regla recomendada es elegir una manta cercana al 10% del peso corporal de la persona.',
    'https://listado.mercadolibre.cl/manta-con-peso-relajante',
    'https://listado.mercadolibre.cl/manta-con-peso-relajante',
    '/img/card/hogar?label=Manta+Relajante+7kg&accent=0284c7',
    42990, 56990, 25, 1, 'green', 4.7, 175, 'Hogar y Muebles', 8,
    '["navidad","dia-de-la-madre","cumpleanos"]',
    '["abuelos","mama","mujeres","hogar-mascotas"]',
    0, 0, NULL,
    'published', 'manual', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 hours'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  );

-- 3 productos scrapeados de muestra esperando enlace de afiliado en Bandeja de Scraping
INSERT OR REPLACE INTO products (
  id, ml_item_id, slug, title, short_pitch, watch_out,
  public_ml_url, affiliate_url, image_url, price_clp, original_price_clp, discount_pct,
  is_full, seller_reputation, rating, reviews_count, ml_category, commission_tier,
  occasions_json, audiences_json, is_deal, is_featured, deal_expires_at,
  status, source, last_checked_at, created_at, updated_at
) VALUES
  (
    'inbox-01', 'MLC2990001001', 'hot-wheels-pista-loop-extremo',
    'Hot Wheels Pista Loop Extremo con Auto Incluido',
    'Detectado en Ofertas ML Chile con 42% de descuento y envío Full.',
    'Verifica edad sugerida (+4 años).',
    'https://www.mercadolibre.cl/p/MLC2990001001',
    NULL,
    '/img/card/juguetes?label=Hot+Wheels+Loop&accent=ef4444',
    16990, 29490, 42, 1, 'green', 4.8, 210, 'Juegos y Juguetes', 8,
    '["navidad","cumpleanos"]', '["ninos-3-5","ninos-6-8"]',
    1, 0, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+24 hours'),
    'pending_link', 'scraper_cli', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-10 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-10 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'inbox-02', 'MLC2990001002', 'termo-acero-1-litro-mate-tapa-cebadora',
    'Termo Acero Inoxidable 1L Tapa Cebadora Mate 24h Calor',
    'Detectado en Más Vendidos Hogar con 35% OFF y reputación verde.',
    NULL,
    'https://www.mercadolibre.cl/p/MLC2990001002',
    NULL,
    '/img/card/hogar?label=Termo+Mate+1L&accent=16a34a',
    18990, 28990, 35, 1, 'green', 4.9, 540, 'Hogar y Muebles', 8,
    '["navidad","amigo-secreto"]', '["hombres","papa","oficina-amigo-secreto"]',
    1, 0, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+24 hours'),
    'pending_link', 'bookmarklet', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-18 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-18 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  ),
  (
    'inbox-03', 'MLC2990001003', 'peluche-interactivo-respiracion-bebe',
    'Peluche Relajante con Sonido y Respiración para Bebés',
    'Detectado en Ofertas Bebés con 38% de descuento y envío Full.',
    'Usa 3 pilas AAA.',
    'https://www.mercadolibre.cl/p/MLC2990001003',
    NULL,
    '/img/card/bebes?label=Peluche+Relajante&accent=0ea5e9',
    12990, 20990, 38, 1, 'green', 4.7, 305, 'Bebés', 8,
    '["bautizo-baby-shower","navidad"]', '["bebes-0-2"]',
    1, 0, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+24 hours'),
    'pending_link', 'scraper_cli', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-22 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-22 minutes'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
  );

-- Poblar tabla indexada de taxonomías para los 20 productos publicados + 3 inbox
DELETE FROM product_taxonomy;
INSERT OR IGNORE INTO product_taxonomy (product_id, kind, slug) VALUES
  ('prod-01','occasion','navidad'),('prod-01','occasion','cumpleanos'),('prod-01','occasion','dia-del-nino'),('prod-01','occasion','regalo-sorpresa'),
  ('prod-01','audience','ninos-3-5'),('prod-01','audience','ninos-6-8'),
  ('prod-02','occasion','navidad'),('prod-02','occasion','cumpleanos'),('prod-02','occasion','dia-del-nino'),
  ('prod-02','audience','ninos-6-8'),('prod-02','audience','ninos-9-12'),
  ('prod-03','occasion','navidad'),('prod-03','occasion','cumpleanos'),('prod-03','occasion','amigo-secreto'),('prod-03','occasion','regalo-sorpresa'),
  ('prod-03','audience','ninos-6-8'),('prod-03','audience','ninos-9-12'),('prod-03','audience','adolescentes'),('prod-03','audience','oficina-amigo-secreto'),('prod-03','audience','pareja'),
  ('prod-04','occasion','navidad'),('prod-04','occasion','cumpleanos'),('prod-04','occasion','regalo-sorpresa'),('prod-04','occasion','dia-del-nino'),
  ('prod-04','audience','ninos-3-5'),('prod-04','audience','ninos-6-8'),
  ('prod-05','occasion','bautizo-baby-shower'),('prod-05','occasion','navidad'),('prod-05','occasion','cumpleanos'),
  ('prod-05','audience','bebes-0-2'),
  ('prod-06','occasion','bautizo-baby-shower'),('prod-06','occasion','cumpleanos'),('prod-06','occasion','navidad'),
  ('prod-06','audience','bebes-0-2'),
  ('prod-07','occasion','navidad'),('prod-07','occasion','amigo-secreto'),('prod-07','occasion','cumpleanos'),('prod-07','occasion','dia-de-la-madre'),
  ('prod-07','audience','mujeres'),('prod-07','audience','mama'),('prod-07','audience','adolescentes'),('prod-07','audience','oficina-amigo-secreto'),
  ('prod-08','occasion','amigo-secreto'),('prod-08','occasion','navidad'),('prod-08','occasion','regalo-sorpresa'),('prod-08','occasion','cumpleanos'),
  ('prod-08','audience','adolescentes'),('prod-08','audience','oficina-amigo-secreto'),('prod-08','audience','pareja'),('prod-08','audience','mujeres'),('prod-08','audience','hogar-mascotas'),
  ('prod-09','occasion','amigo-secreto'),('prod-09','occasion','navidad'),('prod-09','occasion','dia-de-la-madre'),('prod-09','occasion','dia-del-padre'),('prod-09','occasion','cumpleanos'),
  ('prod-09','audience','oficina-amigo-secreto'),('prod-09','audience','mama'),('prod-09','audience','papa'),('prod-09','audience','abuelos'),('prod-09','audience','hombres'),('prod-09','audience','mujeres'),
  ('prod-10','occasion','navidad'),('prod-10','occasion','dia-del-padre'),('prod-10','occasion','cumpleanos'),
  ('prod-10','audience','papa'),('prod-10','audience','hombres'),('prod-10','audience','abuelos'),
  ('prod-11','occasion','navidad'),('prod-11','occasion','cumpleanos'),('prod-11','occasion','dia-de-la-madre'),('prod-11','occasion','regalo-sorpresa'),
  ('prod-11','audience','mujeres'),('prod-11','audience','mama'),('prod-11','audience','adolescentes'),('prod-11','audience','pareja'),
  ('prod-12','occasion','navidad'),('prod-12','occasion','cumpleanos'),('prod-12','occasion','dia-del-nino'),
  ('prod-12','audience','ninos-3-5'),('prod-12','audience','ninos-6-8'),
  ('prod-13','occasion','navidad'),('prod-13','occasion','cumpleanos'),('prod-13','occasion','dia-del-padre'),('prod-13','occasion','regalo-sorpresa'),
  ('prod-13','audience','adolescentes'),('prod-13','audience','hombres'),('prod-13','audience','mujeres'),('prod-13','audience','papa'),('prod-13','audience','pareja'),
  ('prod-14','occasion','cumpleanos'),('prod-14','occasion','navidad'),('prod-14','occasion','amigo-secreto'),('prod-14','occasion','dia-del-nino'),
  ('prod-14','audience','ninos-3-5'),('prod-14','audience','ninos-6-8'),('prod-14','audience','ninos-9-12'),
  ('prod-15','occasion','navidad'),('prod-15','occasion','cumpleanos'),('prod-15','occasion','dia-del-padre'),
  ('prod-15','audience','adolescentes'),('prod-15','audience','hombres'),('prod-15','audience','mujeres'),('prod-15','audience','papa'),('prod-15','audience','oficina-amigo-secreto'),
  ('prod-16','occasion','aniversario-pareja'),('prod-16','occasion','navidad'),('prod-16','occasion','regalo-sorpresa'),('prod-16','occasion','cumpleanos'),
  ('prod-16','audience','pareja'),
  ('prod-17','occasion','navidad'),('prod-17','occasion','cumpleanos'),('prod-17','occasion','regalo-sorpresa'),
  ('prod-17','audience','hogar-mascotas'),('prod-17','audience','mujeres'),('prod-17','audience','hombres'),('prod-17','audience','abuelos'),
  ('prod-18','occasion','navidad'),('prod-18','occasion','cumpleanos'),('prod-18','occasion','aniversario-pareja'),('prod-18','occasion','dia-del-padre'),('prod-18','occasion','dia-de-la-madre'),
  ('prod-18','audience','hombres'),('prod-18','audience','mujeres'),('prod-18','audience','papa'),('prod-18','audience','mama'),('prod-18','audience','pareja'),('prod-18','audience','adolescentes'),
  ('prod-19','occasion','navidad'),('prod-19','occasion','dia-de-la-madre'),('prod-19','occasion','dia-del-padre'),('prod-19','occasion','aniversario-pareja'),
  ('prod-19','audience','mama'),('prod-19','audience','papa'),('prod-19','audience','pareja'),('prod-19','audience','abuelos'),('prod-19','audience','hogar-mascotas'),
  ('prod-20','occasion','navidad'),('prod-20','occasion','dia-de-la-madre'),('prod-20','occasion','cumpleanos'),
  ('prod-20','audience','abuelos'),('prod-20','audience','mama'),('prod-20','audience','mujeres'),('prod-20','audience','hogar-mascotas'),
  ('inbox-01','occasion','navidad'),('inbox-01','occasion','cumpleanos'),('inbox-01','audience','ninos-3-5'),('inbox-01','audience','ninos-6-8'),
  ('inbox-02','occasion','navidad'),('inbox-02','occasion','amigo-secreto'),('inbox-02','audience','hombres'),('inbox-02','audience','papa'),('inbox-02','audience','oficina-amigo-secreto'),
  ('inbox-03','occasion','bautizo-baby-shower'),('inbox-03','occasion','navidad'),('inbox-03','audience','bebes-0-2');

-- Colecciones por Video TikTok / Instagram Reels (#01 a #04)
INSERT OR REPLACE INTO video_collections (
  id, code, slug, title, description, platform, video_url, cover_image_url, is_featured, is_published, created_at, updated_at
) VALUES
  ('vid-01', '01', 'navidad-ninos-15k', '4 regalos bacanes para niños bajo $15.000', 'Todos los productos que mostramos en el video de regalos navideños económicos con envío rápido Full.', 'tiktok', 'https://www.tiktok.com', '/img/card/video?label=Video+%2301+Ninos+%2415k&accent=e11d48', 1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('vid-02', '02', 'amigo-secreto-oficina', 'Amigo Secreto oficina bajo $15.000 sin pasar vergüenza', 'Opciones neutras, útiles y bien evaluadas para no regalar la clásica taza aburrida.', 'both', 'https://www.instagram.com', '/img/card/video?label=Video+%2302+Amigo+Secreto&accent=f59e0b', 1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('vid-03', '03', 'bautizo-baby-shower-utiles', 'Qué regalar en un Bautizo o Baby Shower (que de verdad usan)', 'Ideas prácticas para bebés de 0 a 2 años que los papás sí agradecen.', 'instagram', 'https://www.instagram.com', '/img/card/video?label=Video+%2303+Bautizo&accent=06b6d4', 1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('vid-04', '04', 'regalos-adultos-navidad', 'Regalos que sí sorprenden a adultos en Navidad', 'Ideas para mamá, papá, pareja y amigos desde $22.990 con vendedores confiables.', 'tiktok', 'https://www.tiktok.com', '/img/card/video?label=Video+%2304+Adultos&accent=7c3aed', 1, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

INSERT OR REPLACE INTO video_collection_items (collection_id, product_id, sort_order, note) VALUES
  ('vid-01', 'prod-04', 1, 'El más barato del video ($7.990) — ideal para viajes'),
  ('vid-01', 'prod-14', 2, 'Maletín gigante de 150 piezas bajo $10.000'),
  ('vid-01', 'prod-03', 3, 'Dobble: juegan niños y grandes'),
  ('vid-01', 'prod-01', 4, 'El favorito: 64 bloques magnéticos'),
  ('vid-02', 'prod-08', 1, 'Lámpara Luna 3D bajo $10.000'),
  ('vid-02', 'prod-09', 2, 'Prensa francesa para cafeteros'),
  ('vid-02', 'prod-07', 3, 'Vaso térmico 1.2L viral'),
  ('vid-02', 'prod-03', 4, 'Dobble para toda la oficina'),
  ('vid-03', 'prod-06', 1, 'Set silicona con ventosa (no se cae)'),
  ('vid-03', 'prod-05', 2, 'Gimnasio piano pataditas 3 en 1'),
  ('vid-04', 'prod-11', 1, 'Kit skincare en estuche regalo'),
  ('vid-04', 'prod-10', 2, 'Maletín parrillero 18 piezas'),
  ('vid-04', 'prod-13', 3, 'Parlante IP67 para verano'),
  ('vid-04', 'prod-18', 4, 'Smartwatch AMOLED regalo estrella');

-- Listas oficiales en vivo de Mercado Libre (reemplaza URLs por tus links de "Listas y favoritos" o búsquedas de Central de Afiliados)
INSERT OR REPLACE INTO ml_live_lists (id, title, description, affiliate_list_url, badge, sort_order, is_active) VALUES
  ('list-01', 'Ofertas en vivo de Juguetes en Mercado Libre', 'Precios y stock actualizados al segundo directo en Mercado Libre Chile.', 'https://www.mercadolibre.cl/ofertas', 'En vivo en ML', 1, 1),
  ('list-02', 'Más vendidos de Bebés y Bautizos', 'Los productos mejor evaluados y con despacho Full de la categoría Bebés.', 'https://www.mercadolibre.cl/mas-vendidos/MLC1384', 'Top Ventas', 2, 1),
  ('list-03', 'Regalos de Hogar y Belleza en Oferta', 'Selección en tiempo real con comisión de 8% en categorías de alto margen.', 'https://www.mercadolibre.cl/mas-vendidos/MLC1574', '8% Categoría', 3, 1);

-- Historial inicial de ejecuciones del scraper (para vista previa en Admin)
INSERT OR REPLACE INTO scrape_runs (id, source, status, items_received, items_updated, items_queued, items_rejected, deals_expired, notes, created_at) VALUES
  ('run-seed-01', 'scraper_cli', 'ok', 12, 9, 3, 0, 0, 'Ejecución inicial de ejemplo desde IP residencial Chile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-25 minutes'));

-- Eventos de muestra de los últimos días para el Dashboard de Analítica
INSERT INTO click_events (event_type, product_id, video_slug, page_path, source, referrer_host, user_agent_device, created_at) VALUES
  ('view', NULL, 'navidad-ninos-15k', '/v/navidad-ninos-15k', 'tiktok', 'www.tiktok.com', 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-6 hours')),
  ('view', NULL, 'navidad-ninos-15k', '/v/navidad-ninos-15k', 'tiktok', 'www.tiktok.com', 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-5 hours')),
  ('click', 'prod-01', 'navidad-ninos-15k', '/v/navidad-ninos-15k', 'tiktok', 'www.tiktok.com', 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-5 hours')),
  ('click', 'prod-04', 'navidad-ninos-15k', '/v/navidad-ninos-15k', 'tiktok', 'www.tiktok.com', 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-4 hours')),
  ('view', NULL, 'amigo-secreto-oficina', '/v/amigo-secreto-oficina', 'instagram', 'l.instagram.com', 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 hours')),
  ('click', 'prod-07', 'amigo-secreto-oficina', '/v/amigo-secreto-oficina', 'instagram', 'l.instagram.com', 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-3 hours')),
  ('view', NULL, NULL, '/links', 'tiktok', 'www.tiktok.com', 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-2 hours')),
  ('view', NULL, NULL, '/', 'direct', NULL, 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 hours')),
  ('click', 'prod-02', NULL, '/ofertas', 'instagram', 'l.instagram.com', 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-45 minutes')),
  ('click', 'prod-05', 'bautizo-baby-shower-utiles', '/v/bautizo-baby-shower-utiles', 'instagram', 'l.instagram.com', 'mobile', strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-20 minutes'));
