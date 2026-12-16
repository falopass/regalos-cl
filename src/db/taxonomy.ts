export interface TaxonomyItem {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  accent: string;
  group?: 'ninos' | 'adultos' | 'especial';
}

export interface BudgetTier {
  slug: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  minClp: number;
  maxClp: number | null;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export const BUDGET_TIERS: BudgetTier[] = [
  {
    slug: 'hasta-10000',
    label: 'Hasta $10.000',
    shortLabel: '$10.000',
    subtitle: 'Amigo secreto y detalles',
    minClp: 0,
    maxClp: 10000,
    bgClass: 'bg-rose-500',
    borderClass: 'border-rose-600',
    textClass: 'text-white',
  },
  {
    slug: 'hasta-20000',
    label: 'Hasta $20.000',
    shortLabel: '$20.000',
    subtitle: 'Cumpleaños sin fallar',
    minClp: 0,
    maxClp: 20000,
    bgClass: 'bg-sky-500',
    borderClass: 'border-sky-600',
    textClass: 'text-white',
  },
  {
    slug: 'hasta-35000',
    label: 'Hasta $35.000',
    shortLabel: '$35.000',
    subtitle: 'Regalos bacanes',
    minClp: 0,
    maxClp: 35000,
    bgClass: 'bg-violet-500',
    borderClass: 'border-violet-600',
    textClass: 'text-white',
  },
  {
    slug: 'hasta-60000',
    label: 'Hasta $60.000',
    shortLabel: '$60.000',
    subtitle: 'Regalos especiales',
    minClp: 0,
    maxClp: 60000,
    bgClass: 'bg-amber-500',
    borderClass: 'border-amber-600',
    textClass: 'text-zinc-950',
  },
  {
    slug: 'mas-de-60000',
    label: 'Más de $60.000',
    shortLabel: '+$60.000',
    subtitle: 'Regalos estrella',
    minClp: 60001,
    maxClp: null,
    bgClass: 'bg-emerald-600',
    borderClass: 'border-emerald-700',
    textClass: 'text-white',
  },
];

export const OCCASIONS: TaxonomyItem[] = [
  {
    slug: 'navidad',
    name: 'Navidad',
    shortName: 'Navidad',
    description: 'Regalos navideños con buena reputación y envío rápido Full en Mercado Libre Chile.',
    seoTitle: 'Regalos de Navidad en Chile por presupuesto | Ideas en Mercado Libre',
    seoDescription: 'Encuentra regalos de Navidad para niños y adultos en Mercado Libre Chile ordenados por presupuesto en CLP y con envío rápido.',
    accent: 'bg-red-50 text-red-700 border-red-200',
  },
  {
    slug: 'cumpleanos',
    name: 'Cumpleaños',
    shortName: 'Cumpleaños',
    description: 'Ideas prácticas y probadas para cumpleaños de niños, amigos, pareja y familia.',
    seoTitle: 'Ideas de regalos de cumpleaños en Chile por edad y presupuesto',
    seoDescription: 'Selección curada de regalos de cumpleaños para niños y adultos en Chile con enlaces directos a Mercado Libre.',
    accent: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    slug: 'bautizo-baby-shower',
    name: 'Bautizo y Baby Shower',
    shortName: 'Bautizo / Baby',
    description: 'Regalos útiles, seguros y memorables para recién nacidos, bautizos y futuros papás.',
    seoTitle: 'Regalos para Bautizo y Baby Shower en Chile | Ideas útiles en CLP',
    seoDescription: 'Qué regalar en un bautizo o baby shower en Chile: opciones útiles para bebés y padres por rango de presupuesto.',
    accent: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    slug: 'amigo-secreto',
    name: 'Amigo Secreto',
    shortName: 'Amigo Secreto',
    description: 'Regalos universales y originales para oficina, curso o familia sin pasarte del tope.',
    seoTitle: 'Regalos de Amigo Secreto en Chile desde $5.000 hasta $20.000',
    seoDescription: 'Ideas que siempre gustan para el amigo secreto en Chile: oficina, universidad y familia con envío rápido.',
    accent: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    slug: 'regalo-sorpresa',
    name: 'Regalos Sorpresa',
    shortName: 'Sorpresa',
    description: 'Detalles inesperados, cajas sorpresa, juguetes virales y caprichos para alegrar el día.',
    seoTitle: 'Regalos sorpresa para niños y adultos en Chile',
    seoDescription: 'Detalles y regalos sorpresa originales en Mercado Libre Chile para sorprender en cualquier momento.',
    accent: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  },
  {
    slug: 'dia-del-nino',
    name: 'Día del Niño',
    shortName: 'Día del Niño',
    description: 'Juguetes didácticos, creativos, de construcción y aire libre ordenados por edad.',
    seoTitle: 'Regalos para el Día del Niño en Chile por edad y presupuesto',
    seoDescription: 'Guía de juguetes y regalos para el Día del Niño en Chile filtrados por edad y presupuesto en CLP.',
    accent: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    slug: 'dia-de-la-madre',
    name: 'Día de la Madre',
    shortName: 'Día de la Madre',
    description: 'Bienestar, café, belleza, hogar y detalles con sentido para regalar a mamá.',
    seoTitle: 'Regalos para el Día de la Madre en Chile | Ideas por presupuesto',
    seoDescription: 'Ideas curadas para el Día de la Madre en Mercado Libre Chile según tu presupuesto en CLP.',
    accent: 'bg-pink-50 text-pink-700 border-pink-200',
  },
  {
    slug: 'dia-del-padre',
    name: 'Día del Padre',
    shortName: 'Día del Padre',
    description: 'Asado, herramientas, tecnología práctica, café y accesorios que papá realmente usa.',
    seoTitle: 'Regalos para el Día del Padre en Chile | Ideas útiles en CLP',
    seoDescription: 'Qué regalar el Día del Padre en Chile: parrilla, herramientas, gadgets y estilo por rango de precio.',
    accent: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  {
    slug: 'aniversario-pareja',
    name: 'Aniversario y Pareja',
    shortName: 'Pareja',
    description: 'Detalles románticos, experiencias en casa y regalos especiales para celebrar de a dos.',
    seoTitle: 'Regalos de aniversario y pareja en Chile',
    seoDescription: 'Ideas de regalos para aniversario, pololos y pareja en Mercado Libre Chile.',
    accent: 'bg-rose-50 text-rose-700 border-rose-200',
  },
];

export const AUDIENCES: TaxonomyItem[] = [
  {
    slug: 'bebes-0-2',
    name: 'Bebés (0 a 2 años)',
    shortName: 'Bebés 0-2',
    description: 'Estimulación temprana, juguetes seguros sin piezas pequeñas y prácticos para padres.',
    seoTitle: 'Regalos para bebés de 0 a 2 años en Chile',
    seoDescription: 'Juguetes seguros y regalos prácticos para bebés de 0 a 2 años en Mercado Libre Chile.',
    accent: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    group: 'ninos',
  },
  {
    slug: 'ninos-3-5',
    name: 'Niños 3 a 5 años',
    shortName: 'Niños 3-5',
    description: 'Juego simbólico, bloques magnéticos, arte lavable y juguetes resistentes.',
    seoTitle: 'Regalos para niños de 3 a 5 años en Chile por presupuesto',
    seoDescription: 'Ideas de juguetes y regalos para niños y niñas de 3 a 5 años en Chile.',
    accent: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    group: 'ninos',
  },
  {
    slug: 'ninos-6-8',
    name: 'Niños 6 a 8 años',
    shortName: 'Niños 6-8',
    description: 'LEGO, ciencia entretenida, juegos de mesa familiares, deporte y manualidades.',
    seoTitle: 'Regalos para niños de 6 a 8 años en Chile por presupuesto',
    seoDescription: 'Qué regalar a un niño o niña de 6 a 8 años en Chile: juguetes top y ofertas en Mercado Libre.',
    accent: 'bg-amber-50 text-amber-800 border-amber-200',
    group: 'ninos',
  },
  {
    slug: 'ninos-9-12',
    name: 'Niños 9 a 12 años',
    shortName: 'Niños 9-12',
    description: 'Juegos de estrategia, kits creativos, accesorios gamer, libros y tecnología inicial.',
    seoTitle: 'Regalos para preadolescentes de 9 a 12 años en Chile',
    seoDescription: 'Regalos que sí gustan a niños y niñas de 9 a 12 años sin gastar de más.',
    accent: 'bg-violet-50 text-violet-800 border-violet-200',
    group: 'ninos',
  },
  {
    slug: 'adolescentes',
    name: 'Adolescentes (13+)',
    shortName: 'Adolescentes',
    description: 'Audio, iluminación LED, skincare, mochilas, gaming y accesorios con estilo.',
    seoTitle: 'Regalos para adolescentes en Chile | Ideas actuales en CLP',
    seoDescription: 'Qué regalar a un adolescente en Chile: tecnología, estilo y accesorios en tendencia.',
    accent: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    group: 'ninos',
  },
  {
    slug: 'mujeres',
    name: 'Mujeres',
    shortName: 'Mujeres',
    description: 'Skincare, bolsos, termos virales, joyería minimalista, hogar y bienestar.',
    seoTitle: 'Ideas de regalos para mujer en Chile por presupuesto',
    seoDescription: 'Regalos curados para mujer en Mercado Libre Chile según tu presupuesto.',
    accent: 'bg-pink-50 text-pink-800 border-pink-200',
    group: 'adultos',
  },
  {
    slug: 'hombres',
    name: 'Hombres',
    shortName: 'Hombres',
    description: 'Gadgets útiles, cuidado personal, deporte, café, parrilla y accesorios diarios.',
    seoTitle: 'Ideas de regalos para hombre en Chile por presupuesto',
    seoDescription: 'Regalos prácticos y originales para hombre en Mercado Libre Chile.',
    accent: 'bg-blue-50 text-blue-800 border-blue-200',
    group: 'adultos',
  },
  {
    slug: 'mama',
    name: 'Mamá',
    shortName: 'Mamá',
    description: 'Regalos pensados para regalonear a mamá: café, relax, cocina bonita y cuidado personal.',
    seoTitle: 'Qué regalar a mamá en Chile | Ideas en Mercado Libre',
    seoDescription: 'Regalos lindos y útiles para mamá ordenados por rango de precio en CLP.',
    accent: 'bg-rose-50 text-rose-800 border-rose-200',
    group: 'adultos',
  },
  {
    slug: 'papa',
    name: 'Papá',
    shortName: 'Papá',
    description: 'Herramientas, parrilla, audio, termos y gadgets prácticos para papá.',
    seoTitle: 'Qué regalar a papá en Chile | Ideas en Mercado Libre',
    seoDescription: 'Regalos útiles para papá en Chile con vendedores confiables y envío rápido.',
    accent: 'bg-slate-100 text-slate-800 border-slate-200',
    group: 'adultos',
  },
  {
    slug: 'abuelos',
    name: 'Abuelos',
    shortName: 'Abuelos',
    description: 'Comodidad, recuerdos, té/café, juegos tranquilos y tecnología fácil de usar.',
    seoTitle: 'Regalos para abuelos en Chile | Ideas cariñosas y útiles',
    seoDescription: 'Ideas prácticas y cariñosas para regalar a abuelos y adultos mayores en Chile.',
    accent: 'bg-orange-50 text-orange-800 border-orange-200',
    group: 'adultos',
  },
  {
    slug: 'pareja',
    name: 'Pareja / Pololos',
    shortName: 'Pareja',
    description: 'Juegos de pareja, detalles románticos, experiencias en casa y regalos con intención.',
    seoTitle: 'Regalos para pareja y pololos en Chile',
    seoDescription: 'Ideas originales para sorprender a tu pareja en Mercado Libre Chile.',
    accent: 'bg-red-50 text-red-800 border-red-200',
    group: 'adultos',
  },
  {
    slug: 'oficina-amigo-secreto',
    name: 'Compañeros / Oficina',
    shortName: 'Oficina',
    description: 'Regalos neutros, útiles y bien presentados para colegas y amigo secreto.',
    seoTitle: 'Regalos para compañeros de trabajo y oficina en Chile',
    seoDescription: 'Ideas de regalos neutros y útiles para oficina y amigo secreto en Chile.',
    accent: 'bg-yellow-50 text-yellow-800 border-yellow-200',
    group: 'especial',
  },
  {
    slug: 'hogar-mascotas',
    name: 'Hogar y Mascotas',
    shortName: 'Hogar / Mascotas',
    description: 'Detalles para casa nueva, cocina entretenida y amantes de perros y gatos.',
    seoTitle: 'Regalos para el hogar y amantes de mascotas en Chile',
    seoDescription: 'Ideas prácticas y entretenidas para regalar a casa nueva o dueños de mascotas.',
    accent: 'bg-lime-50 text-lime-800 border-lime-200',
    group: 'especial',
  },
];

export const OCCASION_MAP = new Map(OCCASIONS.map((o) => [o.slug, o]));
export const AUDIENCE_MAP = new Map(AUDIENCES.map((a) => [a.slug, a]));
export const BUDGET_MAP = new Map(BUDGET_TIERS.map((b) => [b.slug, b]));

export function hasRecentPrice(product: { lastCheckedAt: string }): boolean {
  const age = Date.now() - Date.parse(product.lastCheckedAt);
  return age >= 0 && age < 86400000;
}

export function priceLabelFor(product: { lastCheckedAt: string; priceClp: number }): string {
  return hasRecentPrice(product) ? formatClp(product.priceClp) : 'Consultar precio';
}

export function formatClp(amount: number): string {
  return '$' + Math.round(amount).toLocaleString('es-CL');
}

export function getBudgetSlugForPrice(priceClp: number): string {
  if (priceClp <= 10000) return 'hasta-10000';
  if (priceClp <= 20000) return 'hasta-20000';
  if (priceClp <= 35000) return 'hasta-35000';
  if (priceClp <= 60000) return 'hasta-60000';
  return 'mas-de-60000';
}
