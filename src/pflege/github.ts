/**
 * Minimaler GitHub-Zugriff für die Pflegeseite: Datei lesen und speichern
 * (Contents-API). Der Zugangsschlüssel (Token) bleibt im Browser.
 */
export interface Connection {
  owner: string;
  repo: string;
  branch: string;
  path: string;
  token: string;
}

function toBase64(text: string) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function fromBase64(b64: string) {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function headers(c: Connection): HeadersInit {
  const h: Record<string, string> = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (c.token) h.Authorization = `Bearer ${c.token}`;
  return h;
}

const url = (c: Connection) =>
  `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${c.path.split('/').map(encodeURIComponent).join('/')}`;

export class GitHubError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function explain(status: number, fallback: string) {
  if (status === 401) return 'Der Zugangsschlüssel ist ungültig oder abgelaufen.';
  if (status === 403) return 'Keine Berechtigung. Hat der Zugangsschlüssel „Contents: Read and write“ für dieses Repository?';
  if (status === 404) return 'Repository, Branch oder Datei nicht gefunden (oder der Schlüssel hat keinen Zugriff darauf).';
  if (status === 409) return 'Die Datei wurde inzwischen an anderer Stelle geändert. Bitte neu laden.';
  if (status === 422) return 'GitHub hat die Änderung abgelehnt (veralteter Stand?). Bitte neu laden.';
  return fallback;
}

export async function loadFile(c: Connection): Promise<{ text: string; sha: string }> {
  const res = await fetch(`${url(c)}?ref=${encodeURIComponent(c.branch)}`, { headers: headers(c), cache: 'no-store' });
  if (!res.ok) throw new GitHubError(res.status, explain(res.status, `Laden fehlgeschlagen (${res.status}).`));
  const json = await res.json();
  return { text: fromBase64(json.content), sha: json.sha };
}

export async function saveFile(c: Connection, text: string, sha: string, message: string): Promise<{ sha: string; commitUrl: string }> {
  const res = await fetch(url(c), {
    method: 'PUT',
    headers: { ...headers(c), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: toBase64(text), sha, branch: c.branch }),
  });
  if (!res.ok) throw new GitHubError(res.status, explain(res.status, `Speichern fehlgeschlagen (${res.status}).`));
  const json = await res.json();
  return { sha: json.content.sha, commitUrl: json.commit.html_url };
}
