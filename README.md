# টুকটাক (TukTak) — 2011 Nostalgic Button-Phone SMS Experience

A warm, sunlit, client-side **2011 nostalgic button-phone SMS** experience supporting **Bangla, Banglish, and English**. Write a 160-character note on a classic ruled pocket memo slip, watch it glow live on a sculpted `TUKTAK · TT-11` pixel LCD handset, and share it via a compact `#m=` link or a high-resolution `1080×1350` PNG card.

## Features

- **Interactive 2011 Handset (`TUKTAK · TT-11`)** — Working D-pad, softkeys, Call/End keys, physical keyboard navigation, 3 classic backlight tints (`Classic Green`, `Warm Amber`, `Soft Ice Blue`), curated 2011 Nostalgia Inbox, Settings, and tactile rubber-dome keypad.
- **Receiver Mode (`#m=...`)** — Recipients open a glowing button phone displaying `"1 New Message"`, press **OK** to read, and can reply or download a standalone PNG keepsake card.
- **2011 Pocket Ruled-Paper Memo Slip** — Effortless automatic live mirroring onto the phone LCD as you type, plus one-click compact link generation and `1080×1350` PNG card export with native Bangla conjunct shaping.
- **100% Client-Side Privacy** — Zero database, zero server storage, zero tracking. Messages live strictly inside the URL `#m=` hash fragment (never sent to servers) with compact 1-byte Bangla packing and backwards compatibility for `?m=` links.
- **Pure Web Audio Synthesizer** — Mechanical rubber keypad clicks and subtle two-tone electronic alert pings generated entirely with the Web Audio API (no external audio files or copyrighted melodies).
- **Client-Side Safety Guardrails** — Blocks clickable phishing links/domains, financial/telecom/OTP/authority sender impersonation, credential-harvesting scam phrases, and abusive content across Bangla, Banglish, and English.

## Tech Stack

- React 19 + TypeScript + Vite 6
- Tailwind CSS v4 + Framer Motion + Lucide Icons
- `lz-string` + compact binary Base64url codec
- Native HTML5 Canvas 2D PNG exporter & Web Audio API

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

Static output is generated in `dist/` (ready for Cloudflare Pages).
