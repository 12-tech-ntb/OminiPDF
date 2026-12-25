# OmniPDF

**Free, fast, privacy-first PDF toolkit & Chrome Extension — 100% client-side.**\
*Bộ công cụ xử lý PDF miễn phí, tốc độ cao và bảo mật tuyệt đối — xử lý 100% ngay trên trình duyệt của bạn.*

> **Zero-Upload Promise:** Files never leave your device. All PDF reading, splitting, merging, and processing happen locally in your browser using JavaScript/TypeScript and WebAssembly.

---

## Core Features (Phase 1)

| Tool / Công cụ | Status | Description |
| :--- | :---: | :--- |
| **Split PDF (`UC-02`)** | 🚧 In Progress | Extract page ranges (e.g., `1-3, 5`), split every page to `.zip`, or split each range into separate PDFs. Lazy-rendered thumbnails for large documents. |
| **Images to PDF (`UC-03`)** | 📋 Planned | Convert JPG/PNG/WebP to PDF with no artificial file limit using chunked/batch processing and safe memory cleanup. |
| **Compress PDF (`UC-01`)** | 📋 Planned | Reduce PDF file size across 3 levels (Light, Balanced, Max) right in the browser. |
| **Edit PDF (`UC-04`)** | 📋 Planned | Add text (Vietnamese font support), images, drawn signatures, highlights, and shapes with Undo/Redo. |

### Highlights

* **100% Client-Side Processing:** No backend server required, zero cold-start latency, and complete privacy.
* **Bilingual (EN / VI):** Built for both global and Vietnamese users with dedicated SEO-friendly routes (`/en/...`, `/vi/...`).
* **Monorepo Architecture:** Shared `@omnipdf/core` processing engine powering both the Next.js static web app and the Chrome Extension (Manifest V3).
* **Web Worker Ready:** Heavy PDF tasks run off the main thread so the UI stays responsive.

---

## Tech Stack

* **Monorepo:** `pnpm` workspaces
* **Web App (`apps/web`):** Next.js (App Router, `output: 'export'`), React, TypeScript, Tailwind CSS
* **Extension (`apps/extension`):** WXT (Manifest V3), React, TypeScript
* **Core Engine (`packages/core`):** `pdf-lib`, `pdfjs-dist`, `jszip`, Vitest (strict TypeScript)

---

## Project Structure

```text
omnipdf/
├── apps/
│   ├── web/                # Next.js static web app (SEO, EN/VI i18n)
│   └── extension/          # Chrome Extension (Manifest V3 via WXT)
├── packages/
│   └── core/               # Shared 100% client-side PDF engine
│       ├── src/
│       │   ├── shared/     # Validation, error codes, shared types
│       │   └── split/      # UC-02 Split PDF logic & range parser
│       └── tests/          # Unit tests (Vitest)
├── docs/                   # SRS & architecture specifications
├── pnpm-workspace.yaml
└── package.json
```

---

## Getting Started

### Prerequisites

* **Node.js** >= 20
* **pnpm** >= 10

### Installation

```bash
git clone https://github.com/12-tech-ntb/OminiPDF.git
cd OminiPDF
pnpm install
```

### Common Commands

```bash
# Run core unit tests (Vitest)
pnpm --filter ./packages/core test

# Typecheck core package
pnpm typecheck:core

# Start web app locally
pnpm --filter ./apps/web dev

# Build web static export
pnpm --filter ./apps/web build

# Lint web app
pnpm --filter ./apps/web lint

# Build Chrome Extension (Manifest V3)
pnpm --filter ./apps/extension build
```

---

## Roadmap

* \[x\] **M0:** Monorepo setup, `@omnipdf/core` linking, Next.js static export & EN/VI i18n
* \[x\] **M1 (Core):** UC-02 Split PDF engine + 40 passing unit tests
* \[ \] **M1 (UI):** Split PDF workspace, virtualized lazy thumbnails & Web Worker
* \[ \] **M2:** UC-03 Images to PDF (batching & memory-safe export)
* \[ \] **M3:** UC-01 Compress PDF
* \[ \] **M4:** UC-04 Edit PDF workspace
* \[ \] **M5:** Chrome Extension UI & Web Store submission
* \[ \] **M6:** SEO polish, Privacy Policy, Donate & monetization setup

---

## License

This project is currently in active development. Add your preferred license (e.g., MIT) before public release.
