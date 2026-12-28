import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { AUSSCHNITT, KLASSEN } from './hinweiskarte.js';

const DUNKEL = rgb(0.21, 0.27, 0.31); const BLAU = rgb(0.23, 0.44, 0.69); const GRAU = rgb(0.4, 0.46, 0.52);
const c = ([r, g, b]) => rgb(r / 255, g / 255, b / 255);

function umbruch(text, font, size, breite) {
  const zeilen = []; let z = '';
  for (const wort of text.split(' ')) {
    const neu = z ? `${z} ${wort}` : wort;
    if (font.widthOfTextAtSize(neu, size) > breite && z) { zeilen.push(z); z = wort; } else z = neu;
  }
  return [...zeilen, z];
}

export async function berichtPdf({ adresse, land, szenarien, basisPng, datum = new Date(), muster = false }) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fett = await pdf.embedFont(StandardFonts.HelveticaBold);
  // Zeichen außerhalb des Schriftumfangs ersetzen, damit exotische Adressen den Bericht nicht verhindern
  const sauber = (t) => [...t].map((z) => { try { font.encodeText(z); return z; } catch { return '?'; } }).join('');
  const tag = datum.toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin' });
  pdf.setTitle(`Starkregen-Bericht ${sauber(adresse)}`); pdf.setLanguage('de-DE');
  let seite; let y;
  const neueSeite = () => {
    seite = pdf.addPage([595, 842]); y = 790;
    if (muster) seite.drawText('MUSTER', { x: 440, y: 800, size: 20, font: fett, color: rgb(0.8, 0.2, 0.2) });
  };
  const text = (t, { size = 10.5, f = font, color = DUNKEL, x = 50, breite = 495, nach = 6 } = {}) => {
    for (const z of umbruch(sauber(t), f, size, breite)) { seite.drawText(z, { x, y, size, font: f, color }); y -= size * 1.4; }
    y -= nach;
  };
  const titel = (t) => { y -= 6; text(t, { size: 14, f: fett, color: BLAU, nach: 4 }); };

  neueSeite();
  text('stark! Regenberatung', { size: 11, f: fett, color: BLAU, nach: 18 });
  text('Starkregen-Bericht', { size: 24, f: fett, nach: 4 });
  text(adresse, { size: 12, f: fett, nach: 2 });
  text(`${land} · erstellt am ${tag}`, { color: GRAU, nach: 8 });

  titel('Was die amtliche Karte zeigt');
  const spalten = [50, 215, 380];
  const kopf = ['Umkreis um den Adresspunkt', ...szenarien.map((s) => s.name)];
  kopf.forEach((t, i) => seite.drawText(t, { x: spalten[i], y, size: 9.5, font: fett, color: DUNKEL }));
  y -= 18;
  szenarien[0].umkreise.forEach((u, i) => {
    seite.drawText(`${u.radius} m`, { x: spalten[0], y, size: 10.5, font, color: DUNKEL });
    szenarien.forEach((s, k) => {
      const e = s.umkreise[i]; const farbe = KLASSEN[e.stufe].rgb;
      seite.drawRectangle({ x: spalten[k + 1], y: y - 1, width: 10, height: 10, color: farbe ? c(farbe) : rgb(1, 1, 1), borderColor: GRAU, borderWidth: 0.5 });
      seite.drawText(e.text, { x: spalten[k + 1] + 16, y, size: 10.5, font, color: DUNKEL });
    });
    y -= 18;
  });
  y -= 4;
  const cm = szenarien.filter((s) => s.cm15 !== null && s.cm15 !== undefined);
  if (cm.length) text(`Höchster abgefragter Einzelwert im Umkreis von 15 m: ${cm.map((s) => `${Math.round(s.cm15)} cm (${s.name})`).join(', ')}. Stichprobe an den tiefsten Stellen, einzelne Punkte können darüber liegen.`);
  text('Angegeben ist jeweils die höchste Wassertiefen-Klasse, die im Umkreis vorkommt. '
    + szenarien.map((s) => `${s.name}: ${s.info}.`).join(' '), { size: 9, color: GRAU });

  const basis = basisPng ? await pdf.embedPng(basisPng) : null;
  const kante = 240; const oben = y - 14;
  for (const [i, s] of szenarien.entries()) {
    const x = 50 + i * 255; const by = oben - kante;
    seite.drawText(s.name, { x, y: oben + 5, size: 9.5, font: fett, color: DUNKEL });
    if (basis) seite.drawImage(basis, { x, y: by, width: kante, height: kante });
    seite.drawImage(await pdf.embedPng(s.png), { x, y: by, width: kante, height: kante, opacity: 0.75 });
    seite.drawRectangle({ x, y: by, width: kante, height: kante, borderColor: GRAU, borderWidth: 0.7 });
    seite.drawCircle({ x: x + kante / 2, y: by + kante / 2, size: 4, borderColor: rgb(0.85, 0.1, 0.1), borderWidth: 2 });
  }
  y = oben - kante - 14;
  let lx = 50;
  for (const k of KLASSEN.slice(1)) {
    seite.drawRectangle({ x: lx, y: y - 1, width: 8, height: 8, color: c(k.rgb), borderColor: GRAU, borderWidth: 0.3 });
    seite.drawText(k.text, { x: lx + 11, y, size: 8, font, color: DUNKEL }); lx += 82;
  }
  y -= 16;
  text(`Ausschnitt ${AUSSCHNITT} x ${AUSSCHNITT} m, Norden oben. Roter Kreis: Adresspunkt.`, { size: 8.5, color: GRAU });

  neueSeite();
  titel('So lesen Sie das Ergebnis');
  const max = Math.max(...szenarien.map((s) => s.umkreise[1].stufe));
  text(max === 0
    ? 'Im Umkreis von 15 m zeigt die Karte in beiden Szenarien keine Wassertiefen ab 10 cm. Das ist kein Nachweis, dass kein Schaden entstehen kann: Rückstau aus dem Kanal, Dachentwässerung und kleine Geländekanten sind nicht abgebildet.'
    : `Im Umkreis von 15 m zeigt die Karte Wassertiefen der Klasse „${KLASSEN[max].text}“. Prüfen Sie vor Ort, ob Wasser von dort Kellerfenster, Lichtschächte, Türen oder Garagenzufahrten erreichen kann.`);
  const weit = Math.max(...szenarien.map((s) => s.umkreise[2].stufe));
  if (weit > max) text(`Im weiteren Umkreis bis 50 m kommen höhere Werte vor, bis zur Klasse „${KLASSEN[weit].text}“.`);
  text('Der Adresspunkt liegt meist auf oder nahe am Gebäude, kann aber abweichen. Vergleichen Sie deshalb die Lage des roten Kreises mit Ihrem Grundstück.');
  titel('Was Sie vor Ort prüfen können');
  for (const t of ['Liegen Türschwellen, Kellerfenster und Lichtschächte höher als das umliegende Gelände?',
    'Fällt das Gelände zum Haus hin ab, zum Beispiel an der Garagenzufahrt?',
    'Gibt es eine Rückstausicherung und wird sie gewartet?',
    'Deckt Ihre Versicherung Elementarschäden durch Starkregen und Rückstau ab?',
    'Hat Ihre Kommune eine eigene, genauere Starkregengefahrenkarte?']) text(`•  ${t}`, { nach: 2 });
  titel('Grenzen der Karte');
  text('Die Hinweiskarte ist eine Simulation und eine erste Orientierung. Kanalnetz und Versickerung sind darin vernachlässigt. Hochwasser aus Flüssen ist ein eigenes Thema und hier nicht bewertet. Für kleinräumige Fragen gehen Karten der Kommune vor.');
  text('Dieser Bericht gibt die öffentlichen Daten wieder. Er ersetzt weder ein Gutachten noch eine Ortsbegehung und begründet keine Verbindlichkeit. Angaben ohne Gewähr.');
  titel('Quellen');
  text(`Hinweiskarte Starkregengefahren: © BKG (${datum.getFullYear()}) dl-de/by-2-0, Datenquellen: https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_hwk_srg.pdf. Lizenztext: https://www.govdata.de/dl-de/by-2-0. Daten bearbeitet: Farben der Karte in Tiefenklassen übersetzt und je Umkreis zusammengefasst.`, { size: 9 });
  if (basis) text(`Hintergrundkarte: © basemap.de / BKG (${datum.getFullYear()}), CC BY 4.0.`, { size: 9 });
  text('Adresssuche: © OpenStreetMap-Mitwirkende, ODbL.', { size: 9 });
  return pdf.save();
}
