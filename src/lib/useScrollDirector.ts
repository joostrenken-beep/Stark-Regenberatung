import { useLayoutEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { chapters } from '../config/site';
import type { QualityTier } from '../config/scenes';
import { sceneState, setChapter } from './store';
import './navigation';

/**
 * Ebene 3: übersetzt die Scroll-Position (GSAP ScrollTrigger) in die
 * Kapitelposition `s` für die 3D-Kamerafahrt und steuert die Text-Animationen.
 */
export function useScrollDirector(tier: QualityTier) {
  useLayoutEffect(() => {
    let tops: number[] = [];
    let heights: number[] = [];
    const measure = () => {
      const els = chapters.map((c) => document.getElementById(c.id));
      tops = els.map((el) => (el ? el.getBoundingClientRect().top + window.scrollY : 0));
      heights = els.map((el) => Math.max(1, el?.offsetHeight ?? 1));
    };
    const update = () => {
      const y = window.scrollY;
      let s = 0;
      for (let i = 0; i < tops.length; i++) s += Math.min(1, Math.max(0, (y - tops[i]) / heights[i]));
      sceneState.s = s;
      const mid = y + window.innerHeight * 0.45;
      let active = 0;
      for (let i = 0; i < tops.length; i++) if (mid >= tops[i]) active = i;
      setChapter(active);
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.addEventListener('refreshInit', measure);
      measure();
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: update });
      update();

      if (tier === 'static') return;

      // Einblenden von Textflächen
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          y: 48,
          duration: 1.1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
        });
      });

      // Hero-Claim Zeile für Zeile
      gsap.from('.hero h1 span', { autoAlpha: 0, y: 40, duration: 1.2, ease: 'power3.out', stagger: 0.22, delay: 0.2 });
      gsap.from('.hero [data-hero-fade]', { autoAlpha: 0, y: 20, duration: 1, ease: 'power2.out', delay: 0.9, stagger: 0.15 });

      // Leistungs-Karten: Station in der 3D-Szene hervorheben
      gsap.utils.toArray<HTMLElement>('[data-station]').forEach((el) => {
        const idx = Number(el.dataset.station);
        ScrollTrigger.create({
          trigger: el,
          start: 'top 60%',
          end: 'bottom 40%',
          onToggle: (self) => {
            if (self.isActive) sceneState.station = idx;
            else if (sceneState.station === idx) sceneState.station = -1;
          },
        });
        gsap.from(el.querySelector('.panel'), {
          autoAlpha: 0,
          x: idx % 2 ? 60 : -60,
          scale: 0.96,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 75%', toggleActions: 'play none none reverse' },
        });
      });

      // Rollen-Grafik
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.role-diagram-wrap', start: 'top 75%', toggleActions: 'play none none reverse' } });
      tl.from('.role-diagram-wrap .node', { autoAlpha: 0, scale: 0.6, transformOrigin: '50% 50%', duration: 0.7, ease: 'back.out(1.6)', stagger: 0.15 })
        .from('.role-diagram-wrap .link', { autoAlpha: 0, duration: 0.6, stagger: 0.1 }, '-=0.2')
        .from('.role-diagram-wrap .link-label', { autoAlpha: 0, y: 8, duration: 0.5, stagger: 0.1 }, '-=0.3');
    });

    const ro = new ResizeObserver(() => ScrollTrigger.refresh());
    ro.observe(document.body);
    return () => {
      ro.disconnect();
      ScrollTrigger.removeEventListener('refreshInit', measure);
      ctx.revert();
    };
  }, [tier]);
}
