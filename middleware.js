// Vercel Routing Middleware (file convention, project without framework).
// Runs only on the root URL "/" and redirects human visitors to /pt/, /fr/ or /en/.
// Order: 1) manual choice cookie, 2) Accept-Language, 3) x-vercel-ip-country, 4) English.
// Search engine robots are never redirected: they get the static root page (English, x-default).

export const config = {
  matcher: '/',
};

const SUPPORTED = ['pt', 'en', 'fr'];

const PT_COUNTRIES = new Set(['BR', 'PT', 'AO', 'MZ', 'CV', 'GW', 'ST', 'TL']);
const FR_COUNTRIES = new Set([
  'FR', 'BE', 'CH', 'LU', 'MC',
  // overseas France
  'RE', 'GP', 'MQ', 'GF', 'YT', 'PM', 'BL', 'MF', 'WF', 'PF', 'NC',
  // French-speaking countries
  'SN', 'CI', 'CM', 'MA', 'TN', 'DZ', 'CD', 'CG', 'MG', 'HT', 'BF', 'ML', 'NE', 'TG', 'BJ',
  'GA', 'GN', 'TD', 'CF', 'BI', 'RW', 'DJ', 'KM', 'SC', 'MU', 'VU',
]);

const BOT_UA = /bot|crawl|spider|slurp|mediapartners|google-inspectiontool|google-extended|bingpreview|duckduckgo|baiduspider|yandex|sogou|exabot|facebookexternalhit|facebot|ia_archiver|applebot|petalbot|semrush|ahrefs|mj12bot|dotbot|linkedinbot|twitterbot|pinterest|slackbot|telegrambot|whatsapp|discordbot|embedly|quora link preview|redditbot|vkshare|skypeuripreview|lighthouse|chrome-lighthouse|headlesschrome/i;

export function isBot(userAgent) {
  return !userAgent || BOT_UA.test(userAgent);
}

export function langFromCookie(cookieHeader) {
  const m = /(?:^|;\s*)kdc-lang=([a-z]{2})(?:;|$)/.exec(cookieHeader || '');
  return m && SUPPORTED.includes(m[1]) ? m[1] : null;
}

// First language in the visitor's list (ordered by q-value) that is pt, en or fr.
export function langFromAcceptLanguage(header) {
  if (!header) return null;
  const items = header.split(',').map((part, index) => {
    const [tag, ...params] = part.trim().split(';');
    const qParam = params.find((p) => p.trim().startsWith('q='));
    const q = qParam ? parseFloat(qParam.trim().slice(2)) : 1;
    return { base: tag.trim().toLowerCase().split('-')[0], q: Number.isNaN(q) ? 0 : q, index };
  });
  items.sort((a, b) => b.q - a.q || a.index - b.index);
  const hit = items.find((i) => i.q > 0 && SUPPORTED.includes(i.base));
  return hit ? hit.base : null;
}

export function langFromCountry(country) {
  if (!country) return null; // header is absent in local development
  const c = country.toUpperCase();
  if (PT_COUNTRIES.has(c)) return 'pt';
  if (FR_COUNTRIES.has(c)) return 'fr';
  return null;
}

export function chooseLanguage(headers) {
  return (
    langFromCookie(headers.get('cookie')) ||
    langFromAcceptLanguage(headers.get('accept-language')) ||
    langFromCountry(headers.get('x-vercel-ip-country')) ||
    'en'
  );
}

export default function middleware(request) {
  const url = new URL(request.url);
  if (url.pathname !== '/') return; // safety: detection only on the root URL
  if (isBot(request.headers.get('user-agent'))) return; // robots see the root page as is

  const lang = chooseLanguage(request.headers);
  const target = new URL(`/${lang}/`, url);
  target.search = url.search;

  return new Response(null, {
    status: 307,
    headers: {
      Location: target.toString(),
      'Cache-Control': 'private, no-store',
      Vary: 'Cookie, Accept-Language',
    },
  });
}
