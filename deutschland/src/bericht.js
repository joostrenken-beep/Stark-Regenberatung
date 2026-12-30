import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { encode } from 'fast-png';
import { ausdehnung, enthaelt, himmelsrichtung, nachbarName } from './flurstueck.js';
import { KLASSEN } from './hinweiskarte.js';

const DUNKEL = rgb(0.21, 0.27, 0.31); const BLAU = rgb(0.23, 0.44, 0.69); const GRAU = rgb(0.4, 0.46, 0.52);
const ROT = rgb(0.85, 0.1, 0.1); const PFEIL = rgb(0.05, 0.27, 0.62);
const c = ([r, g, b]) => rgb(r / 255, g / 255, b / 255);

// Quadratischer Kartenausschnitt um das Einzugsgebiet samt halbtransparentem Bild der zulaufenden Flächen
export function gebietAusschnitt(raster) {
  const { n, zelle, gebiet } = raster;
  let a = n; let b = n; let c = 0; let d = 0;
  gebiet.forEach((g, i) => { if (g) { const x = i % n; const y = (i / n) | 0; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } });
  const k = Math.min(n, Math.ceil(Math.max((c - a) * 1.25, (d - b) * 1.25, 120 / zelle)));
  const sx = Math.max(0, Math.min(n - k, Math.round((a + c - k) / 2))); const sy = Math.max(0, Math.min(n - k, Math.round((b + d - k) / 2)));
  return bildAusschnitt(raster, sx, sy, k);
}

// Nahansicht: das Grundstück mit rund 25 m Umgebung, damit die Nachbargrundstücke erkennbar sind
export function nahAusschnitt(raster, eigene) {
  const { n, zelle, x0, y1 } = raster; const [a, b, c, d] = ausdehnung(eigene);
  const k = Math.min(n, Math.ceil((Math.max(c - a, d - b) + 50) / zelle)); const rand = (v) => Math.max(0, Math.min(n - k, Math.round(v - k / 2)));
  return bildAusschnitt(raster, rand(((a + c) / 2 - x0) / zelle), rand((y1 - (b + d) / 2) / zelle), k);
}

function bildAusschnitt({ n, zelle, x0, y1, gebiet, eigen }, sx, sy, k) {
  const data = new Uint8Array(k * k * 4);
  for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) { const q = (sy + y) * n + sx + x; if (gebiet[q] && !eigen[q]) data.set([240, 140, 0, 110], (y * k + x) * 4); }
  return { box: [x0 + sx * zelle, y1 - (sy + k) * zelle, x0 + (sx + k) * zelle, y1 - sy * zelle], png: encode({ width: k, height: k, data, channels: 4, depth: 8 }) };
}

const flaeche = (m2) => (m2 >= 100000 ? `${(m2 / 10000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} ha` : `${(m2 >= 10000 ? Math.round(m2 / 100) * 100 : Math.round(m2 / 10) * 10).toLocaleString('de-DE')} m²`);

const m2Text = (m2) => (m2 < 100 ? `${Math.max(1, Math.round(m2))} m²` : flaeche(m2));

// Strecke auf das Kartenfeld zuschneiden (Liang-Barsky)
function kappe([x1, y1], [x2, y2], [l, u, r, o]) {
  let t0 = 0; let t1 = 1; const dx = x2 - x1; const dy = y2 - y1;
  for (const [p, q] of [[-dx, x1 - l], [dx, r - x1], [-dy, y1 - u], [dy, o - y1]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
  }
  return t0 < t1 ? [[x1 + t0 * dx, y1 + t0 * dy], [x1 + t1 * dx, y1 + t1 * dy]] : null;
}

function umbruch(text, font, size, breite) {
  const zeilen = []; let z = '';
  for (const wort of text.split(' ')) {
    const neu = z ? `${z} ${wort}` : wort;
    if (font.widthOfTextAtSize(neu, size) > breite && z) { zeilen.push(z); z = wort; } else z = neu;
  }
  return [...zeilen, z];
}

export async function berichtPdf({ adresse, land, szenarien, basisPng, box, grundstueck, zufluss, ausschnitt, zuflussBasis, nah, nahBasis, datum = new Date(), muster = false }) {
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
  text(`${land} · erstellt am ${tag}`, { color: GRAU, nach: grundstueck ? 2 : 8 });
  if (grundstueck) {
    const e = grundstueck.eigene; const m2 = e.reduce((s, f) => s + (f.flaeche || 0), 0);
    text(`Flurstück ${e.map((f) => f.nummer).join(', ')}${e[0].gemarkung ? `, Gemarkung ${e[0].gemarkung}` : ''}${m2 ? `, amtliche Fläche ${flaeche(m2)}` : ''}`, { color: GRAU, nach: 8 });
  }
  const grenze = (ox, oy, kante, b, flurstuecke = grundstueck?.eigene || [], thickness = 1.8, color = ROT) => {
    const m = kante / (b[2] - b[0]); const p = ([gx, gy]) => [ox + (gx - b[0]) * m, oy + (gy - b[1]) * m];
    for (const f of flurstuecke) for (const r of f.ringe) for (let i = 1; i < r.length; i++) {
      const l = kappe(p(r[i - 1]), p(r[i]), [ox, oy, ox + kante, oy + kante]);
      if (l) seite.drawLine({ start: { x: l[0][0], y: l[0][1] }, end: { x: l[1][0], y: l[1][1] }, thickness, color });
    }
  };

  titel('Was die amtliche Karte zeigt');
  text('Alle Wassertiefen sind berechnete Modellwerte, keine Messungen und keine Vorhersage.', { f: fett, nach: 2 });
  text('Sie stammen aus einer Computersimulation des Bundes und der Länder. Vor allem sehr hohe Werte können durch das Modell bedingt sein und in Wirklichkeit deutlich niedriger ausfallen.', { nach: 10 });
  const spalten = [50, 215, 380];
  const kopf = [grundstueck ? 'Bereich' : 'Umkreis um den Adresspunkt', ...szenarien.map((s) => s.name)];
  kopf.forEach((t, i) => seite.drawText(t, { x: spalten[i], y, size: 9.5, font: fett, color: DUNKEL }));
  y -= 18;
  const zeilen = szenarien[0].umkreise.map((u, i) => [grundstueck ? `Umkreis ${u.radius} m` : `${u.radius} m`, (s) => s.umkreise[i]]);
  if (grundstueck) zeilen.unshift(['Ihr Grundstück', (s) => s.bereich]);
  zeilen.forEach(([name, wert], i) => {
    seite.drawText(name, { x: spalten[0], y, size: 10.5, font: grundstueck && !i ? fett : font, color: DUNKEL });
    szenarien.forEach((s, k) => {
      const e = wert(s); const farbe = KLASSEN[e.stufe].rgb;
      seite.drawRectangle({ x: spalten[k + 1], y: y - 1, width: 10, height: 10, color: farbe ? c(farbe) : rgb(1, 1, 1), borderColor: GRAU, borderWidth: 0.5 });
      seite.drawText(e.stufe ? `${e.text}, ${m2Text(e.m2)}` : e.text, { x: spalten[k + 1] + 16, y, size: 10.5, font, color: DUNKEL });
    });
    y -= 18;
  });
  y -= 4;
  const bereich = grundstueck ? 'auf dem Grundstück' : 'im Umkreis von 15 m';
  const cm = szenarien.filter((s) => Number.isFinite(s.cmMax));
  if (cm.length) text(`Höchster abgefragter Einzelwert dieser Klasse ${bereich}: ${cm.map((s) => `${Math.round(s.cmMax)} cm (${s.name})`).join(', ')}. Das ist eine Stichprobe, einzelne Punkte können darüber liegen.`);
  // Kleine, tiefere Flecken nicht verschweigen: für das Grundstück und den größten Umkreis nennen
  const spitzen = [zeilen[0], zeilen[zeilen.length - 1]].map(([name, wert]) => {
    const p = szenarien.map((s) => wert(s).spitze).filter(Boolean).sort((a, b) => b.stufe - a.stufe)[0];
    return p && p.stufe > Math.max(...szenarien.map((s) => wert(s).stufe)) && `${name.replace('Ihr Grundstück', 'auf Ihrem Grundstück').replace(/^(Umkreis )?(\d+ m)$/, 'im Umkreis von $2')} bis zur Klasse „${p.text}“ (${m2Text(p.m2)})`;
  }).filter(Boolean);
  if (spitzen.length) text(`Einzelne Punkte: Auf sehr kleinen Flecken zeigt die Karte auch größere Tiefen, ${spitzen.join(' und ')}. Das können enge Lücken zwischen Gebäuden, Schächte oder Ungenauigkeiten der Simulation sein.`, { size: 9 });
  if (cm.length === 2 && cm[1].cmMax < cm[0].cmMax) text('Dass der Wert im extremen Ereignis hier niedriger ist, steht so in der amtlichen Karte.', { size: 9, color: GRAU });
  text('Angegeben ist jeweils die höchste Wassertiefen-Klasse, die in dem Bereich auf zusammen mindestens 10 m² vorkommt (in Bereichen unter 100 m²: auf 10 % der Fläche), dazu die Fläche ab dieser Tiefe. '
    + szenarien.map((s) => `${s.name}: ${s.info}.`).join(' '), { size: 9, color: GRAU });

  const basis = basisPng ? await pdf.embedPng(basisPng) : null;
  const kante = 240; const oben = y - 14;
  for (const [i, s] of szenarien.entries()) {
    const x = 50 + i * 255; const by = oben - kante;
    seite.drawText(s.name, { x, y: oben + 5, size: 9.5, font: fett, color: DUNKEL });
    if (basis) seite.drawImage(basis, { x, y: by, width: kante, height: kante });
    seite.drawImage(await pdf.embedPng(s.png), { x, y: by, width: kante, height: kante, opacity: 0.75 });
    seite.drawRectangle({ x, y: by, width: kante, height: kante, borderColor: GRAU, borderWidth: 0.7 });
    if (grundstueck) grenze(x, by, kante, box);
    else seite.drawCircle({ x: x + kante / 2, y: by + kante / 2, size: 4, borderColor: ROT, borderWidth: 2 });
  }
  y = oben - kante - 14;
  let lx = 50;
  for (const k of KLASSEN.slice(1)) {
    seite.drawRectangle({ x: lx, y: y - 1, width: 8, height: 8, color: c(k.rgb), borderColor: GRAU, borderWidth: 0.3 });
    seite.drawText(k.text, { x: lx + 11, y, size: 8, font, color: DUNKEL }); lx += 82;
  }
  y -= 16;
  const meter = szenarien[0].kante;
  text(`Ausschnitt ${meter} x ${meter} m, Norden oben. ${grundstueck ? 'Rote Linie: Grundstücksgrenze laut Liegenschaftskataster.' : 'Roter Kreis: Adresspunkt.'}`, { size: 8.5, color: GRAU });
  if (!grundstueck) text('Die Grundstücksgrenze konnte für diese Adresse nicht aus dem Kataster geladen werden. Deshalb fehlen hier auch die Angaben zum Zufluss.', { size: 9 });

  if (grundstueck) {
    neueSeite();
    titel('Woher das Wasser kommt');
    if (!zufluss) text('Das Einzugsgebiet konnte für dieses Grundstück nicht bestimmt werden.');
    else {
      const { eigenM2, aussenM2, randBeruehrt, ueber } = zufluss;
      const mind = randBeruehrt ? 'mindestens ' : '';
      if (aussenM2 < Math.max(50, eigenM2 * 0.05)) text(`Dem Gelände nach läuft diesem Grundstück fast kein Wasser von anderen Grundstücken zu. Es fällt vor allem der Regen an, der auf die eigene Fläche von rund ${flaeche(eigenM2)} trifft.`);
      else text(`Ja, dem Gelände nach läuft auch Wasser von anderen Grundstücken zu. Das oberirdische Einzugsgebiet außerhalb der Grundstücksgrenze ist ${mind}rund ${flaeche(aussenM2)} groß, das Grundstück selbst rund ${flaeche(eigenM2)}. Damit liegen ${mind}${Math.round((100 * aussenM2) / (aussenM2 + eigenM2))} % der Fläche, von der Wasser kommen kann, außerhalb.`);
      if (randBeruehrt) text('Das Gebiet reicht über den untersuchten Ausschnitt hinaus. Die tatsächliche Fläche ist also größer.');
      const liste = ueber.filter((u) => u.m2 >= 20).slice(0, 6);
      if (liste.length) text('Über welche Nachbargrundstücke es ankommt, zeigt die nächste Seite.');
      const k = 360; const kx = (595 - k) / 2; const ky = y - k;
      if (zuflussBasis) seite.drawImage(await pdf.embedPng(zuflussBasis), { x: kx, y: ky, width: k, height: k });
      seite.drawImage(await pdf.embedPng(ausschnitt.png), { x: kx, y: ky, width: k, height: k });
      grenze(kx, ky, k, ausschnitt.box);
      seite.drawRectangle({ x: kx, y: ky, width: k, height: k, borderColor: GRAU, borderWidth: 0.7 });
      y = ky - 14;
      text(`Orange: Flächen, von denen Wasser zum Grundstück fließen kann. Rot: Grundstücksgrenze. Ausschnitt ${Math.round(ausschnitt.box[2] - ausschnitt.box[0])} m breit, Norden oben.`, { size: 8.5, color: GRAU });
      text('Das Einzugsgebiet ist eine eigene Auswertung des amtlichen Geländemodells, nicht Teil der Hinweiskarte. Mauern, Gebäude, Bordsteine, Kanäle und Durchlässe sind nicht enthalten, Senken gelten als gefüllt. In flachem Gelände ist das Ergebnis unsicher. Es belegt kein Verschulden von Nachbarn.', { size: 9 });
      if (liste.length) {
        neueSeite();
        titel('Über welche Nachbargrundstücke das Wasser ankommt');
        text('Die Pfeile zeigen, wo dem Gelände nach das meiste Wasser über die Grundstücksgrenze läuft. Die Nummern in der Karte gehören zur Liste darunter.');
        const kn = 400; const nx = (595 - kn) / 2; const ny = y - kn; const m = kn / (nah.box[2] - nah.box[0]);
        const p = ([gx, gy]) => [nx + (gx - nah.box[0]) * m, ny + (gy - nah.box[1]) * m];
        if (nahBasis) seite.drawImage(await pdf.embedPng(nahBasis), { x: nx, y: ny, width: kn, height: kn });
        seite.drawImage(await pdf.embedPng(nah.png), { x: nx, y: ny, width: kn, height: kn });
        grenze(nx, ny, kn, nah.box, grundstueck.nachbarn, 0.7, rgb(0.3, 0.34, 0.38));
        grenze(nx, ny, kn, nah.box, liste, 1.5, PFEIL);
        grenze(nx, ny, kn, nah.box, undefined, 2.4);
        seite.drawRectangle({ x: nx, y: ny, width: kn, height: kn, borderColor: GRAU, borderWidth: 0.7 });
        const kreise = [];
        liste.forEach((u, i) => {
          const [ax, ay] = p(u.von); const [bx, by] = p(u.nach); const l = Math.hypot(bx - ax, by - ay); const [dx, dy] = [(bx - ax) / l, (by - ay) / l];
          const spitze = [(ax + bx) / 2 + dx * 12, (ay + by) / 2 + dy * 12];
          // Nummer am Pfeilende: möglichst auf der genannten Nachbarfläche, im Bild und ohne andere Nummern zu verdecken
          const plaetze = [40, 50, 62, 32].flatMap((lang) => [0, 30, -30, 60, -60, 80, -80].map((grad) => {
            const w = Math.atan2(-dy, -dx) + (grad * Math.PI) / 180; return [spitze[0] + Math.cos(w) * lang, spitze[1] + Math.sin(w) * lang];
          })).filter(([a, b]) => a > nx + 11 && a < nx + kn - 11 && b > ny + 11 && b < ny + kn - 11);
          const frei = plaetze.filter((q) => kreise.every((o) => Math.hypot(q[0] - o[0], q[1] - o[1]) > 24));
          const kreis = frei.find(([a, b]) => enthaelt(u.ringe, nah.box[0] + (a - nx) / m, nah.box[1] + (b - ny) / m)) || frei[0] || plaetze[0] || [ax, ay]; kreise.push(kreis);
          const linie = (a, b) => seite.drawLine({ start: { x: a[0], y: a[1] }, end: { x: b[0], y: b[1] }, thickness: 2.6, color: PFEIL });
          linie(kreis, spitze);
          const ls = Math.hypot(spitze[0] - kreis[0], spitze[1] - kreis[1]) || 1; const [sx, sy] = [(spitze[0] - kreis[0]) / ls, (spitze[1] - kreis[1]) / ls];
          for (const s of [1, -1]) linie([spitze[0] - sx * 8 + s * sy * 6, spitze[1] - sy * 8 - s * sx * 6], spitze);
          seite.drawCircle({ x: kreis[0], y: kreis[1], size: 9.5, color: PFEIL, borderColor: rgb(1, 1, 1), borderWidth: 1.2 });
          seite.drawText(`${i + 1}`, { x: kreis[0] - 3.1, y: kreis[1] - 3.9, size: 11, font: fett, color: rgb(1, 1, 1) });
        });
        y = ny - 14;
        text(`Rot: Ihr Grundstück. Blau: Nachbarflächen aus der Liste. Grau: weitere Grundstücksgrenzen. Orange: Flächen, von denen Wasser zufließen kann. Ausschnitt ${Math.round(nah.box[2] - nah.box[0])} m breit, Norden oben.`, { size: 8.5, color: GRAU });
        const [ex0, ey0, ex1, ey1] = ausdehnung(grundstueck.eigene); const mitte = [(ex0 + ex1) / 2, (ey0 + ey1) / 2];
        liste.forEach((u, i) => {
          seite.drawCircle({ x: 58, y: y + 3.6, size: 7.5, color: PFEIL }); seite.drawText(`${i + 1}`, { x: 55.2, y: y + 0.2, size: 10, font: fett, color: rgb(1, 1, 1) });
          text(`${nachbarName(u)} im ${himmelsrichtung(u.von, mitte)}: bringt Wasser von rund ${flaeche(u.m2)} Fläche`, { x: 74, breite: 471, nach: 4 });
        });
        text(`Genannt ist die Fläche direkt an Ihrer Grenze. Das Wasser kann von weiter oben kommen und dort nur durchlaufen.${zufluss.ueberTeilweise ? ' Gezählt sind hier nur Flächen im Umfeld von 800 x 800 m.' : ''} Die Adressen stammen aus dem Liegenschaftskataster.`, { size: 9 });
        const nummern = liste.map((u, i) => u.nummer && `${i + 1} = ${u.nummer}`).filter(Boolean);
        if (nummern.length) text(`Flurstücksnummern für Rückfragen beim Katasteramt: ${nummern.join(', ')}.`, { size: 8.5, color: GRAU });
      }
    }
  }

  neueSeite();
  titel('So lesen Sie das Ergebnis');
  const max = Math.max(...szenarien.map((s) => s.bereich.stufe));
  const Wo = grundstueck ? 'Auf dem Grundstück' : 'Im Umkreis von 15 m';
  text(max === 0
    ? `${Wo} zeigt die Karte in beiden Szenarien ${szenarien.some((s) => s.bereich.spitze) ? 'höchstens auf sehr kleinen Flecken' : 'keine'} Wassertiefen ab 10 cm. Das ist kein Nachweis, dass kein Schaden entstehen kann: Rückstau aus dem Kanal, Dachentwässerung und kleine Geländekanten sind nicht abgebildet.`
    : `${Wo} zeigt die Karte Wassertiefen der Klasse „${KLASSEN[max].text}“. Prüfen Sie vor Ort, ob Wasser von dort Kellerfenster, Lichtschächte, Türen oder Garagenzufahrten erreichen kann.`);
  const weit = Math.max(...szenarien.map((s) => s.umkreise[2].stufe));
  if (weit > max) text(`Im weiteren Umkreis bis 50 m kommen höhere Werte vor, bis zur Klasse „${KLASSEN[weit].text}“.`);
  if (Math.max(max, weit, ...szenarien.map((s) => s.umkreise[2].spitze?.stufe || 0)) >= 5) text('Zu den Tiefen über 2 Meter: Solche Werte sind oft durch das Modell bedingt. Sie kommen in der Karte meist in Unterführungen und Tunneleinfahrten, in Bächen und Gräben oder in rundum bebauten Innenhöfen vor. Die Simulation lässt das Wasser dort stehen, weil Kanalnetz und Versickerung fehlen. Der Wert beschreibt die tiefste Stelle, nicht automatisch die Wasserhöhe am Haus. Liegt sie auf Ihrem Grundstück, sehen Sie sich die Stelle vor Ort genau an.');
  if (grundstueck) text(grundstueck.art === 'karte'
    ? 'Das Grundstück wurde auf der Karte ausgewählt. Gehören weitere Flächen dazu, sind sie hier nicht berücksichtigt.'
    : grundstueck.art === 'anschrift'
    ? 'Das Grundstück wurde über die Anschrift im Liegenschaftskataster gefunden. Gehören weitere Flächen dazu, sind sie hier nicht berücksichtigt.'
    : 'Das Grundstück wurde über die Lage des Adresspunkts zugeordnet, weil die Anschrift im Kataster nicht eindeutig zu finden war. Bitte prüfen Sie, ob die rote Linie Ihr Grundstück zeigt.');
  else text('Der Adresspunkt liegt meist auf oder nahe am Gebäude, kann aber abweichen. Vergleichen Sie deshalb die Lage des roten Kreises mit Ihrem Grundstück.');
  titel('Was Sie vor Ort prüfen können');
  for (const t of ['Liegen Türschwellen, Kellerfenster und Lichtschächte höher als das umliegende Gelände?',
    'Fällt das Gelände zum Haus hin ab, zum Beispiel an der Garagenzufahrt?',
    'Gibt es eine Rückstausicherung und wird sie gewartet?',
    'Deckt Ihre Versicherung Elementarschäden durch Starkregen und Rückstau ab?',
    'Hat Ihre Kommune eine eigene, genauere Starkregengefahrenkarte?']) text(`•  ${t}`, { nach: 2 });
  titel('Grenzen der Karte');
  text('Die Hinweiskarte ist eine Simulation und eine erste Orientierung. Die Wassertiefen darin sind berechnet und nicht gemessen. Kanalnetz und Versickerung sind darin vernachlässigt. Hochwasser aus Flüssen ist ein eigenes Thema und hier nicht bewertet. Für kleinräumige Fragen gehen Karten der Kommune vor.');
  text('Dieser Bericht gibt die öffentlichen Daten wieder. Er ersetzt weder ein Gutachten noch eine Ortsbegehung und begründet keine Verbindlichkeit. Angaben ohne Gewähr.');
  titel('Quellen');
  text(`Hinweiskarte Starkregengefahren: © BKG (${datum.getFullYear()}) dl-de/by-2-0, Datenquellen: https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_hwk_srg.pdf. Lizenztext: https://www.govdata.de/dl-de/by-2-0. Daten bearbeitet: Farben der Karte in Tiefenklassen übersetzt und je Bereich zusammengefasst, Flecken unter 10 m² getrennt genannt.`, { size: 9 });
  if (grundstueck) text(`Grundstücksgrenzen: ${grundstueck.quelle}. Keine amtliche Auskunft, die Grenzen sind nicht für Vermessungszwecke geeignet.`, { size: 9 });
  if (zufluss) text('Geländemodell: DGM1 der Landesvermessungen, bereitgestellt über Mapterhorn, Quellen und Lizenzen: https://mapterhorn.com/attribution. Daten bearbeitet.', { size: 9 });
  if (basis) text(`Hintergrundkarte: © basemap.de / BKG (${datum.getFullYear()}), CC BY 4.0.`, { size: 9 });
  text('Adresssuche: © OpenStreetMap-Mitwirkende, ODbL.', { size: 9 });
  return pdf.save();
}
