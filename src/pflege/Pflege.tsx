import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import bundled from '../content/inhalt.json';
import { DRAFT_KEY } from '../content';
import { loadFile, saveFile, type Connection } from './github';

/**
 * PFLEGESEITE – Texte und Kapitel-Reihenfolge der Website bearbeiten, ohne Code.
 * Speichert src/content/inhalt.json direkt im GitHub-Repository; der
 * Deploy-Workflow veröffentlicht die Website danach automatisch neu.
 */

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type Obj = { [k: string]: Json };

const CONN_KEY = 'stark-pflege-verbindung';
const TOKEN_KEY = 'stark-pflege-token';
const BASE_KEY = 'stark-pflege-basis';
const PLACEHOLDER = '[INFORMATION ERGÄNZEN';

const defaults: Connection = {
  owner: 'joostrenken-beep',
  repo: 'Stark-Regenberatung',
  branch: 'main',
  path: 'src/content/inhalt.json',
  token: '',
};

/** Verständliche Namen für die Bereiche */
const sectionLabels: Record<string, string> = {
  kapitel: 'Kapitel & Reihenfolge',
  einstellungen: 'Einstellungen',
  brand: 'Marke',
  hero: 'Start (ganz oben)',
  storm: 'Der Himmel zieht zu',
  waterPath: 'Der Weg des Wassers',
  services: 'Leistungen',
  sponge: 'Schwammstadt',
  role: 'Die Rolle',
  process: 'Arbeitsweise',
  spiegel: 'Starkregen-Spiegel',
  references: 'Referenzen',
  guide: 'Leitfaden',
  about: 'Über uns',
  contact: 'Kontakt & Formular',
  footer: 'Fußzeile',
  legal: 'Impressum & Datenschutz',
  ui: 'Schaltflächen & Hinweise',
};

/** Verständliche Namen für Felder */
const fieldLabels: Record<string, string> = {
  title: 'Überschrift',
  titel: 'Titel',
  eyebrow: 'Überzeile (klein, grün)',
  text: 'Text',
  intro: 'Einleitung',
  lead: 'Einleitung',
  items: 'Einträge',
  steps: 'Schritte',
  beats: 'Etappen',
  facts: 'Eckdaten',
  topics: 'Themen-Schlagworte',
  topicsLabel: 'Bezeichnung der Themenliste (für Screenreader)',
  titleLines: 'Hauptüberschrift (Zeilen)',
  cta: 'Text der Schaltfläche',
  ctaServices: 'Text der zweiten Schaltfläche (Leistungen)',
  person: 'Ansprechpartner (erscheint, sobald ein Name eingetragen ist)',
  role: 'Funktion',
  qualification: 'Qualifikation / Erfahrung',
  client: 'Auftraggeber',
  ctaHint: 'Zusatz für Screenreader',
  claim: 'Claim',
  closingClaim: 'Abschluss-Claim (Kontakt)',
  tagline: 'Tagline',
  name: 'Name',
  region: 'Region',
  logoAlt: 'Logo-Beschreibung (für Screenreader)',
  imageAlt: 'Bildbeschreibung (für Screenreader)',
  imageCredit: 'Bildnachweis',
  disclaimer: 'Hinweis / Haftungsausschluss',
  kommunen: 'Hinweis für Kommunen',
  badge: 'Plakette',
  buttonDisabled: 'Schaltfläche (noch nicht verfügbar)',
  buttonBuy: 'Schaltfläche (Kaufen, später)',
  details: 'Kontaktdaten',
  detailLabels: 'Beschriftungen der Kontaktdaten',
  email: 'E-Mail',
  phone: 'Telefon',
  address: 'Anschrift',
  form: 'Formular',
  errors: 'Fehlermeldungen',
  diagram: 'Grafik',
  left: 'Links',
  center: 'Mitte',
  right: 'Rechts',
  sub: 'Unterzeile',
  toRight: 'Pfeil nach rechts',
  toLeft: 'Pfeil nach links',
  ariaLabel: 'Beschreibung der Grafik (für Screenreader)',
  sections: 'Abschnitte',
  heading: 'Zwischenüberschrift',
  body: 'Absätze',
  impressum: 'Impressum',
  datenschutz: 'Datenschutzerklärung',
  copyright: 'Copyright ({jahr} = aktuelles Jahr)',
  formspreeEndpoint: 'Formspree-Adresse des Kontaktformulars',
  starkregenSpiegelUrl: 'Adresse des Starkregen-Spiegels',
  id: 'Kennung (bestimmt das Symbol, Kleinbuchstaben)',
};

const label = (k: string) => fieldLabels[k] ?? k;

function countPlaceholders(v: Json): number {
  if (typeof v === 'string') return v.includes(PLACEHOLDER) ? 1 : 0;
  if (Array.isArray(v)) return v.reduce<number>((n, x) => n + countPlaceholders(x), 0);
  if (v && typeof v === 'object') return Object.values(v).reduce<number>((n, x) => n + countPlaceholders(x), 0);
  return 0;
}

/** leere Vorlage für einen neuen Listeneintrag – gleiche Struktur wie der erste Eintrag */
function blankLike(v: Json, n: number): Json {
  if (typeof v === 'string') return '';
  if (typeof v === 'number') return 0;
  if (typeof v === 'boolean') return true;
  if (Array.isArray(v)) return v.length ? [blankLike(v[0], n)] : [];
  if (v && typeof v === 'object') {
    const o: Obj = {};
    for (const [k, x] of Object.entries(v)) o[k] = k === 'id' ? `neu-${n}` : blankLike(x, n);
    return o;
  }
  return null;
}

/** ergänzt Felder, die im Entwurf fehlen, aus dem Server-Stand */
function fillMissing(draft: Json, server: Json): Json {
  if (!draft || !server || typeof draft !== 'object' || typeof server !== 'object' || Array.isArray(draft) || Array.isArray(server)) return draft;
  const out: Obj = { ...(draft as Obj) };
  for (const [k, v] of Object.entries(server as Obj)) out[k] = k in out ? fillMissing(out[k], v) : v;
  return out;
}

/** Entwurf auf den Server-Stand bringen: neue Felder und neue Kapitel ergänzen */
function updateDraft(draft: Obj, server: Obj): Obj {
  const out = fillMissing(draft, server) as Obj;
  const own = out.kapitel as unknown as Kapitel[];
  const added = (server.kapitel as unknown as Kapitel[]).filter((k) => !own.some((o) => o.id === k.id));
  if (!added.length) return out;
  const end = own.findIndex((k) => k.id === 'kontakt');
  const at = end < 0 ? own.length : end;
  return { ...out, kapitel: [...own.slice(0, at), ...added, ...own.slice(at)] as unknown as Json };
}

function setAt(root: Json, path: (string | number)[], value: Json): Json {
  if (!path.length) return value;
  const [h, ...rest] = path;
  if (Array.isArray(root)) {
    const copy = root.slice();
    copy[h as number] = setAt(copy[h as number], rest, value);
    return copy;
  }
  const o = root as Obj;
  return { ...o, [h]: setAt(o[h as string], rest, value) };
}

/* ---------------- Feld-Editoren ---------------- */

function StringField({ value, onChange, name }: { value: string; onChange: (v: string) => void; name: string }) {
  const long = value.length > 70 || value.includes('\n') || ['text', 'intro', 'body', 'ariaLabel', 'privacy', 'disclaimer'].includes(name);
  const missing = value.includes(PLACEHOLDER);
  const cls = `inp${missing ? ' missing' : ''}`;
  return long ? (
    <textarea className={cls} value={value} rows={Math.min(10, Math.max(2, Math.ceil(value.length / 70)))} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <input className={cls} value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

function Field({ name, value, path, onSet, depth }: { name: string; value: Json; path: (string | number)[]; onSet: (p: (string | number)[], v: Json) => void; depth: number }) {
  if (name.startsWith('_')) return null;
  if (typeof value === 'string')
    return (
      <label className="field">
        <span className="lbl">{label(name)}</span>
        <StringField name={name} value={value} onChange={(v) => onSet(path, v)} />
      </label>
    );
  if (typeof value === 'boolean')
    return (
      <label className="field row">
        <input type="checkbox" checked={value} onChange={(e) => onSet(path, e.target.checked)} />
        <span className="lbl">{label(name)}</span>
      </label>
    );
  if (typeof value === 'number')
    return (
      <label className="field">
        <span className="lbl">{label(name)}</span>
        <input className="inp" type="number" value={value} onChange={(e) => onSet(path, Number(e.target.value))} />
      </label>
    );
  if (Array.isArray(value)) return <ListField name={name} value={value} path={path} onSet={onSet} depth={depth} />;
  if (value && typeof value === 'object')
    return (
      <fieldset className={`group d${Math.min(depth, 3)}`}>
        <legend>{label(name)}</legend>
        {Object.entries(value).map(([k, v]) => (
          <Field key={k} name={k} value={v} path={[...path, k]} onSet={onSet} depth={depth + 1} />
        ))}
      </fieldset>
    );
  return null;
}

function ListField({ name, value, path, onSet, depth }: { name: string; value: Json[]; path: (string | number)[]; onSet: (p: (string | number)[], v: Json) => void; depth: number }) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const copy = value.slice();
    [copy[i], copy[j]] = [copy[j], copy[i]];
    onSet(path, copy);
  };
  const remove = (i: number) => {
    if (!confirm('Diesen Eintrag wirklich entfernen?')) return;
    onSet(path, value.filter((_, k) => k !== i));
  };
  const add = () => onSet(path, [...value, value.length ? blankLike(value[0], value.length + 1) : '']);
  const simple = value.every((v) => typeof v === 'string');
  return (
    <fieldset className={`group list d${Math.min(depth, 3)}`}>
      <legend>{label(name)}</legend>
      <ol className="list-items">
        {value.map((item, i) => (
          <li key={i} className={simple ? 'simple' : ''}>
            <div className="item-tools">
              <span className="item-num">{i + 1}</span>
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Nach oben">
                ↑
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Nach unten">
                ↓
              </button>
              <button type="button" className="danger" onClick={() => remove(i)} aria-label="Entfernen">
                ✕
              </button>
            </div>
            <div className="item-body">
              {typeof item === 'string' ? (
                <StringField name={name} value={item} onChange={(v) => onSet([...path, i], v)} />
              ) : (
                item &&
                typeof item === 'object' &&
                !Array.isArray(item) &&
                Object.entries(item).map(([k, v]) => <Field key={k} name={k} value={v} path={[...path, i, k]} onSet={onSet} depth={depth + 1} />)
              )}
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="add" onClick={add}>
        + Eintrag hinzufügen
      </button>
    </fieldset>
  );
}

type Kapitel = { id: string; titel: string; sichtbar: boolean };

function ChapterOrder({ value, onSet }: { value: Kapitel[]; onSet: (v: Kapitel[]) => void }) {
  const pinned = (id: string) => id === 'start' || id === 'kontakt';
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 1 || j > value.length - 2) return; // Start bleibt vorn, Kontakt hinten
    const copy = value.slice();
    [copy[i], copy[j]] = [copy[j], copy[i]];
    onSet(copy);
  };
  return (
    <div>
      <p className="help">
        Reihenfolge der Kapitel auf der Website. Mit ↑ ↓ verschieben, mit dem Häkchen ein- oder ausblenden. „Start“ steht immer
        am Anfang, „Kontakt“ immer am Ende. Die Kamerafahrt der 3D-Szene passt sich automatisch an.
      </p>
      <ol className="chapter-order">
        {value.map((k, i) => (
          <li key={k.id} className={k.sichtbar ? '' : 'hidden'}>
            <span className="item-num">{i + 1}</span>
            <input type="checkbox" checked={k.sichtbar || pinned(k.id)} disabled={pinned(k.id)} onChange={(e) => onSet(value.map((x, j) => (j === i ? { ...x, sichtbar: e.target.checked } : x)))} aria-label={`${k.titel} anzeigen`} />
            <input className="inp" value={k.titel} onChange={(e) => onSet(value.map((x, j) => (j === i ? { ...x, titel: e.target.value } : x)))} aria-label="Titel im Menü" />
            <code>#{k.id}</code>
            <button type="button" onClick={() => move(i, -1)} disabled={pinned(k.id) || i <= 1} aria-label="Nach oben">
              ↑
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={pinned(k.id) || i >= value.length - 2} aria-label="Nach unten">
              ↓
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------------- Verbindung ---------------- */

function ConnectionPanel({ conn, onSave, onClose }: { conn: Connection; onSave: (c: Connection, remember: boolean) => void; onClose?: () => void }) {
  const [c, setC] = useState(conn);
  const [remember, setRemember] = useState(!!localStorage.getItem(TOKEN_KEY));
  const set = (k: keyof Connection) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value.trim() });
  return (
    <section className="card">
      <h2>Verbindung zu GitHub</h2>
      <p>
        Zum <strong>Veröffentlichen</strong> braucht die Pflegeseite einen persönlichen Zugangsschlüssel (Token). Bearbeiten und
        Vorschau funktionieren auch ohne.
      </p>
      <details>
        <summary>So erstellen Sie den Zugangsschlüssel (einmalig, ca. 2 Minuten)</summary>
        <ol>
          <li>
            Bei GitHub anmelden und{' '}
            <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">
              github.com/settings/personal-access-tokens/new
            </a>{' '}
            öffnen („Fine-grained token“).
          </li>
          <li>Name z. B. „Pflegeseite Website“, Ablaufdatum wählen (z. B. 1 Jahr).</li>
          <li>
            <em>Repository access</em> → <em>Only select repositories</em> → <strong>{c.repo}</strong>.
          </li>
          <li>
            <em>Permissions</em> → <em>Repository permissions</em> → <strong>Contents: Read and write</strong>. Sonst nichts.
          </li>
          <li>„Generate token“ klicken, den Schlüssel kopieren und unten einfügen.</li>
        </ol>
        <p className="help">Der Schlüssel darf nur dieses eine Repository ändern. Geben Sie ihn nicht weiter.</p>
      </details>
      <div className="grid2">
        <label className="field">
          <span className="lbl">Zugangsschlüssel (Token)</span>
          <input className="inp" type="password" autoComplete="off" value={c.token} onChange={set('token')} placeholder="github_pat_…" />
        </label>
        <label className="field row">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span className="lbl">Auf diesem Gerät merken (nur auf eigenen Geräten)</span>
        </label>
      </div>
      <details>
        <summary>Erweitert: Repository</summary>
        <div className="grid2">
          <label className="field">
            <span className="lbl">Besitzer</span>
            <input className="inp" value={c.owner} onChange={set('owner')} />
          </label>
          <label className="field">
            <span className="lbl">Repository</span>
            <input className="inp" value={c.repo} onChange={set('repo')} />
          </label>
          <label className="field">
            <span className="lbl">Branch</span>
            <input className="inp" value={c.branch} onChange={set('branch')} />
          </label>
          <label className="field">
            <span className="lbl">Datei</span>
            <input className="inp" value={c.path} onChange={set('path')} />
          </label>
        </div>
      </details>
      <div className="actions">
        <button className="primary" onClick={() => onSave(c, remember)}>
          Übernehmen
        </button>
        {onClose && <button onClick={onClose}>Abbrechen</button>}
      </div>
    </section>
  );
}

/* ---------------- Hauptseite ---------------- */

type Status = { kind: 'info' | 'ok' | 'error'; text: ReactNode } | null;

export function Pflege() {
  const [conn, setConn] = useState<Connection>(() => {
    const saved = JSON.parse(localStorage.getItem(CONN_KEY) ?? 'null') as Partial<Connection> | null;
    const token = localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY) ?? '';
    return { ...defaults, ...saved, token };
  });
  const [showConn, setShowConn] = useState(() => !(localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY)));
  const [base, setBase] = useState<{ data: Obj; sha: string | null }>(() => {
    const b = JSON.parse(localStorage.getItem(BASE_KEY) ?? 'null');
    return b ?? { data: bundled as unknown as Obj, sha: null };
  });
  const [draft, setDraft] = useState<Obj>(() => {
    const d = localStorage.getItem(DRAFT_KEY);
    return d ? (JSON.parse(d) as Obj) : (bundled as unknown as Obj);
  });
  const [section, setSection] = useState('kapitel');
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(base.data), [draft, base]);

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  const reload = useCallback(
    async (c: Connection, keepDraft: boolean) => {
      setBusy(true);
      try {
        const { text, sha } = await loadFile(c);
        const data = JSON.parse(text) as Obj;
        const b = { data, sha };
        setBase(b);
        localStorage.setItem(BASE_KEY, JSON.stringify(b));
        // Neue Felder (z. B. nach einem Website-Update) in einen älteren Entwurf übernehmen
        setDraft((d) => (keepDraft ? updateDraft(d, data) : data));
        setStatus({ kind: 'info', text: 'Aktueller Stand von GitHub geladen.' });
      } catch (e) {
        setStatus({ kind: 'error', text: `Laden von GitHub nicht möglich: ${(e as Error).message}` });
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  // Beim ersten Öffnen: aktuellen Stand holen (eigene, noch nicht veröffentlichte Änderungen bleiben erhalten)
  useEffect(() => {
    // Nur ein wirklich geänderter Entwurf bleibt erhalten. Sonst würde ein alter, unveränderter Stand Website-Updates zurückdrehen.
    reload(conn, dirty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSet = useCallback((path: (string | number)[], v: Json) => setDraft((d) => setAt(d, path, v) as Obj), []);

  const saveConn = (c: Connection, remember: boolean) => {
    const { token, ...rest } = c;
    localStorage.setItem(CONN_KEY, JSON.stringify(rest));
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (token) (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
    setConn(c);
    setShowConn(false);
    reload(c, true);
  };

  const publish = async () => {
    if (!conn.token) {
      setShowConn(true);
      setStatus({ kind: 'error', text: 'Zum Veröffentlichen bitte zuerst den Zugangsschlüssel eintragen.' });
      return;
    }
    if (!base.sha) {
      setStatus({ kind: 'error', text: 'Der aktuelle Stand konnte noch nicht von GitHub geladen werden. Bitte „Neu laden“.' });
      return;
    }
    const note = prompt('Kurze Beschreibung der Änderung (optional):', '') ?? null;
    if (note === null) return;
    setBusy(true);
    try {
      const text = JSON.stringify(draft, null, 2) + '\n';
      const { sha, commitUrl } = await saveFile(conn, text, base.sha, `Inhalte aktualisiert (Pflegeseite)${note ? `: ${note}` : ''}`);
      const b = { data: draft, sha };
      setBase(b);
      localStorage.setItem(BASE_KEY, JSON.stringify(b));
      setStatus({
        kind: 'ok',
        text: (
          <>
            Gespeichert. Die Website wird jetzt neu gebaut und ist in etwa 2 Minuten aktuell.{' '}
            <a href={`https://github.com/${conn.owner}/${conn.repo}/actions`} target="_blank" rel="noopener">
              Fortschritt ansehen
            </a>{' '}
            ·{' '}
            <a href={commitUrl} target="_blank" rel="noopener">
              Änderung bei GitHub
            </a>
          </>
        ),
      });
    } catch (e) {
      setStatus({ kind: 'error', text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const discard = () => {
    if (!confirm('Alle nicht veröffentlichten Änderungen verwerfen?')) return;
    setDraft(base.data);
    setStatus({ kind: 'info', text: 'Änderungen verworfen.' });
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `inhalt-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const upload = (file: File) => {
    file.text().then((t) => {
      try {
        const data = JSON.parse(t) as Obj;
        const missing = Object.keys(bundled).filter((k) => !(k in data));
        if (missing.length) throw new Error(`Es fehlen Bereiche: ${missing.join(', ')}`);
        setDraft(data);
        setStatus({ kind: 'info', text: 'Sicherung geladen. Noch nicht veröffentlicht.' });
      } catch (e) {
        setStatus({ kind: 'error', text: `Datei ungültig: ${(e as Error).message}` });
      }
    });
  };

  const sections = Object.keys(draft).filter((k) => !k.startsWith('_'));
  const totalMissing = countPlaceholders(draft);
  const siteUrl = import.meta.env.BASE_URL;

  return (
    <div className="pflege">
      <header className="topbar">
        <div>
          <h1>Pflegeseite · stark! Regenberatung</h1>
          <p className="sub">
            {dirty ? <strong className="warn">Nicht veröffentlichte Änderungen</strong> : 'Alles veröffentlicht'}
            {totalMissing > 0 && <span className="pill">{totalMissing} × [INFORMATION ERGÄNZEN] offen</span>}
          </p>
        </div>
        <div className="actions">
          <a className="btn" href={`${siteUrl}?vorschau=1`} target="_blank" rel="noopener">
            Vorschau ansehen
          </a>
          <button className="primary" onClick={publish} disabled={busy || !dirty}>
            {busy ? 'Bitte warten …' : 'Veröffentlichen'}
          </button>
          <button onClick={discard} disabled={!dirty}>
            Verwerfen
          </button>
          <button onClick={() => reload(conn, dirty && !confirm('Vom Server neu laden und eigene Änderungen verwerfen?'))}>Neu laden</button>
          <button onClick={() => setShowConn((v) => !v)}>{conn.token ? 'Verbindung ✓' : 'Verbindung einrichten'}</button>
        </div>
      </header>

      {status && (
        <p className={`status ${status.kind}`} role={status.kind === 'error' ? 'alert' : 'status'}>
          {status.text}
        </p>
      )}
      {showConn && <ConnectionPanel conn={conn} onSave={saveConn} onClose={() => setShowConn(false)} />}

      <div className="layout">
        <nav className="side" aria-label="Bereiche">
          <ul>
            {sections.map((k) => {
              const n = countPlaceholders(draft[k]);
              return (
                <li key={k}>
                  <button className={k === section ? 'active' : ''} onClick={() => setSection(k)} aria-current={k === section ? 'page' : undefined}>
                    {sectionLabels[k] ?? k}
                    {n > 0 && <span className="pill small">{n}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="side-tools">
            <button onClick={download}>Sicherung herunterladen</button>
            <label className="btn">
              Sicherung laden
              <input type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </label>
          </div>
        </nav>

        <main className="editor">
          <h2>{sectionLabels[section] ?? section}</h2>
          {section === 'kapitel' ? (
            <ChapterOrder value={draft.kapitel as unknown as Kapitel[]} onSet={(v) => onSet(['kapitel'], v as unknown as Json)} />
          ) : (
            <>
              {section === 'einstellungen' && (
                <p className="help">
                  Formspree: Formular auf formspree.io anlegen und die Adresse (z. B. https://formspree.io/f/abcdwxyz) hier eintragen.
                </p>
              )}
              {section === 'references' && (
                <p className="help">Erscheint erst, wenn unter „Kapitel & Reihenfolge“ das Häkchen bei „Referenzen“ gesetzt ist.</p>
              )}
              {section === 'services' && (
                <p className="help">Jede Leistung erscheint als Station am Fließweg in der 3D-Szene. Bekannte Kennungen mit eigenem Symbol: regenwasser, starkregen, gep, sanierung, arbeitsgruppen, koordination.</p>
              )}
              {draft[section] && typeof draft[section] === 'object' && !Array.isArray(draft[section])
                ? Object.entries(draft[section] as Obj).map(([k, v]) => <Field key={k} name={k} value={v} path={[section, k]} onSet={onSet} depth={0} />)
                : <Field name={section} value={draft[section]} path={[section]} onSet={onSet} depth={0} />}
            </>
          )}
        </main>
      </div>
      <footer className="pfoot">
        Änderungen werden automatisch in diesem Browser zwischengespeichert. Sichtbar für alle erst nach „Veröffentlichen“.
      </footer>
    </div>
  );
}
