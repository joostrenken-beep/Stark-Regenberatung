import wasm from '@jsquash/webp/codec/dec/webp_dec.wasm';
import { erstelleWorker } from './app.js';
import { webpDecoder } from './webp.js';

export default erstelleWorker(webpDecoder(wasm));
