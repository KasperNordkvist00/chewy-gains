// Chewy Gains checkout: takes the cart from the site and opens a Stripe Checkout payment page.
// Prices are read from docs/produkter.json here, on the server, so nobody can change them in the browser.
// Settings (Cloudflare → Workers → chewy-gains-kassa → Settings → Variables):
//   STRIPE_SECRET_KEY  (secret)  your Stripe secret key, sk_live_… or sk_test_… while testing
//   SITE_URL           the shop's address, e.g. https://kaspernordkvist00.github.io/chewy-gains
import DATA from '../docs/produkter.json';

const BY = Object.fromEntries(DATA.produkter.map(p => [p.id, p]));
const ore = kr => Math.round(kr * 100);

function cors(env, req) {
  const site = (env.SITE_URL || '').replace(/\/$/, ''), origin = req.headers.get('origin') || '';
  // only the shop itself may open a checkout (and localhost while testing)
  const ok = origin && (site.startsWith(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));
  return { 'access-control-allow-origin': ok ? origin : site || '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' };
}
const json = (body, status, headers) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

// the cart as Stripe line items; refuses anything not for sale
export function lineItems(items) {
  if (!Array.isArray(items) || !items.length || items.length > 30) throw new Error('Varukorgen är tom');
  return items.map(({ id, antal }) => {
    const p = BY[id], n = Math.floor(Number(antal));
    if (!p) throw new Error('Okänd vara');
    if (p.pris == null || !p.ilager) throw new Error(`${p.namn} går inte att köpa just nu`);
    if (!(n >= 1 && n <= 99)) throw new Error('Fel antal');
    return { name: p.namn, amount: ore(p.pris), quantity: n };
  });
}
// Stripe's API takes form fields with bracketed keys
export function checkoutForm(lines, site) {
  const f = new URLSearchParams();
  f.set('mode', 'payment'); f.set('locale', 'sv'); f.set('currency', 'sek');
  f.set('success_url', site + '/tack.html'); f.set('cancel_url', site + '/?korg');
  f.set('shipping_address_collection[allowed_countries][0]', 'SE');
  f.set('phone_number_collection[enabled]', 'true');
  lines.forEach((l, i) => {
    f.set(`line_items[${i}][quantity]`, String(l.quantity));
    f.set(`line_items[${i}][price_data][currency]`, 'sek');
    f.set(`line_items[${i}][price_data][unit_amount]`, String(l.amount));
    f.set(`line_items[${i}][price_data][product_data][name]`, l.name);
  });
  // shipping from produkter.json; free above the threshold
  const F = DATA.frakt || {}, subtotal = lines.reduce((s, l) => s + l.amount * l.quantity, 0);
  if (F.pris != null) {
    const free = F.fritt_over != null && subtotal >= ore(F.fritt_over);
    f.set('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
    f.set('shipping_options[0][shipping_rate_data][display_name]', free ? 'Fri frakt' : 'Frakt');
    f.set('shipping_options[0][shipping_rate_data][fixed_amount][amount]', String(free ? 0 : ore(F.pris)));
    f.set('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'sek');
  }
  return f;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), h = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (url.pathname !== '/kassa' || req.method !== 'POST') return json({ fel: 'Hittades inte' }, 404, h);
    if (!env.STRIPE_SECRET_KEY || !env.SITE_URL) return json({ fel: 'Kassan är inte inställd än' }, 503, h);
    let lines;
    try { lines = lineItems((await req.json()).items); } catch (e) { return json({ fel: e.message }, 400, h); }
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'content-type': 'application/x-www-form-urlencoded' },
      body: checkoutForm(lines, env.SITE_URL.replace(/\/$/, ''))
    });
    const d = await r.json();
    if (!r.ok) return json({ fel: 'Betalningen kunde inte startas' }, 502, h);
    return json({ url: d.url }, 200, h);
  }
};
