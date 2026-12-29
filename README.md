# A Letter to 2027

A full-stack, cinematic New Year 2027 web experience featuring:

- **Three Personalized Cinematic Reveals** (`Happy New Year` → `2027` → dynamic receiver name or general greeting) + synchronized **5–1 Countdown** + flash transition.
- **Interactive HTML5 Canvas Fireworks Engine** with 8 burst styles (including Golden Willow, Heart, Star, Multi-Layer, Double Ring, Chrysanthemum, Crossette), calm midnight lake reflection shimmer, floating sky lanterns, slow-motion finale, and tap-anywhere launching.
- **In-Site Studio Music Library (No External Spotify/YouTube Redirects)** with **17 locally bundled royalty-free MP3 tracks** in `public/audio/` (including real sitar/bansuri/santur Indian fusion, global synth-pop, romantic piano, emotional strings, celebration beats, and motivational cues), 2 instant Web Audio fallback scores, spinning vinyl player with equalizer visualizer, **9 scene-specific soundtrack assignments**, and **persistent personal MP3 uploads** (saved in IndexedDB locally AND attachable privately to shareable QR letters!).
- **Expressive Voice Narration (`Read Letter`) & Real Voice Notes**:
  - Automatic ranking of natural OS/browser Hindi & English voices with pace selection, active-paragraph golden highlight, and **automatic background music ducking**.
  - Per-paragraph **Read Aloud** preview inside the composer.
  - Optional in-browser microphone **Record My Own Voice** attached privately to any letter.
- **Five Original Literary Letters & Five Stationery Themes** with tactile 3D envelopes, cracking wax seals, drifting champagne/rose petals, and `"Read My Letter Again"`.
- **Custom Letter Studio, Live Photo Editor, 12 Trendy Frames & Our Memories Scrapbook**.
- **Private QR Code Invitations & Server-Side Receiver Verification** (constant-time HMAC name check, optional `scrypt`-hashed PIN, sliding-window rate limiting, expiration, magic-byte validation for images & audio).
- **My 2026 Reflection** with downloadable Midnight Gold PNG memory card & **Memories Gallery**.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Audio Attribution

Bundled studio recordings in `public/audio/` are by **Kevin MacLeod (incompetech.com)**, licensed under **Creative Commons: By Attribution 4.0**. Users can upload any Bollywood, Hollywood, or personal MP3 they legally own directly inside the **Music** tab or inside the **Letter Creator**.

## Deploying to Vercel with Firebase

Configure `.env.example` variables (`LETTER_SESSION_SECRET`, `LETTER_HASH_SALT`, `FIREBASE_*`, `FIREBASE_STORAGE_BUCKET`), deploy `firestore.rules` + `storage.rules` + `firestore.indexes.json`, install `firebase-admin`, and deploy to Vercel (`vercel.json` handles `/api/*` and SPA fallbacks).
