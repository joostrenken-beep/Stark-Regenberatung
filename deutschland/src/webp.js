// WebP-Decoder (WebAssembly) für die Geländekacheln. Der Decoder erwartet ImageData, das es auf Servern nicht gibt.
import decode, { init } from '@jsquash/webp/decode.js';

globalThis.ImageData ??= class { constructor(data, width, height) { Object.assign(this, { data, width, height }); } };
export function webpDecoder(modul) {
  let bereit;
  return async (puffer) => { bereit ??= init(modul); await bereit; return decode(puffer); };
}
