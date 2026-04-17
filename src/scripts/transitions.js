/**
 * Spatial Transition System
 *
 * Hooks into Astro's ViewTransitions lifecycle to:
 *   1. Pause the DOM swap while GSAP animates the background out
 *   2. Resume the swap, then animate content back in on page-load
 *   3. Crossfade the section background image
 *
 * Each section has a spatial coordinate used for directional parallax on hover.
 */

import gsap from 'gsap';

export const SECTION_MAP = {
  '/':       { x:   0, y:   0, depth: 0,   image: '/images/sections/home.webp'  },
  '/dev/':   { x:  60, y:   0, depth: 0.5, image: '/images/sections/dev.webp'   },
  '/audio/': { x: -60, y:   0, depth: 0.5, image: '/images/sections/audio.webp' },
  '/blog/':  { x:   0, y: -60, depth: 0.5, image: '/images/sections/blog.webp'  },
  '/work/':  { x:   0, y:  60, depth: 0.5, image: '/images/sections/work.webp'  },
  '/misc/':  { x:   0, y:   0, depth: 1.5, image: '/images/sections/misc.webp'  },
  '/sim/':   { x: -45, y:  45, depth: 0.5, image: '/images/sections/sim.webp'   },
};

const DURATION_EXIT  = 0.35;
const DURATION_ENTER = 0.55;
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Normalise a pathname to a SECTION_MAP key */
function sectionKey(pathname) {
  if (pathname === '/') return '/';
  const segments = pathname.split('/').filter(Boolean);
  return segments.length > 0 ? `/${segments[0]}/` : '/';
}

/** Preload an image URL so the crossfade is seamless */
function preloadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Swap the background image with a crossfade */
function crossfadeBackground(newSrc) {
  const container = document.getElementById('spatial-background-container');
  const oldImg    = document.getElementById('section-bg-img');
  if (!container || !oldImg || !newSrc) return;

  const nextImg = document.createElement('img');
  nextImg.src         = newSrc;
  nextImg.alt         = '';
  nextImg.setAttribute('aria-hidden', 'true');
  nextImg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;opacity:0.55;';

  gsap.set(nextImg, { opacity: 0 });
  container.appendChild(nextImg);

  gsap.to(nextImg, {
    opacity: 0.55,
    duration: DURATION_ENTER,
    ease: 'power2.inOut',
    onComplete: () => {
      oldImg.id = '';
      oldImg.remove();
      nextImg.id = 'section-bg-img';
    },
  });
  gsap.to(oldImg, { opacity: 0, duration: DURATION_EXIT, ease: 'power2.in' });
}

let initialized = false;

export function initTransitions() {
  if (initialized) return;
  initialized = true;

  // ── EXIT: intercept before Astro swaps the DOM ───────────────────────────
  document.addEventListener('astro:before-preparation', (e) => {
    if (REDUCED_MOTION.matches) return;

    const bg      = document.getElementById('spatial-background-container');
    const content = document.getElementById('content-layer');
    if (!bg || !content) return;

    // Hold the swap until our exit animation finishes
    const originalLoader = e.loader;
    e.loader = async () => {
      await Promise.all([
        gsap.to(bg, {
          scale: 1.06,
          duration: DURATION_EXIT,
          ease: 'power2.in',
        }),
        gsap.to(content, {
          opacity: 0,
          y: -12,
          duration: DURATION_EXIT,
          ease: 'power2.in',
        }),
      ].map(t => t));

      await originalLoader();
    };
  });

  // ── ENTER: animate in after Astro swaps the DOM ──────────────────────────
  document.addEventListener('astro:page-load', () => {
    const bg      = document.getElementById('spatial-background-container');
    const content = document.getElementById('content-layer');

    const key    = sectionKey(window.location.pathname);
    const config = SECTION_MAP[key] ?? SECTION_MAP['/'];

    // Swap background image
    crossfadeBackground(config.image);

    if (REDUCED_MOTION.matches) {
      // Instant state reset for reduced-motion preference
      if (bg)      gsap.set(bg,      { scale: 1 });
      if (content) gsap.set(content, { opacity: 1, y: 0 });
      return;
    }

    // Settle background scale back to 1
    if (bg) {
      gsap.to(bg, {
        scale: 1,
        duration: DURATION_ENTER,
        ease: 'power3.out',
      });
    }

    // Fade + slide in new content
    if (content) {
      gsap.fromTo(content,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: DURATION_ENTER, ease: 'power3.out', clearProps: 'all' }
      );
    }
  });
}

// ── HOVER PARALLAX: directional bg drift toward each section ───────────────
export function initNavParallax() {
  const bg = document.getElementById('spatial-background-container');
  if (!bg) return;

  return {
    onEnter(sectionPath) {
      if (REDUCED_MOTION.matches) return;
      const config = SECTION_MAP[sectionPath] ?? SECTION_MAP['/'];
      gsap.to(bg, {
        x: config.x * 0.05,
        y: config.y * 0.05,
        duration: 0.6,
        ease: 'power2.out',
      });
    },
    onLeave() {
      if (REDUCED_MOTION.matches) return;
      gsap.to(bg, { x: 0, y: 0, duration: 0.8, ease: 'power3.out' });
    },
  };
}
