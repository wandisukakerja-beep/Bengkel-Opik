# VelgLab NMAX — Backyard Garage 31 (`Bengkel-Opik`)

Interactive wheel-rim paint simulator for the Yamaha NMAX, allowing riders to preview 5 silver rim finishes, compare before-and-after results, inspect workshop paint recipes, and place repaint inquiries directly.

**Live Demo:** https://backyardgarage31.vercel.app/

## Features
- **Interactive Studio Viewer (`StudioViewer`)**: Preview 5 curated silver rim finishes with detail zoom.
- **Before / After & Side-by-Side Compare (`CompareSection`)**: Inspect finish contrast across lighting and angles.
- **Signature Combos (`SignatureCombos`)**: Curated body-and-rim color pairings.
- **Paint Recipe & Spec Modal (`SpecModal`)**: Workshop paint codes, clear-coat specs, and finish notes.
- **Gallery & Direct Booking (`GalleryGrid`, `OrderModal`)**: Browse completed builds and submit repaint orders.

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Animation & Icons**: Motion (`motion`), Lucide React
- **Deployment**: Vercel (`vercel.json`)

## Local Development
```bash
npm install
npm run dev
npm run lint
npm run build
```
