// Étape 6 — Logo et icônes (iPhone, Android, favicon) générés depuis un SVG unique.
// Base : identité « Language Hub — LE PASSEUR » (anneau marine, monogramme LP à empattements,
// arc rouge, vague-flèche marine et rouge). Tout est en tracés : aucun besoin de police.
import fs from 'node:fs';
import sharp from 'sharp';

const NAVY = '#022358', RED = '#D9081C', WHITE = '#FFFFFF';

// Monogramme dans un carré 512 (centre 256,256)
const monogram = (ink = NAVY, red = RED, paper = WHITE, waves = true) => `
  <!-- arc rouge effilé (croissant) sur la gauche de l'anneau -->
  <path d="M307 67 A196 196 0 0 0 173 434 A197.6 197.6 0 0 1 307 67 Z" fill="${red}"/>
  <!-- L à empattements, son pied rejoint le P -->
  <path d="M140 112 H230 V128 H208 V262 H262 V280 H140 V264 H164 V128 H140 Z" fill="${ink}"/>
  <!-- P : fût, empattements et panse -->
  <path fill="${ink}" fill-rule="evenodd" d="
    M226 184 H332 C408 184 412 286 332 288 H298 V398 H322 V416 H226 V398 H252 V202 H226 Z
    M298 204 V268 H326 C368 268 368 204 326 204 Z"/>
  ${waves ? `<!-- vague-flèche : liseré blanc, ruban marine, filet rouge -->
  <path d="M104 352 C170 292 250 300 312 316 C356 328 394 314 424 288" fill="none" stroke="${paper}" stroke-width="30" stroke-linecap="round"/>
  <path d="M104 352 C170 292 250 300 312 316 C356 328 394 314 424 288" fill="none" stroke="${ink}" stroke-width="15" stroke-linecap="round"/>
  <path d="M122 372 C184 334 250 336 304 346 C334 352 360 350 386 342" fill="none" stroke="${paper}" stroke-width="16" stroke-linecap="round"/>
  <path d="M122 372 C184 334 250 336 304 346 C334 352 360 350 386 342" fill="none" stroke="${red}" stroke-width="8" stroke-linecap="round"/>
  <path d="M452 262 L404 272 L430 306 Z" fill="${ink}" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>` : ''}`;

const ring = (ink = NAVY, w = 22) => `<circle cx="256" cy="256" r="${236 - w / 2}" fill="none" stroke="${ink}" stroke-width="${w}"/>`;
const scaled = (inner, scale) => {
  const s = 256 * (1 - scale);
  return `<g transform="translate(${s} ${s}) scale(${scale})">${inner}</g>`;
};

// Icône d'application : fond blanc plein (iOS refuse la transparence), anneau + monogramme
const appIcon = (scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${WHITE}"/>${scaled(ring() + monogram(), scale)}</svg>`;
// Logo / favicon arrondi (utilisé dans l'en-tête et l'écran de chargement : lisible en clair comme en sombre)
const rounded = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="116" fill="${WHITE}"/>${scaled(ring() + monogram(), 0.9)}</svg>`;
// Favicon : version simplifiée lisible à 16–32 px (sans vagues, anneau plus épais)
const tiny = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="116" fill="${WHITE}"/>${scaled(ring(NAVY, 40) + monogram(NAVY, RED, WHITE, false), 0.94)}</svg>`;
// Marque seule sur fond transparent, pour fond clair
const markOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${ring()}${monogram()}</svg>`;

fs.mkdirSync('public', { recursive: true });
fs.writeFileSync('public/favicon.svg', tiny);
fs.writeFileSync('public/logo.svg', rounded);
fs.writeFileSync('public/logo-mark.svg', markOnly);

const png = (svg, size, file) => sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toFile(file);
await Promise.all([
  png(appIcon(0.9), 180, 'public/apple-touch-icon.png'), // iPhone : iOS arrondit lui-même les coins
  png(appIcon(0.9), 192, 'public/icon-192.png'),
  png(appIcon(0.9), 512, 'public/icon-512.png'),
  png(appIcon(0.76), 512, 'public/icon-maskable-512.png'), // Android adaptatif : tout dans la zone de sécurité (rayon 40 %)
  png(tiny, 32, 'public/favicon-32.png'),
]);
if (process.argv.includes('--preview')) await png(rounded, 512, process.argv.at(-1));
console.log('icônes générées dans public/');
