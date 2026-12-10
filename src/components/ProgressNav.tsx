import { chapters } from '../config/site';
import { goToChapter } from '../lib/navigation';
import { useChapter } from './Presentation';

export function ProgressNav() {
  const active = useChapter();
  return (
    <nav className="progress-nav" aria-label="Kapitel-Fortschritt">
      <ol>
        {chapters.map((c, i) => (
          <li key={c.id}>
            <button onClick={() => goToChapter(i)} aria-current={i === active ? 'step' : undefined} aria-label={`${i + 1}. ${c.title}`}>
              <span className="label" aria-hidden="true">
                {c.title}
              </span>
              <span className="dot" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
