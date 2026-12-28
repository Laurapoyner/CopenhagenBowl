# Copenhagen Bowl

The 2027 homepage is the root `index.html`. Its responsive HTML, styles, scripts, optimized film clips and historical tournament data use assets from `public/` (Vite copies these to `dist/`). The original photographs and maps remain at their existing URLs. All decorative film clips are silent and play only when visible by default; visitors can pause them.

## Development and deployment

- `npm ci`
- `npm run dev` (includes the SportApp API proxy)
- `npm run build` (Vite static output and existing Node server bundle)
- The existing Cloudflare Pages deployment serves the build output from `dist/` and uses the existing `functions/api/sportapp/` Pages Functions.

## SportApp and 2026 archive

The approved launch uses the clearly labelled 2026 snapshot in `public/archive.json` and links to the official SportApp tournament. The archived results are not live 2027 scores. The live React components, service and both backend implementations remain in `src/components/`, `src/services/`, `functions/api/sportapp/` and `server.ts`. The former homepage entry is saved under `src/legacy/` for future integration work. When the 2027 tournament is available in SportApp, wire the existing service and endpoints into the new design.

## Media

Original tournament photography by Mikkel Bo / 1stdownphoto.dk. Approved films and photo series by Laura Poyner. Only optimized website derivatives are included; do not commit source footage. Font and icon licenses are in `public/fonts/`.
