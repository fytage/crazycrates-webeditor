# CrazyCrates Studio (v5.2.0 Web Editor)

A spacious, client-side visual crate editor, AI prize importer, validator, and interactive Minecraft Inventory previewer for **CrazyCrates v5.2.0** (Paper/Folia, Minecraft 1.21.4+).

## Features

- **Commands-First Prize Editor & Quick Table**:
  - Built around console command rewards by default, with a 1-click **Plugin Command Builder** for **ExecutableItems** (`ei give`), **MMOItems** (`mmoitems give`), **ItemsAdder** (`iagive` + optional 1.21.4 `Model` sync), Vault economy, LuckPerms, and CrazyCrates keys.
  - Includes starter crate presets for **ExecutableItems**, **MMOItems**, **ItemsAdder**, CSGO, Cosmic, Casino, and QuadCrate.
  - Switch between the uncluttered **Editor** (with collapsible advanced sections) and the **Quick Table** view to tweak names, materials, weights, chances, and commands inline.
  - Raw physical `Items:` giving is tucked into an optional collapsible section when needed.
- **AI Prize Importer (Gemini Flash)**:
  - Paste any raw item list from your server owner or Discord and convert it straight into structured CrazyCrates v5.2.0 prizes using your own Gemini API key (defaults to **Gemini 3.8 Flash** with `gemini-3.5-flash-lite`, `gemini-helium`, and custom model support).
  - Requests go directly from your browser to Google's Gemini API—no backend or proxy required.
- **Interactive Minecraft Inventory Preview**:
  - Live `CratePreviewMenu` chest preview with exact v5.2.0 slot allocation math (1–6 rows, glass borders or bottom-row `Air` reservation, static `buttons:`, pagination), drag-and-drop reordering, authentic tooltips with Adventure MiniMessage rendering, Tier Preview, `/crates` Main Menu slot picker, Physical Key, Hologram preview, and a playable Opening Animation Simulator for all 11 crate types.
- **Bi-Directional YAML Engine & Validator**:
  - Import/export `plugins/CrazyCrates/crates/<CrateId>.yml` and companion `plugins/CrazyCrates/buttons/<key>.yml` files with real-time v5.2.0 validation.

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
