import type { LetterCategoryId, ThemeId, WritingStyleId } from '../types';

export type OccasionGroupId =
  | 'all'
  | 'quick'
  | 'love'
  | 'friends'
  | 'family'
  | 'distance'
  | 'fresh-start'
  | 'professional'
  | 'self';

export interface OccasionTemplate {
  id: string;
  occasion: Exclude<OccasionGroupId, 'all'>;
  occasionLabel: string;
  title: string;
  subtitle: string;
  category: LetterCategoryId;
  writingStyle: WritingStyleId;
  themeId: ThemeId;
  musicTrackId: string;
  memory: string;
  paragraphs: string[];
  closingMessage: string;
}

export const OCCASION_GROUPS: Array<{ id: OccasionGroupId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'quick', label: 'Quick Wish / Photo' },
  { id: 'love', label: 'Love' },
  { id: 'friends', label: 'Friends' },
  { id: 'family', label: 'Family' },
  { id: 'distance', label: 'Long Distance' },
  { id: 'fresh-start', label: 'Sorry / Fresh Start' },
  { id: 'professional', label: 'Work / Mentor' },
  { id: 'self', label: 'To Myself' },
];

export const OCCASION_TEMPLATES: OccasionTemplate[] = [
  {
    id: 'tpl-simple-wish',
    occasion: 'quick',
    occasionLabel: 'Quick Wish',
    title: 'Happy New Year 2027',
    subtitle: 'Short and sweet, ready to send',
    category: 'new-beginning',
    writingStyle: 'simple',
    themeId: 'midnight-gold',
    musicTrackId: 'lib-evening-fall-piano',
    memory: '',
    paragraphs: [
      'Happy New Year 2027! Wishing you good health, calm days, real laughs, and everything you have been hoping for.',
    ],
    closingMessage: 'Here is to a really good year.',
  },
  {
    id: 'tpl-photo-card',
    occasion: 'quick',
    occasionLabel: 'Photo Only',
    title: 'Photo Card',
    subtitle: 'Just your photo + Happy New Year',
    category: 'favourite-person',
    writingStyle: 'simple',
    themeId: 'minimal-white',
    musicTrackId: 'lib-evening-fall-harp',
    memory: '',
    paragraphs: [],
    closingMessage: 'Happy New Year 2027!',
  },
  {
    id: 'tpl-romantic-partner',
    occasion: 'love',
    occasionLabel: 'Partner',
    title: 'Best Part of My Year',
    subtitle: 'Warm note for your partner',
    category: 'deep-love',
    writingStyle: 'romantic',
    themeId: 'rose-romance',
    musicTrackId: 'synth-raat-ki-baarish',
    memory: 'The nights where we did not even have plans, just hanging out together.',
    paragraphs: [
      'Before the clock hits midnight, I wanted to tell you plainly: having you around made 2026 so much better.',
      'I love how regular days feel easier with you. Your laugh, your patience, and always knowing what I need without me asking.',
      'No big resolutions this year. Just more mornings, more late talks, and more life with you.',
    ],
    closingMessage: 'Happy New Year, love. Always yours.',
  },
  {
    id: 'tpl-romantic-cute',
    occasion: 'love',
    occasionLabel: 'Cute',
    title: 'Stuck With Me Another Year',
    subtitle: 'Funny and sweet',
    category: 'deep-love',
    writingStyle: 'playful',
    themeId: 'rose-romance',
    musicTrackId: 'synth-pehli-nazar',
    memory: 'Laughing way too hard over dumb jokes.',
    paragraphs: [
      'Congrats on surviving another year of my mood swings, midnight cravings, and "just one more picture" requests.',
      'Jokes aside, you make everything lighter just by being there. Thanks for being my favorite person to annoy.',
      'Main goal for 2027: more food dates, better photos together, and holding your hand through all of it.',
    ],
    closingMessage: 'Happy New Year! No refunds.',
  },
  {
    id: 'tpl-crush',
    occasion: 'love',
    occasionLabel: 'Crush',
    title: 'A Quick Note for You',
    subtitle: 'Sweet, light, zero pressure',
    category: 'unspoken-feelings',
    writingStyle: 'poetic',
    themeId: 'dreamy-night-sky',
    musicTrackId: 'synth-chandni-wada',
    memory: 'Every random chat that made my day better.',
    paragraphs: [
      'Everyone sends forwarded texts at midnight, so I wanted to send something a little more real.',
      'Talking to you this year honestly became one of my favorite parts of 2026. It always feels easy.',
      'No pressure at all. Just hoping 2027 brings more talks and maybe coffee sometime.',
    ],
    closingMessage: 'Have a really great 2027.',
  },
  {
    id: 'tpl-best-friend',
    occasion: 'friends',
    occasionLabel: 'Best Friend',
    title: 'To the One Who Picks Up',
    subtitle: 'For your closest friend',
    category: 'favourite-person',
    writingStyle: 'playful',
    themeId: 'minimal-white',
    musicTrackId: 'lib-almost-new',
    memory: 'Turning five-minute catchups into two-hour calls.',
    paragraphs: [
      'Thanks for being the one person I never have to fake anything around. Good news or bad news, you were always the first call.',
      'We survived another year of questionable choices, inside jokes, and long voice notes. Wouldn’t change any of it.',
      'For 2027: more trips we actually book, bigger wins for both of us, and always having each other’s back.',
    ],
    closingMessage: 'Happy New Year, legend.',
  },
  {
    id: 'tpl-parents-family',
    occasion: 'family',
    occasionLabel: 'Family',
    title: 'Thank You for Everything',
    subtitle: 'For Maa, Papa, or siblings',
    category: 'favourite-person',
    writingStyle: 'emotional',
    themeId: 'vintage-paper',
    musicTrackId: 'synth-dil-ki-baat',
    memory: 'Sitting at home knowing I always have a safe place to come back to.',
    paragraphs: [
      'I don’t say this enough when weeks get busy, so I wanted to write it here: thank you for everything you do every day.',
      'Everything good I managed in 2026 stood on the support and patience you gave without expecting anything back.',
      'My main wish for 2027 is simple. Good health, peaceful evenings, and more time together.',
    ],
    closingMessage: 'Happy New Year 2027, with lots of love.',
  },
  {
    id: 'tpl-long-distance',
    occasion: 'distance',
    occasionLabel: 'Long Distance',
    title: 'Different Cities, Same Midnight',
    subtitle: 'For someone far away tonight',
    category: 'unspoken-feelings',
    writingStyle: 'emotional',
    themeId: 'dreamy-night-sky',
    musicTrackId: 'synth-shaam-e-yaad',
    memory: 'Wishing the distance between us was just a ten-minute drive.',
    paragraphs: [
      'Even if we are counting down in different cities tonight, you are still the first person I want to celebrate with.',
      'Distance makes you notice how much someone matters. Every video call, random photo, and goodnight text meant a lot.',
      'Hope 2027 shrinks the miles and gives us that reunion we keep talking about.',
    ],
    closingMessage: 'Missing you tonight. Happy New Year 2027.',
  },
  {
    id: 'tpl-apology-fresh',
    occasion: 'fresh-start',
    occasionLabel: 'Sorry',
    title: 'Starting Fresh',
    subtitle: 'Honest note for making peace',
    category: 'unspoken-feelings',
    writingStyle: 'deep',
    themeId: 'vintage-paper',
    musicTrackId: 'synth-khamosh-ishq',
    memory: '',
    paragraphs: [
      'I didn’t want 2026 to end with things feeling off between us. I am genuinely sorry for my part in the moments that hurt.',
      'I care about what we had too much to carry old stubbornness into a new year. No rush to fix anything overnight, just wanted you to know.',
      'I really hope 2027 brings you peace and better days.',
    ],
    closingMessage: 'Wishing you a calm and happy New Year.',
  },
  {
    id: 'tpl-professional',
    occasion: 'professional',
    occasionLabel: 'Work / Mentor',
    title: 'Thanks for a Great Year',
    subtitle: 'Clean, polite, appreciative',
    category: 'new-beginning',
    writingStyle: 'simple',
    themeId: 'minimal-white',
    musicTrackId: 'lib-inspired',
    memory: '',
    paragraphs: [
      'As 2026 wraps up, I wanted to thank you for your help, guidance, and support throughout the year.',
      'Working and learning with people who care makes every challenge much easier.',
      'Wishing you good health and a great 2027 ahead.',
    ],
    closingMessage: 'Warm regards & Happy New Year 2027!',
  },
  {
    id: 'tpl-to-myself',
    occasion: 'self',
    occasionLabel: 'To Myself',
    title: 'Promise for 2027',
    subtitle: 'Honest note to yourself',
    category: 'letter-to-myself',
    writingStyle: 'motivational',
    themeId: 'midnight-gold',
    musicTrackId: 'synth-safar-e-2027',
    memory: 'Getting through the tough weeks I thought would break me.',
    paragraphs: [
      'You do not have to turn into a totally different person on Jan 1. Just show up with a bit more patience and honesty than last year.',
      'Leave behind the guilt of resting, the noise that drains you, and comparing yourself to everyone else.',
      'Keep building slowly in 2027. Protect your peace and celebrate the small wins.',
    ],
    closingMessage: 'Proud of how far I came. Ready for 2027.',
  },
];
