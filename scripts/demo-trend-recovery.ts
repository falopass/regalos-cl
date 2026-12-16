import { strictEqual } from 'node:assert';
import { recoverTrendId, stableTrendItemId } from '../packages/scraper/src/trends.js';

const listing = 'https://listado.mercadolibre.cl/';
const created = 'Tendencias en vivo (cámara)';
const truncated = `Tendencias en vivo (${'x'.repeat(180)})`;
strictEqual(recoverTrendId('TRENDCAMARA', listing + 'camara', truncated, created), stableTrendItemId('cámara'));
strictEqual(recoverTrendId('TRENDCAMARAV2', listing + 'modelo-azul', created), stableTrendItemId('cámara', 1));
strictEqual(recoverTrendId('TRENDCAMARAV3', listing + 'modelo-rojo', 'Tendencias en vivo (cámara, cámara+)'), null);
for (const version of ['V2', 'V3']) {
  const model = `Razer DeathAdder ${version}`;
  const batch = `Tendencias en vivo (Razer DeathAdder, ${model})`;
  const url = listing + 'razer-deathadder-' + version.toLowerCase();
  strictEqual(recoverTrendId('TRENDRAZERDEATHADDER' + version, url, batch), stableTrendItemId(model));
}
