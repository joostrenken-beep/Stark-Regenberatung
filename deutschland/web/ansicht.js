// Zeigt das PDF direkt auf der Seite. iPhone und App-Browser öffnen im Browser erzeugte PDF-Dateien oft nicht.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
export async function zeigePdf(datei, ziel) {
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise;
  ziel.replaceChildren();
  for (let i = 1; i <= pdf.numPages; i++) {
    const seite = await pdf.getPage(i); const breite = Math.min(ziel.clientWidth || 360, 900) * Math.min(3, Math.max(2, devicePixelRatio || 1));
    const viewport = seite.getViewport({ scale: Math.min(1800, breite) / seite.getViewport({ scale: 1 }).width });
    const canvas = document.createElement('canvas'); canvas.width = viewport.width; canvas.height = viewport.height;
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `Seite ${i} von ${pdf.numPages} des Berichts`); ziel.append(canvas);
    await seite.render({ canvas, viewport }).promise;
  }
}
