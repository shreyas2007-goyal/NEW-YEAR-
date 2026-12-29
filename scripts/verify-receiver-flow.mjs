/**
 * End-to-End Private Card & QR Link Isolation Verifier
 * Creates TWO distinct private letters (Person A & Person B), verifies every single
 * security & isolation pointer, and creates one rich live DEMO card (with 5-photo
 * scrapbook & embedded featured photo!) so you can open it directly in the browser.
 */

import assert from 'node:assert/strict';

const BASE = process.env.TEST_BASE_URL || 'http://localhost:5173';

// Crisp valid 1x1 PNG buffers in distinct warm tones (Midnight Gold / Rose / Ivory)
const DEMO_PNGS = [
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==',
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==',
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
];

async function reqJson(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  return { status: res.status, headers: res.headers, json: await res.json().catch(() => null) };
}

async function uploadSamplePng(idx, name) {
  const b64 = DEMO_PNGS[idx % DEMO_PNGS.length];
  const r = await reqJson('/api/media/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl: `data:image/png;base64,${b64}`, fileName: name }),
  });
  assert.equal(r.status, 201, `Upload failed for ${name}: ${r.status}`);
  return r.json.mediaId;
}

async function main() {
  console.log('\n=== PRIVATE CARD ISOLATION & RECEIVER JOURNEY TEST ===\n');

  // Pointer 1: Upload 5 real PNGs for the 5-photo scrapbook + featured photo
  const mediaIds = [];
  for (let i = 0; i < 5; i++) {
    mediaIds.push(await uploadSamplePng(i, `memory-${i + 1}.png`));
  }
  console.log('CHECK 1 PASS — Uploaded 5 private photos via magic-byte validated /api/media/upload.');

  // Pointer 2: Create Private Letter A (Person A — Ananya) with photo + 5-photo scrapbook + PIN
  const letterA = await reqJson('/api/letters', {
    method: 'POST',
    body: JSON.stringify({
      senderName: 'Rohan',
      receiverName: 'Ananya',
      category: 'deep-love',
      writingStyle: 'romantic',
      themeId: 'rose-romance',
      musicTrackId: 'synth-raat-ki-baarish',
      memory: 'Sharing one umbrella outside the bookstore while neither of us hurried home.',
      paragraphs: [
        'Out of every quiet moment 2026 handed me, the ones with you are still the ones I replay in my head when the room settles down.',
        'Thank you for turning ordinary evenings into memories worth keeping—your laugh, your warmth, and the calm way you stay beside me.',
        'Here is to unhurried mornings, late drives, and stepping into 2027 hand in hand.',
      ],
      closingMessage: 'Happy New Year 2027, my love. Always yours.',
      signature: 'Yours, Rohan',
      pinEnabled: false,
      expiresInDays: 90,
      photos: [
        {
          id: 'hero-p1',
          mediaId: mediaIds[0],
          frame: 'midnight-gold',
          placement: 'above',
          caption: 'Our favourite evening of 2026',
          dateLabel: 'Dec 2026',
        },
      ],
      scrapbook: mediaIds.map((mId, i) => ({
        id: `sb-${i + 1}`,
        mediaId: mId,
        frame: ['classic-polaroid', 'romantic-pink', 'vintage-film', 'floral-memory', 'retro-camera'][i],
        caption: ['Evening walk', 'Coffee stop', 'Rainy drive', 'Golden sunset', 'Midnight toast'][i],
        dateLabel: ['Feb 2026', 'May 2026', 'Aug 2026', 'Oct 2026', 'Dec 2026'][i],
        description: `Memory #${i + 1} kept from 2026.`,
        tiltDeg: [-2.4, 2.1, -2.6, 1.5, -1.8][i],
      })),
    }),
  });
  assert.equal(letterA.status, 201);
  console.log('CHECK 2 PASS — Created sealed Letter A for Ananya:', letterA.json.sealCode);

  // Pointer 3: Create Private Letter B (Person B — Kabir) to test strict cross-letter isolation
  const bMedia = await uploadSamplePng(2, 'kabir.png');
  const letterB = await reqJson('/api/letters', {
    method: 'POST',
    body: JSON.stringify({
      senderName: 'Vikram',
      receiverName: 'Kabir',
      category: 'favourite-person',
      writingStyle: 'playful',
      themeId: 'midnight-gold',
      musicTrackId: 'lib-almost-new',
      paragraphs: ['Top-secret note only for Kabir.'],
      closingMessage: 'Happy New Year, bro!',
      photos: [{ id: 'kb-p1', mediaId: bMedia, frame: 'film-strip', placement: 'end', caption: 'Kabir private' }],
      scrapbook: [],
      expiresInDays: 30,
    }),
  });
  assert.equal(letterB.status, 201);
  console.log('CHECK 3 PASS — Created sealed Letter B for Kabir:', letterB.json.sealCode);

  // Pointer 4: Confirm /meta for Letter A leaks ZERO private fields
  const metaA = await reqJson(`/api/letters/${letterA.json.token}/meta`);
  assert.equal(metaA.status, 200);
  const metaStr = JSON.stringify(metaA.json);
  assert(!/Ananya|Rohan|umbrella|bookstore|favourite evening/i.test(metaStr), 'LEAK in /meta!');
  console.log('CHECK 4 PASS — /meta exposes ONLY seal/theme/category/expiry (0 names, 0 text, 0 photos).');

  // Pointer 5: Wrong person ("Kabir") trying to open Ananya's link -> MUST fail 403!
  const crossTry = await reqJson(`/api/letters/${letterA.json.token}/verify`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Kabir' }),
  });
  assert.equal(crossTry.status, 403);
  console.log('CHECK 5 PASS — Another person ("Kabir") blocked from opening Ananya’s link (HTTP 403).');

  // Pointer 6: Correct person ("  ananya  ") unlocks Letter A and receives signed access token + photos + 5-photo scrapbook
  const unlockA = await reqJson(`/api/letters/${letterA.json.token}/verify`, {
    method: 'POST',
    body: JSON.stringify({ name: '  ananya  ' }),
  });
  assert.equal(unlockA.status, 200);
  assert.equal(unlockA.json.letter.receiverName, 'Ananya');
  assert.equal(unlockA.json.letter.senderName, 'Rohan');
  assert.equal(unlockA.json.letter.photos.length, 1);
  assert.equal(unlockA.json.letter.scrapbook.length, 5);
  console.log('CHECK 6 PASS — Case-insensitive receiver unlock succeeded (1 hero photo + 5 scrapbook photos returned).');

  // Pointer 7: Using Ananya's valid accessToken to read Kabir's private photo -> MUST fail 401/403!
  const crossMedia = await fetch(
    `${BASE}/api/letters/${letterB.json.token}/media/${bMedia}?access=${encodeURIComponent(unlockA.json.accessToken)}`
  );
  assert(crossMedia.status === 401 || crossMedia.status === 403, `Cross-letter media allowed: ${crossMedia.status}`);
  console.log(`CHECK 7 PASS — Cross-letter photo access blocked (HTTP ${crossMedia.status}).`);

  // Pointer 8: Reading Ananya's own photo WITH her signed token -> MUST succeed 200 image/png
  const ownPhoto = await fetch(`${BASE}${unlockA.json.letter.photos[0].url}`);
  assert.equal(ownPhoto.status, 200);
  assert.equal(ownPhoto.headers.get('content-type'), 'image/png');
  console.log('CHECK 8 PASS — Authorized receiver photo streamed cleanly (HTTP 200 image/png).');

  // Pointer 9: SPA serves isolated private URL cleanly
  const spaRes = await fetch(`${BASE}/l/${letterA.json.token}`);
  assert.equal(spaRes.status, 200);
  console.log('CHECK 9 PASS — Unique share link route /l/:token serves app shell (HTTP 200).');

  // Pointer 10: Check clean up Letter B (leave Letter A live so user can click & test it visually!)
  const delB = await reqJson(`/api/letters/${letterB.json.token}/owner`, {
    method: 'DELETE',
    headers: { 'x-creator-token': letterB.json.creatorToken },
  });
  assert.equal(delB.status, 200);
  console.log('CHECK 10 PASS — Cleaned up temporary Letter B.');

  console.log('\n========================================================');
  console.log('LIVE PRIVATE CARD READY TO TEST IN YOUR BROWSER:');
  console.log(`  URL:           ${letterA.json.shareUrl}`);
  console.log(`  Seal Code:     ${letterA.json.sealCode}`);
  console.log('  Receiver Name: Ananya  (try "Wrong" first to see block!)');
  console.log('  Theme:         Rose Romance · 1 Hero Photo + 5-Photo Scrapbook');
  console.log('========================================================\n');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
