import {
  classifyGiftSuggestions,
  isHouseholdStaple,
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
  // === OLA VIRAL NIÑOS 2026 (SQUISHIES 2.0, BRAINROT/ROBLOX, GUERRERAS K-POP, POKÉMON, DEMO WOW) ===
  {
    keyword: 'squishy mantequilla',
    searchQuery: 'squishy mantequilla taba squishy',
    videoQuery: 'taba squishy mantequilla unboxing asmr',
    trendBadge: 'Viral Squishy 2026',
    trendScore: 99,
    soldLabel: 'Fenómeno TikTok 2026',
    shortPitch: 'El squishy de comida más viral de TikTok: textura ultrasuave de rebote lento que hipnotiza a niños y preadolescentes.',
    watchOut: 'Revisa las medidas en centímetros y que venga sellado en bolsa protectora anti-polvo.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa', 'amigo-secreto'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 3990,
    maxPrice: 24990,
  },
  {
    keyword: 'taba squishy',
    searchQuery: 'taba squishy',
    videoQuery: 'taba squishy unboxing coleccion asmr',
    trendBadge: 'Viral Squishy 2026',
    trendScore: 98,
    soldLabel: 'Hit sensorial niños',
    shortPitch: 'Taba squishy de silicona blanda en formatos de comida y patitas; el reemplazo total de los antiguos pop-its.',
    watchOut: 'Algunos taba squishy tienen acabado ligeramente pegajoso pensado para usarse dentro de su bolsita transparente.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 3990,
    maxPrice: 22990,
  },
  {
    keyword: 'squishy capibara',
    searchQuery: 'squishy capibara',
    videoQuery: 'squishy capibara unboxing review',
    trendBadge: 'Viral Squishy 2026',
    trendScore: 97,
    soldLabel: 'Tendencia +198%',
    shortPitch: 'El fenómeno capibara reinventado en squishy apretable; regalo económico, adorable y con efecto antiestrés.',
    watchOut: 'Confirma si es versión individual o pack de varios squishies.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'],
    minPrice: 3990,
    maxPrice: 22990,
  },
  {
    keyword: 'peluche brainrot',
    searchQuery: 'peluche brainrot tun tun sahur tralalero',
    videoQuery: 'peluches italian brainrot unboxing steal a brainrot',
    trendBadge: 'Viral Brainrot 2026',
    trendScore: 99,
    soldLabel: 'Furor Roblox y TikTok',
    shortPitch: 'Los personajes virales del meme y de Steal a Brainrot en Roblox (Tun Tun Sahur, Tralalero, Capuchina) hechos peluche.',
    watchOut: 'Verifica las fotos reales del vendedor y los centímetros de altura antes de elegir personaje.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 3990,
    maxPrice: 24990,
  },
  {
    keyword: 'figuras brainrot set',
    searchQuery: 'figuras brainrot set coleccion',
    videoQuery: 'figuras italian brainrot unboxing coleccion',
    trendBadge: 'Viral Brainrot 2026',
    trendScore: 97,
    soldLabel: 'Top pedidos 6 a 13 años',
    shortPitch: 'Set coleccionable de figuras Brainrot para recrear en vivo los personajes más famosos de TikTok y Roblox.',
    watchOut: 'Confirma cuántas figuras incluye el pack y si son articuladas o de exhibición.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 5990,
    maxPrice: 29990,
  },
  {
    keyword: 'muneca guerreras kpop',
    searchQuery: 'muneca guerreras kpop kpop demon hunters',
    videoQuery: 'guerreras kpop munecas unboxing review espanol',
    trendBadge: 'Hit Guerreras K-Pop',
    trendScore: 99,
    soldLabel: 'Licencia #1 niñas Chile',
    shortPitch: 'Muñecas y coleccionables de Guerreras K-Pop (Rumi, Mira, Zoey y Derpy); el regalo más pedido por niñas en Chile.',
    watchOut: 'Por alta demanda suele agotarse rápido; revisa reputación verde y fecha de entrega Full.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'],
    minPrice: 8990,
    maxPrice: 49990,
  },
  {
    keyword: 'guerreras kpop light stick',
    searchQuery: 'guerreras kpop light stick peluche derpy',
    videoQuery: 'guerreras kpop light stick derpy unboxing',
    trendBadge: 'Hit Guerreras K-Pop',
    trendScore: 97,
    soldLabel: 'Súper buscado en Chile',
    shortPitch: 'Light stick con luces LED y peluche Derpy de Guerreras K-Pop; brilla increíble en piezas oscuras y videos.',
    watchOut: 'Confirma si requiere pilas AAA o recarga USB.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 7990,
    maxPrice: 39990,
  },
  {
    keyword: 'baby three caja sorpresa',
    searchQuery: 'baby three caja sorpresa peluche blind box',
    videoQuery: 'baby three blind box unboxing espanol',
    trendBadge: 'Blind Box Viral',
    trendScore: 96,
    soldLabel: 'Sucesor de Labubu',
    shortPitch: 'Caja sorpresa coleccionable con peluche y rostro de vinilo; la emoción del unboxing que domina hoy en redes.',
    watchOut: 'Al ser caja sellada sorpresa el modelo es aleatorio; confirma que venga cerrada de fábrica.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa', 'amigo-secreto'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 6990,
    maxPrice: 34990,
  },
  {
    keyword: 'sobre cartas pokemon',
    searchQuery: 'sobre cartas pokemon tcg blister original',
    videoQuery: 'abriendo sobres cartas pokemon tcg espanol',
    trendBadge: 'Boom Pokémon ML',
    trendScore: 98,
    soldLabel: 'Ventas x4 en ML Chile',
    shortPitch: 'Sobres y blisters originales Pokémon TCG; la emoción de buscar cartas holográficas y ex que arrasa en Chile.',
    watchOut: 'Elige vendedores con reputación verde y empaque sellado original para evitar sobres reempaquetados.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa', 'amigo-secreto'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 4990,
    maxPrice: 49990,
  },
  {
    keyword: 'roblox figuras codigo',
    searchQuery: 'roblox figuras codigo virtual',
    videoQuery: 'figuras roblox con codigo virtual unboxing espanol',
    trendBadge: 'Viral Roblox 2026',
    trendScore: 97,
    soldLabel: 'Incluye ítem virtual',
    shortPitch: 'Figuras y packs de Roblox que traen código canjeable para desbloquear accesorios exclusivos dentro del juego.',
    watchOut: 'Asegúrate de que la caja venga nueva y sellada para que el código virtual esté sin usar.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 7990,
    maxPrice: 39990,
  },
  {
    keyword: 'mr beast lab figura',
    searchQuery: 'mr beast lab figura mutante',
    videoQuery: 'mr beast lab mutators unboxing espanol',
    trendBadge: 'Reveal Viral 2026',
    trendScore: 96,
    soldLabel: 'Experimento + figura',
    shortPitch: 'Vierte líquido en el tubo de mutación y descubre qué criatura MrBeast Lab aparece; unboxing viral garantizado.',
    watchOut: 'Revisa si es la versión enjambre mini (tubo con agua) o mutador grande articulado.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 7990,
    maxPrice: 39990,
  },
  {
    keyword: 'auto control remoto drift',
    searchQuery: 'auto control remoto drift 4wd recargable',
    videoQuery: 'mini auto control remoto drift 1 64 unboxing prueba',
    trendBadge: 'Demo Wow Reels',
    trendScore: 96,
    soldLabel: 'Derrape real en casa',
    shortPitch: 'Auto RC con neumáticos de drift, luces LED y tracción 4WD que derrapa sobre piso o mesa como en los videos virales.',
    watchOut: 'Verifica si incluye batería recargable USB y un segundo set de ruedas de goma/drift.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 10990,
    maxPrice: 49990,
  },
  {
    keyword: 'auto transformer robot luces',
    searchQuery: 'auto transformer robot luces sonido control remoto',
    videoQuery: 'auto robot transformer control remoto luces unboxing',
    trendBadge: 'Demo Wow Reels',
    trendScore: 95,
    soldLabel: 'Se transforma solo',
    shortPitch: 'Auto deportivo con luces LED que se levanta y transforma en robot con un botón; impacto instantáneo para niños.',
    watchOut: 'Confirma si trae batería recargable por USB o cuántas pilas AA requiere.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad'],
    audiences: ['ninos-3-5', 'ninos-6-8'],
    minPrice: 8990,
    maxPrice: 39990,
  },
  {
    keyword: 'slime kit kawaii',
    searchQuery: 'slime kit kawaii accesorios ninos',
    videoQuery: 'kit slime kawaii unboxing asmr espanol',
    trendBadge: 'Viral ASMR Niños',
    trendScore: 94,
    soldLabel: 'Sensorial + creatividad',
    shortPitch: 'Kit de slime aromático con brillos, figuras kawaii y potes herméticos para mezclar, estirar y jugar horas.',
    watchOut: 'Prefiere kits no tóxicos con potes con tapa para que no se seque entre usos.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12'],
    minPrice: 5990,
    maxPrice: 29990,
  },
  {
    keyword: 'mini brands caja sorpresa',
    searchQuery: 'mini brands caja sorpresa zuru',
    videoQuery: 'mini brands zuru unboxing espanol',
    trendBadge: 'Sorpresa Viral 2026',
    trendScore: 95,
    soldLabel: 'Miniaturas coleccionables',
    shortPitch: 'Cápsulas sorpresa con réplicas hiperrealistas en miniatura de marcas, comida o juguetes para coleccionar.',
    watchOut: 'Revisa de qué serie es la cápsula (Foodies, Toys, Books o Home) según lo que le guste coleccionar.',
    occasions: ['dia-del-nino', 'cumpleanos', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 6990,
    maxPrice: 29990,
  },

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
    mustInclude: ['calendario'],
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

  // === BAJO $10.000 · AMIGO SECRETO · DETALLES QUE SÍ GUSTAN ===
  {
    keyword: 'juego de cartas uno',
    searchQuery: 'juego de cartas uno mattel',
    mustInclude: ['uno'],
    videoQuery: 'juego de cartas uno flip no mercy review espanol',
    trendBadge: 'Bajo $10.000',
    trendScore: 91,
    soldLabel: 'Clásico amigo secreto',
    shortPitch: 'El infaltable de sobremesas, viajes y amigo secreto: barato, liviano y lo juega cualquier persona desde 7 años.',
    watchOut: 'Fíjate si eliges la edición clásica, UNO Flip o No Mercy (la versión más intensa y viral).',
    occasions: ['amigo-secreto', 'cumpleanos', 'navidad', 'dia-del-nino', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes', 'oficina-amigo-secreto', 'pareja'],
    minPrice: 4990,
    maxPrice: 16990,
  },
  {
    keyword: 'cubo rubik magnetico',
    searchQuery: 'cubo rubik 3x3 magnetico',
    videoQuery: 'cubo rubik magnetico speedcube unboxing review espanol',
    trendBadge: 'Bajo $12.000',
    trendScore: 86,
    soldLabel: 'Antiestrés y agilidad mental',
    shortPitch: 'Gira suave y rápido gracias a sus imanes internos; excelente detalle bajo $10.000 para niños, jóvenes y escritorio.',
    watchOut: 'Evita los cubos de plástico duro antiguos; busca versiones stickerless (sin pegatinas que se despeguen).',
    occasions: ['amigo-secreto', 'cumpleanos', 'dia-del-nino', 'regalo-sorpresa'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes', 'oficina-amigo-secreto'],
    minPrice: 3990,
    maxPrice: 18990,
  },
  {
    keyword: 'espumador leche electrico',
    searchQuery: 'espumador de leche electrico batidor cafe',
    videoQuery: 'espumador de leche electrico cafe latte review',
    trendBadge: 'Bajo $10.000',
    trendScore: 87,
    soldLabel: 'Hit oficina y cafeteros',
    shortPitch: 'Hace espuma cremosa en 20 segundos para café, matcha o chocolate caliente; detalle útil y súper agradecido.',
    watchOut: 'Revisa si es recargable por USB-C o usa pilas AA, y si incluye soporte metálico.',
    occasions: ['amigo-secreto', 'cumpleanos', 'dia-de-la-madre', 'navidad', 'regalo-sorpresa'],
    audiences: ['oficina-amigo-secreto', 'mujeres', 'mama', 'hombres', 'hogar-mascotas'],
    minPrice: 4990,
    maxPrice: 19990,
  },
  {
    keyword: 'luz lectura libro led clip',
    searchQuery: 'luz lectura libro led recargable pinza',
    videoQuery: 'lampara luz lectura libros recargable review',
    trendBadge: 'Bajo $12.000',
    trendScore: 85,
    soldLabel: 'Favorito lectores',
    shortPitch: 'Pinza flexible con luz cálida regulable que no molesta a quien duerme al lado; ideal para lectores nocturnos.',
    watchOut: 'Prefiere modelos recargables por USB con al menos 3 tonos de luz (cálida, neutra y fría).',
    occasions: ['amigo-secreto', 'cumpleanos', 'navidad', 'dia-de-la-madre', 'dia-del-padre'],
    audiences: ['mujeres', 'hombres', 'abuelos', 'adolescentes', 'oficina-amigo-secreto'],
    minPrice: 4990,
    maxPrice: 16990,
  },
  {
    keyword: 'vela aromatica cera soja',
    searchQuery: 'vela aromatica cera de soja regalo',
    videoQuery: 'velas aromaticas cera soja decoracion regalo',
    trendBadge: 'Detalle seguro',
    trendScore: 84,
    soldLabel: 'Top amigo secreto',
    shortPitch: 'Vela de cera vegetal en frasco reutilizable con aroma suave; queda bien en escritorio, velador o living.',
    watchOut: 'Revisa los gramos (180 g o más dura sobre 35 horas) y elige aromas neutros como vainilla, lavanda o sándalo.',
    occasions: ['amigo-secreto', 'dia-de-la-madre', 'cumpleanos', 'aniversario-pareja', 'navidad'],
    audiences: ['mujeres', 'mama', 'oficina-amigo-secreto', 'pareja', 'hogar-mascotas'],
    minPrice: 5990,
    maxPrice: 24990,
  },
  {
    keyword: 'prensa francesa cafetera',
    searchQuery: 'cafetera prensa francesa vidrio acero',
    videoQuery: 'cafetera prensa francesa como usar review',
    trendBadge: 'Top cafeteros',
    trendScore: 88,
    soldLabel: 'Regalo versátil',
    shortPitch: 'Prepara café de grano o té en hojas en 4 minutos sin cápsulas ni electricidad; elegante y duradera.',
    watchOut: 'El tamaño de 600 ml rinde 2-3 tazas y el de 1 litro sirve para compartir en la mesa.',
    occasions: ['amigo-secreto', 'cumpleanos', 'dia-de-la-madre', 'dia-del-padre', 'navidad'],
    audiences: ['oficina-amigo-secreto', 'mama', 'papa', 'abuelos', 'hogar-mascotas'],
    minPrice: 7990,
    maxPrice: 34990,
    exclude: ['repuesto', 'filtro solo'],
  },
  {
    keyword: 'set lapices plumones brush pen',
    searchQuery: 'set plumones doble punta lettering estuche',
    videoQuery: 'plumones marcadores doble punta brush pen unboxing review',
    trendBadge: 'Creativo viral',
    trendScore: 89,
    soldLabel: 'Top niños y adolescentes',
    shortPitch: 'Estuche con decenas de colores vibrantes punta pincel y fina; furor para lettering, mandalas y dibujos.',
    watchOut: 'Confirma si son a base de agua (lavables, no traspasan tanto) o alcohol (profesionales, requieren papel grueso).',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad', 'amigo-secreto'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes', 'oficina-amigo-secreto'],
    minPrice: 6990,
    maxPrice: 29990,
  },
  {
    keyword: 'taza termica acero inoxidable',
    searchQuery: 'taza termica acero inoxidable tapa antiderrame',
    videoQuery: 'taza termica cafe acero inoxidable review',
    trendBadge: 'Top oficina',
    trendScore: 86,
    soldLabel: 'Éxito en amigo secreto',
    shortPitch: 'Mantiene el café o té caliente por horas en el escritorio o en el auto sin derramar ni una gota.',
    watchOut: 'Confirma capacidad (350 a 500 ml es ideal) y que tenga sello de silicona en la tapa.',
    occasions: ['amigo-secreto', 'cumpleanos', 'dia-del-padre', 'dia-de-la-madre', 'navidad'],
    audiences: ['oficina-amigo-secreto', 'hombres', 'mujeres', 'papa', 'mama'],
    minPrice: 6990,
    maxPrice: 24990,
  },

  // === BEBÉS 0-2 Y BABY SHOWER ===
  {
    keyword: 'set alimentacion silicona bebe',
    searchQuery: 'set alimentacion silicona bebe plato ventosa',
    videoQuery: 'set alimentacion blw silicona bebe unboxing review',
    trendBadge: 'Top Baby Shower',
    trendScore: 90,
    soldLabel: 'Súper útil para papás',
    shortPitch: 'Plato con ventosa antivuelco, babero con bolsillo, vaso y cubiertos suaves libres de BPA; resuelve el inicio de comidas.',
    watchOut: 'Elige tonos neutros (salvia, beige o terracota) si aún no sabes los gustos de decoración de los papás.',
    occasions: ['bautizo-baby-shower', 'cumpleanos', 'navidad'],
    audiences: ['bebes-0-2'],
    minPrice: 8990,
    maxPrice: 29990,
  },
  {
    keyword: 'cactus bailarin juguete bebe',
    searchQuery: 'cactus bailarin repite voz juguete',
    videoQuery: 'cactus bailarin repite voz juguete bebe unboxing',
    trendBadge: 'Viral bebés',
    trendScore: 87,
    soldLabel: 'Risas garantizadas',
    shortPitch: 'Baila, ilumina y repite todo lo que escucha con voz divertida; hipnotiza a guaguas y niños pequeños.',
    watchOut: 'Prefiere la versión recargable por USB para no gastar pilas AA cada semana.',
    occasions: ['bautizo-baby-shower', 'cumpleanos', 'dia-del-nino', 'navidad'],
    audiences: ['bebes-0-2', 'ninos-3-5'],
    minPrice: 6990,
    maxPrice: 19990,
  },
  {
    keyword: 'espanta cuco proyector estrellas bebe',
    searchQuery: 'espanta cuco proyector estrellas musical bebe',
    videoQuery: 'proyector estrellas espanta cuco bebe cuna review',
    trendBadge: 'Favorito papás',
    trendScore: 88,
    soldLabel: 'Ayuda a dormir',
    shortPitch: 'Luz nocturna suave con proyección de cielo estrellado y melodías relajantes para la rutina de sueño del bebé.',
    watchOut: 'Revisa si trae temporizador de apagado automático y si funciona enchufado por USB.',
    occasions: ['bautizo-baby-shower', 'navidad', 'cumpleanos'],
    audiences: ['bebes-0-2', 'ninos-3-5'],
    minPrice: 9990,
    maxPrice: 34990,
  },
  {
    keyword: 'bloques madera montessori bebe',
    searchQuery: 'juguete madera montessori encaje apilable bebe',
    videoQuery: 'juguetes madera montessori bebe 1 ano unboxing review',
    trendBadge: 'Montessori 0-2',
    trendScore: 86,
    soldLabel: 'Estimulación temprana',
    shortPitch: 'Piezas grandes de madera lijada con pinturas no tóxicas para desarrollar coordinación y agarre sin pantallas.',
    watchOut: 'Confirma que las piezas sean grandes (sin riesgo de asfixia) y con bordes redondeados.',
    occasions: ['bautizo-baby-shower', 'cumpleanos', 'dia-del-nino', 'navidad'],
    audiences: ['bebes-0-2', 'ninos-3-5'],
    minPrice: 9990,
    maxPrice: 34990,
  },
  {
    keyword: 'set mantas muselina bebe',
    searchQuery: 'set mantas muselina algodon bebe recien nacido',
    videoQuery: 'mantas muselina bebe recien nacido usos review',
    trendBadge: 'Básico Baby Shower',
    trendScore: 84,
    soldLabel: 'Clásico recién nacido',
    shortPitch: 'Telas respirables 100% algodón que sirven para arropar, tapar el coche o usar en la lactancia todo el año.',
    watchOut: 'Busca medidas amplias de 120x120 cm para que puedan usarlas varios meses.',
    occasions: ['bautizo-baby-shower', 'navidad'],
    audiences: ['bebes-0-2'],
    minPrice: 9990,
    maxPrice: 32990,
  },

  // === NIÑOS 3-5, 6-8 Y 9-12 ===
  {
    keyword: 'maleta arte dibujo ninos',
    searchQuery: 'maleta set arte dibujo pintar ninos',
    videoQuery: 'maleta set de arte dibujo ninos 150 piezas unboxing',
    trendBadge: 'Top cumpleaños',
    trendScore: 90,
    soldLabel: 'Regalo grande a buen precio',
    shortPitch: 'Maletín completo con lápices, acuarelas, crayones y plumones que se ve enorme al abrirlo y cuesta poco.',
    watchOut: 'Fíjate en la cantidad de piezas (150 o 208 piezas) y si el estuche trae cierre firme para transportar.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-3-5', 'ninos-6-8', 'ninos-9-12'],
    minPrice: 7990,
    maxPrice: 29990,
  },
  {
    keyword: 'set plastilina play doh',
    searchQuery: 'set play doh plastilina',
    mustInclude: ['play'],
    videoQuery: 'play doh set cocina heladeria unboxing espanol',
    trendBadge: 'Clásico 3-6 años',
    trendScore: 89,
    soldLabel: 'Horas de juego creativo',
    shortPitch: 'Set temático Play-Doh con moldes y potes de masa no tóxica; garantía de entretenimiento tranquilo en casa.',
    watchOut: 'Revisa cuántos potes de masa incluye la caja (si trae pocos, conviene sumar un pack extra).',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad'],
    audiences: ['ninos-3-5', 'ninos-6-8'],
    minPrice: 9990,
    maxPrice: 44990,
  },
  {
    keyword: 'arena magica cinetica ninos',
    searchQuery: 'arena magica cinetica set moldes ninos',
    videoQuery: 'arena magica kinetic sand set moldes unboxing review',
    trendBadge: 'Sensorial top',
    trendScore: 86,
    soldLabel: 'No se seca ni ensucia',
    shortPitch: 'Arena moldeable que se pega solo entre sí y nunca se seca; viene con moldes y bandeja para jugar en casa.',
    watchOut: 'Confirma que incluya al menos 1 kg de arena y bandeja contenedora para mantener el orden.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-3-5', 'ninos-6-8'],
    minPrice: 8990,
    maxPrice: 34990,
  },
  {
    keyword: 'lego creator 3 en 1',
    searchQuery: 'lego creator 3 en 1',
    mustInclude: ['lego'],
    videoQuery: 'lego creator 3 en 1 unboxing armado review espanol',
    trendBadge: '3 juguetes en 1',
    trendScore: 92,
    soldLabel: 'Top ventas LEGO Chile',
    shortPitch: 'Permite armar 3 modelos diferentes con la misma caja; rinde el triple de juego para niños de 6 a 12 años.',
    watchOut: 'Verifica la edad mínima (usualmente 6+, 7+ u 8+) por las piezas pequeñas.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad'],
    audiences: ['ninos-6-8', 'ninos-9-12'],
    minPrice: 11990,
    maxPrice: 69990,
  },
  {
    keyword: 'muneca barbie set',
    searchQuery: 'muneca barbie accesorios original mattel',
    mustInclude: ['barbie'],
    videoQuery: 'barbie dreamhouse accesorios unboxing review espanol',
    trendBadge: 'Clásico infantil',
    trendScore: 88,
    soldLabel: 'Infaltable en cumpleaños',
    shortPitch: 'Muñeca Barbie original con accesorios temáticos; un acierto clásico que siempre emociona al abrir el papel.',
    watchOut: 'Confirma que sea marca Mattel original y revisa qué accesorios vienen dentro de la caja.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad'],
    audiences: ['ninos-3-5', 'ninos-6-8'],
    minPrice: 9990,
    maxPrice: 59990,
    exclude: ['pijama', 'polera', 'zapatilla', 'mochila', 'estuche'],
  },
  {
    keyword: 'patines ajustables ninos',
    searchQuery: 'patines en linea ajustables ninos luces',
    videoQuery: 'patines ajustables ninos ruedas led review',
    trendBadge: 'Aire libre top',
    trendScore: 87,
    soldLabel: 'Crece con el pie',
    shortPitch: 'Patines extensibles en 4 tallas que acompañan varios años de crecimiento, muchos con ruedas con luz LED.',
    watchOut: 'Revisa el rango de tallas (S, M, L) y si incluye casco y protecciones de muñeca y rodilla.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-nino'],
    audiences: ['ninos-6-8', 'ninos-9-12'],
    minPrice: 24990,
    maxPrice: 89990,
    exclude: ['funda', 'rueda sola', 'repuesto'],
  },
  {
    keyword: 'juego de mesa catan',
    searchQuery: 'juego de mesa catan devir espanol',
    mustInclude: ['catan'],
    videoQuery: 'catan juego de mesa como jugar unboxing espanol',
    trendBadge: 'Top estrategia',
    trendScore: 93,
    soldLabel: 'El rey de los juegos modernos',
    shortPitch: 'El juego de mesa de estrategia más popular en Chile: ideal para tardes familiares, preadolescentes y grupos de amigos.',
    watchOut: 'Asegúrate de comprar el juego base Devir en español y no una expansión que requiere el base.',
    occasions: ['navidad', 'cumpleanos', 'aniversario-pareja'],
    audiences: ['ninos-9-12', 'adolescentes', 'hombres', 'mujeres', 'pareja'],
    minPrice: 24990,
    maxPrice: 59990,
    exclude: ['expansion', 'ampliacion', 'funda'],
  },
  {
    keyword: 'juego de mesa dixit',
    searchQuery: 'juego de mesa dixit espanol',
    mustInclude: ['dixit'],
    videoQuery: 'juego de mesa dixit unboxing como se juega',
    trendBadge: 'Familiar premiado',
    trendScore: 88,
    soldLabel: 'Arte y creatividad',
    shortPitch: 'Cartas ilustradas preciosas donde hay que adivinar historias y pistas; une a niños, jóvenes y abuelos en la misma mesa.',
    watchOut: 'Verifica que sea el juego base (con tablero y conejitos de madera) y no solo un mazo de expansión.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-nino', 'amigo-secreto'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes', 'abuelos', 'mujeres'],
    minPrice: 19990,
    maxPrice: 49990,
    exclude: ['expansion', 'memories', 'harmonies', 'mirrors'],
  },
  {
    keyword: 'juego de mesa exploding kittens',
    searchQuery: 'exploding kittens juego de cartas espanol',
    mustInclude: ['exploding'],
    videoQuery: 'exploding kittens como se juega unboxing espanol',
    trendBadge: 'Risas aseguradas',
    trendScore: 87,
    soldLabel: 'Éxito juvenil',
    shortPitch: 'Juego rápido de cartas con humor absurdo y gatitos explosivos; partidas de 15 minutos que enganchan al instante.',
    watchOut: 'Confirma que la caja indique idioma español.',
    occasions: ['cumpleanos', 'amigo-secreto', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-9-12', 'adolescentes', 'oficina-amigo-secreto', 'pareja'],
    minPrice: 12990,
    maxPrice: 34990,
  },
  {
    keyword: 'microscopio infantil ciencia',
    searchQuery: 'microscopio infantil educativo ciencia ninos',
    videoQuery: 'microscopio infantil para ninos unboxing prueba review',
    trendBadge: 'Educativo STEM',
    trendScore: 85,
    soldLabel: 'Curiosidad real',
    shortPitch: 'Kit científico con luz LED y portaobjetos para observar hojas, insectos y telas; regala curiosidad en vez de pantallas.',
    watchOut: 'Revisa si trae pilas AA y muestras preparadas listas para mirar al abrir la caja.',
    occasions: ['cumpleanos', 'dia-del-nino', 'navidad'],
    audiences: ['ninos-6-8', 'ninos-9-12'],
    minPrice: 11990,
    maxPrice: 49990,
  },
  {
    keyword: 'teclado piano musical ninos',
    searchQuery: 'teclado piano musical electronico ninos',
    videoQuery: 'teclado piano electronico principiantes ninos unboxing review',
    trendBadge: 'Talento musical',
    trendScore: 86,
    soldLabel: 'Iniciación musical',
    shortPitch: 'Teclado electrónico con ritmos y demos integrados para aprender canciones desde el primer día.',
    watchOut: 'Los modelos de 54 o 61 teclas sirven mucho más tiempo que los mini de 37 teclas; confirma si incluye atril y cable.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-nino'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 19990,
    maxPrice: 99990,
    exclude: ['funda', 'pedestal solo', 'atril solo'],
  },
  {
    keyword: 'ajedrez magnetico madera',
    searchQuery: 'ajedrez magnetico plegable madera',
    videoQuery: 'ajedrez magnetico madera plegable unboxing review',
    trendBadge: 'Clásico eterno',
    trendScore: 85,
    soldLabel: 'Para todas las edades',
    shortPitch: 'Tablero plegable con piezas imantadas que se guardan dentro; ideal para aprender en familia o llevar de vacaciones.',
    watchOut: 'Revisa las dimensiones abierto (ideal 29x29 cm o 34x34 cm para que las piezas sean cómodas).',
    occasions: ['cumpleanos', 'navidad', 'dia-del-padre', 'dia-del-nino'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'papa', 'abuelos'],
    minPrice: 9990,
    maxPrice: 45000,
  },
  {
    keyword: 'mini dron ninos control remoto',
    searchQuery: 'mini drone ninos principiantes proteccion helices',
    videoQuery: 'mini drone para ninos principiantes unboxing prueba',
    trendBadge: 'Sorpresa niños',
    trendScore: 87,
    soldLabel: 'Súper entretenido',
    shortPitch: 'Mini dron liviano con protectores de hélice y despegue en un botón, pensado para aprender a volar sin romperlo.',
    watchOut: 'La batería suele durar 7-10 min; si puedes, elige un pack con 2 o 3 baterías incluidas.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-nino'],
    audiences: ['ninos-6-8', 'ninos-9-12', 'adolescentes'],
    minPrice: 16990,
    maxPrice: 69990,
    exclude: ['helice repuesto', 'bateria sola', 'estuche'],
  },

  // === ADOLESCENTES Y GAMERS ===
  {
    keyword: 'teclado mecanico gamer rgb',
    searchQuery: 'teclado mecanico gamer rgb 60 porciento',
    videoQuery: 'teclado mecanico gamer economico rgb unboxing review espanol',
    trendBadge: 'Top setup gamer',
    trendScore: 92,
    soldLabel: 'Favorito adolescentes',
    shortPitch: 'Teclado compacto con switches mecánicos e iluminación RGB; mejora al instante cualquier escritorio de estudio o gaming.',
    watchOut: 'Revisa el tipo de switch (Red es silencioso, Blue hace clic fuerte) y si trae distribución en español con letra Ñ.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-nino'],
    audiences: ['ninos-9-12', 'adolescentes', 'hombres'],
    minPrice: 19990,
    maxPrice: 79990,
    exclude: ['keycaps', 'funda', 'reposamunecas'],
  },
  {
    keyword: 'mouse gamer inalambrico',
    searchQuery: 'mouse gamer inalambrico logitech razer',
    videoQuery: 'logitech g305 mouse gamer inalambrico review espanol',
    trendBadge: 'Best-seller gamer',
    trendScore: 91,
    soldLabel: 'Alta precisión sin cables',
    shortPitch: 'Mouse liviano con sensor preciso y meses de autonomía; regalo seguro para adolescentes, gamers y estudiantes.',
    watchOut: 'Confirma si funciona con pila AA (dura meses) o carga USB-C.',
    occasions: ['navidad', 'cumpleanos', 'amigo-secreto'],
    audiences: ['adolescentes', 'hombres', 'ninos-9-12', 'oficina-amigo-secreto'],
    minPrice: 14990,
    maxPrice: 69990,
    exclude: ['mousepad', 'skates', 'grip', 'funda'],
  },
  {
    keyword: 'audifonos bluetooth over ear jbl',
    searchQuery: 'audifonos bluetooth jbl tune',
    mustInclude: ['jbl'],
    videoQuery: 'jbl tune 520bt audifonos bluetooth unboxing review espanol',
    trendBadge: 'Top audio Chile',
    trendScore: 94,
    soldLabel: 'Más de 40h de batería',
    shortPitch: 'Audífonos cómodos con graves potentes y batería que aguanta toda la semana de colegio, universidad o teletrabajo.',
    watchOut: 'El 520BT apoya sobre la oreja (on-ear) y el 720BT la cubre completa (over-ear, más aislante).',
    occasions: ['navidad', 'cumpleanos', 'dia-del-nino', 'dia-del-padre'],
    audiences: ['adolescentes', 'mujeres', 'hombres', 'ninos-9-12'],
    minPrice: 24990,
    maxPrice: 89990,
    exclude: ['almohadilla', 'funda', 'estuche', 'cable'],
  },
  {
    keyword: 'smartwatch xiaomi redmi watch',
    searchQuery: 'smartwatch xiaomi redmi watch',
    mustInclude: ['xiaomi'],
    videoQuery: 'xiaomi redmi watch 5 active unboxing review espanol',
    trendBadge: 'Top smartwatch',
    trendScore: 93,
    soldLabel: 'Calidad-precio líder',
    shortPitch: 'Pantalla brillante, notificaciones de WhatsApp, seguimiento deportivo y batería de hasta 2 semanas por una fracción del precio.',
    watchOut: 'Verifica si el modelo incluye GPS integrado (versión Lite/Pro) o usa el GPS del celular.',
    occasions: ['navidad', 'cumpleanos', 'dia-del-padre', 'dia-de-la-madre'],
    audiences: ['adolescentes', 'hombres', 'mujeres', 'papa', 'mama'],
    minPrice: 24990,
    maxPrice: 119990,
    exclude: ['correa', 'mica', 'lamina', 'carcasa', 'cargador'],
  },
  {
    keyword: 'tira luces led rgb habitacion',
    searchQuery: 'tira luces led rgb wifi control remoto 5 metros',
    videoQuery: 'tira led rgb pieza habitacion instalacion review',
    trendBadge: 'Viral piezas',
    trendScore: 88,
    soldLabel: 'Transforma cualquier pieza',
    shortPitch: 'Cinta LED adhesiva con millones de colores, control desde app o control remoto y modo ritmo musical.',
    watchOut: 'Revisa los metros (5m o 10m) y que incluya fuente de poder enchufe Chile lista para usar.',
    occasions: ['cumpleanos', 'amigo-secreto', 'navidad', 'regalo-sorpresa'],
    audiences: ['adolescentes', 'ninos-9-12'],
    minPrice: 6990,
    maxPrice: 24990,
  },
  {
    keyword: 'funko pop coleccionable',
    searchQuery: 'funko pop figura original',
    mustInclude: ['funko'],
    videoQuery: 'funko pop coleccion unboxing review espanol',
    trendBadge: 'Regalo fans',
    trendScore: 87,
    soldLabel: 'Top coleccionables',
    shortPitch: 'Figura coleccionable oficial de anime, Marvel, Disney o música; imposible fallar cuando sabes qué serie ama.',
    watchOut: 'Verifica que sea Funko original con número de caja y buen embalaje si el destinatario la guarda cerrada.',
    occasions: ['cumpleanos', 'amigo-secreto', 'navidad', 'regalo-sorpresa'],
    audiences: ['ninos-9-12', 'adolescentes', 'hombres', 'mujeres', 'oficina-amigo-secreto'],
    minPrice: 9990,
    maxPrice: 29990,
    exclude: ['protector', 'llavero', 'polera'],
  },
  {
    keyword: 'mochila notebook antirrobo usb',
    searchQuery: 'mochila notebook impermeable puerto usb',
    videoQuery: 'mochila antirrobo notebook usb impermeable review',
    trendBadge: 'Práctica y moderna',
    trendScore: 86,
    soldLabel: 'Universidad y oficina',
    shortPitch: 'Mochila resistente al agua con compartimento acolchado para notebook y puerto USB externo para cargar el celular.',
    watchOut: 'Confirma el tamaño máximo de notebook compatible (15.6" o 17") y que el puerto USB requiere tu propia batería externa.',
    occasions: ['cumpleanos', 'navidad', 'dia-del-padre'],
    audiences: ['adolescentes', 'hombres', 'mujeres', 'papa'],
    minPrice: 14990,
    maxPrice: 54990,
  },

  // === MUJERES Y MAMÁ ===
  {
    keyword: 'difusor aromaterapia ultrasonico',
    searchQuery: 'difusor aromaterapia humidificador ultrasonico madera',
    videoQuery: 'difusor de aromas ultrasonico aceites esenciales review',
    trendBadge: 'Bienestar top',
    trendScore: 90,
    soldLabel: 'Favorito Día de la Madre',
    shortPitch: 'Perfuma y humidifica silenciosamente con luz cálida relajante; convierte el dormitorio o living en un mini spa.',
    watchOut: 'Revisa la capacidad (300 ml a 500 ml dura toda la noche) y agrega un frasco de aceite esencial de lavanda o eucalipto.',
    occasions: ['dia-de-la-madre', 'cumpleanos', 'navidad', 'amigo-secreto', 'aniversario-pareja'],
    audiences: ['mujeres', 'mama', 'abuelos', 'oficina-amigo-secreto', 'hogar-mascotas'],
    minPrice: 9990,
    maxPrice: 39990,
    exclude: ['aceite solo', 'esencia sola', 'filtro'],
  },
  {
    keyword: 'espejo maquillaje luz led',
    searchQuery: 'espejo maquillaje luz led touch recargable',
    videoQuery: 'espejo maquillaje con luz led touch unboxing review',
    trendBadge: 'Top belleza',
    trendScore: 89,
    soldLabel: 'Súper pedido por mujeres',
    shortPitch: 'Espejo de escritorio con luz LED regulable en 3 tonos para maquillarse o hacer rutina skincare con iluminación pareja.',
    watchOut: 'Prefiere modelos recargables por USB-C con espejo de aumento desmontable.',
    occasions: ['dia-de-la-madre', 'cumpleanos', 'navidad', 'amigo-secreto'],
    audiences: ['mujeres', 'mama', 'adolescentes'],
    minPrice: 9990,
    maxPrice: 39990,
  },
  {
    keyword: 'serum vitamina c skincare',
    searchQuery: 'serum vitamina c acido hialuronico la roche posay loreal',
    videoQuery: 'serum vitamina c acido hialuronico review dermatologa',
    trendBadge: 'Skincare top',
    trendScore: 91,
    soldLabel: 'Alta recompra Chile',
    shortPitch: 'Sérum facial iluminador e hidratante de marca reconocida; regalo de autocuidado que realmente se termina usando.',
    watchOut: 'Compra solo en tiendas oficiales o distribuidores verificados con buena reputación.',
    occasions: ['dia-de-la-madre', 'cumpleanos', 'navidad', 'aniversario-pareja'],
    audiences: ['mujeres', 'mama', 'pareja'],
    minPrice: 12990,
    maxPrice: 59990,
  },
  {
    keyword: 'joyero organizador viaje',
    searchQuery: 'joyero organizador viaje cuero sintetico espejo',
    videoQuery: 'joyero organizador de viaje portatil unboxing review',
    trendBadge: 'Elegante bajo $15k',
    trendScore: 86,
    soldLabel: 'Lindo y práctico',
    shortPitch: 'Estuche compacto aterciopelado con divisiones para anillos, aros y collares sin que se enreden en la cartera o maleta.',
    watchOut: 'Revisa las medidas en centímetros para confirmar si buscas versión de viaje (10x10 cm) o velador (20+ cm).',
    occasions: ['amigo-secreto', 'dia-de-la-madre', 'cumpleanos', 'navidad', 'aniversario-pareja'],
    audiences: ['mujeres', 'mama', 'adolescentes', 'oficina-amigo-secreto', 'pareja'],
    minPrice: 6990,
    maxPrice: 29990,
  },
  {
    keyword: 'plancha pelo gama babyliss',
    searchQuery: 'alisador plancha de pelo gama remington babyliss',
    videoQuery: 'alisador plancha de pelo remington gama review espanol',
    trendBadge: 'Top cuidado cabello',
    trendScore: 89,
    soldLabel: 'Best-seller belleza',
    shortPitch: 'Alisador con placas de cerámica/turmalina y control de temperatura que cuida el pelo y calienta en segundos.',
    watchOut: 'Confirma que sea 220V para Chile y con cable giratorio 360°.',
    occasions: ['dia-de-la-madre', 'navidad', 'cumpleanos'],
    audiences: ['mujeres', 'mama', 'adolescentes'],
    minPrice: 19990,
    maxPrice: 89990,
    exclude: ['funda', 'protector termico'],
  },
  {
    keyword: 'manta frazada sherpa suave',
    searchQuery: 'manta frazada sherpa polar chiporro sofa',
    videoQuery: 'manta frazada sherpa suave decoracion sillon',
    trendBadge: 'Regalo acogedor',
    trendScore: 87,
    soldLabel: 'Invierno y sillón',
    shortPitch: 'Manta ultrasuave tipo chiporro para tardes de película, lectura o velador; todos la usan y se ve increíble doblada.',
    watchOut: 'Verifica la medida (150x200 cm alcanza perfecto para taparse entero en el sofá).',
    occasions: ['dia-de-la-madre', 'navidad', 'cumpleanos', 'regalo-sorpresa'],
    audiences: ['mama', 'abuelos', 'mujeres', 'pareja', 'hogar-mascotas'],
    minPrice: 11990,
    maxPrice: 39990,
  },
  {
    keyword: 'tetera vidrio infusor te',
    searchQuery: 'tetera vidrio borosilicato infusor acero inoxidable',
    videoQuery: 'tetera de vidrio con infusor de te unboxing review',
    trendBadge: 'Para amantes del té',
    trendScore: 85,
    soldLabel: 'Clásico mamá y abuelos',
    shortPitch: 'Tetera transparente resistente al calor con filtro de acero para té en hojas e infusiones naturales.',
    watchOut: 'El vidrio borosilicato resiste agua hirviendo, pero revisa si es apta para fuego directo o solo infusión.',
    occasions: ['dia-de-la-madre', 'cumpleanos', 'amigo-secreto', 'navidad'],
    audiences: ['mama', 'abuelos', 'mujeres', 'hogar-mascotas', 'oficina-amigo-secreto'],
    minPrice: 9990,
    maxPrice: 34990,
  },

  // === HOMBRES Y PAPÁ ===
  {
    keyword: 'set parrillero asado acero',
    searchQuery: 'set parrillero asado acero inoxidable maletin',
    videoQuery: 'set utensilios parrillero asado acero inoxidable unboxing',
    trendBadge: 'Top Día del Padre',
    trendScore: 93,
    soldLabel: 'Favorito asados Chile',
    shortPitch: 'Maletín con pinza, espátula, tenedor y cuchillo de acero grueso; presentación impecable para fanáticos de la parrilla.',
    watchOut: 'Fíjate en el largo de los utensilios (sobre 38 cm protege mejor las manos del calor de las brasas).',
    occasions: ['dia-del-padre', 'cumpleanos', 'navidad'],
    audiences: ['papa', 'hombres', 'abuelos'],
    minPrice: 14990,
    maxPrice: 69990,
  },
  {
    keyword: 'termo stanley clasico',
    searchQuery: 'termo stanley clasico 1 litro',
    mustInclude: ['stanley'],
    videoQuery: 'termo stanley clasico 1 litro prueba agua caliente review',
    trendBadge: 'Regalo para años',
    trendScore: 95,
    soldLabel: 'Top ventas Chile',
    shortPitch: 'El termo icónico de acero inoxidable que mantiene el agua caliente hasta 24 horas para mate, café o carretera.',
    watchOut: 'Compra solo a vendedores con reputación verde o tienda oficial y confirma si trae tapón cebador.',
    occasions: ['dia-del-padre', 'navidad', 'cumpleanos', 'dia-de-la-madre'],
    audiences: ['papa', 'hombres', 'mujeres', 'mama', 'abuelos'],
    minPrice: 34990,
    maxPrice: 89990,
    exclude: ['tapon', 'repuesto', 'funda', 'bombilla'],
  },
  {
    keyword: 'recortadora barba philips oneblade',
    searchQuery: 'philips oneblade recortadora barba',
    mustInclude: ['oneblade'],
    videoQuery: 'philips oneblade 360 unboxing prueba barba review espanol',
    trendBadge: 'Top cuidado hombre',
    trendScore: 94,
    soldLabel: 'Miles de reseñas 4.9★',
    shortPitch: 'Recorta, perfila y afeita sin irritar la piel, en seco o bajo la ducha; el regalo más práctico para cualquier hombre.',
    watchOut: 'Revisa cuántos peines guía y cuchillas de repuesto trae la caja.',
    occasions: ['dia-del-padre', 'cumpleanos', 'navidad', 'aniversario-pareja'],
    audiences: ['hombres', 'papa', 'pareja', 'adolescentes'],
    minPrice: 24990,
    maxPrice: 79990,
    exclude: ['repuesto', 'cuchilla', 'cabezal', 'funda'],
  },
  {
    keyword: 'taladro inalambrico percutor',
    searchQuery: 'taladro inalambrico percutor bateria maletin',
    videoQuery: 'taladro inalambrico percutor casa cual comprar review',
    trendBadge: 'Top herramientas',
    trendScore: 91,
    soldLabel: 'Útil en toda casa',
    shortPitch: 'Taladro atornillador inalámbrico con maletín y brocas para arreglos de casa sin pelear con cables ni alargadores.',
    watchOut: 'Confirma que incluya batería y cargador (algunos se venden "solo herramienta") y que sea 12V o 20V.',
    occasions: ['dia-del-padre', 'navidad', 'cumpleanos'],
    audiences: ['papa', 'hombres', 'hogar-mascotas'],
    minPrice: 29990,
    maxPrice: 149990,
    exclude: ['bateria sola', 'cargador solo', 'set brocas'],
  },
  {
    keyword: 'pistola masajeadora muscular',
    searchQuery: 'pistola masajeadora muscular percusion cabezales',
    videoQuery: 'pistola de masaje muscular percusion unboxing review espanol',
    trendBadge: 'Alivio inmediato',
    trendScore: 90,
    soldLabel: 'Deporte y oficina',
    shortPitch: 'Alivia contracturas de espalda, cuello y piernas después de entrenar o trabajar frente al computador; viene con varios cabezales.',
    watchOut: 'Confirma carga USB-C y que incluya al menos 4 cabezales intercambiables.',
    occasions: ['dia-del-padre', 'dia-de-la-madre', 'navidad', 'cumpleanos', 'aniversario-pareja'],
    audiences: ['hombres', 'papa', 'mujeres', 'mama', 'pareja'],
    minPrice: 14990,
    maxPrice: 69990,
  },
  {
    keyword: 'cafetera italiana moka bialetti',
    searchQuery: 'cafetera italiana moka bialetti',
    mustInclude: ['moka'],
    videoQuery: 'cafetera italiana moka bialetti como usar review',
    trendBadge: 'Ícono del café',
    trendScore: 89,
    soldLabel: 'Regalo con estilo',
    shortPitch: 'La clásica cafetera italiana para preparar espresso aromático en la cocina cada mañana; dura décadas.',
    watchOut: 'El tamaño de 3 tazas equivale a 1 tazón grande; para 2 personas elige 6 tazas. Confirma si sirve para inducción.',
    occasions: ['dia-del-padre', 'dia-de-la-madre', 'cumpleanos', 'navidad'],
    audiences: ['papa', 'hombres', 'mama', 'mujeres', 'abuelos', 'hogar-mascotas'],
    minPrice: 12990,
    maxPrice: 64990,
    exclude: ['goma', 'repuesto', 'empaquetadura'],
  },
  {
    keyword: 'billetera cuero rfid hombre',
    searchQuery: 'billetera cuero hombre bloqueo rfid minimalista',
    videoQuery: 'billetera minimalista cuero rfid hombre unboxing review',
    trendBadge: 'Clásico elegante',
    trendScore: 86,
    soldLabel: 'Viene en caja regalo',
    shortPitch: 'Billetera delgada de cuero con protección RFID contra clonación de tarjetas; cómoda para el bolsillo delantero.',
    watchOut: 'Revisa si trae monedero con cierre o es formato tarjetero delgado según lo que prefiera.',
    occasions: ['dia-del-padre', 'cumpleanos', 'navidad', 'amigo-secreto', 'aniversario-pareja'],
    audiences: ['hombres', 'papa', 'pareja', 'abuelos'],
    minPrice: 11990,
    maxPrice: 44990,
  },
  {
    keyword: 'set mate termico acero bombilla',
    searchQuery: 'mate acero inoxidable termico con bombilla',
    videoQuery: 'mate acero inoxidable termico bombilla unboxing review',
    trendBadge: 'Favorito Chile',
    trendScore: 88,
    soldLabel: 'No necesita curado',
    shortPitch: 'Mate de acero doble pared que no quema la mano, no junta hongos y viene listo con bombilla de acero inoxidable.',
    watchOut: 'Confirma si incluye bombilla plana con resorte desmontable para facilitar la limpieza.',
    occasions: ['dia-del-padre', 'amigo-secreto', 'cumpleanos', 'navidad'],
    audiences: ['papa', 'hombres', 'abuelos', 'oficina-amigo-secreto', 'mujeres'],
    minPrice: 8990,
    maxPrice: 34990,
  },

  // === ABUELOS ===
  {
    keyword: 'cojin masajeador cervical shiatsu',
    searchQuery: 'masajeador cervical cuello espalda shiatsu calor',
    videoQuery: 'masajeador cervical shiatsu con calor unboxing review',
    trendBadge: 'Top bienestar',
    trendScore: 90,
    soldLabel: 'Amado por abuelos y papás',
    shortPitch: 'Rodillos giratorios con calor infrarrojo suave para relajar cuello, hombros y zona lumbar sentado en el sillón.',
    watchOut: 'Confirma que traiga enchufe 220V para casa (muchos incluyen además adaptador 12V para auto).',
    occasions: ['dia-de-la-madre', 'dia-del-padre', 'navidad', 'cumpleanos'],
    audiences: ['abuelos', 'mama', 'papa'],
    minPrice: 16990,
    maxPrice: 54990,
  },
  {
    keyword: 'rompecabezas 1000 piezas',
    searchQuery: 'puzzle rompecabezas 1000 piezas ravensburger clementoni',
    videoQuery: 'puzzle rompecabezas 1000 piezas ravensburger unboxing',
    trendBadge: 'Pasatiempo top',
    trendScore: 85,
    soldLabel: 'Entrena la mente',
    shortPitch: 'Puzzle de encaje preciso con paisajes o arte detallado; regala semanas de entretenimiento tranquilo sin pantallas.',
    watchOut: 'Para adultos mayores, elige paisajes luminosos con zonas de color claras (evita cielos negros uniformes).',
    occasions: ['navidad', 'cumpleanos', 'dia-de-la-madre', 'dia-del-padre'],
    audiences: ['abuelos', 'mama', 'papa', 'pareja'],
    minPrice: 9990,
    maxPrice: 34990,
  },
  {
    keyword: 'lampara velador touch calida',
    searchQuery: 'lampara velador touch led recargable luz calida',
    videoQuery: 'lampara velador touch luz calida recargable review',
    trendBadge: 'Cómoda y bonita',
    trendScore: 86,
    soldLabel: 'Se prende con un toque',
    shortPitch: 'Se enciende y regula la intensidad con solo tocarla suavemente; ideal para el velador sin buscar interruptores a oscuras.',
    watchOut: 'Revisa que tenga luz cálida (3000K) regulable y carga USB para usarla incluso si se corta la luz.',
    occasions: ['navidad', 'cumpleanos', 'dia-de-la-madre', 'amigo-secreto'],
    audiences: ['abuelos', 'mama', 'mujeres', 'hogar-mascotas', 'oficina-amigo-secreto'],
    minPrice: 9990,
    maxPrice: 34990,
  },
  {
    keyword: 'marco de fotos digital wifi',
    searchQuery: 'marco de fotos digital pantalla wifi',
    videoQuery: 'marco de fotos digital wifi frameo unboxing review espanol',
    trendBadge: 'Regalo emocionante',
    trendScore: 91,
    soldLabel: 'Top abuelos a distancia',
    shortPitch: 'Toda la familia puede enviar fotos de los nietos desde el celular directo al marco en el living de los abuelos.',
    watchOut: 'Los modelos compatibles con la app Frameo son los más fáciles de configurar para toda la familia.',
    occasions: ['navidad', 'dia-de-la-madre', 'dia-del-padre', 'cumpleanos'],
    audiences: ['abuelos', 'mama', 'papa'],
    minPrice: 44990,
    maxPrice: 149990,
  },

  // === PAREJA / ANIVERSARIO ===
  {
    keyword: 'proyector portatil mini cine casa',
    searchQuery: 'proyector portatil mini hd wifi hy300',
    videoQuery: 'proyector portatil mini magcubic hy300 unboxing review espanol',
    trendBadge: 'Viral cine en casa',
    trendScore: 94,
    soldLabel: 'Hit pareja y pieza',
    shortPitch: 'Convierte cualquier pared o techo en cine de 100 pulgadas para ver películas o partidos desde la cama.',
    watchOut: 'Se ve espectacular con la pieza a oscuras; revisa que traiga Android/WiFi integrado o puerto HDMI.',
    occasions: ['aniversario-pareja', 'navidad', 'cumpleanos', 'regalo-sorpresa'],
    audiences: ['pareja', 'adolescentes', 'hombres', 'mujeres'],
    minPrice: 39990,
    maxPrice: 149990,
    exclude: ['telon', 'tripode solo', 'funda', 'control remoto'],
  },
  {
    keyword: 'set tabla quesos bambu cuchillos',
    searchQuery: 'tabla de quesos bambu set cuchillos picoteo',
    videoQuery: 'tabla de quesos bambu con cuchillos unboxing review',
    trendBadge: 'Top picoteo',
    trendScore: 87,
    soldLabel: 'Aniversario y casa nueva',
    shortPitch: 'Tabla de bambú con cajón oculto de cuchillos para quesos y picoteos; se luce en cualquier junta o cena en pareja.',
    watchOut: 'Lávala siempre a mano (no en lavavajillas) para que el bambú dure impecable años.',
    occasions: ['aniversario-pareja', 'cumpleanos', 'navidad', 'dia-de-la-madre'],
    audiences: ['pareja', 'hogar-mascotas', 'mama', 'mujeres'],
    minPrice: 14990,
    maxPrice: 49990,
  },
  {
    keyword: 'set cocteleria barman acero',
    searchQuery: 'set cocteleria coctelera acero inoxidable barman',
    videoQuery: 'kit cocteleria barman acero inoxidable unboxing review',
    trendBadge: 'Noches en casa',
    trendScore: 86,
    soldLabel: 'Original para pareja',
    shortPitch: 'Coctelera, dosificador, colador y cuchara mezcladora de acero con base organizadora para preparar pisco sour y cócteles.',
    watchOut: 'Confirma capacidad de la coctelera (750 ml rinde 2-3 tragos a la vez).',
    occasions: ['aniversario-pareja', 'cumpleanos', 'navidad', 'dia-del-padre'],
    audiences: ['pareja', 'hombres', 'mujeres', 'papa', 'hogar-mascotas'],
    minPrice: 14990,
    maxPrice: 49990,
  },
  {
    keyword: 'juego de cartas pareja preguntas',
    searchQuery: 'juego de cartas para parejas preguntas',
    videoQuery: 'juego de cartas para parejas unboxing review',
    trendBadge: 'Romántico bajo $15k',
    trendScore: 85,
    soldLabel: 'Citas distintas en casa',
    shortPitch: 'Baraja con preguntas y dinámicas para reír, conversar profundo y salir de la rutina en una cita en casa.',
    watchOut: 'Revisa el tono del mazo (conversación, romántico o picante) para que calce con la pareja.',
    occasions: ['aniversario-pareja', 'regalo-sorpresa', 'cumpleanos'],
    audiences: ['pareja'],
    minPrice: 7990,
    maxPrice: 24990,
  },

  // === HOGAR Y MASCOTAS ===
  {
    keyword: 'freidora de aire air fryer',
    searchQuery: 'freidora de aire air fryer digital 5 litros',
    videoQuery: 'freidora de aire air fryer cual comprar review espanol',
    trendBadge: 'Top cocina Chile',
    trendScore: 95,
    soldLabel: 'El electrodoméstico #1',
    shortPitch: 'Cocina crocante casi sin aceite y en la mitad del tiempo del horno; un regalo que cambia la rutina diaria en casa.',
    watchOut: 'Para 1-2 personas sirve 4L; para familia de 3+ elige 5.5L o más para no cocinar por tandas.',
    occasions: ['navidad', 'dia-de-la-madre', 'cumpleanos', 'dia-del-padre'],
    audiences: ['hogar-mascotas', 'mama', 'papa', 'pareja', 'mujeres'],
    minPrice: 39990,
    maxPrice: 149990,
    exclude: ['papel', 'molde', 'silicona', 'rejilla', 'accesorio'],
  },
  {
    keyword: 'camara seguridad wifi interior mascotas',
    searchQuery: 'camara seguridad wifi 360 interior tapo xiaomi',
    videoQuery: 'tp link tapo c200 camara seguridad wifi mascotas review espanol',
    trendBadge: 'Top hogar tech',
    trendScore: 90,
    soldLabel: 'Mira a tus mascotas',
    shortPitch: 'Cámara 360° con visión nocturna y audio bidireccional para ver tu casa o hablarle a tu perro/gato desde el celular.',
    watchOut: 'Para grabar historial local necesitas agregar una tarjeta microSD (o usar nube opcional).',
    occasions: ['navidad', 'cumpleanos', 'dia-del-padre'],
    audiences: ['hogar-mascotas', 'hombres', 'mujeres', 'papa'],
    minPrice: 19990,
    maxPrice: 59990,
    exclude: ['soporte', 'memoria', 'microsd'],
  },
  {
    keyword: 'cama peluche calmante perro gato',
    searchQuery: 'cama donut peluche perro gato suave lavable',
    videoQuery: 'cama antiestres donut peluche perro gato review',
    trendBadge: 'Top mascotas',
    trendScore: 86,
    soldLabel: 'Súper suave y lavable',
    shortPitch: 'Cama mullida con borde elevado que abraza a perros y gatos para descansar calientitos todo el invierno.',
    watchOut: 'Mide a tu mascota acostada antes de elegir diámetro (50-60 cm gatos/razas chicas; 80+ cm medianos).',
    occasions: ['navidad', 'cumpleanos', 'regalo-sorpresa'],
    audiences: ['hogar-mascotas'],
    minPrice: 9990,
    maxPrice: 39990,
  },
  {
    keyword: 'rascador torre gatos',
    searchQuery: 'rascador torre arbol gatos con cama',
    videoQuery: 'rascador torre arbol para gatos armado review',
    trendBadge: 'Salva sillones',
    trendScore: 85,
    soldLabel: 'Favorito dueños de gatos',
    shortPitch: 'Torre con postes de sisal y mirador elevado para que los gatos afilen uñas, trepen y duerman felices.',
    watchOut: 'Revisa la altura total y el peso de la base si tienes un gato adulto grande para asegurar estabilidad.',
    occasions: ['navidad', 'cumpleanos', 'regalo-sorpresa'],
    audiences: ['hogar-mascotas'],
    minPrice: 19990,
    maxPrice: 89990,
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

const NON_GIFT_TREND_PATTERNS = [
  /\b(neum[aá]tic[oa]s?|llantas?|bater[ií]a\s*auto|aceite\s*motor|filtro\s*aceite|repuestos?|frenos?|amortiguador(?:es)?|parabrisas)\b/i,
  /\b(cemento|ladrillos?|plancha\s*zinc|yeso|pintura\s*l[aá]tex|silicona\s*selladora|tuber[ií]as?|ca[ñn]er[ií]as?|pvc)\b/i,
  /\b(arriendo|departamento|parcela|casa\s*en\s*venta|auto\s*usado|camioneta|moto\s*usada)\b/i,
  /\b(pa[ñn]ales\s*adulto|medicamentos?|remedios?|insulina|sonda|silla\s*de\s*ruedas)\b/i,
  /\b(gas\s*licuado|le[ñn]a|pellet|carb[oó]n\s*20\s*kg|alimento\s*perro\s*20|arena\s*sanitaria\s*20)\b/i,
  /\b(t[oó]ner|cartucho\s*tinta|resma\s*papel|boleta|factura|pos\s*transbank)\b/i,
  /\b(hidrogel|gel\s*blaster|airsoft|balines|m416|ak[\s-]?47|glock)\b/i,
];

export function isGiftableTrendKeyword(keyword: string): boolean {
  const clean = keyword.trim();
  if (clean.length < 3 || clean.length > 65) return false;
  if (/^\d+$/.test(clean)) return false;
  return !isHouseholdStaple(clean) && !NON_GIFT_TREND_PATTERNS.some((re) => re.test(clean));
}

function titleFingerprint(product: FalabellaProduct): string {
  return `${product.brand || ''} ${product.title}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .slice(0, 5)
    .join('-');
}

export async function searchChileProductDataList(
  query: string,
  target: TrendScrapeTarget = { keyword: query },
  maxVariants = 1
): Promise<FalabellaProduct[]> {
  const limit = Math.max(1, Math.min(4, maxVariants));
  const url = `https://www.falabella.com/falabella-cl/search?Ntt=${encodeURIComponent(query)}`;
  const res = await fetchWithTimeout(url, 12000);
  if (!res.ok) return [];
  const html = await res.text();
  const candidates = parseFalabellaSearchHtml(html);
  if (candidates.length === 0) return [];

  const ranked = candidates
    .map((p) => ({ p, score: scoreFalabellaCandidate(p, target) }))
    .filter((entry) => entry.score > 10)
    .sort((a, b) => b.score - a.score);

  if (ranked.length === 0) {
    return target.mustInclude?.length ? [] : candidates.slice(0, 1);
  }

  const picked: FalabellaProduct[] = [];
  const seenFingerprints = new Set<string>();
  const seenIds = new Set<string>();

  for (const { p } of ranked) {
    if (seenIds.has(p.id)) continue;
    const fp = titleFingerprint(p);
    if (seenFingerprints.has(fp)) continue;
    // Skip near-duplicate titles (e.g. same model/SKU number or >60% shared tokens with an already-picked item)
    const pTokens = new Set(normalizeTokens(p.title));
    const isNearDuplicate = picked.some((prev) => {
      const prevTokens = normalizeTokens(prev.title);
      if (prevTokens.length === 0) return false;
      let shared = 0;
      for (const tok of prevTokens) {
        if (pTokens.has(tok)) shared++;
      }
      return shared / Math.min(prevTokens.length, pTokens.size || 1) >= 0.6;
    });
    if (isNearDuplicate) continue;
    seenIds.add(p.id);
    seenFingerprints.add(fp);
    picked.push(p);
    if (picked.length >= limit) break;
  }

  return picked;
}

export async function searchChileProductData(
  query: string,
  target: TrendScrapeTarget = { keyword: query }
): Promise<FalabellaProduct | null> {
  const list = await searchChileProductDataList(query, target, 1);
  return list[0] ?? null;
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

export function stableTrendItemId(keyword: string, variantIndex = 0): string {
  const clean = keyword
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
  // Versioned FNV-1a over the entire query and variant. Legacy truncated IDs cannot prove a match.
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(`${clean}\0${variantIndex}`)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
  }
  return 'TREND2-' + hash.toString(16).toUpperCase().padStart(16, '0');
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

// Legacy IDs and listing slugs both lose information. Only the run log
// preserves punctuation, and only variant zero used the query as its URL.
export function recoverTrendId(
  id: string, publicUrl: string, notes?: string | null, creationNotes?: string | null,
  row?: { trendBadge?: string | null; trendScore?: number },
): string | null {
  if (/^TREND2-[A-F0-9]{16}$/.test(id)) return id;
  // At 180 characters the log may end mid-query. A complete update takes
  // precedence even if it contradicts the original search.
  const complete = /^Tendencias en vivo \((.{1,179})\)$/;
  const batch = notes?.match(complete)?.[1] ?? creationNotes?.match(complete)?.[1];
  if (!batch) return null;
  let listing: URL;
  try {
    listing = new URL(publicUrl);
  } catch {
    return null;
  }
  if (listing.origin !== 'https://listado.mercadolibre.cl') return null;
  const current = listing.origin + listing.pathname.replace(/\/$/, '');
  // Legacy free searches started at 92 and subtracted three per result.
  // Dynamic trends have unrelated scores. A retail title can match another
  // query's URL, so neither the URL nor the V2/V3 suffix breaks a tie.
  const position = row?.trendBadge === 'Tendencia Chile' ? [92, 89, 86].indexOf(row.trendScore ?? 0) : -1;
  const matches = new Set<string>();
  for (const query of batch.split(', ')) {
    const compact = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '').toUpperCase() || 'ITEM';
    if (position <= 0 && id === 'TREND' + compact.slice(0, 22) && buildMlListadoUrl(query) === current) {
      matches.add(stableTrendItemId(query));
    }
    // V2/V3 used the retail title as the listing slug.
    for (const variant of [1, 2]) {
      if (position >= 0 && position !== variant) continue;
      if (id === 'TREND' + compact.slice(0, 19) + 'V' + (variant + 1)) {
        matches.add(stableTrendItemId(query, variant));
      }
    }
  }
  return matches.size === 1 ? [...matches][0] : null;
}

function buildItemFromRetailCandidate(
  target: TrendScrapeTarget,
  retail: FalabellaProduct | null,
  video: Awaited<ReturnType<typeof searchYouTubeProductVideo>>,
  variantIndex: number
): ScrapedDealItem | null {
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

  const variantSearchQuery = variantIndex > 0 && retail?.title ? retail.title.slice(0, 60) : target.keyword;

  return {
    mlItemId: stableTrendItemId(target.keyword, variantIndex),
    title: title.slice(0, 180),
    publicMlUrl: variantIndex === 0 && target.mlSearchUrl ? target.mlSearchUrl : buildMlListadoUrl(variantSearchQuery),
    imageUrl: galleryImages[0],
    galleryImages,
    videoUrl: video?.videoUrl,
    videoThumbUrl: video?.videoThumbUrl,
    videoTitle: video?.videoTitle,
    videoDuration: video?.videoDuration,
    videoType: video?.videoType,
    trendBadge: target.trendBadge || 'Tendencia Chile',
    trendScore: Math.max(50, (target.trendScore ?? 80) - variantIndex * 3),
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

export async function scrapeKeywordToProducts(
  target: TrendScrapeTarget,
  maxVariants = 1
): Promise<ScrapedDealItem[]> {
  const query = target.searchQuery || target.keyword;
  const videoQuery = target.videoQuery || target.keyword;

  const [retailRes, videoRes] = await Promise.allSettled([
    searchChileProductDataList(query, target, maxVariants),
    searchYouTubeProductVideo(videoQuery, target.keyword),
  ]);

  const retails = retailRes.status === 'fulfilled' ? retailRes.value : [];
  const video = videoRes.status === 'fulfilled' ? videoRes.value : null;

  if (retails.length === 0) {
    const fallbackItem = buildItemFromRetailCandidate(target, null, video, 0);
    return fallbackItem ? [fallbackItem] : [];
  }

  const items: ScrapedDealItem[] = [];
  retails.forEach((retail, idx) => {
    const built = buildItemFromRetailCandidate(target, retail, video, idx);
    if (built) items.push(built);
  });
  return items;
}

export async function scrapeKeywordToProduct(target: TrendScrapeTarget): Promise<ScrapedDealItem | null> {
  const list = await scrapeKeywordToProducts(target, 1);
  return list[0] ?? null;
}

export interface MergeTrendsOptions {
  existingMlItemIds?: Set<string>;
  includeDynamicTrends?: boolean;
}

/**
 * Merges live `tendencias.mercadolibre.cl` growth/revenue signals into curated gift seeds,
 * optionally adds giftable live trends beyond the curated list, and filters already-scraped items.
 */
export function mergeLiveTrendsWithSeeds(
  liveTrends: MlTrendEntry[],
  limit = 60,
  options: MergeTrendsOptions = {}
): TrendScrapeTarget[] {
  const { existingMlItemIds, includeDynamicTrends = true } = options;
  const trendByNorm = new Map<string, MlTrendEntry>();
  const matchedTrendSlugs = new Set<string>();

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
    matchedTrendSlugs.add(match.slug);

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

  if (includeDynamicTrends) {
    for (const tr of liveTrends) {
      if (matchedTrendSlugs.has(tr.slug)) continue;
      if (!isGiftableTrendKeyword(tr.keyword)) continue;
      const badge =
        tr.bucket === 'growth' && tr.score >= 25
          ? `Tendencia ML +${Math.round(tr.score)}%`
          : tr.bucket === 'revenue'
            ? `Top #${tr.rank} ventas ML`
            : 'Tendencia ML Chile';
      enriched.push({
        keyword: tr.keyword,
        mlSearchUrl: tr.mlSearchUrl,
        mlTrendImages: tr.images,
        trendBadge: badge,
        trendScore: tr.bucket === 'growth' ? Math.min(98, 86 + Math.round(tr.score / 25)) : tr.bucket === 'revenue' ? 91 : 82,
        soldLabel: tr.bucket === 'revenue' ? `#${tr.rank} en ventas ML Chile` : 'En tendencia ML Chile',
        minPrice: 4990,
        maxPrice: 750000,
      });
    }
  }

  const filtered = existingMlItemIds
    ? enriched.filter((t) => !existingMlItemIds.has(stableTrendItemId(t.keyword, 0)))
    : enriched;

  return filtered
    .sort((a, b) => (b.trendScore ?? 0) - (a.trendScore ?? 0))
    .slice(0, limit);
}
