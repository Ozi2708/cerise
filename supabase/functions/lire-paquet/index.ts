// Lit un paquet de café (photos) ou la page d'un torréfacteur (lien) et renvoie une fiche pré-remplie.
// Secret requis : ANTHROPIC_API_KEY. Facultatif : CLAUDE_MODEL.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const FAMILIES = ['floral', 'fruity', 'sour', 'green', 'roasted', 'spices', 'nutty', 'sweet', 'other'];
const level = { type: ['integer', 'null'], minimum: 1, maximum: 5 };
const TOOL = {
  name: 'fiche_cafe',
  description: 'Enregistre la fiche du café lue sur le paquet ou la page.',
  input_schema: {
    type: 'object',
    properties: {
      name: { type: 'string', description: 'Nom du café tel que le torréfacteur le vend, sans le nom du torréfacteur.' },
      roaster: { type: 'string' },
      origin: { type: 'string', description: 'Pays, en français.' },
      region: { type: 'string' },
      producer: { type: 'string', description: 'Ferme, station de lavage ou coopérative.' },
      variety: { type: 'string' },
      process: { type: 'string', enum: ['', 'lavé', 'nature', 'honey', 'anaérobie'] },
      altitude: { type: 'string', description: 'Par exemple « 1 900–2 200 m ».' },
      roast: { type: 'string', enum: ['', 'claire', 'moyenne', 'foncée'] },
      roast_for: { type: 'string', enum: ['', 'espresso', 'filtre', 'omni'] },
      roaster_notes: { type: 'array', items: { type: 'string' }, description: 'Notes de dégustation annoncées, en français, une par élément.' },
      flecks: { type: 'array', items: { type: 'string', enum: FAMILIES }, description: 'Familles de la roue des arômes qui correspondent aux notes annoncées.' },
      intensity: {
        type: 'object',
        description: 'Estimation de 1 à 5 à partir des notes, du process et de la torréfaction ; null si rien ne permet de juger.',
        properties: { acid: level, sweet: level, bitter: level, body: level, length: level },
        required: ['acid', 'sweet', 'bitter', 'body', 'length'],
      },
      flavored: { type: 'boolean', description: 'Café aromatisé (vanille, noisette ajoutée…).' },
      roasted_on: { type: 'string', description: 'Date de torréfaction AAAA-MM-JJ, ou chaîne vide.' },
      price: { type: ['number', 'null'], description: 'Prix en euros.' },
      weight_g: { type: ['integer', 'null'] },
      uncertain: { type: 'array', items: { type: 'string' }, description: 'Noms des champs devinés ou mal lisibles, à faire vérifier.' },
    },
    required: ['name', 'roaster', 'origin', 'process', 'roast', 'roaster_notes', 'flecks', 'intensity', 'uncertain'],
  },
};

const PROMPT = `Tu lis l'étiquette d'un paquet de café en grains (ou la page produit d'un torréfacteur) pour remplir une fiche.
Recopie ce qui est écrit. N'invente rien : un champ absent reste vide, et tout ce que tu devines ou lis mal va dans « uncertain ».
Traduis en français les pays, process et notes de dégustation. Les intensités sont une estimation, à mettre dans « uncertain ».
Le café sera bu en espresso dans une machine à grain De'Longhi.`;

function pageText(html: string) {
  const meta = [...html.matchAll(/<meta[^>]+(?:property|name)="(?:og:title|og:description|description)"[^>]+content="([^"]*)"/gi)].map((m) => m[1]);
  const ld = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const body = html
    .replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
  return [...meta, ...ld, body].join('\n').slice(0, 24000);
}

async function fetchPage(raw: string) {
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error('BAD_URL'); }
  if (!/^https?:$/.test(url.protocol) || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|\[)/.test(url.hostname)) throw new Error('BAD_URL');
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Cerise)', Accept: 'text/html' }, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error('PAGE_UNREACHABLE');
  return pageText(await res.text());
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'METHOD' }, 405);

  // Réservé aux membres d'un carnet.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: member } = await supabase.from('members').select('notebook_id').maybeSingle();
  if (!member) return json({ error: 'NOT_A_MEMBER' }, 403);

  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) return json({ error: 'NO_API_KEY' }, 503);

  let body: { images?: { media_type: string; data: string }[]; url?: string };
  try { body = await req.json(); } catch { return json({ error: 'BAD_REQUEST' }, 400); }
  const images = (body.images ?? []).slice(0, 4).filter((i) => /^image\/(jpeg|png|webp)$/.test(i.media_type) && i.data);
  const content: unknown[] = images.map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.media_type, data: i.data } }));
  if (body.url) {
    try {
      content.push({ type: 'text', text: `Page du torréfacteur (${body.url}) :\n${await fetchPage(body.url)}` });
    } catch (e) {
      return json({ error: (e as Error).message === 'BAD_URL' ? 'BAD_URL' : 'PAGE_UNREACHABLE' }, 422);
    }
  }
  if (!content.length) return json({ error: 'NOTHING_TO_READ' }, 400);
  content.push({ type: 'text', text: PROMPT });

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: Deno.env.get('CLAUDE_MODEL') || 'claude-sonnet-5-5',
      max_tokens: 1500,
      tools: [TOOL],
      tool_choice: { type: 'tool', name: TOOL.name },
      messages: [{ role: 'user', content }],
    }),
    signal: AbortSignal.timeout(60000),
  }).catch(() => null);
  if (!res) return json({ error: 'CLAUDE_UNREACHABLE' }, 502);
  if (!res.ok) {
    const detail = await res.text();
    console.error('Claude', res.status, detail.slice(0, 500));
    return json({ error: res.status === 401 ? 'BAD_API_KEY' : res.status === 429 ? 'RATE_LIMIT' : 'CLAUDE_ERROR', status: res.status }, 502);
  }
  const out = await res.json();
  const fiche = out.content?.find((c: { type: string }) => c.type === 'tool_use')?.input;
  if (!fiche) return json({ error: 'CLAUDE_ERROR' }, 502);
  return json({ fiche });
});
