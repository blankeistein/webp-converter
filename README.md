# WebP Compressor — Neobrutalism

A client-side WebP image converter/compressor built with **Vite + React + Tailwind CSS**.

## Tech Stack

- ⚡ **Vite** — Fast dev server & bundler
- ⚛️ **React 18** — UI with hooks
- 🎨 **Tailwind CSS v3** — Utility-first styling
- 🖼️ **lucide-react** — Icons
- 🧠 **Canvas API** — Client-side image processing (no server needed)

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

## Features

- Drag & drop or click to upload (JPG, PNG, GIF)
- Real-time WebP conversion in the browser using the Canvas API
- Quality slider (0–100%) with instant preview
- File size comparison with savings percentage
- One-click download of converted `.webp` file
- Fully client-side — no data leaves your device

## Project Structure

```
webp-converter/
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── package.json
└── src/
    ├── main.jsx
    ├── App.jsx
    └── index.css
```
