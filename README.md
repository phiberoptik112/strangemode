# strangemode.dev

A dark, terminal-aesthetic personal hub built with Astro. Features a live OGL strange attractor, GSAP spatial page transitions, and a Midjourney-backed section background system. Served as a static site on a Raspberry Pi via Nginx (or Docker).

---

## Tech Stack

| Layer | Choice |
| :--- | :--- |
| Framework | [Astro 5](https://astro.build) — static output |
| Animation | [GSAP](https://gsap.com) — spatial transitions, parallax |
| WebGL | [OGL](https://github.com/oframe/ogl) — Lorenz attractor point cloud |
| Content | Markdown / MDX via Astro Content Collections |
| Fonts | MesloLGS NF (self-hosted woff2) |
| Styling | Plain CSS with custom properties |
| Serving | Nginx on Raspberry Pi, optionally containerised with Docker |

---

## Project Structure

```
strangemodeDev_site/
├── docker/
│   └── nginx.conf              # Nginx config baked into the Docker image
├── public/
│   ├── fonts/                  # MesloLGS NF woff2 files (Regular, Bold, Italic, Bold Italic)
│   └── images/
│       ├── sections/           # Midjourney WebP backgrounds — drop files here:
│       │   ├── home.webp       #   /
│       │   ├── dev.webp        #   /dev/
│       │   ├── audio.webp      #   /audio/
│       │   ├── blog.webp       #   /blog/
│       │   ├── work.webp       #   /work/
│       │   └── misc.webp       #   /misc/
│       ├── noise.png           # CSS noise overlay texture
│       └── og-default.webp     # Default Open Graph image
├── src/
│   ├── components/
│   │   ├── Nav.astro           # Terminal prompt nav (desktop) + fzf overlay (mobile)
│   │   └── TuiBox.astro        # Unicode box-drawing border component (╭─╮ / ╰─╯)
│   ├── content/
│   │   ├── config.ts           # Astro Content Collection schemas
│   │   ├── blog/               # Blog posts (.md / .mdx)
│   │   ├── dev/                # Dev notes (.md / .mdx)
│   │   └── work/               # Work / project write-ups (.md / .mdx)
│   ├── layouts/
│   │   ├── BaseLayout.astro    # Root layout: layer stack, OG meta, ViewTransitions
│   │   └── PostLayout.astro    # Single post layout with prose styles
│   ├── pages/
│   │   ├── index.astro         # Splash /
│   │   ├── dev/                # /dev/ index + [slug]
│   │   ├── blog/               # /blog/ index + [slug]
│   │   ├── work/               # /work/ index + [slug]
│   │   ├── audio/              # /audio/ index
│   │   ├── misc/               # /misc/ index
│   │   └── rss.xml.js          # RSS feed (blog + dev)
│   ├── scripts/
│   │   ├── attractor.js        # OGL Lorenz attractor — init() / destroy()
│   │   ├── transitions.js      # GSAP lifecycle hooks + SECTION_MAP + bg crossfade
│   │   └── parallax.js         # Hardware-safe mouse parallax (splash / pointer only)
│   └── styles/
│       ├── global.css          # Design tokens, @font-face, base reset, layer stack
│       └── section.css         # Shared styles for section index pages
├── .dockerignore
├── .gitignore
├── Dockerfile                  # Multi-stage: Node 20 builder → Nginx 1.27 server
├── docker-compose.yml          # Local dev (port 8080)
├── docker-compose.prod.yml     # Pi production overrides (loopback-only bind)
├── astro.config.mjs
├── deploy.sh                   # rsync or Docker deploy to Pi
├── nginx.conf                  # Pi Nginx config (Mode A: flat files / Mode B: Docker proxy)
└── package.json
```

---

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Dev server at http://localhost:4321
npm run build        # Build to dist/
npm run preview      # Preview the dist/ build locally
```

---

## Adding Content

Content lives in `src/content/`. Each file needs frontmatter matching the collection schema:

```markdown
---
title: "Post title"
description: "Short description shown in listings and meta tags."
pubDate: 2026-03-01
tags: ["tag-one", "tag-two"]
---

Your content here.
```

| Collection | Directory | Route |
| :--- | :--- | :--- |
| blog | `src/content/blog/` | `/blog/[slug]/` |
| dev | `src/content/dev/` | `/dev/[slug]/` |
| work | `src/content/work/` | `/work/[slug]/` |

MDX is supported — install any Astro-compatible remark/rehype plugins as needed.

---

## Section Background Images

Copy your Midjourney `.webp` files into `public/images/sections/` using these exact filenames (the transition system maps them by name):

```
public/images/sections/
  home.webp   audio.webp
  dev.webp    blog.webp
  work.webp   misc.webp
```

Target: `1920×1080`, exported at ~80% WebP quality.

---

## Deployment

### Mode A — rsync (no Docker)

```bash
./deploy.sh                        # deploys to pi@strangemode.dev
./deploy.sh pi@192.168.1.42        # deploys to a custom host
```

Builds the Astro project and rsyncs `dist/` to `/var/www/strangemode/` on the Pi. The Pi Nginx config (`nginx.conf`) serves the flat files directly.

### Mode B — Docker

```bash
./deploy.sh --docker               # builds arm64 image, ships to pi@strangemode.dev
./deploy.sh --docker pi@192.168.1.42
```

Builds a `linux/arm64` image via `docker buildx`, tarballs it, `scp`s it to the Pi, loads it, and restarts the container with `docker compose`. Switch the Pi Nginx config from Mode A to Mode B (see comments in `nginx.conf`) to proxy through to the container.

### AcousticSim (`/acoustic_sim/`)

AcousticSim is a separate Vite app ([`phiberoptik112/acoustic_sim`](https://github.com/phiberoptik112/acoustic_sim)). It is **not** bundled into the Astro `dist/`. On the Pi:

1. Copy this repo (or at least `scripts/`) to the server if needed.
2. Run `scripts/deploy-acoustic-sim.sh` — clones/updates the GitHub repo, applies the patch under `scripts/acoustic_sim_patch/` (build fixes + `base: '/acoustic_sim/'`), runs `npm ci && npm run build`, and rsyncs `dist/` to `/var/www/acoustic_sim_site/acoustic_sim/` by default.
3. Ensure the **outer** Pi Nginx site includes the `location /acoustic_sim/` block from `nginx.conf` in this repo (second filesystem root). Reload Nginx.

The Astro hub page at `/sim/` links visitors to the app.

#### Local Docker run

```bash
docker compose up          # builds and runs at http://localhost:8080
docker compose down
```

---

## Architecture Notes

- `#spatial-background-container` and `#attractor-canvas` are marked `transition:persist` so they survive Astro's ViewTransitions DOM swaps. Only `#content-layer` is replaced on navigation.
- The OGL renderer is destroyed before each navigation and re-initialised on `astro:page-load`. The canvas element itself persists.
- Mouse parallax on the splash page is guarded by `(hover: hover) and (pointer: fine)` — it does not run on touch or mobile devices.
- The mobile nav uses tap-to-select only (no `<input>`) to prevent the virtual keyboard from collapsing the `100dvh` WebGL viewport.
- `prefers-reduced-motion` is respected throughout — all GSAP animations skip to their end state instantly.
- Level 3 (Three.js `SceneManager`) is a planned future migration. OGL was chosen specifically because its API maps cleanly onto Three.js primitives.
