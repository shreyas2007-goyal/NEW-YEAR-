import type { LetterCategoryId, LetterData, WritingStyleId } from '../types';

export interface LetterCategoryMeta {
  id: LetterCategoryId;
  label: string;
  shortLabel: string;
  subtitle: string;
  defaultTheme: LetterData['themeId'];
  defaultSceneSlot: 'letter-deep-love' | 'letter-friendship' | 'letter-emotional' | 'letter-motivational';
  defaultMusicId: string;
}

export const LETTER_CATEGORIES: LetterCategoryMeta[] = [
  {
    id: 'deep-love',
    label: 'Deep Love',
    shortLabel: 'Deep Love',
    subtitle: 'For your partner or the person you love most.',
    defaultTheme: 'rose-romance',
    defaultSceneSlot: 'letter-deep-love',
    defaultMusicId: 'synth-raat-ki-baarish',
  },
  {
    id: 'letter-to-myself',
    label: 'A Letter to Myself',
    shortLabel: 'To Myself',
    subtitle: 'Honest notes about 2026 and what comes next.',
    defaultTheme: 'vintage-paper',
    defaultSceneSlot: 'letter-emotional',
    defaultMusicId: 'lib-with-regards',
  },
  {
    id: 'favourite-person',
    label: 'To My Favourite Person',
    shortLabel: 'Favourite Person',
    subtitle: 'For the friend who always picks up the phone.',
    defaultTheme: 'minimal-white',
    defaultSceneSlot: 'letter-friendship',
    defaultMusicId: 'lib-almost-new',
  },
  {
    id: 'unspoken-feelings',
    label: 'Unspoken Feelings',
    shortLabel: 'Unspoken',
    subtitle: 'For things you never got around to saying.',
    defaultTheme: 'dreamy-night-sky',
    defaultSceneSlot: 'letter-emotional',
    defaultMusicId: 'lib-bittersweet',
  },
  {
    id: 'new-beginning',
    label: 'A New Beginning',
    shortLabel: 'New Beginning',
    subtitle: 'A fresh start heading into 2027.',
    defaultTheme: 'midnight-gold',
    defaultSceneSlot: 'letter-motivational',
    defaultMusicId: 'lib-inspired',
  },
];

export const WRITING_STYLES: Array<{ id: WritingStyleId; label: string; hint: string }> = [
  { id: 'deep', label: 'Deep', hint: 'Honest and thoughtful' },
  { id: 'romantic', label: 'Romantic', hint: 'Warm and loving' },
  { id: 'emotional', label: 'Emotional', hint: 'Heartfelt and sincere' },
  { id: 'poetic', label: 'Poetic', hint: 'Soft and lyrical' },
  { id: 'simple', label: 'Simple', hint: 'Short and clear' },
  { id: 'playful', label: 'Playful', hint: 'Light and funny' },
  { id: 'motivational', label: 'Motivational', hint: 'Encouraging' },
];

export const SAMPLE_LETTERS: LetterData[] = [
  {
    id: 'sample-deep-love',
    category: 'deep-love',
    writingStyle: 'romantic',
    themeId: 'rose-romance',
    title: 'Before Midnight Gets Loud',
    senderName: 'Always Yours',
    receiverName: 'My Love',
    salutation: 'Hey love,',
    dateStamp: 'December 31, 11:42 PM',
    musicTrackId: 'synth-raat-ki-baarish',
    memory: 'Sharing one umbrella outside the bookstore while neither of us wanted to rush home.',
    paragraphs: [
      'I wanted to write this before midnight hits and everyone gets busy posting stories and sending forwarded texts. I am bad at saying this stuff out loud when we are sitting together, so I figured writing it down is better.',
      'This year had plenty of bad days. What made it so much better was just having you around. You never tried to give big speeches or fix everything. You just sat next to me, ordered food when I forgot to eat, and made me laugh until the whole day felt easier.',
      'I love the tiny things about you. Keeping old movie tickets in your wallet. Starting playlists and never finishing them. Checking if I reached home even when it is only ten minutes away.',
      'I do not have a big list of resolutions for 2027. I just want more normal mornings with you, more late drives, and another year of being on the same team.',
    ],
    closingMessage: 'Happy New Year. I am really glad it is you.',
    signature: 'Yours, always',
    photos: [],
    scrapbook: [],
  },
  {
    id: 'sample-to-myself',
    category: 'letter-to-myself',
    writingStyle: 'deep',
    themeId: 'vintage-paper',
    title: 'Notes From the Desk Drawer',
    senderName: 'Me, Dec 2026',
    receiverName: 'Me, in 2027',
    salutation: 'Dear me,',
    dateStamp: 'December 31, 10:15 PM',
    musicTrackId: 'lib-with-regards',
    memory: 'Closing the laptop at 7 PM on a hard Wednesday and just going for a walk.',
    paragraphs: [
      'Stop grading yourself so harshly on 2026. You messed up a few calls. You stayed in a couple of rooms longer than you should have, and you kept putting off rest until your shoulders felt like concrete. That is fine. Admit it and move on.',
      'You also showed up on mornings when nobody was checking in and nothing looked great. You said sorry when you were wrong. You learned the difference between people who actually care and people who just need a favor.',
      'Drop the habit of replaying old arguments in the shower. Keep the friends who ask how you are really doing and wait for the answer.',
      'For 2027, just stay steady. Be a little kinder to yourself when you slip up, finish the work that matters to you, and leave some evenings completely empty.',
    ],
    closingMessage: 'You do not have to erase last year to start fresh.',
    signature: 'See you next December',
    photos: [],
    scrapbook: [],
  },
  {
    id: 'sample-favourite-person',
    category: 'favourite-person',
    writingStyle: 'playful',
    themeId: 'minimal-white',
    title: 'To the One Who Picks Up',
    senderName: 'Your Usual Problem',
    receiverName: 'Bestie',
    salutation: 'Hey you,',
    dateStamp: 'December 31, 11:08 PM',
    musicTrackId: 'lib-almost-new',
    memory: 'Our late-night chai run that somehow turned into a three-hour talk.',
    paragraphs: [
      'If anyone deserves an actual letter instead of a copy-pasted Happy New Year GIF at 12:01, it is you. Congrats on surviving another year of my long voice notes, overthinking, and "five-minute calls" that always last an hour.',
      'Thanks for being the one person I never have to filter myself around. Whenever something good happened this year, you were the first text. Whenever something went wrong, you did not give fake advice. You just stayed on the phone.',
      'Half our inside jokes make zero sense to anyone else, and honestly that is my favorite thing about this friendship.',
      'Deal for 2027: more bad movie recs, more sudden food plans, and at least one trip we actually stop talking about and book.',
    ],
    closingMessage: 'Same coffee spot, new year. Happy New Year.',
    signature: 'Grateful for you',
    photos: [],
    scrapbook: [],
  },
  {
    id: 'sample-unspoken-feelings',
    category: 'unspoken-feelings',
    writingStyle: 'emotional',
    themeId: 'dreamy-night-sky',
    title: 'What I Never Sent',
    senderName: 'Me',
    receiverName: 'You',
    salutation: 'Before midnight,',
    dateStamp: 'December 31, 11:51 PM',
    musicTrackId: 'lib-bittersweet',
    memory: 'Standing outside under the streetlights after we said bye twice and left anyway.',
    paragraphs: [
      'I typed versions of this three times over the last few months and deleted all of them before hitting send. Tonight felt like the last honest chance to actually say it.',
      'You stayed on my mind way longer than I knew how to admit. Nothing dramatic, just small moments. Seeing something funny and automatically wanting to send it to you. Hearing a song and remembering the drive we took.',
      'Even when our weeks got busy and we stopped talking as much, that habit never really went away.',
      'I am not writing this asking for anything or trying to rewrite how things turned out. I just did not want to take another year of unsaid things into 2027.',
    ],
    closingMessage: 'I really hope 2027 is good to you.',
    signature: 'Left unsaid no longer',
    photos: [],
    scrapbook: [],
  },
  {
    id: 'sample-new-beginning',
    category: 'new-beginning',
    writingStyle: 'motivational',
    themeId: 'midnight-gold',
    title: 'Fresh Page',
    senderName: 'Dec 31',
    receiverName: 'You',
    salutation: 'Hey,',
    dateStamp: 'January 1, 12:00 AM',
    musicTrackId: 'lib-inspired',
    memory: 'That second right before a room cheers at midnight.',
    paragraphs: [
      'Midnight does not magically fix yesterday. Usually that feeling wears off by the second week of January. What it does give you is a clean pause between what taught you something and what you build next.',
      'Think about how many problems you thought would break you two years ago that you barely think about now. You got through those yourself, one boring day at a time.',
      'Do not shrink your plans just so they look safe. Work steadily, ignore loud distractions, and stay around people who want to see you win.',
      '2027 is wide open. Pick one real promise, keep it before noon, and let the rest build from there.',
    ],
    closingMessage: 'Go make it a good year.',
    signature: 'Happy 2027',
    photos: [],
    scrapbook: [],
  },
];

export const STARTER_TEMPLATES: Record<
  WritingStyleId,
  {
    title: string;
    feel: string;
    bestFor: string;
    memory: string;
    paragraphs: string[];
    closing: string;
    signature: string;
  }
> = {
  deep: {
    title: 'What Actually Mattered',
    feel: 'Honest, calm, grounded',
    bestFor: 'Partner, sibling, ya reconciliation',
    memory: 'Sitting after a long week knowing I did not have to fake being okay.',
    paragraphs: [
      'Before the year flips, I wanted to slow down and tell you what having you in my life actually meant. Days move fast, so the real stuff usually stays in our heads.',
      'This year was rough in spots. Knowing you were not trying to rush me past it and just stayed honest beside me helped more than you know.',
      'The best people are rarely the loudest ones. They are the ones who sit in the room, tell you the truth nicely, and make normal Tuesdays feel okay.',
      'In 2027 I just want more real talks, quicker apologies when we mess up, and to keep what we have here strong.',
    ],
    closing: 'Thanks for sticking around. Happy New Year.',
    signature: 'With real thanks',
  },
  romantic: {
    title: 'Before Midnight Gets Loud',
    feel: 'Warm, loving, close',
    bestFor: 'Boyfriend / Girlfriend / Spouse',
    memory: 'Your laugh catching me off guard when I was trying to be serious.',
    paragraphs: [
      'Out of everything that happened in 2026, the moments with you are still my favorite ones. I wanted to write this before midnight gets noisy.',
      'You make regular days feel lighter. Slow errands, rainy walks, half-awake morning tea. Everything feels better when you are there.',
      'I love the small things you do without thinking. Texting to check I got home safe. Picking songs for long drives. Just being easy to come back to.',
      'I do not need big promises for 2027. I just want more mornings with you and more evenings talking until we forget the time.',
    ],
    closing: 'Happy New Year, love. Glad it is you.',
    signature: 'Yours, always',
  },
  emotional: {
    title: 'Things I Don’t Say Enough',
    feel: 'Heartfelt, sincere, nostalgic',
    bestFor: 'Parents, long distance, ya unspoken feelings',
    memory: 'One late call that reminded me I did not have to do the hard weeks alone.',
    paragraphs: [
      'I am not always good at saying how much someone means to me while life is busy, so I wrote it here before another year passes.',
      'There were plenty of weeks in 2026 where I felt tired and stretched thin. Hearing your voice and remembering how patient you have been kept me going.',
      'This year showed me how rare it is to be around someone you do not have to pretend in front of. I do not take that for granted.',
      'In 2027 I just want to say thank you sooner instead of waiting until December.',
    ],
    closing: 'Lots of love and thanks, truly.',
    signature: 'Always thinking of you',
  },
  poetic: {
    title: 'Lights at Dusk',
    feel: 'Soft imagery, gentle flow',
    bestFor: 'Crush ya someone special',
    memory: 'Streetlights coming on right as the sky turned deep blue.',
    paragraphs: [
      'Most of a year blurs past fast, like rain on a train window. Somehow the small moments around you stayed sharp.',
      'You showed up like warm evening light in a cold room. Never forced, just changing how the whole place felt.',
      'Not every bond needs a loud label. Sometimes it lives in saved songs, paused smiles, and seeing a good sky and wishing you were there to see it too.',
      'As midnight turns the page, I hope 2027 is kind to you. Lighter days, easy evenings, and plenty of good surprises.',
    ],
    closing: 'Until our next good evening.',
    signature: 'Saved for midnight',
  },
  simple: {
    title: 'Wishing You a Good Year',
    feel: 'Short, clean, straightforward',
    bestFor: 'Colleague, friend, ya quick New Year wish',
    memory: 'All the easy talks that made this year better.',
    paragraphs: [
      'Everyone forwards messages at midnight, so I wanted to write a quick real one instead.',
      'Thanks for being kind and easy to work with and talk to in 2026. Good people make busy years a lot better.',
      'Wishing you good health, calm days, real progress on your goals, and plenty to smile about in 2027.',
    ],
    closing: 'Happy New Year 2027!',
    signature: 'Warm wishes',
  },
  playful: {
    title: 'Congrats on Surviving Me',
    feel: 'Funny, warm, casual',
    bestFor: 'Best friend ya fun relationship',
    memory: 'A "five-minute call" that somehow lasted two hours.',
    paragraphs: [
      'Congrats on surviving another full year of my bad timing, dramatic stories, and random late-night ideas. You deserve a trophy.',
      'Jokes aside, nobody fixes a bad mood faster than you do. Half my jokes from 2026 make zero sense without you around.',
      'Thanks for picking up the phone, telling me when I am overthinking, and never making me act serious.',
      'My deals for 2027: more unplanned food runs, better playlists, and at least one trip we actually book.',
    ],
    closing: 'Never change. Happy New Year.',
    signature: 'Your usual problem',
  },
  motivational: {
    title: 'Next Page',
    feel: 'Confident, upbeat, fresh start',
    bestFor: 'Yourself, younger sibling, ya goal-driven friend',
    memory: 'Getting through a tough week even when nobody noticed.',
    paragraphs: [
      'Take two minutes tonight and give yourself credit for how far you came this year, even on the days nobody was clapping.',
      'You handled detours, adapted when plans broke, and got through stuff you once worried about.',
      'You do not have to change your whole life on Jan 1. Just keep one small promise to yourself each morning, rest properly, and drop the noise.',
      'Step into 2027 with your head up. Go build something you are proud to put your name on.',
    ],
    closing: 'Keep going. Rooting for you.',
    signature: 'Here is to 2027',
  },
};
