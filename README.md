<div align="center">

# NEXUS

### An interactive 3D developer portfolio, where a robot walks you through my work.

Explore a neon-grid world, click a hologram panel (or use the navbar), and watch the robot travel to that section before a glass pop-up opens with the content.

[**Live Demo**](https://YOUR-DOMAIN.pages.dev) · [**Admin Demo**](#admin-dashboard) · [**Architecture**](#architecture) · [**Get in touch**](#about-the-author)

![React](https://img.shields.io/badge/React_18-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare_Pages-F38020?logo=cloudflare&logoColor=white)

<!-- Replace with a real screenshot or a 10-second GIF: the single most effective thing in this README -->
<img src="docs/screenshots/hero.png" alt="NEXUS: robot standing on a neon grid floor surrounded by floating navigation panels" width="860" />

</div>

---

## Why this project exists

Most portfolios are a list of links. I wanted one that **shows** how I build: real-time 3D, a typed full-stack data layer, a secure admin panel, accessibility, and performance budgeting, all in one product I actually use to manage my own content.

**For recruiters in a hurry:** the 60-second tour is [What to look at](#what-to-look-at-in-60-seconds).

---

## Highlights

|                                      |                                                                                                                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Interactive 3D world**             | A procedurally modelled robot walks across a shader-driven neon grid floor to the section you choose. Seven hologram stations act as 3D navigation.        |
| **One navigation model, two inputs** | Click a 3D panel _or_ use the glass navbar. Both drive the same state machine: route change → robot travels → pop-up opens on arrival.                     |
| **Deep-linkable**                    | Every section has a real URL (`/projects`, `/projects/my-slug`, `/contact`), so links can be shared and the back button works.                             |
| **Synthesized sound design**         | Ambient hum, hover ticks, whoosh, arrival chime and UI sounds are generated with the Web Audio API. Zero audio files shipped. Opt in or out on entry.      |
| **Content managed without code**     | A full admin dashboard (projects, profile, skills, experience, socials, messages, moderation, analytics). Update the site without touching the repository. |
| **Secure by design**                 | Row Level Security on every table, insert-only public forms with database-level validation and rate limiting, and no secrets in the frontend.              |
| **Accessible & resilient**           | Keyboard-reachable navigation, visible focus, `prefers-reduced-motion` support, and a graceful fallback when WebGL is unavailable or crashes.              |

---

## What to look at in 60 seconds

1. **Enter the world**, then click **Project** on the navbar. The robot turns, travels and stops on its docking pad before the pop-up opens.
2. Open a project and **copy the URL**. Paste it in a new tab: it deep-links straight back.
3. Toggle sound with the speaker button in the navbar.
4. Enable _Reduce motion_ in your OS settings and reload. Navigation becomes instant and the world stops animating.
5. Visit `/admin` to see the content-management side (log in with your own account, see [setup](#getting-started)).

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React 18 + TypeScript] --> R[React Router<br/>URL = source of truth]
    R --> H[Hub state machine]
    H -->|target + nav id| W[React Three Fiber world<br/>lazy-loaded chunk]
    H --> P[Glass pop-up + section content]
    H --> S[Web Audio SFX]
  end
  P -->|anon key + RLS| SB[(Supabase<br/>PostgreSQL · Auth · Storage)]
  A[Admin dashboard] -->|authenticated + is_admin| SB
  SB --- RLS{{Row Level Security<br/>constraints · rate-limit triggers}}
  CF[Cloudflare Pages] --> Browser
```

### The navigation state machine

```
URL changes ──► close current pop-up ──► robot receives target (x, z, navId)
                                                │
                       animate on ◄─────────────┴─────────────► reduced motion / no WebGL
                 ease toward pad, face direction,                   snap to pad instantly
                 tilt, swing hands, hum pitch follows speed
                                                │
                              arrival (matching navId only) ──► chime + pop-up opens
```

A navigation id guards against stale arrivals: if you click a second station mid-walk, the first arrival is ignored.

---

## Engineering decisions worth discussing

- **URL as the single source of truth.** Sections are derived from the route, not duplicated in local state, so deep links, back/forward and navbar/3D clicks all behave identically.
- **3D is code-split.** `three`, React Three Fiber and drei live in a lazy chunk. The app shell is ~120 kB gzipped; the 3D world (~270 kB gzipped) loads only when the scene mounts. A build-time check showed that forcing a manual vendor chunk caused it to be preloaded eagerly, so the config deliberately relies on dynamic-import splitting instead.
- **Procedural floor shader.** The grid is a single plane with a fragment shader: derivative-based anti-aliased lines at two scales, a travelling pulse, and distance fade. No textures.
- **No asset pipeline required.** The robot is built from primitives and sound from oscillators and filtered noise, so the repo has no binary assets. A glTF model can replace the robot without changing movement logic (see [Customising](#customising)).
- **Responsive 3D layout.** Station positions come from an ellipse computed from the viewport aspect ratio, and the camera distance is derived from the visible frustum, so the ring fits on phones and ultrawide screens.
- **Generic admin CRUD.** One typed `<Crud>` component, configured by field definitions, edits projects, profile, skills, experience and socials (including image upload to Storage).
- **Resilience over spectacle.** An error boundary around the canvas switches to a flat menu on failure, so content is never locked behind WebGL.

---

## Security model

Security is enforced in the **database**, not just the UI.

- **Row Level Security enabled on all tables.** Public visitors can read only published projects, approved guestbook entries and public profile content.
- **Insert-only public forms.** Anonymous users can insert messages and comments but cannot read them back. Policies force `status = 'new' | 'pending'`, so nobody can self-approve a comment.
- **Validation at the data layer.** `CHECK` constraints on lengths, an email regex and slug format; frontend validation is only a convenience.
- **Database rate limiting.** A `BEFORE INSERT` trigger caps submissions per hour (globally, and per email for messages). A honeypot field catches naive bots.
- **Admin authorization.** `is_admin()` is a `SECURITY DEFINER` function checked by every write policy. The `admins` table has RLS enabled with _no_ policies, so it is unreachable through the API.
- **No secrets in the client.** Only the Supabase anon key is used; the service-role key is never referenced.
- **Storage policies.** Public read, admin-only write on the media bucket.

---

## Accessibility & performance

- Every 3D station has a keyboard-accessible navbar equivalent; the canvas itself is `aria-hidden`.
- Visible focus outlines, `role="dialog"` pop-ups with focus moved in on open and restored on close, `Esc` to close.
- `prefers-reduced-motion`: no floating, no travel animation, instant pop-ups, static floor.
- Pixel ratio is capped, text uses a locally hosted font (no runtime CDN fetch for 3D labels), images are lazy-loaded with explicit dimensions.
- Per-route `<title>`, description and Open Graph tags, generated `sitemap.xml` (including project URLs) and `robots.txt`.

> **Honest limitation:** this is a client-rendered SPA. Search engines can render it, but social link previews cannot read dynamic Open Graph tags. Static prerendering is on the roadmap.

---

## Tech stack

| Layer    | Tools                                                   |
| -------- | ------------------------------------------------------- |
| Frontend | React 18, TypeScript (strict), Vite, React Router       |
| 3D       | Three.js, React Three Fiber, drei, custom GLSL          |
| Audio    | Web Audio API (synthesized)                             |
| Backend  | Supabase: PostgreSQL, Auth, Storage, Row Level Security |
| Hosting  | Cloudflare Pages + Supabase                             |
| Tooling  | Git, GitHub, VS Code, Figma, Blender                    |

---

## Project structure

```
src/
├─ hub/                 # The 3D experience
│  ├─ Hub.tsx           # Orchestrates route ↔ robot ↔ pop-up ↔ sound
│  ├─ World.tsx         # Canvas, stations, camera rig
│  ├─ Robot.tsx         # Procedural robot + movement controller
│  ├─ Floor.tsx         # Neon grid shader
│  ├─ Popup.tsx         # Glass dialog
│  ├─ sfx.ts            # Web Audio sound design
│  └─ sections.ts       # Section registry + responsive layout maths
├─ sections/Content.tsx # Content rendered inside the pop-up
├─ pages/admin/         # Dashboard: generic CRUD, inbox, moderation, stats
└─ lib/                 # Supabase client, data hook, meta/SEO helpers
supabase/
├─ schema.sql           # Tables, RLS, constraints, triggers, storage
└─ seed.sql             # Sample content
scripts/generate-sitemap.mjs
```

---

## Getting started

**Prerequisites:** Node 20+, a free [Supabase](https://supabase.com) project.

```bash
git clone https://github.com/ahmadhusin2340304028-sys/nexus-portofolio.git
cd nexus-portfolio
npm install
cp .env.example .env.local      # add your Supabase URL + anon key
npm run dev                     # http://localhost:5173
```

### Database

1. In the Supabase SQL Editor, run `supabase/schema.sql`, then `supabase/seed.sql`.
2. **Authentication → Users → Add user** with your email _and password_ (this is your admin login).
3. Make that account an admin:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```
4. Disable public sign-ups under Authentication settings.

### Admin dashboard

Open `/admin` and sign in. From there you can manage projects, profile, skills, experience, social links, read messages, moderate guestbook entries and view basic visitor statistics.

### Build & deploy

```bash
npm run build     # typecheck + production build + sitemap
```

Cloudflare Pages: build command `npm run build`, output `dist`, and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SITE_URL`, `NODE_VERSION=20`.

---

## Customising

- **Colours & type:** CSS variables at the top of `src/styles.css`.
- **Add a section:** add an entry to `SECTIONS` in `src/hub/sections.ts` and a case in `Hub.tsx`.
- **Use your own robot:** export a `.glb`, then replace the meshes inside `<group ref={tilt}>` in `Robot.tsx` with `<primitive object={useGLTF('/robot.glb').scene} />`. Movement, tilt and facing keep working.

---

## Roadmap

- [ ] Static prerendering for social previews
- [ ] Bloom/glow post-processing with a low-power toggle
- [ ] Glow-up of the robot via a sculpted glTF model with skeletal animation
- [ ] Bilingual content (EN / ID)
- [ ] Realtime visitor chat (Supabase Realtime)
- [ ] AI portfolio assistant

---

## About the author

**Ahmad Husin**: Full-Stack | Mobile Developer based in Tarakan, Indonesia.

[Portfolio](https://YOUR-DOMAIN.pages.dev) · [LinkedIn](https://linkedin.com/in/YOUR-USERNAME) · [GitHub](https://github.com/YOUR-USERNAME) · [Email](mailto:ahmadhusin.2340304028@gmail.com)

_Open to opportunities. If you are hiring, I would love to talk._

---

<div align="center">

Licensed under the [MIT License](LICENSE) · Built with care, curiosity and a lot of coffee.

</div>
