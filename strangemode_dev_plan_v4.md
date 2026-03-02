Here is the revised v4 development plan, incorporating the architectural tweaks for Astro’s lifecycle, mobile optimization, Nginx caching, and the transition path to Level 3.

---

# strangemode.dev — Site Plan (v4)

## Vision

A dark, visually distinctive personal hub anchored by strange attractor aesthetics and a terminal-native design language. The site uses the visual vocabulary of a well-configured CLI — monospace fonts, box-drawing characters, Powerline-style glyphs, and scan-line darkness — elevated into something intentional and designed.

Navigation feels spatial. Clicking between sections shifts your perspective through an implied interior world. Midjourney-generated artwork anchors each section's environment, and GSAP orchestrates the transitions between them.

The architecture is built in two tiers. **Level 2** (current target) achieves the spatial feeling through GSAP-driven perspective transitions within Astro's static site framework, leveraging View Transitions. **Level 3** (future extension) replaces the illusion with reality — a true Three.js scene.

## Tech Stack

* **Core:** Astro (Static Site Generator) — outputs pure static HTML/CSS/JS.
* **Content:** Markdown/MDX files for all posts and projects.
* **Templating:** Astro components — HTML-first, JS only where needed.
* **Styling:** Plain CSS with custom properties.
* **Animation:** GSAP (GreenSock) for spatial transitions.
* **Visuals:** OGL (a lightweight WebGL micro-library) for the attractor. *Note: OGL is chosen over raw WebGL to make the eventual port to Three.js in Level 3 much smoother, as they share similar API paradigms.*

## Hosting on Pi

The Pi serves flat files through Nginx — no server process for the frontend, minimal overhead.

```text
Nginx (port 80/443)
  ├── strangemode.dev         → /var/www/strangemode/  (static Astro build)
  └── council.strangemode.dev → proxy_pass to Django:8000

```

## Visual Design System

Establish this first as CSS variables and reusable Astro components so every page inherits it automatically.

### Typography

* **Primary font:** MesloLGS NF (or Nerd Font fallbacks), self-hosted in `/public/fonts/`.
* **Fallback chain:** `'MesloLGS NF', 'Hack Nerd Font', 'JetBrains Mono', monospace;`

### Color Palette & TUI Elements

* **Backgrounds:** `#0d0d0f` to `#1a1a24`
* **Accents:** Cyan (`#89dceb`), Purple (`#cba6f7`), Green, Yellow, Red, Peach.
* **Structural Elements:** Unicode box-drawing (rounded preferred `╭ ╮ ╰ ╯`) and Powerline glyphs.

## Background Image System (Midjourney Art)

Each section has an associated Midjourney image. To prevent Astro from destroying the background and canvas elements during navigation, they must be hoisted outside the main content wrapper and marked with Astro's `transition:persist` directive.

### Layer Stack (in BaseLayout.astro)

```html
<div id="spatial-background-container" transition:persist>
  </div>
<canvas id="attractor-canvas" transition:persist></canvas> <main id="content-layer"> <slot />
</main>

```

### Blend Mode for the Attractor

The attractor additively glows over the Midjourney image rather than covering it.

```css
#attractor-canvas {
  position: fixed;
  inset: 0;
  z-index: 2;
  mix-blend-mode: screen;
  opacity: 0.7;
  pointer-events: none;
}

```

## Spatial Navigation System (Level 2 — GSAP + Astro)

Navigation is intercepted by Astro's `<ViewTransitions />`, but we pause the default behavior to inject coordinated GSAP animations.

### The GSAP / Astro Lifecycle Hook

We cannot let Astro swap the DOM while GSAP is animating. `transitions.js` manages this flow:

1. **Intercept:** Listen for `astro:before-preparation`.
2. **Exit Animation:** Pause Astro's swap, animate the persistent background scale/shift (1.0 $\rightarrow$ 1.08) and fade out `#content-layer`.
3. **Swap:** Resume Astro's routing to swap the `<main>` content.
4. **Enter Animation:** On `astro:page-load`, animate the background to rest (1.08 $\rightarrow$ 1.0) and fade/slide in the new `#content-layer`.

### Directional Logic

Each section is assigned a spatial direction from the splash center.

```javascript
const SECTION_MAP = {
  '/':       { x:    0, y:   0, depth: 0   },
  '/dev/':   { x:   60, y:   0, depth: 0.5 },
  '/audio/': { x:  -60, y:   0, depth: 0.5 },
  '/blog/':  { x:    0, y: -60, depth: 0.5 },
  '/work/':  { x:    0, y:  60, depth: 0.5 },
  '/misc/':  { x:    0, y:   0, depth: 1.5 },
};

```

### Hardware-Safe Parallax

Mouse movement drives subtle parallax on the splash page, but to preserve battery and prevent jank, it is restricted via media queries so it does not run on touch devices.

```javascript
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.addEventListener('mousemove', (e) => {
    // Parallax GSAP logic here
  });
}

```

## Navigation Design

* **Desktop:** ` ~ › strangemode.dev dev work blog audio misc about`
* **Hover:** Background drifts subtly toward that section's spatial direction.
* **Mobile (Fuzzy Finder):** Full-screen overlay styled as an `fzf` fuzzy-finder list. *Crucial:* This relies on tap-to-select rather than actual keyboard input to prevent the mobile virtual keyboard from resizing the `100vh` viewport and breaking WebGL/GSAP coordinates.

## Level 3 — Future Extension (Three.js Spatial World)

In Level 3, the `PageBackground.astro` implementation swaps from CSS/GSAP to delegating to a `SceneManager` class.

**Key Architecture Notes for Level 3:**

* **Canvas Placement:** The Three.js `<canvas>` must remain at `z-index: 0` with `pointer-events: none` to avoid swallowing clicks intended for the HTML UI overlay.
* **Texture Management:** Loading all high-res Midjourney WebP images simultaneously will hang the browser. Implement lazy-loading based on `SECTION_MAP` adjacency (e.g., if on `/dev/`, only preload `/`, `/work/`, and `/audio/`).
* **Attractor Migration:** The OGL points system translates directly into a Three.js `Points` object.

## Nginx Config (Optimized)

Updated to handle HTML caching appropriately so content updates push to users immediately, while retaining 1-year caching for static assets.

```nginx
server {
    listen 80;
    server_name strangemode.dev www.strangemode.dev;
    root /var/www/strangemode;
    index index.html;

    location / {
        try_files $uri $uri/index.html =404;
    }

    # Ensure Astro HTML files are never stale
    location ~* \.html$ {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
    }

    location ~* \.(woff2|webp|png|jpg|js|css)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    gzip on;
    gzip_types text/html text/css application/javascript image/svg+xml;
}

```

## Phased Implementation Plan

* **Phase 0:** Design Tokens, Midjourney generation, font subsetting.
* **Phase 1:** Foundation. Astro init, CSS variables, `BaseLayout.astro`, OGL attractor canvas with `transition:persist`. Deploy to Pi.
* **Phase 2:** Spatial Transitions. Implement `transitions.js` with `astro:before-preparation` hooks. Add hardware-safe parallax and `prefers-reduced-motion` fallbacks.
* **Phase 3:** Content Structure. Astro Content Collections, MDX setup, dynamic routes.
* **Phase 4:** Polish. RSS, Open Graph, sitemap, CSS noise overlay.
* **Phase 5:** Level 3 Migration (Future). Swap `PageBackground.astro` to Three.js `SceneManager`.

---