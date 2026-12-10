import { role } from '../content';
import { colors } from '../config/tokens';
import { Chapter, Eyebrow } from '../components/Chapter';

type P = { x: number; y: number; r: number };

function Node({ p, title, sub, highlight = false }: { p: P; title: string; sub: string; highlight?: boolean }) {
  const lines = sub.split(' · ');
  return (
    <g className="node">
      {highlight && <circle className="pulse" cx={p.x} cy={p.y} r={p.r} fill="none" stroke={colors.accent} strokeWidth="2" />}
      <circle cx={p.x} cy={p.y} r={p.r} fill={highlight ? colors.brandDark : 'rgba(5,20,42,0.85)'} stroke={highlight ? colors.accent : colors.brandLight} strokeWidth={highlight ? 3 : 2} />
      <text x={p.x} y={p.y - 6} textAnchor="middle" className="node-title" style={{ ...(highlight ? { fill: colors.accent } : {}), fontSize: title.length > 10 ? 17 : 22 }}>
        {title}
      </text>
      {lines.map((l, i) => (
        <text key={l} x={p.x} y={p.y + 16 + i * 16} textAnchor="middle" className="node-sub">
          {l}
        </text>
      ))}
    </g>
  );
}

function Diagram({ vertical }: { vertical: boolean }) {
  const d = role.diagram;
  const [w, h] = vertical ? [320, 600] : [700, 320];
  const L: P = vertical ? { x: 160, y: 90, r: 70 } : { x: 105, y: 160, r: 82 };
  const C: P = vertical ? { x: 160, y: 300, r: 82 } : { x: 350, y: 160, r: 92 };
  const R: P = vertical ? { x: 160, y: 510, r: 70 } : { x: 595, y: 160, r: 82 };
  const off = 16;
  // Verbindungen: hin (Anforderungen) und zurück (Ergebnisse)
  const seg = (a: P, b: P, o: number) =>
    vertical ? `M${a.x + o},${a.y + a.r + 6} L${b.x + o},${b.y - b.r - 6}` : `M${a.x + a.r + 6},${a.y + o} L${b.x - b.r - 6},${b.y + o}`;
  return (
    <svg className="role-diagram" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={d.ariaLabel}>
      <defs>
        <marker id={`arrow-${vertical ? 'v' : 'h'}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={colors.brandLight} />
        </marker>
      </defs>
      {[
        [L, C],
        [C, R],
      ].map(([a, b], i) => (
        <g className="link" key={i}>
          <path className="flow-line" d={seg(a, b, -off)} stroke={colors.brandLight} strokeWidth="2.5" fill="none" markerEnd={`url(#arrow-${vertical ? 'v' : 'h'})`} />
          <path className="flow-line rev" d={seg(a, b, off)} stroke={colors.accent} strokeWidth="2.5" fill="none" markerStart={`url(#arrow-${vertical ? 'v' : 'h'})`} />
        </g>
      ))}
      <Node p={L} title={d.left.title} sub={d.left.sub} />
      <Node p={C} title={d.center.title} sub={d.center.sub} highlight />
      <Node p={R} title={d.right.title} sub={d.right.sub} />
      {!vertical && (
        <>
          <text className="link-label node-sub" x={350} y={36} textAnchor="middle">
            → {d.toRight}
          </text>
          <text className="link-label node-sub" x={350} y={298} textAnchor="middle">
            ← {d.toLeft}
          </text>
        </>
      )}
      {vertical && (
        <>
          <text className="link-label node-sub" x={250} y={200} textAnchor="middle">
            ↓ {d.toRight}
          </text>
          <text className="link-label node-sub" x={70} y={410} textAnchor="middle">
            ↑ {d.toLeft}
          </text>
        </>
      )}
    </svg>
  );
}

/** Kapitel 5 – stark! Regenberatung als Bindeglied zwischen Kommune und Auftragnehmer. */
export function Role() {
  return (
    <Chapter id="rolle">
      <div className="chapter-inner role-grid">
        <div className="panel" data-reveal>
          <Eyebrow id="rolle">{role.eyebrow}</Eyebrow>
          <h2 id="rolle-title">{role.title}</h2>
          {role.text.map((t, i) => (
            <p key={i} className={i === 0 ? 'lead' : undefined}>
              {t}
            </p>
          ))}
        </div>
        <div className="panel role-diagram-wrap">
          <div className="hide-mobile">
            <Diagram vertical={false} />
          </div>
          <div className="show-mobile">
            <Diagram vertical />
          </div>
        </div>
      </div>
    </Chapter>
  );
}
