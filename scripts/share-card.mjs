import { readFileSync } from 'node:fs';

const cards = JSON.parse(readFileSync(new URL('./share-cards.json', import.meta.url), 'utf8'));

export function shareCard(key, origin, escape) {
  const card = cards[key];
  if (!card) throw new Error(`Missing share image for ${key}`);
  const url = origin + card.path;
  const alt = escape(card.alt);
  return [
    `<meta property="og:image" content="${url}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:type" content="image/png">',
    `<meta property="og:image:alt" content="${alt}">`,
    `<meta name="twitter:image" content="${url}">`,
    `<meta name="twitter:image:alt" content="${alt}">`,
  ].join('\n    ');
}
