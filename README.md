# ASCII PASSTHRU

**English** · [繁體中文](./README.zh-TW.md)

> An **interactive ASCII compositor on a collectible 3D card**: live sources become glyph grids on a physical card you can tilt, zoom, and inspect

**This project is released under the MIT License**, an explicit exception to an all-rights-reserved default. Full text: [LICENSE](./LICENSE).

<p align="center">
  <img src="./public/og.png" alt="ASCII PASSTHRU collectible card with neon ASCII lotus compositor" width="880" />
</p>

<p align="center">
  <a href="https://reikama414.github.io/ascii-passthrough/">Live demo</a>
  ·
  <a href="https://github.com/ReiKama414/ascii-passthrough">Star</a>
  ·
  <a href="https://reikama414.vercel.app/">Portfolio</a>
  ·
  <a href="#quick-start">Quick start</a>
  ·
  <a href="#license--rights">License</a>
</p>

---

## Why

ASCII usually sits in a flat viewport. Here it is the face of a card: resolution knobs, color modes, invert tab, and a guided tour that treats the compositor like a collectible product shot.

---

## Highlights

- **Card-shaped compositor** — ASCII output lives on a 3D card with tilt, zoom, and close-up inspect
- **Multiple sources** — built-in 3D model, lotus, cells, webcam, plus import for image, video, or GLB/GLTF
- **Glyph and tile modes** — presets, custom glyph strings, fixed pattern packs, or any image as tiles
- **Five color looks** — source, green, heat, neon, white, with glow, density, contrast, and invert
- **Physical-feeling controls** — drag the card, red knob for resolution, triangle for color, orange tab for invert
- **Showreel tour** — timed captions and beats; stop anytime and take over with the panel
- **Save PNG** — export the current frame from the card

## Tech stack

| Layer | Choice |
| --- | --- |
| App | React · TypeScript · Vite |
| 3D | Three.js · RoomEnvironment · GLTFLoader |
| Look | Custom GLSL screen shaders · glyph / tile atlases |

## Quick start

Use Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the local URL Vite prints (default [127.0.0.1:5173](http://127.0.0.1:5173/)).

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server (`--host`) |
| `npm run build` | Typecheck and production build to `dist/` |
| `npm run preview` | Serve `dist/` (`--host`) |

No environment variables. `dist/` is a static site.

## Controls

| Action | Behavior |
| --- | --- |
| Drag the card | Tilt |
| Wheel / pinch | Zoom |
| Double-click | Inspect / leave close-up |
| Red knob | Resolution |
| Triangle control | Color mode |
| Orange tab | Invert (light plate) |
| Controls panel | Source, ASCII, packs, tiles, tour, PNG, reset |

Built-in pattern packs: Halftone · Hatching · Truchet · Bricks · Weave · Grid · Diamonds · Waves · Scales · Chevron.

## Project structure

```
ascii-passthrough/
├── src/
│   ├── App.tsx           # Panel UI and wiring
│   ├── engine.ts         # Card scene, params, tour hooks
│   ├── sources.ts        # Model / lotus / cells / camera / file
│   ├── shaders.ts        # Screen ASCII compositor
│   ├── atlas.ts          # Glyph atlases and charset presets
│   ├── tilepacks.ts      # Fixed pattern tile packs
│   ├── show.ts           # Showreel beats and channels
│   ├── styles.css
│   └── main.tsx
├── qa/                   # Local Playwright smoke helpers
├── index.html
├── LICENSE
├── README.md
└── README.zh-TW.md
```

## Third-party code

Application source is MIT. Dependencies in `package.json` keep their own licenses (notably [three.js](https://github.com/mrdoob/three.js) and React).

## Links

| | |
| --- | --- |
| Live demo | [GitHub Pages](https://reikama414.github.io/ascii-passthrough/) |
| Repository | [ascii-passthrough](https://github.com/ReiKama414/ascii-passthrough) |
| Author | [ReiKama414](https://github.com/ReiKama414) |
| Portfolio | [Personal site](https://reikama414.vercel.app/) |
| Full license text | [LICENSE](./LICENSE) |

---

## License / Rights

**This project is released under the MIT License**, an explicit exception to an all-rights-reserved default.

Copyright (c) 2025 ReiKama414.

Third-party libraries keep their own licenses. See [package.json](./package.json).

- [GitHub](https://github.com/ReiKama414/ascii-passthrough)
- [Portfolio](https://reikama414.vercel.app/)
- [Full license text](./LICENSE)

---

<sub>ASCII PASSTHRU · ReiKama414 · MIT License</sub>
