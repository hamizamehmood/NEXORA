import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let registered = false;

function ensureGsap() {
  if (!registered && typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Scroll-triggered entrance for sections, cards, and media.
 * Elements with `.reveal-child` slide/fade in as they enter the viewport.
 * Containers with `.reveal-stagger` animate their direct children sequentially.
 * Elements with `.parallax-media` subtly glide on scroll.
 */
export function useGsapReveal(options = {}) {
  const ref = useRef(null);
  const { y = 36, duration = 0.78, childSelector = '.reveal-child' } = options;

  useEffect(() => {
    ensureGsap();
    const root = ref.current;
    if (!root) return undefined;

    const reduce = prefersReducedMotion();
    const singles = Array.from(root.querySelectorAll(childSelector));
    const staggerGroups = Array.from(root.querySelectorAll('.reveal-stagger'));
    const parallaxNodes = Array.from(root.querySelectorAll('.parallax-media'));

    if (reduce) {
      gsap.set(singles, { opacity: 1, y: 0, clearProps: 'transform' });
      staggerGroups.forEach((group) => {
        gsap.set(group.children, { opacity: 1, y: 0, scale: 1, clearProps: 'transform' });
      });
      return undefined;
    }

    const ctx = gsap.context(() => {
      singles.forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y },
          {
            opacity: 1,
            y: 0,
            duration,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 89%',
              once: true,
            },
          },
        );
      });

      staggerGroups.forEach((group) => {
        const children = Array.from(group.children);
        if (!children.length) return;
        gsap.fromTo(
          children,
          { opacity: 0, y: 28, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: group,
              start: 'top 88%',
              once: true,
            },
          },
        );
      });

      parallaxNodes.forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -4 },
          {
            yPercent: 4,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          },
        );
      });
    }, root);

    const timer = setTimeout(() => ScrollTrigger.refresh(), 120);

    return () => {
      clearTimeout(timer);
      ctx.revert();
    };
  }, [y, duration, childSelector]);

  return ref;
}

/** Immediate staggered entrance on hero mount (above the fold). */
export function useGsapHero() {
  const ref = useRef(null);

  useEffect(() => {
    ensureGsap();
    const root = ref.current;
    if (!root) return undefined;

    const items = root.querySelectorAll('.hero-reveal');
    if (!items.length) return undefined;

    if (prefersReducedMotion()) {
      gsap.set(items, { opacity: 1, y: 0, clearProps: 'transform' });
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        items,
        { opacity: 0, y: 26 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.1,
          ease: 'power3.out',
          delay: 0.06,
          clearProps: 'transform',
        },
      );
    }, root);

    return () => ctx.revert();
  }, []);

  return ref;
}

/** Smooth animation whenever a tab or active division changes. */
export function useGsapTabTransition(dep) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return undefined;

    const tween = gsap.fromTo(
      el,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform' },
    );

    return () => tween.kill();
  }, [dep]);

  return ref;
}
