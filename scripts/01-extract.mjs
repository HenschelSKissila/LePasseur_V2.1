// Étape 1 — Extraction des données VOCAB / EXPR depuis l'ancienne V2 (index.html monolithique).
// Usage : node scripts/01-extract.mjs ../index.html
// Produit : data-src/raw.json  (copie fidèle, aucune modification)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const src = process.argv[2] ?? path.resolve('..', 'index.html');
const html = fs.readFileSync(src, 'utf8');
const start = html.indexOf('const LEVELS');
const end = html.indexOf('/* ==========================================================================\n   2) ÉTAT');
if (start < 0 || end < 0) throw new Error('Bloc de données introuvable dans ' + src);

const code = html.slice(start, end) + '\n;globalThis.__out = {VOCAB, EXPR, EXPR_CATS, EXPR_TAGS};';
const ctx = {};
vm.createContext(ctx);
vm.runInContext(code, ctx, { timeout: 20000 });
const out = ctx.__out;

fs.mkdirSync('data-src', { recursive: true });
fs.writeFileSync('data-src/raw.json', JSON.stringify(out));
console.log(`VOCAB=${out.VOCAB.length} EXPR=${out.EXPR.length} → data-src/raw.json`);
