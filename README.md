# CrazyCrates Studio (v5.2.0 Web Editor)

A client-side visual crate editor, validator, and interactive Minecraft Inventory previewer for **CrazyCrates v5.2.0** (Paper/Folia, Minecraft 1.21.4+).

## Features

- **Interactive Minecraft Inventory Preview**:
  - Live `CratePreviewMenu` chest preview with exact v5.2.0 slot allocation math (1–6 rows, top/bottom glass borders or bottom-row `Air` reservation, static `buttons:`, pagination).
  - Click slots to edit prizes, click empty slots to add prizes, and drag-and-drop prizes to reorder.
  - Authentic Minecraft hover tooltips with **Adventure MiniMessage** rendering (`<gradient>`, `<rainbow>`, hex/named colors, decorations, enchantments, armor trims, potions, hidden components, and live placeholder substitution).
  - Interactive **Tier Preview** (`Cosmic` & `Casino`) and **`/crates` Main Menu** slot placement modes, plus live **Physical Key** and **Hologram** previews.
- **Playable Opening Animation Simulator**:
  - Simulate weighted RNG openings across all 11 crate types (`CSGO`, `Casino`, `Cosmic`, `Roulette`, `Wheel`, `Wonder`, `War`, `QuickCrate`, `CrateOnTheGo`, `FireCracker`, `QuadCrate`) and `Re-Roll-Spin`.
- **Full v5.2.0 Schema Support & YAML Engine**:
  - Bi-directional YAML editing, file import/export (`plugins/CrazyCrates/crates/<CrateId>.yml`), and companion custom buttons editor (`plugins/CrazyCrates/buttons/<key>.yml`).
  - Cleanly imports legacy formats (`Preview.ChestLines`, `Prizes.*.Lore`, legacy string `Items`) and exports modern v5.2.0 YAML while preventing known plugin quirks.
  - Real-time validation for hard load requirements, prize weights, tier references, and MiniMessage formatting.

## Local Development

```bash
npm ci
npm run dev
```

## Self-Hosting (Static Build)

CrazyCrates Studio is 100% client-side with no backend required. Build the static bundle and serve `dist/` from any static host (Nginx, Caddy, Cloudflare Pages, GitHub Pages, Vercel, Netlify):

```bash
npm ci
npm run build
```

The production output is written to `dist/`.
