import { lazy, Suspense, useEffect } from 'react';
import { ui } from './content';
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
import { GuideTeaser } from './chapters/GuideTeaser';
import { About } from './chapters/About';
import { Contact } from './chapters/Contact';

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
      <Header />
      <ProgressNav />
      <main id="inhalt" tabIndex={-1}>
        <Hero staticMode={tier === 'static'} />
        <Storm />
        <WaterPath />
        <Services />
        <Sponge />
        <Role />
        <Process />
        <Spiegel />
        <GuideTeaser />
        <About />
        <Contact />
      </main>
      <Footer />
    </PresentationProvider>
  );
}
