import {
  classifyGiftSuggestions,
  estimateCommissionTier,
  parseFalabellaSearchHtml,
  parseMlTendenciasHtml,
  parseYouTubeSearchHtml,
  type FalabellaProduct,
  type MlTrendEntry,
  type ScrapedDealItem,
} from './parser.js';

const CHROME_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
};

export interface TrendScrapeTarget {
  keyword: string;
  searchQuery?: string;
  videoQuery?: string;
  mlSearchUrl?: string;
  mlTrendImages?: string[];
  trendBadge?: string;
  trendScore?: number;
  soldLabel?: string;
  shortPitch?: string;
  watchOut?: string;
  occasions?: string[];
  audiences?: string[];
  minPrice?: number;
  maxPrice?: number;
  mustInclude?: string[];
  exclude?: string[];
}

export const CURATED_CHILE_TREND_SEEDS: TrendScrapeTarget[] = [
  // === NIÑOS, BEBÉS Y VIRALES DE TIKTOK CHILE ===
  {
    keyword: 'bloques magneticos minecraft',
    searchQuery: 'bloques magneticos construccion ninos',
    videoQuery: 'bloques magneticos minecraft juguetes unboxing review',
    trendBadge: 'Top niños 2026',
    trendScore: 98,
    soldLabel: 'Muy buscado para niños',
    shortPitch: 'El juguete de construcción más pedido en Chile: arma castillos, mundos tipo Minecraft y torres 3D sin pantallas.',
    watchOut: 'Revisa la cantidad de piezas (ideal 64 o 100 piezas) para que puedan construir estructuras grandes.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'],
    minPrice: 9990,
    maxPrice: 69990,
  },
  {
    keyword: 'peluche capibara',
    searchQuery: 'peluche capibara',
    mustInclude: ['capibara'],
    videoQuery: 'peluche capibara mochila tortuga unboxing review',
    trendBadge: 'Viral TikTok Chile',
    trendScore: 96,
    soldLabel: 'Tendencia infantil y juvenil',
    shortPitch: 'El peluche viral que todos los niños y adolescentes están pidiendo en Chile; ultrasuave y con accesorios desmontables.',
    watchOut: 'Revisa los centímetros de altura en la publicación antes de comprar para confirmar el tamaño.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad', 'amigo-secreto', 'regalo-sorpresa'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 6990,
    maxPrice: 45000,
    exclude: ['llavero', 'calcetin', 'polera', 'pijama', 'estuche'],
  },
  {
    keyword: 'camara instantanea infantil impresora',
    searchQuery: 'camara fotografica infantil instantanea',
    videoQuery: 'camara instantanea infantil impresora termica review unboxing',
    trendBadge: 'Regalo estrella niños',
    trendScore: 94,
    soldLabel: 'Súper regalo creativo',
    shortPitch: 'Saca fotos reales y las imprime al instante en papel térmico sin tinta; viene con rollos y lápices para colorear.',
    watchOut: 'Imprime en blanco y negro térmico (económico y sin cartuchos); agrega una microSD si quieres guardar fotos a color.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'],
    minPrice: 14990,
    maxPrice: 65000,
    exclude: ['rollo', 'repuesto', 'estuche'],
  },
  {
    keyword: 'microfono karaoke ninos bluetooth',
    searchQuery: 'microfono karaoke ninos parlante bluetooth',
    videoQuery: 'mini karaoke bluetooth microfono ninos unboxing review',
    trendBadge: 'Top fiestas infantiles',
    trendScore: 91,
    soldLabel: 'Favorito en cumpleaños',
    shortPitch: 'Mini parlante portátil con micrófonos inalámbricos y efectos de voz; convierte cualquier pieza en karaoke en segundos.',
    watchOut: 'Verifica si trae 1 o 2 micrófonos incluidos si es para hermanos o amigas.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad', 'amigo-secreto'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 9990,
    maxPrice: 55000,
  },
  {
    keyword: 'consola retro portatil r36s',
    searchQuery: 'consola retro portatil',
    videoQuery: 'consola retro portatil r36s unboxing review espanol',
    trendBadge: 'Viral gamers y niños',
    trendScore: 95,
    soldLabel: 'Hit viral en Chile',
    shortPitch: 'Consola portátil con pantalla IPS nítida y miles de juegos clásicos listos para viajar o regalar a niños y nostálgicos.',
    watchOut: 'Revisa que incluya memoria de 64 GB o 128 GB y cable USB-C.',
    occasions: ['cumpleanos', 'navidad', 'dia-del-nino', 'dia-del-padre'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes', 'hombres'],
    minPrice: 19990,
    maxPrice: 89990,
  },
  {
    keyword: 'lego minecraft',
    searchQuery: 'lego minecraft',
    videoQuery: 'lego minecraft set unboxing armado review espanol',
    trendBadge: 'Top ventas juguetes',
    trendScore: 93,
    soldLabel: 'Clásico que nunca falla',
    shortPitch: 'Set oficial LEGO Minecraft con minifiguras y accesorios construibles; garantiza horas de juego creativo.',
    watchOut: 'Revisa la edad recomendada en la caja (generalmente 7+ u 8+) y el número de piezas.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 12990,
    maxPrice: 79990,
  },
  {
    keyword: 'scooter infantil ruedas led',
    searchQuery: 'scooter infantil ruedas led',
    videoQuery: 'scooter ninos ruedas led review unboxing',
    trendBadge: 'Top aire libre',
    trendScore: 88,
    soldLabel: 'Favorito para parques',
    shortPitch: 'Monopatín plegable con manubrio regulable y ruedas con luces LED que prenden al rodar sin pilas.',
    watchOut: 'Confirma el peso máximo soportado (35 kg o 50 kg) y la altura máxima del manubrio.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad'],
    audiences: ['ninos-3-5', 'ninos-6-8'],
    minPrice: 15990,
    maxPrice: 75000,
  },
  {
    keyword: 'pizarra magica lcd ninos',
    searchQuery: 'pizarra magica lcd dibujo ninos',
    videoQuery: 'pizarra magica lcd tablet dibujo ninos review',
    trendBadge: 'Bajo $15.000',
    trendScore: 85,
    soldLabel: 'Ideal bajo presupuesto',
    shortPitch: 'Tableta LCD de dibujo con borrado en un toque; perfecta para viajes en auto, restaurantes y dibujar sin ensuciar.',
    watchOut: 'Usa pila botón CR2025 que dura meses; revisa si trae botón de bloqueo trasero para no borrar dibujos.',
    occasions: ['cumpleanos', 'dia-del-nino', 'amigo-secreto', 'regalo-sorpresa'],
    audiences: ['ninos-3-5', 'ninos-6-8'],
    minPrice: 4990,
    maxPrice: 24990,
  },
  {
    keyword: 'gimnasio piano bebe',
    searchQuery: 'gimnasio piano bebe musical',
    videoQuery: 'gimnasio piano musical bebe fisher price unboxing review',
    trendBadge: 'Top bebés 0-2',
    trendScore: 89,
    soldLabel: 'Favorito Baby Shower',
    shortPitch: 'Alfombra didáctica con arco colgante y piano musical desmontable que acompaña desde recién nacido hasta que se sienta.',
    watchOut: 'Confirma si requiere pilas AA para el piano musical.',
    occasions: ['bautizo-baby-shower', 'navidad', 'cumpleanos'],
    audiences: ['bebes-0-2'],
    minPrice: 16990,
    maxPrice: 79990,
  },
  {
    keyword: 'cocina juguete madera',
    searchQuery: 'cocina de juguete madera ninos',
    videoQuery: 'cocina de juguete madera ninos unboxing armado',
    trendBadge: 'Regalo soñado',
    trendScore: 87,
    soldLabel: 'Regalo estrella 3 a 6 años',
    shortPitch: 'Cocina infantil con puertas abatibles, perillas y accesorios; el regalo soñado para juego simbólico.',
    watchOut: 'Viene desarmada en caja plana; considera 40 a 60 minutos de armado con destornillador.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-nino'],
    audiences: ['ninos-3-5', 'ninos-6-8'],
    minPrice: 34990,
    maxPrice: 139990,
  },
  {
    keyword: 'hot wheels pista',
    searchQuery: 'pista hot wheels',
    videoQuery: 'pista hot wheels unboxing prueba review espanol',
    trendBadge: 'Clásico niños',
    trendScore: 86,
    soldLabel: 'Siempre entre los más vendidos',
    shortPitch: 'Pista oficial Hot Wheels con lanzador y looping para acrobacias; compatible con autos escala 1:64.',
    watchOut: 'Revisa cuántos autitos incluye la caja y si el lanzador motorizado usa pilas D.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'],
    minPrice: 14990,
    maxPrice: 75000,
  },
  {
    keyword: 'peluche stitch',
    searchQuery: 'peluche stitch',
    mustInclude: ['stitch'],
    videoQuery: 'peluche stitch que respira disney unboxing review',
    trendBadge: 'Viral infantil',
    trendScore: 90,
    soldLabel: 'Súper pedido por niños y niñas',
    shortPitch: 'Peluche de Stitch ultrasuave; uno de los personajes más buscados para cumpleaños y regalos sorpresa.',
    watchOut: 'Si buscas la versión que respira con luz y sonido, confirma que indique pilas AAA en la descripción.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad', 'regalo-sorpresa', 'aniversario-pareja'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12', 'adolescentes', 'pareja'],
    minPrice: 8990,
    maxPrice: 49990,
    exclude: ['pijama', 'polera', 'calcetin', 'mochila'],
  },

  // === TENDENCIAS REALES EN VIVO DE MERCADO LIBRE CHILE ===
  {
    keyword: 'calendario de adviento',
    searchQuery: 'calendario de adviento belleza maquillaje',
    videoQuery: 'calendario de adviento maquillaje belleza unboxing espanol',
    trendBadge: 'Tendencia ML +333%',
    trendScore: 100,
    soldLabel: '#1 en crecimiento ML Chile',
    shortPitch: 'La búsqueda con mayor explosión en Mercado Libre Chile (+333%): trae sorpresas diarias listas para emocionar.',
    watchOut: 'Revisa si trae 12 o 24 compartimentos y el detalle de cada producto incluido antes de elegir.',
    occasions: ['navidad', 'cumpleanos', 'dia-de-la-madre', 'aniversario-pareja', 'regalo-sorpresa'],
    audiences: ['mujeres', 'adolescentes', 'pareja', 'mama'],
    minPrice: 14990,
    maxPrice: 129990,
  },
  {
    keyword: 'harry potter',
    searchQuery: 'lego harry potter',
    mustInclude: ['harry potter'],
    videoQuery: 'lego harry potter unboxing review espanol',
    trendBadge: 'Tendencia ML +102%',
    trendScore: 97,
    soldLabel: 'Top búsquedas ML Chile',
    shortPitch: 'Tendencia disparada +102% en Chile: regalo coleccionable oficial del universo Hogwarts para fans de cualquier edad.',
    watchOut: 'Revisa el número de piezas o medidas si lo quieres para exhibir en repisa.',
    occasions: ['cumpleanos', 'navidad', 'dia-del-nino', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes', 'mujeres', 'hombres'],
    minPrice: 14990,
    maxPrice: 89990,
  },
  {
    keyword: 'medicube',
    searchQuery: 'medicube',
    mustInclude: ['medicube'],
    videoQuery: 'medicube skincare coreano review unboxing espanol',
    trendBadge: 'Tendencia ML +69%',
    trendScore: 96,
    soldLabel: 'Boom skincare coreano Chile',
    shortPitch: 'La marca de skincare coreano furor en Chile (+69% en ML): efecto piel de cristal y excelente reputación en reseñas.',
    watchOut: 'Verifica el tipo de piel recomendado y que sea distribuidor oficial o tienda con sello verificado.',
    occasions: ['dia-de-la-madre', 'cumpleanos', 'navidad', 'aniversario-pareja', 'regalo-sorpresa'],
    audiences: ['mujeres', 'mama', 'adolescentes', 'pareja'],
    minPrice: 14990,
    maxPrice: 120000,
  },
  {
    keyword: 'snoopy',
    searchQuery: 'peluche snoopy',
    mustInclude: ['snoopy'],
    exclude: ['botin', 'zapatilla', 'bota', 'pantalon', 'poleron', 'calcetin', 'calzon'],
    videoQuery: 'snoopy regalos coleccion unboxing review',
    trendBadge: 'Tendencia ML +87%',
    trendScore: 92,
    soldLabel: 'Tendencia en alza ML Chile',
    shortPitch: 'Snoopy volvió con todo (+87% en búsquedas ML Chile): regalo tierno y atemporal para niños, jóvenes y adultos.',
    watchOut: 'Confirma material y tamaño en las fotos antes de comprar.',
    occasions: ['cumpleanos', 'amigo-secreto', 'navidad', 'regalo-sorpresa'],
    audiences: ['mujeres', 'adolescentes', 'ninos-6-8', 'oficina-amigo-secreto'],
    minPrice: 7990,
    maxPrice: 49990,
  },
  {
    keyword: 'album del mundial 2026',
    searchQuery: 'album mundial panini',
    mustInclude: ['album'],
    videoQuery: 'album mundial 2026 panini sobres unboxing review',
    trendBadge: 'Top ventas ML Chile',
    trendScore: 99,
    soldLabel: '#2 en facturación ML Chile',
    shortPitch: 'Furor total en Chile: el coleccionable futbolero del Mundial 2026 que une a niños, papás y coleccionistas.',
    watchOut: 'Comprueba si la publicación es solo el álbum tapa dura o combo con caja de sobres.',
    occasions: ['cumpleanos', 'dia-del-nino', 'dia-del-padre', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes', 'hombres', 'papa'],
    minPrice: 6990,
    maxPrice: 99990,
  },
  {
    keyword: 'consola nintendo switch',
    searchQuery: 'consola nintendo switch',
    mustInclude: ['switch'],
    videoQuery: 'nintendo switch oled unboxing review espanol',
    trendBadge: 'Top #1 consolas ML',
    trendScore: 98,
    soldLabel: 'Top búsquedas ML Chile',
    shortPitch: 'La consola familiar favorita para jugar en la tele o en modo portátil con Mario, Zelda, Minecraft y FIFA.',
    watchOut: 'Revisa si es edición OLED, Lite o Switch 2 y confirma garantía en Chile y enchufe compatible.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-nino'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes', 'hombres', 'mujeres'],
    minPrice: 180000,
    maxPrice: 650000,
    exclude: ['funda', 'estuche', 'mica', 'control', 'cargador', 'juego'],
  },
  {
    keyword: 'playstation 5',
    searchQuery: 'consola ps5 slim',
    mustInclude: ['ps5'],
    videoQuery: 'playstation 5 slim ps5 unboxing review espanol',
    trendBadge: 'Top ingresos ML Chile',
    trendScore: 97,
    soldLabel: 'Top ventas ML Chile',
    shortPitch: 'Consola PlayStation 5 Slim con carga ultrarrápida SSD y gráficos 4K; el gran regalo gamer del año.',
    watchOut: 'Verifica si es versión Digital o con lector de discos y si trae juego incluido en bundle.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-padre'],
    audiences: ['adolescentes', 'hombres', 'papa', 'ninos-9-12'],
    minPrice: 380000,
    maxPrice: 850000,
    exclude: ['control', 'dualsense', 'funda', 'base', 'juego', 'audifono', 'cargador', 'vr2', 'vr', 'headset', 'portal'],
  },
  {
    keyword: 'alexa echo',
    searchQuery: 'amazon echo dot alexa',
    mustInclude: ['echo'],
    videoQuery: 'amazon echo dot 5 alexa unboxing review espanol',
    trendBadge: 'Top tech ML Chile',
    trendScore: 94,
    soldLabel: 'Más buscado en hogar inteligente',
    shortPitch: 'Parlante inteligente con Alexa en español para música, alarmas, clima, recordatorios y domótica en casa.',
    watchOut: 'Confirma que sea 5ª generación o Echo Pop y si viene con adaptador de corriente tipo C/L para Chile.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-padre', 'dia-de-la-madre', 'regalo-sorpresa'],
    audiences: ['hombres', 'mujeres', 'papa', 'mama', 'hogar-mascotas', 'abuelos'],
    minPrice: 24990,
    maxPrice: 120000,
    exclude: ['soporte', 'funda', 'base'],
  },
  {
    keyword: 'kindle',
    searchQuery: 'kindle',
    mustInclude: ['kindle'],
    videoQuery: 'kindle paperwhite unboxing review espanol',
    trendBadge: 'Top ventas ML Chile',
    trendScore: 93,
    soldLabel: 'Favorito lectores Chile',
    shortPitch: 'Lector e-ink sin reflejos y batería que dura semanas; un regalo inolvidable para quien ama leer en cualquier lado.',
    watchOut: 'Fíjate en la capacidad (16 GB sobra para miles de libros) y si trae luz cálida regulable (Paperwhite).',
    occasions: ['cumpleanos', 'navidad', 'dia-de-la-madre', 'dia-del-padre', 'aniversario-pareja'],
    audiences: ['mujeres', 'hombres', 'mama', 'papa', 'abuelos', 'adolescentes'],
    minPrice: 95000,
    maxPrice: 299990,
    exclude: ['funda', 'carcasa', 'mica', 'lamina'],
  },

  // === REGALOS VIRALES PARA TODOS LOS PRESUPUESTOS ===
  {
    keyword: 'proyector astronauta galaxia',
    searchQuery: 'proyector astronauta galaxia led',
    videoQuery: 'proyector astronauta galaxia led unboxing review',
    trendBadge: 'Viral bajo $25.000',
    trendScore: 95,
    soldLabel: 'Hit viral para piezas',
    shortPitch: 'Proyecta nebulosas y estrellas láser en todo el techo con control remoto y temporizador; encanta a niños y jóvenes.',
    watchOut: 'Funciona conectado a corriente USB (el control remoto usa pilas AAA no siempre incluidas).',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad', 'amigo-secreto', 'regalo-sorpresa'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12', 'adolescentes', 'oficina-amigo-secreto'],
    minPrice: 8990,
    maxPrice: 39990,
  },
  {
    keyword: 'vaso termico stanley quencher',
    searchQuery: 'vaso termico stanley quencher',
    mustInclude: ['stanley'],
    videoQuery: 'vaso termico stanley quencher 40 oz unboxing review espanol',
    trendBadge: 'Icónico en Chile',
    trendScore: 94,
    soldLabel: 'Favorito oficina y gym',
    shortPitch: 'Vaso térmico de acero inoxidable con bombilla y asa ergonómica; mantiene bebidas frías por horas.',
    watchOut: 'Compara siempre el tamaño (30 oz vs 40 oz) y verifica reputación verde para asegurar originalidad.',
    occasions: ['cumpleanos', 'dia-de-la-madre', 'amigo-secreto', 'navidad', 'regalo-sorpresa'],
    audiences: ['mujeres', 'mama', 'adolescentes', 'oficina-amigo-secreto', 'hombres'],
    minPrice: 19990,
    maxPrice: 69990,
    exclude: ['tapa', 'bombilla', 'funda', 'bota', 'accesorio'],
  },
  {
    keyword: 'xiaomi redmi buds',
    searchQuery: 'audifonos xiaomi redmi buds',
    mustInclude: ['redmi'],
    videoQuery: 'xiaomi redmi buds 6 play unboxing review espanol',
    trendBadge: 'Mejor calidad-precio',
    trendScore: 92,
    soldLabel: 'Top audio bajo $30.000',
    shortPitch: 'Audífonos Bluetooth livianos, con buena batería y carga rápida USB-C; el regalo tecnológico seguro que todos usan.',
    watchOut: 'Confirma el modelo exacto (Play, Active o Lite) y si incluye cable USB-C en la caja.',
    occasions: ['cumpleanos', 'amigo-secreto', 'navidad', 'dia-del-padre', 'regalo-sorpresa'],
    audiences: ['adolescentes', 'hombres', 'mujeres', 'oficina-amigo-secreto', 'papa'],
    minPrice: 9990,
    maxPrice: 59990,
    exclude: ['funda', 'carcasa', 'estuche silicona'],
  },
  {
    keyword: 'parlante jbl go',
    searchQuery: 'parlante bluetooth jbl',
    mustInclude: ['jbl'],
    videoQuery: 'jbl go 4 parlante bluetooth unboxing review espanol',
    trendBadge: 'Top audio portátil',
    trendScore: 91,
    soldLabel: 'Best-seller resistente al agua',
    shortPitch: 'Parlante ultracompacto con sonido sorprendentemente potente y certificación IP67 resistente al agua y polvo.',
    watchOut: 'Revisa si es versión Go 3 o Go 4 (el Go 4 suma app de ecualizador y mayor autonomía).',
    occasions: ['cumpleanos', 'navidad', 'amigo-secreto', 'dia-del-padre', 'regalo-sorpresa'],
    audiences: ['adolescentes', 'hombres', 'mujeres', 'papa', 'oficina-amigo-secreto'],
    minPrice: 24990,
    maxPrice: 69990,
    exclude: ['funda', 'estuche', 'carcasa'],
  },
  {
    keyword: 'juego de mesa dobble',
    searchQuery: 'dobble juego de mesa',
    mustInclude: ['dobble'],
    videoQuery: 'juego de mesa dobble como se juega unboxing review',
    trendBadge: 'Top juegos familiares',
    trendScore: 89,
    soldLabel: 'Éxito asegurado en familia',
    shortPitch: 'Juego rápido de agilidad visual en lata metálica; lo aprenden en 1 minuto niños desde 6 años y adultos.',
    watchOut: 'Existen ediciones especiales (Harry Potter, Pixar, Waterproof); elige según los gustos del festejado.',
    occasions: ['cumpleanos', 'dia-del-nino', 'amigo-secreto', 'navidad'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes', 'oficina-amigo-secreto', 'abuelos'],
    minPrice: 8990,
    maxPrice: 29990,
  },
  {
    keyword: 'cepillo secador revlon',
    searchQuery: 'cepillo secador revlon',
    mustInclude: ['revlon'],
    videoQuery: 'cepillo secador revlon one step review unboxing espanol',
    trendBadge: 'Favorito belleza Chile',
    trendScore: 90,
    soldLabel: 'Best-seller para mujer',
    shortPitch: 'Seca, desenreda y da volumen en un solo paso ahorrando tiempo cada mañana; miles de reseñas positivas en Chile.',
    watchOut: 'Confirma voltaje 220V para Chile y que sea versión Volumizer o Plus con cabezal desmontable.',
    occasions: ['dia-de-la-madre', 'cumpleanos', 'navidad', 'aniversario-pareja'],
    audiences: ['mujeres', 'mama', 'adolescentes', 'pareja'],
    minPrice: 24990,
    maxPrice: 79990,
  },
  {
    keyword: 'fuente agua mascotas gato',
    searchQuery: 'fuente de agua bebedero automatico gatos mascotas',
    videoQuery: 'fuente bebedero agua gatos mascotas unboxing review',
    trendBadge: 'Top mascotas',
    trendScore: 84,
    soldLabel: 'Favorito pet lovers',
    shortPitch: 'Bebedero con bomba ultrasilenciosa y filtro de carbón que mantiene el agua fresca y motiva a gatos y perros a hidratarse.',
    watchOut: 'Revisa que vendan filtros de repuesto fáciles de encontrar en Chile.',
    occasions: ['cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['hogar-mascotas', 'mujeres', 'hombres'],
    minPrice: 12990,
    maxPrice: 49990,
    exclude: ['filtro', 'repuesto', 'bomba sola'],
  },
];

async function fetchWithTimeout(url: string, timeoutMs = 12000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: CHROME_HEADERS,
      redirect: 'follow',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveMlTrends(): Promise<MlTrendEntry[]> {
  const res = await fetchWithTimeout('https://tendencias.mercadolibre.cl/', 12000);
  if (!res.ok) {
    throw new Error(`tendencias.mercadolibre.cl devolvió HTTP ${res.status}`);
  }
  const html = await res.text();
  return parseMlTendenciasHtml(html);
}

function normalizeTokens(s: string): string[] {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !['de', 'la', 'el', 'en', 'con', 'para', 'del', 'los', 'las', 'un', 'una'].includes(t));
}

function scoreFalabellaCandidate(product: FalabellaProduct, target: TrendScrapeTarget): number {
  const titleNorm = `${product.brand || ''} ${product.title}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (target.minPrice && product.priceClp < target.minPrice) return -1000;
  if (target.maxPrice && product.priceClp > target.maxPrice) return -1000;

  if (target.exclude?.some((bad) => titleNorm.includes(bad.toLowerCase()))) {
    return -500;
  }
  if (target.mustInclude?.some((req) => !titleNorm.includes(req.toLowerCase()))) {
    return -300;
  }

  const queryTokens = normalizeTokens(target.searchQuery || target.keyword);
  let matches = 0;
  for (const tok of queryTokens) {
    if (titleNorm.includes(tok)) matches++;
  }
  const matchRatio = queryTokens.length > 0 ? matches / queryTokens.length : 0;
  if (matches === 0) return -100;

  let score = matchRatio * 55;
  score += Math.min(product.images.length, 6) * 4;
  if (product.rating && product.rating >= 4.0) score += product.rating * 3;
  if (product.reviewsCount > 0) score += Math.min(Math.log10(product.reviewsCount + 1) * 8, 20);
  if (product.discountPct >= 10 && product.discountPct <= 75) score += Math.min(product.discountPct * 0.4, 18);
  return score;
}

export async function searchChileProductData(
  query: string,
  target: TrendScrapeTarget = { keyword: query }
): Promise<FalabellaProduct | null> {
  const url = `https://www.falabella.com/falabella-cl/search?Ntt=${encodeURIComponent(query)}`;
  const res = await fetchWithTimeout(url, 12000);
  if (!res.ok) return null;
  const html = await res.text();
  const candidates = parseFalabellaSearchHtml(html);
  if (candidates.length === 0) return null;

  const ranked = candidates
    .map((p) => ({ p, score: scoreFalabellaCandidate(p, target) }))
    .filter((entry) => entry.score > 10)
    .sort((a, b) => b.score - a.score);

  return ranked[0]?.p || (target.mustInclude?.length ? null : candidates[0]) || null;
}

async function verifyYouTubeEmbeddable(videoId: string): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
      6000
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function searchYouTubeProductVideo(
  query: string,
  productTitle = ''
): Promise<{
  videoUrl: string;
  videoThumbUrl: string;
  videoTitle: string;
  videoDuration: string;
  videoType: 'youtube';
} | null> {
  const searchTerm = /unboxing|review/i.test(query) ? query : `${query} unboxing review`;
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTerm)}&hl=es-419&gl=CL`;
  let candidates: ReturnType<typeof parseYouTubeSearchHtml> = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetchWithTimeout(url, 14000).catch(() => null);
    if (res && res.ok) {
      const html = await res.text();
      candidates = parseYouTubeSearchHtml(html);
      if (candidates.length > 0) break;
    }
    if (attempt === 0) await new Promise((r) => setTimeout(r, 1600));
  }
  if (candidates.length === 0) return null;

  const tokens = normalizeTokens(`${query} ${productTitle}`);
  const ranked = candidates
    .map((c) => {
      const tNorm = c.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      let score = 0;
      for (const tok of tokens.slice(0, 5)) {
        if (tNorm.includes(tok)) score += 15;
      }
      if (/(unboxing|review|resena|probando|vale la pena|jugando|prueba|espanol)/i.test(tNorm)) {
        score += 18;
      }
      if (/(cancion|song|music video|capitulo completo|pelicula completa|gameplay 1 hora|asmr 1 hour)/i.test(tNorm)) {
        score -= 60;
      }
      if (c.durationSeconds >= 20 && c.durationSeconds <= 900) {
        score += 20;
      } else if (c.durationSeconds > 1800) {
        score -= 40;
      }
      return { c, score };
    })
    .filter((entry) => entry.score > 10)
    .sort((a, b) => b.score - a.score);

  for (const { c } of ranked.slice(0, 4)) {
    const ok = await verifyYouTubeEmbeddable(c.videoId);
    if (ok) {
      return {
        videoUrl: c.url,
        videoThumbUrl: c.thumbUrl,
        videoTitle: c.title,
        videoDuration: c.duration || '1:00',
        videoType: 'youtube',
      };
    }
  }
  return null;
}

function stableTrendItemId(keyword: string): string {
  const clean = keyword
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 22)
    .toUpperCase();
  return `TREND${clean || 'ITEM'}`;
}

function buildMlListadoUrl(keyword: string): string {
  const slug = keyword
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `https://listado.mercadolibre.cl/${slug}`;
}

export async function scrapeKeywordToProduct(target: TrendScrapeTarget): Promise<ScrapedDealItem | null> {
  const query = target.searchQuery || target.keyword;
  const videoQuery = target.videoQuery || target.keyword;

  const [retailRes, videoRes] = await Promise.allSettled([
    searchChileProductData(query, target),
    searchYouTubeProductVideo(videoQuery, target.keyword),
  ]);

  const retail = retailRes.status === 'fulfilled' ? retailRes.value : null;
  const video = videoRes.status === 'fulfilled' ? videoRes.value : null;

  const fallbackImages = (target.mlTrendImages || []).filter((u) => u.startsWith('http'));
  const galleryImages = retail && retail.images.length > 0 ? retail.images.slice(0, 6) : fallbackImages.slice(0, 6);

  if (!retail && galleryImages.length === 0) {
    return null;
  }

  const rawTitle = retail?.title || target.keyword.replace(/\b\w/g, (m) => m.toUpperCase());
  const brand = retail?.brand?.trim();
  const normCmp = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const title =
    brand &&
    brand.length >= 2 &&
    normCmp(brand) !== 'generico' &&
    !normCmp(rawTitle).includes(normCmp(brand))
      ? `${brand} ${rawTitle}`
      : rawTitle;
  const priceClp = retail?.priceClp || target.minPrice || 19990;
  const originalPriceClp = retail?.originalPriceClp;
  const discountPct = retail?.discountPct || 0;

  const classified = classifyGiftSuggestions(`${title} ${target.keyword}`);
  const occasions = target.occasions?.length ? target.occasions : classified.occasions;
  const audiences = target.audiences?.length ? target.audiences : classified.audiences;

  return {
    mlItemId: stableTrendItemId(target.keyword),
    title: title.slice(0, 180),
    publicMlUrl: target.mlSearchUrl || buildMlListadoUrl(target.keyword),
    imageUrl: galleryImages[0],
    galleryImages,
    videoUrl: video?.videoUrl,
    videoThumbUrl: video?.videoThumbUrl,
    videoTitle: video?.videoTitle,
    videoDuration: video?.videoDuration,
    videoType: video?.videoType,
    trendBadge: target.trendBadge || 'Tendencia Chile',
    trendScore: target.trendScore ?? 80,
    soldLabel: target.soldLabel,
    shortPitch:
      target.shortPitch ||
      `Producto en tendencia en Chile ahora mismo, elegido por su alta demanda y buenas valoraciones.`,
    watchOut:
      target.watchOut ||
      `Compara el precio final, el costo de envío y la reputación verde del vendedor al abrir Mercado Libre.`,
    priceClp,
    originalPriceClp,
    discountPct,
    isFull: discountPct >= 15 || (retail?.reviewsCount ?? 0) >= 5,
    sellerReputation: 'green',
    rating: retail?.rating,
    reviewsCount: retail?.reviewsCount || undefined,
    commissionTier: estimateCommissionTier(`${title} ${target.keyword}`),
    isDeal: discountPct >= 15,
    suggestedOccasions: occasions,
    suggestedAudiences: audiences,
  };
}

/**
 * Merges live `tendencias.mercadolibre.cl` growth/revenue signals into curated gift seeds
 * and returns a prioritized list of scrape targets.
 */
export function mergeLiveTrendsWithSeeds(liveTrends: MlTrendEntry[], limit = 28): TrendScrapeTarget[] {
  const trendByNorm = new Map<string, MlTrendEntry>();
  for (const t of liveTrends) {
    trendByNorm.set(t.slug, t);
  }

  const enriched: TrendScrapeTarget[] = CURATED_CHILE_TREND_SEEDS.map((seed) => {
    const seedSlug = seed.keyword
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const match =
      trendByNorm.get(seedSlug) ||
      liveTrends.find((t) => t.slug.includes(seedSlug) || seedSlug.includes(t.slug));

    if (!match) return seed;

    const growthBadge =
      match.bucket === 'growth' && match.score >= 30
        ? `Tendencia ML +${Math.round(match.score)}%`
        : match.bucket === 'revenue'
          ? `Top #${match.rank} ventas ML`
          : seed.trendBadge || 'Tendencia ML Chile';

    return {
      ...seed,
      mlSearchUrl: match.mlSearchUrl,
      mlTrendImages: match.images,
      trendBadge: growthBadge,
      trendScore: Math.max(seed.trendScore ?? 85, match.bucket === 'growth' ? 99 : 95),
    };
  });

  return enriched
    .sort((a, b) => (b.trendScore ?? 0) - (a.trendScore ?? 0))
    .slice(0, limit);
}
