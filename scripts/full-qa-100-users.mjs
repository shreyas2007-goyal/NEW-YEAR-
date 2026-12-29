/**
 * Full QA + 100-User Injection + OWASP Top 10 Automated Test Suite
 * Runs cleanly against the live dev server (default: http://localhost:5173).
 *
 * Usage:
 *   node scripts/full-qa-100-users.mjs            # Runs OWASP suite + injects & verifies 100 users
 *   node scripts/full-qa-100-users.mjs --cleanup  # Deletes previously injected test letters too
 */

import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.TEST_BASE_URL || 'http://localhost:5173';
const SHOULD_CLEANUP = process.argv.includes('--cleanup');

const FIRST_NAMES = [
  'Aarav', 'Diya', 'Kabir', 'Ananya', 'Rohan', 'Isha', 'Vivaan', 'Kavya', 'Arjun', 'Meera',
  'Siddharth', 'Nisha', 'Aditya', 'Priya', 'Dev', 'Zoya', 'Karan', 'Sana', 'Reyansh', 'Tara',
  'Liam', 'Emma', 'Noah', 'Olivia', 'Ethan', 'Maya', 'Lucas', 'Chloe', 'Mateo', 'Aria',
  'Riya', 'Nikhil', 'Pooja', 'Harsh', 'Sneha', 'Vikram', 'Simran', 'Kunal', 'Aditi', 'Neha',
  'Aryan', 'Palak', 'Manav', 'Jiya', 'Varun', 'Shreya', 'Dhruv', 'Mahi', 'Tushar', 'Ishika',
];

const LAST_INITIALS = ['K.', 'S.', 'M.', 'R.', 'P.', 'V.', 'D.', 'B.', 'N.', 'A.'];

const CATEGORIES = [
  'deep-love',
  'letter-to-myself',
  'favourite-person',
  'unspoken-feelings',
  'new-beginning',
];
const STYLES = ['deep', 'romantic', 'emotional', 'poetic', 'simple', 'playful', 'motivational'];
const THEMES = ['midnight-gold', 'rose-romance', 'vintage-paper', 'minimal-white', 'dreamy-night-sky'];
const TRACKS = [
  'lib-vadodora-chill',
  'lib-jalandhar',
  'lib-almost-bliss',
  'lib-dreamer',
  'lib-winter-reflections',
  'lib-bittersweet',
  'lib-with-regards',
  'lib-newer-wave',
  'lib-neon-horizon',
  'lib-inspired',
  'lib-midnight-tale',
  'lib-evening-fall-piano',
  'lib-poppers-prosecco',
  'lib-celebration',
];

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function reqJson(urlPath, opts = {}) {
  const res = await fetch(`${BASE}${urlPath}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { res, json };
}

async function run() {
  console.log(`\n=== A LETTER TO 2027 · FULL QA & 100-USER SUITE (${BASE}) ===\n`);

  // 1. Health & Security Headers
  const health = await reqJson('/api/health');
  assert(health.res.status === 200 && health.json?.ok === true, 'Health endpoint failed');
  assert(health.res.headers.get('x-content-type-options') === 'nosniff', 'Missing nosniff header');
  assert(health.res.headers.get('x-frame-options') === 'DENY', 'Missing X-Frame-Options DENY');
  assert(health.res.headers.get('cache-control')?.includes('no-store'), 'Missing Cache-Control no-store');
  assert(health.res.headers.get('cross-origin-resource-policy') === 'same-origin', 'Missing CORP header');
  console.log('PASS [1] Health + OWASP security headers verified.');

  // 2. Verify all 17 bundled MP3 audio tracks serve cleanly
  const audioDir = path.resolve('public/audio');
  const mp3Files = fs.readdirSync(audioDir).filter((f) => f.endsWith('.mp3'));
  assert(mp3Files.length >= 19, `Expected >= 19 MP3 files, found ${mp3Files.length}`);
  for (const file of mp3Files) {
    const r = await fetch(`${BASE}/audio/${encodeURIComponent(file)}`, { method: 'HEAD' });
    assert(r.status === 200, `Audio track failed HEAD: ${file} -> ${r.status}`);
    assert(r.headers.get('content-type')?.includes('audio'), `Invalid content-type for ${file}`);
  }
  console.log(`PASS [2] All ${mp3Files.length} bundled MP3 files serving HTTP 200 audio/*.`);

  // 3. OWASP Top 10 Probes
  // 3a. Prototype Pollution
  const protoRes = await fetch(`${BASE}/api/letters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"senderName":"Eve","receiverName":"Bob","paragraphs":["hi"],"__proto__":{"isAdmin":true}}',
  });
  assert(protoRes.status === 400, `Prototype pollution should be 400, got ${protoRes.status}`);

  // 3b. Path Traversal in token & mediaId
  const trav1 = await fetch(`${BASE}/api/letters/..%2F..%2Fetc%2Fpasswd/meta`);
  assert(trav1.status === 404, `Path traversal token should be 404, got ${trav1.status}`);
  const trav2 = await fetch(`${BASE}/api/letters/validToken123456/media/..%2F..%2Fstore.json`);
  assert(trav2.status === 404, `Path traversal media should be 404, got ${trav2.status}`);

  // 3c. Spoofed Image Upload (XSS HTML disguised as PNG)
  const fakePng = Buffer.from('<html><script>alert("xss")</script></html>').toString('base64');
  const spoofImg = await reqJson('/api/media/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl: `data:image/png;base64,${fakePng}`, fileName: 'xss.png' }),
  });
  assert(spoofImg.res.status === 400, `Spoofed PNG should be 400, got ${spoofImg.res.status}`);

  // 3d. Spoofed Audio Upload
  const fakeMp3 = Buffer.from('<html>fake audio</html>').toString('base64');
  const spoofAud = await reqJson('/api/media/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl: `data:audio/mpeg;base64,${fakeMp3}`, fileName: 'xss.mp3' }),
  });
  assert(spoofAud.res.status === 400, `Spoofed MP3 should be 400, got ${spoofAud.res.status}`);

  // 3e. Oversized JSON payload DoS
  const bigBody = JSON.stringify({
    senderName: 'A',
    receiverName: 'B',
    paragraphs: ['x'.repeat(600 * 1024)],
  });
  const bigRes = await fetch(`${BASE}/api/letters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: bigBody,
  });
  assert(bigRes.status === 400, `Oversized letter payload should be 400, got ${bigRes.status}`);

  // 3f. CPU DoS long name on /verify + Rate limit enforcement
  const probe = await reqJson('/api/letters', {
    method: 'POST',
    body: JSON.stringify({
      senderName: 'ProbeSender',
      receiverName: 'ProbeReceiver',
      category: 'deep-love',
      writingStyle: 'simple',
      themeId: 'midnight-gold',
      paragraphs: ['Probe only — deleted immediately.'],
      pinEnabled: true,
      pinCode: '9988',
      expiresInDays: 7,
      photos: [],
      scrapbook: [],
    }),
  });
  assert(probe.res.status === 201, 'Failed creating OWASP probe letter');

  const dosName = await reqJson(`/api/letters/${probe.json.token}/verify`, {
    method: 'POST',
    body: JSON.stringify({ name: 'A'.repeat(5000), pin: '9988' }),
  });
  assert(dosName.res.status === 400, `DoS name length should be 400, got ${dosName.res.status}`);

  // Wrong-name & brute-force rate limit (8 wrong tries -> 9th must be 429)
  let hit429 = false;
  for (let attempt = 1; attempt <= 10; attempt++) {
    const r = await reqJson(`/api/letters/${probe.json.token}/verify`, {
      method: 'POST',
      body: JSON.stringify({ name: 'ProbeReceiver', pin: `000${attempt}`.slice(-4) }),
    });
    if (r.res.status === 429) {
      hit429 = true;
      break;
    }
    assert(r.res.status === 403, `Expected 403 on wrong PIN attempt ${attempt}, got ${r.res.status}`);
  }
  assert(hit429, 'Rate limiter never triggered 429 during brute-force simulation!');

  // Unauthorized delete blocked
  const badDel = await reqJson(`/api/letters/${probe.json.token}/owner`, {
    method: 'DELETE',
    headers: { 'x-creator-token': 'forged-token-123456' },
  });
  assert(badDel.res.status === 403, `Forged creator delete should be 403, got ${badDel.res.status}`);

  // Clean up OWASP probe
  const goodDel = await reqJson(`/api/letters/${probe.json.token}/owner`, {
    method: 'DELETE',
    headers: { 'x-creator-token': probe.json.creatorToken },
  });
  assert(goodDel.res.status === 200, 'Failed deleting OWASP probe letter');
  console.log('PASS [3] All OWASP Top 10 probes blocked & cleaned up (proto, traversal, MIME spoof, DoS, 429 rate-limit, forged delete).');

  // 4. Inject 100 Unique Users (realistic New Year 2027 letters!)
  const startMs = Date.now();
  const tokenSet = new Set();
  const createdUsers = [];

  for (let i = 0; i < 100; i++) {
    const receiver = `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_INITIALS[Math.floor(i / 10) % LAST_INITIALS.length]}`.trim();
    const sender = FIRST_NAMES[(i * 7 + 13) % FIRST_NAMES.length];
    const hasPin = i % 5 === 0;
    const pinCode = hasPin ? String(2000 + i) : undefined;
    const category = CATEGORIES[i % CATEGORIES.length];
    const writingStyle = STYLES[i % STYLES.length];
    const themeId = THEMES[i % THEMES.length];
    const musicTrackId = TRACKS[i % TRACKS.length];

    const payload = {
      senderName: sender,
      receiverName: receiver,
      category,
      writingStyle,
      themeId,
      musicTrackId,
      memory: `One unforgettable evening in 2026 (#${i + 1}) before midnight.`,
      paragraphs: [
        `Happy New Year 2027, ${receiver}. Out of everything this past year held, knowing you stayed the best part.`,
        `Here is to quieter mornings, bolder plans, and memories we will laugh about next December.`,
      ],
      closingMessage: `Carry this into January first — #${i + 1}.`,
      signature: sender,
      pinEnabled: hasPin,
      pinCode,
      expiresInDays: i % 3 === 0 ? 30 : 90,
      photos: [],
      scrapbook: [],
    };

    const res = await reqJson('/api/letters', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    assert(res.res.status === 201, `User #${i + 1} creation failed: ${res.res.status} ${JSON.stringify(res.json)}`);
    assert(!tokenSet.has(res.json.token), `Duplicate opaque token detected at #${i + 1}!`);
    tokenSet.add(res.json.token);

    createdUsers.push({
      index: i + 1,
      receiver,
      sender,
      hasPin,
      pinCode,
      themeId,
      category,
      token: res.json.token,
      creatorToken: res.json.creatorToken,
      sealCode: res.json.sealCode,
      shareUrl: res.json.shareUrl,
    });
  }
  console.log(`PASS [4] Injected 100 unique users in ${Date.now() - startMs} ms (100 unique tokens, 0 collisions).`);

  // 5. Verify ALL 100 users: /meta privacy + wrong-name block + valid unlock
  let metaChecked = 0;
  let wrongBlocked = 0;
  let unlockedOk = 0;

  for (const u of createdUsers) {
    // /meta privacy check
    const m = await reqJson(`/api/letters/${u.token}/meta`);
    assert(m.res.status === 200 && m.json.exists === true, `Meta failed for #${u.index}`);
    const mText = JSON.stringify(m.json);
    assert(
      !mText.includes(u.receiver) && !mText.includes(u.sender) && !mText.includes('unforgettable'),
      `PRIVACY LEAK in /meta for user #${u.index}!`
    );
    metaChecked++;

    // Sample wrong-name check across every 5th user (20 wrong checks)
    if (u.index % 5 === 0) {
      const bad = await reqJson(`/api/letters/${u.token}/verify`, {
        method: 'POST',
        body: JSON.stringify({ name: 'Intruder Name', pin: u.pinCode }),
      });
      assert(bad.res.status === 403, `Wrong name accepted for #${u.index}!`);
      wrongBlocked++;
    }

    // Valid unlock (case-insensitive + extra spaces test!)
    const ok = await reqJson(`/api/letters/${u.token}/verify`, {
      method: 'POST',
      body: JSON.stringify({ name: `  ${u.receiver.toUpperCase()}  `, pin: u.pinCode }),
    });
    assert(
      ok.res.status === 200 &&
        ok.json.letter.receiverName === u.receiver &&
        ok.json.letter.senderName === u.sender &&
        typeof ok.json.accessToken === 'string',
      `Unlock failed for user #${u.index}: ${ok.res.status}`
    );
    unlockedOk++;
  }

  console.log(`PASS [5] Verified ${metaChecked}/100 /meta privacy, ${wrongBlocked}/20 wrong-name blocks, ${unlockedOk}/100 case-insensitive unlocks.`);

  // 6. Optional cleanup
  if (SHOULD_CLEANUP) {
    for (const u of createdUsers) {
      const d = await reqJson(`/api/letters/${u.token}/owner`, {
        method: 'DELETE',
        headers: { 'x-creator-token': u.creatorToken },
      });
      assert(d.res.status === 200, `Cleanup delete failed for #${u.index}`);
    }
    console.log('PASS [6] Cleaned up all 100 test users.');
  } else {
    console.log('\nSample live seeded letters you can open RIGHT NOW:');
    for (const u of createdUsers.slice(0, 5)) {
      console.log(
        `  #${u.index} | ${u.sealCode} | Receiver: "${u.receiver}"${u.hasPin ? ` | PIN: ${u.pinCode}` : ''} | ${u.themeId} -> ${u.shareUrl}`
      );
    }
  }

  console.log('\n=== ALL CHECKS PASSED (100% GREEN) ===\n');
}

run().catch((err) => {
  console.error('\nSUITE FAILED:', err);
  process.exit(1);
});
