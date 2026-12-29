import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { isPreview, ui } from './content';
import { chapters, type ChapterId } from './config/site';
import { useQualityTier } from './lib/quality';
import { useScrollDirector } from './lib/useScrollDirector';
import { PresentationProvider } from './components/Presentation';
import { Header } from './components/Header';
import { ProgressNav } from './components/ProgressNav';
import { Footer } from './components/Footer';
import { Hero } from './chapters/Hero';
import { Storm } from './chapters/Storm';
import { WaterPath } from './chapters/WaterPath';
import { Services } from './chapters/Services';
import { Role } from './chapters/Role';
import { Sponge } from './chapters/Sponge';
import { Spiegel } from './chapters/Spiegel';
import { Process } from './chapters/Process';
import { References } from './chapters/References';
import { GuideTeaser } from './chapters/GuideTeaser';
import { About } from './chapters/About';
import { Contact } from './chapters/Contact';

/** Kapitel-Komponenten; die Reihenfolge kommt aus inhalt.json → kapitel */
const chapterComponents: Record<ChapterId, ComponentType<{ staticMode: boolean }>> = {
  start: Hero,
  himmel: Storm,
  'weg-des-wassers': WaterPath,
  leistungen: Services,
  schwammstadt: Sponge,
  rolle: Role,
  arbeitsweise: Process,
  'starkregen-spiegel': Spiegel,
  referenzen: References,
  leitfaden: GuideTeaser,
  'ueber-uns': About,
  kontakt: Contact,
};

// 3D-Szene wird getrennt geladen: Text ist sofort da, die Szene folgt.
const Experience = lazy(() => import('./scene/Experience'));

export default function App() {
  const tier = useQualityTier();
  useScrollDirector(tier);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('tier-high', 'tier-low', 'tier-static');
    root.classList.add(`tier-${tier}`);
  }, [tier]);

  // Direkter Aufruf mit #anker → zum Kapitel springen
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <PresentationProvider>
      <a className="skip-link" href="#inhalt">
        {ui.skipLink}
      </a>
      {tier === 'static' ? (
        <div className="static-backdrop" aria-hidden="true" />
      ) : (
        <Suspense fallback={<div className="static-backdrop" aria-hidden="true" />}>
          <Experience tier={tier} />
        </Suspense>
      )}
      {isPreview && (
        <div className="preview-banner" role="status">
          Vorschau – unveröffentlichter Entwurf aus der Pflegeseite
        </div>
      )}
      <Header />
      <ProgressNav />
      <main id="inhalt" tabIndex={-1}>
        {chapters.map(({ id }) => {
          const C = chapterComponents[id];
          return <C key={id} staticMode={tier === 'static'} />;
        })}
      </main>
      <Footer />
    </PresentationProvider>
  );
}
