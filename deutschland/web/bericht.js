// Wird erst geladen, wenn ein Bericht gebraucht wird
import wasm from '@jsquash/webp/codec/dec/webp_dec.wasm?url';
import { erstelleBericht } from '../src/berichtDaten.js';
import { webpDecoder } from '../src/webp.js';

const decoder = (async () => webpDecoder(await WebAssembly.compile(await (await fetch(wasm)).arrayBuffer())))();
decoder.catch(() => {});
// Ohne Decoder fehlt nur der Abschnitt zum Einzugsgebiet
export const bericht = async (ort, muster) => erstelleBericht(ort, muster, async (b) => (await decoder)(b));
