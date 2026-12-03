// npm run job <lien>  → lit une offre d'emploi et prépare un plan d'entraînement pour ce poste.
//   npm run job https://exemple.com/offre/123
//   npm run job offre.txt          (offre copiée dans un fichier, pour les sites qui demandent une connexion)
//
// Ce que ça fait :
//   1. Récupère le texte de l'offre.
//   2. Repère les technologies et les sujets demandés (React, TypeScript, accessibilité, API…).
//   3. Conseille les katas du repo qui y correspondent, dans l'ordre.
//   4. Écrit offres/<nom>.md : le plan + un prompt prêt à coller dans Claude pour générer des katas sur mesure.
//   5. Avec OPENAI_API_KEY dans .env : ajoute les exercices de live coding probables pour ce poste.
import fs from 'node:fs';
import path from 'node:path';
import OpenAI from 'openai';
import { color, listKatas, ROOT } from './lib.js';

try {
  process.loadEnvFile(path.join(ROOT, '.env'));
} catch {
  // pas de .env : plan sans analyse OpenAI
}

const MODEL = process.env.OPENAI_MODEL || 'gpt-6-astra';
const OFFERS_DIR = path.join(ROOT, 'offres');
const MAX_OFFER_CHARS = 6000;

// Chaque sujet : comment le repérer dans l'offre (texte en minuscules, sans accents) et les katas qui l'entraînent.
const TOPICS = [
  { name: 'React', pattern: /\breact(\.?js)?\b/, katas: ['01', '03', '05', '12', '13', '14', '15', '08'] },
  { name: 'TypeScript', pattern: /\btypescript\b/, katas: ['01', '02', '03', '04', '05', '06', '07', '08', '15'] },
  { name: 'JavaScript', pattern: /\bjavascript\b|(?<![.\w])js\b|\becmascript\b/, katas: ['09', '10', '11', '04', '02'] },
  { name: 'Node.js / API', pattern: /\bnode(\.?js)?\b|\bexpress\b|\bapi\b|\brest\b|back-?end|fullstack|full-stack/, katas: ['07', '04', '09'] },
  { name: 'NestJS', pattern: /\bnest(js)?\b/, katas: ['07'] },
  { name: 'Accessibilité', pattern: /accessibilit|\ba11y\b|\bwcag\b|\brgaa\b|\baria\b/, katas: ['13', '15', '06'] },
  { name: 'IA / LLM / temps réel', pattern: /\bllm\b|\bia\b|\bai\b|intelligence artificielle|\bgpt\b|chatbot|genai|generati|streaming|temps reel|real-?time|websocket/, katas: ['05', '08', '04'] },
  { name: 'Performance / cache', pattern: /performance|\bcache|optimi[sz]/, katas: ['09', '12', '15'] },
  { name: 'Sécurité', pattern: /securite|security|\bxss\b|owasp/, katas: ['06'] },
  { name: 'Recherche', pattern: /recherche|\bsearch|elasticsearch|algolia/, katas: ['12', '10', '13'] },
  { name: 'Éditeur / collaboration', pattern: /editeur|\beditor|collaborati|wysiwyg/, katas: ['11', '03'] },
  { name: 'Design system / UI', pattern: /design system|composants|\bcomponents?\b|\bui\b|storybook/, katas: ['13', '15', '06'] },
  { name: 'E-commerce', pattern: /e-?commerce|marketplace|panier|checkout|catalogue/, katas: ['14', '15', '09', '12'] },
];

// Sujets demandés que les katas du repo ne couvrent pas : à générer avec le prompt.
const NOT_COVERED = [
  { name: 'Vue', pattern: /\bvue(\.?js)?\b/ },
  { name: 'Angular', pattern: /\bangular\b/ },
  { name: 'Svelte', pattern: /\bsvelte/ },
  { name: 'Next.js', pattern: /next\.?js/ },
  { name: 'React Native', pattern: /react native/ },
  { name: 'GraphQL', pattern: /graphql/ },
  { name: 'Redux / store', pattern: /\bredux\b|zustand|\bmobx\b/ },
  { name: 'Formulaires', pattern: /formulaire|\bforms?\b/ },
  { name: 'SQL / base de données', pattern: /\bsql\b|postgres|mysql|mongo/ },
  { name: 'Python', pattern: /\bpython\b|django|fastapi/ },
  { name: 'Tests', pattern: /\btdd\b|\bjest\b|vitest|cypress|playwright|tests? (unitaires|e2e|end-to-end)|unit tests?/ },
];

main().catch((error) => {
  console.log(color.red(`\n  ${error.message}`));
  process.exit(1);
});

async function main() {
  const source = process.argv[2];
  if (!source) {
    console.log(color.yellow('Colle le lien de l\'offre : npm run job https://exemple.com/offre/123'));
    console.log(color.dim('Le site demande une connexion (LinkedIn…) ? Copie le texte de l\'offre dans un fichier, puis : npm run job offre.txt'));
    process.exit(1);
  }

  const offer = await readOffer(source);
  if (offer.text.length < 300) {
    throw new Error(
      'Je n\'ai trouvé presque aucun texte sur cette page (connexion obligatoire, ou page construite en JavaScript).\n' +
        '  Copie le texte de l\'offre dans un fichier, puis : npm run job offre.txt',
    );
  }

  const searchable = foldAccents(offer.text.toLowerCase());
  const topics = TOPICS.filter((topic) => topic.pattern.test(searchable));
  const notCovered = NOT_COVERED.filter((topic) => topic.pattern.test(searchable));
  const recommendations = recommendKatas(topics);
  const seniority = detectSeniority(searchable);

  printPlan(offer, topics, notCovered, recommendations, seniority);

  let aiPlan = null;
  if (process.env.OPENAI_API_KEY) {
    try {
      console.log(color.dim('\n  Analyse de l\'offre par OpenAI…'));
      aiPlan = await askOpenAI(offer);
      printAiPlan(aiPlan);
    } catch (error) {
      console.log(color.yellow(`  Analyse OpenAI impossible : ${error.message}`));
    }
  } else {
    console.log(color.dim('\n  Ajoute OPENAI_API_KEY dans .env pour avoir aussi les exercices probables pour ce poste.'));
  }

  const file = writeOfferFile(offer, topics, notCovered, recommendations, seniority, aiPlan);
  console.log(`\n  ${color.bold('Plan et prompt enregistrés :')} ${path.relative(process.cwd(), file)}`);
  console.log(color.dim('  Le prompt à la fin du fichier se colle dans Claude pour générer des katas sur mesure.'));
  if (recommendations.length > 0) {
    console.log(`\n  Pour commencer : ${color.bold(`npm run kata ${recommendations[0].id}`)}\n`);
  }
}

// ── Lire l'offre ────────────────────────────────────────────────────────────

async function readOffer(source) {
  if (!/^https?:\/\//i.test(source)) {
    const text = fs.readFileSync(path.resolve(source), 'utf8').trim();
    const firstLine = text.split('\n')[0].trim();
    return { title: firstLine.slice(0, 120), company: '', text, url: '' };
  }

  console.log(color.dim(`  Lecture de l'offre : ${source}`));
  let response;
  try {
    response = await fetch(source, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; itw-training-katas)', 'accept-language': 'fr,en;q=0.8' },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    throw new Error(unreachableMessage(error));
  }
  if (!response.ok) {
    throw new Error(`La page a répondu ${response.status}. Copie le texte de l'offre dans un fichier, puis : npm run job offre.txt`);
  }
  const html = await response.text();

  // Beaucoup de sites d'emploi décrivent l'offre en JSON-LD (schema.org/JobPosting) : c'est le texte le plus propre.
  const posting = findJobPosting(html);
  if (posting) {
    return {
      title: posting.title ?? pageTitle(html),
      company: posting.hiringOrganization?.name ?? '',
      text: htmlToText(`${posting.title ?? ''}\n${posting.description ?? ''}`),
      url: source,
    };
  }
  return { title: pageTitle(html), company: '', text: htmlToText(html), url: source };
}

// fetch dit seulement « fetch failed » : on explique la cause en français.
function unreachableMessage(error) {
  const fallback = 'Sinon, copie le texte de l\'offre dans un fichier, puis : npm run job offre.txt';
  if (error.name === 'TimeoutError') {
    return `La page n'a pas répondu en 15 secondes. Réessaie plus tard.\n  ${fallback}`;
  }
  const code = error.cause?.code ?? error.cause?.errors?.[0]?.code;
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    return `Impossible d'ouvrir cette adresse : ce site n'existe pas, ou tu n'es pas connectée à internet.\n  Vérifie le lien : copie-le depuis la barre d'adresse de ton navigateur.\n  ${fallback}`;
  }
  return `Impossible d'ouvrir cette adresse. Vérifie le lien.\n  ${fallback}`;
}

function findJobPosting(html) {
  const blocks = html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi);
  for (const block of blocks) {
    let data;
    try {
      data = JSON.parse(block[1]);
    } catch {
      continue;
    }
    const items = [data, ...(data['@graph'] ?? [])].flat();
    const posting = items.find((item) => item && item['@type'] === 'JobPosting');
    if (posting) return posting;
  }
  return null;
}

function pageTitle(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) return 'Offre sans titre';
  return decodeEntities(match[1]).trim();
}

function htmlToText(html) {
  const withoutCode = html.replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, ' ');
  const withLineBreaks = withoutCode.replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|section|tr|ul|ol)>/gi, '\n');
  const withoutTags = withLineBreaks.replace(/<[^>]+>/g, ' ');
  return decodeEntities(withoutTags)
    .replace(/[ \t ]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function decodeEntities(text) {
  const named = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ucirc: 'û', icirc: 'î', iuml: 'ï',
    rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', hellip: '…', mdash: '—', ndash: '–', euro: '€',
  };
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== '#') return named[code] ?? named[code.toLowerCase()] ?? entity;
    if (code[1] === 'x' || code[1] === 'X') return String.fromCodePoint(parseInt(code.slice(2), 16));
    return String.fromCodePoint(Number(code.slice(1)));
  });
}

function foldAccents(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '');
}

// ── Analyser ────────────────────────────────────────────────────────────────

// Un kata gagne un point par sujet de l'offre qu'il entraîne. À égalité, le plus facile d'abord.
function recommendKatas(topics) {
  const katas = listKatas();
  const scored = [];
  for (const kata of katas) {
    const reasons = topics.filter((topic) => topic.katas.includes(kata.id)).map((topic) => topic.name);
    // "Kata 15 · Tableau triable" → "Tableau triable"
    const title = kata.title.replace(/^Kata \d+ · /, '');
    if (reasons.length > 0) scored.push({ ...kata, title, reasons });
  }
  scored.sort((a, b) => b.reasons.length - a.reasons.length || a.level - b.level);
  return scored.slice(0, 6);
}

function detectSeniority(text) {
  if (/\b(lead|staff|principal|senior|confirme|experimente)\b/.test(text)) return 'senior';
  if (/\b(junior|stage|stagiaire|intern|alternan\w*)\b/.test(text)) return 'junior';
  return 'non précisé';
}

// ── Afficher ────────────────────────────────────────────────────────────────

function printPlan(offer, topics, notCovered, recommendations, seniority) {
  console.log(`\n  ${color.bold(offer.title)}${offer.company ? color.dim(` · ${offer.company}`) : ''}`);
  console.log(color.dim(`  Niveau demandé : ${seniority}`));

  if (topics.length === 0) {
    console.log(color.yellow('\n  Aucun sujet couvert par les katas n\'a été repéré dans cette offre.'));
  } else {
    console.log(`\n  ${color.bold('Sujets repérés')} : ${topics.map((topic) => topic.name).join(' · ')}`);
  }

  if (recommendations.length > 0) {
    console.log(`\n  ${color.bold('Katas conseillés, dans l\'ordre')}`);
    recommendations.forEach((kata, index) => {
      console.log(`  ${index + 1}. ${kata.id} · ${kata.title} ${color.dim(`(niveau ${kata.level}/5, ${kata.reasons.join(', ')})`)}`);
    });
  }

  if (notCovered.length > 0) {
    console.log(`\n  ${color.yellow('Demandé dans l\'offre, pas encore dans les katas')} : ${notCovered.map((topic) => topic.name).join(' · ')}`);
    console.log(color.dim('  → génère des katas sur ces sujets avec le prompt du fichier.'));
  }
}

function printAiPlan(plan) {
  console.log(`\n  ${color.bold('Ce que l\'entretien risque de tester')}`);
  console.log(`  ${plan.summary}`);
  console.log(`\n  ${color.bold('Exercices de live coding probables')}`);
  plan.likelyExercises.forEach((exercise, index) => {
    console.log(`  ${index + 1}. ${exercise.title} ${color.dim(`(${exercise.why})`)}`);
  });
  console.log(`\n  ${color.bold('Questions à préparer')}`);
  for (const question of plan.questions) console.log(`  · ${question}`);
}

// ── OpenAI (facultatif) ─────────────────────────────────────────────────────

const AI_PLAN_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'Deux phrases : ce que cet entretien technique va probablement évaluer' },
    likelyExercises: {
      type: 'array',
      minItems: 3,
      maxItems: 5,
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Exercice de live coding de 20 à 45 min, concret' },
          why: { type: 'string', description: 'Le passage de l\'offre qui le justifie, en une phrase' },
        },
        required: ['title', 'why'],
        additionalProperties: false,
      },
    },
    questions: { type: 'array', minItems: 3, maxItems: 5, items: { type: 'string' }, description: 'Questions techniques à préparer' },
  },
  required: ['summary', 'likelyExercises', 'questions'],
  additionalProperties: false,
};

async function askOpenAI(offer) {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await client.responses.create({
    model: MODEL,
    instructions:
      'Tu aides une développeuse frontend/fullstack à préparer un entretien de live coding pour une offre précise. ' +
      'Réponds en français, avec des phrases claires et complètes. Base-toi uniquement sur le texte de l\'offre.',
    input: `Offre : ${offer.title} ${offer.company}\n\n${offer.text.slice(0, MAX_OFFER_CHARS)}`,
    text: { format: { type: 'json_schema', name: 'job_plan', strict: true, schema: AI_PLAN_SCHEMA } },
  });
  if (!response.output_text) throw new Error(`pas de réponse (statut : ${response.status})`);
  return JSON.parse(response.output_text);
}

// ── Fichier offres/<nom>.md ─────────────────────────────────────────────────

function writeOfferFile(offer, topics, notCovered, recommendations, seniority, aiPlan) {
  fs.mkdirSync(OFFERS_DIR, { recursive: true });
  const file = path.join(OFFERS_DIR, `${slugify(`${offer.company} ${offer.title}`)}.md`);

  const lines = [`# Entraînement · ${offer.title}`, ''];
  if (offer.company) lines.push(`Entreprise : ${offer.company}  `);
  if (offer.url) lines.push(`Offre : ${offer.url}  `);
  lines.push(`Niveau demandé : ${seniority}`, '');

  lines.push('## Katas conseillés', '');
  if (recommendations.length === 0) lines.push('Aucun kata du repo ne correspond directement : utilise le prompt plus bas.');
  recommendations.forEach((kata, index) => {
    lines.push(`${index + 1}. \`npm run kata ${kata.id}\` · ${kata.title} (niveau ${kata.level}/5 ; ${kata.reasons.join(', ')})`);
  });
  lines.push('');

  if (notCovered.length > 0) {
    lines.push('## Demandé dans l\'offre, pas encore dans les katas', '', notCovered.map((topic) => `- ${topic.name}`).join('\n'), '');
  }

  if (aiPlan) {
    lines.push('## Ce que l\'entretien risque de tester', '', aiPlan.summary, '');
    lines.push('## Exercices de live coding probables', '');
    aiPlan.likelyExercises.forEach((exercise, index) => lines.push(`${index + 1}. **${exercise.title}** : ${exercise.why}`));
    lines.push('', '## Questions à préparer', '', ...aiPlan.questions.map((question) => `- ${question}`), '');
  }

  lines.push('## Prompt à coller dans Claude', '', 'Copie tout ce qui suit dans une nouvelle conversation avec Claude.', '', '---', '');
  lines.push(buildPrompt(offer, topics, notCovered, seniority));
  fs.writeFileSync(file, lines.join('\n'));
  return file;
}

// Reprend PROMPT-PARTENAIRE.md et remplit « Ma demande » avec l'offre.
function buildPrompt(offer, topics, notCovered, seniority) {
  const partnerPrompt = fs.readFileSync(path.join(ROOT, 'PROMPT-PARTENAIRE.md'), 'utf8');
  const afterScissors = partnerPrompt.split(/^✂.*$/m)[1] ?? partnerPrompt;
  const withoutRequest = afterScissors.split(/^## Ma demande/m)[0].trim();

  let language = 'JavaScript';
  if (topics.some((topic) => topic.name === 'TypeScript')) language = 'TypeScript';
  if (topics.some((topic) => topic.name === 'React')) language = `React (${language})`;

  const subjects = [...topics, ...notCovered].map((topic) => topic.name).join(', ') || 'à déduire de l\'offre';
  const request = [
    '## Ma demande',
    '',
    `- Offre visée : ${offer.title}${offer.company ? ` chez ${offer.company}` : ''} (niveau ${seniority})`,
    `- Sujets repérés dans l'offre : ${subjects}`,
    '- Thème : choisis les exercices qui ressemblent le plus à ce que cette entreprise ferait passer en live coding, d\'après l\'offre ci-dessous. Donne la priorité aux sujets pas encore pratiqués.',
    '- Domaine métier : celui de l\'offre',
    `- Langage : ${language}`,
    '- Durée cible : 25 min',
    '- Variante : un exercice à partir de zéro, un exercice « corriger un code existant »',
    '- Nombre d\'exercices : 2',
    '',
    'Texte de l\'offre :',
    '',
    '```text',
    offer.text.slice(0, MAX_OFFER_CHARS),
    '```',
  ];
  return `${withoutRequest}\n\n${request.join('\n')}\n`;
}

function slugify(text) {
  const slug = foldAccents(text.toLowerCase())
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'offre';
}
