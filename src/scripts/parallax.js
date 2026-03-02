/**
 * Hardware-Safe Mouse Parallax
 *
 * Only active on the splash (/) page for pointer devices.
 * Uses GSAP quickSetter for 60fps performance without layout thrash.
 */

import gsap from 'gsap';

let active = false;
let cleanup = null;

export function initParallax() {
  // Only run on pointer devices — prevents battery drain on touch/mobile
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Only on the splash page
  if (window.location.pathname !== '/') return;
  if (active) return;

  const bg = document.getElementById('spatial-background-container');
  if (!bg) return;

  const setX = gsap.quickSetter(bg, 'x', 'px');
  const setY = gsap.quickSetter(bg, 'y', 'px');

  const STRENGTH = 14; // max pixel shift
  const LERP     = 0.06;

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let rafId = null;

  function onMouseMove(e) {
    // Normalise to -1 .. 1 from screen centre
    targetX = ((e.clientX / window.innerWidth)  - 0.5) * -STRENGTH;
    targetY = ((e.clientY / window.innerHeight) - 0.5) * -STRENGTH;
  }

  function tick() {
    rafId = requestAnimationFrame(tick);
    currentX += (targetX - currentX) * LERP;
    currentY += (targetY - currentY) * LERP;
    setX(currentX);
    setY(currentY);
  }

  document.addEventListener('mousemove', onMouseMove);
  tick();
  active = true;

  cleanup = () => {
    document.removeEventListener('mousemove', onMouseMove);
    if (rafId) cancelAnimationFrame(rafId);
    gsap.set(bg, { x: 0, y: 0 });
    active = false;
    cleanup = null;
  };
}

export function destroyParallax() {
  if (cleanup) cleanup();
}
