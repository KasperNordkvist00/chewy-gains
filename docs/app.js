// app.js: the shop. Products come from produkter.json, the cart lives in this browser (localStorage),
// and "Till kassan" sends the cart to the checkout worker, which opens Stripe's payment page.
// The background reacts to scrolling: the glow takes each section's colour, the neon grid rolls,
// and sweets float past at different depths.
(() => {
const $ = id => document.getElementById(id);
const CFG = window.CG_CONFIG || {};
const RM = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.add('js');
let DATA = { produkter: [], frakt: {} }, BY = {};
const kr = v => v == null ? null : (Math.round(v * 100) % 100 ? v.toFixed(2).replace('.', ',') : String(Math.round(v))) + ' kr';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ph = v => v == null || v === '' ? null : v; // null when a value is still a placeholder

/* ---------- drawings: the mascot and a bag ---------- */
// the tough gummy bear from the logo sketches, lifting a dumbbell
function mascot(color, ink) {
  return `<svg viewBox="0 0 320 320" aria-hidden="true"><rect x="60" y="74" width="200" height="16" rx="8" fill="${color}"/><rect x="42" y="50" width="26" height="62" rx="9" fill="${color}"/><rect x="252" y="50" width="26" height="62" rx="9" fill="${color}"/>
  <circle cx="108" cy="150" r="28" fill="#fff"/><circle cx="212" cy="150" r="28" fill="#fff"/><circle cx="160" cy="200" r="80" fill="#fff"/>
  <path d="M114 176 L150 190M206 176 L170 190" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><circle cx="136" cy="202" r="9" fill="${ink}"/><circle cx="184" cy="202" r="9" fill="${ink}"/>
  <path d="M142 236 L178 236" stroke="${ink}" stroke-width="9" stroke-linecap="round"/></svg>`;
}
// a bag in the dark gym style: colour strip, mascot, wordmark, flavour pill and protein
function bag(p, opts = {}) {
  const c = p.farg || '#fff', prot = ph(p.protein_g), vikt = ph(p.vikt_g), id = 'b' + Math.random().toString(36).slice(2, 7);
  const name = esc(p.typ === 'paket' ? 'Mixpaket' : p.namn).toUpperCase();
  const pillW = Math.max(120, name.length * 13 + 36);
  return `<svg viewBox="0 0 280 400" ${opts.title ? `role="img" aria-label="${esc(p.namn)}"` : 'aria-hidden="true"'}>
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1D1D20"/><stop offset=".55" stop-color="#121214"/><stop offset="1" stop-color="#0A0A0B"/></linearGradient>
  <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <path d="M18 16 Q140 4 262 16 L270 370 Q140 392 10 370 Z" fill="url(#${id})" stroke="${c}" stroke-opacity=".35" stroke-width="2"/>
  <path d="M18 16 Q140 4 262 16 L263 44 Q140 32 17 44 Z" fill="${c}"/>
  <g stroke="#0B0B0C" stroke-opacity=".35" stroke-width="3">${Array.from({ length: 22 }, (_, k) => `<line x1="${24 + k * 11}" y1="${16 - Math.sin(k / 21 * Math.PI) * 3}" x2="${24 + k * 11}" y2="${44 - Math.sin(k / 21 * Math.PI) * 3}"/>`).join('')}</g>
  <g transform="translate(92 66) scale(.3)">${mascot(c, '#121214').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
  <text x="140" y="200" text-anchor="middle" font-family="Archivo Black, Impact, sans-serif" font-size="44" fill="#fff">CHEWY</text>
  <text x="140" y="242" text-anchor="middle" font-family="Archivo Black, Impact, sans-serif" font-size="44" fill="#fff">GAINS</text>
  <rect x="${140 - pillW / 2}" y="258" width="${pillW}" height="32" rx="16" fill="${c}"/>
  <text x="140" y="280" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-weight="700" font-size="15" letter-spacing="2" fill="#0B0B0C">${name}</text>
  <text x="140" y="328" text-anchor="middle" font-family="Archivo Black, Impact, sans-serif" font-size="30" fill="${c}">${prot != null ? prot + ' G' : '[X] G'}<tspan font-family="Outfit, system-ui, sans-serif" font-weight="700" font-size="14" fill="#fff" letter-spacing="2"> PROTEIN</tspan></text>
  <text x="140" y="352" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-weight="600" font-size="11" letter-spacing="2" fill="#9A9AA2">${vikt != null ? vikt + ' G' : '[VIKT] G'} · SOUR PROTEIN CANDY</text>
  <path d="M40 30 Q60 200 46 360" stroke="url(#${id}s)" stroke-width="26" fill="none"/>
  </svg>`;
}

/* ---------- content ---------- */
function render() {
  const P = DATA.produkter, flavours = P.filter(p => p.typ !== 'paket'), mix = P.find(p => p.typ === 'paket');
  document.querySelectorAll('[data-mascot]').forEach(e => e.innerHTML = mascot('#C6FF3D', '#0B0B0C'));
  $('heroBag').innerHTML = bag(flavours[0] || {}, { title: true });
  // facts under the headline: only those that are filled in
  const prot = flavours.map(p => ph(p.protein_g)).filter(v => v != null), price = P.map(p => ph(p.pris)).filter(v => v != null);
  const facts = [`<b>${flavours.length}</b> sura smaker`, prot.length ? `<b>${Math.max(...prot)} g</b> protein per påse` : '<b>[X] g</b> protein per påse', price.length ? `från <b>${kr(Math.min(...price))}</b>` : null, 'Kort · Apple Pay · Klarna'].filter(Boolean);
  $('heroFacts').innerHTML = facts.map(f => `<li>${f}</li>`).join('');
  if (prot.length) document.querySelectorAll('[data-protein-text]').forEach(e => e.textContent = `${Math.max(...prot)} g protein per påse`);
  // ticker
  const bit = flavours.map(p => `<span>${esc(p.namn)}<i style="background:${p.farg};box-shadow:0 0 12px ${p.farg}"></i></span>`).join('') + '<span>Surt &amp; segt<i style="background:#fff"></i></span>';
  $('ticker').innerHTML = bit + bit + bit + bit;
  // product cards
  $('products').innerHTML = flavours.map(card).join('');
  // the mix bundle
  if (mix) {
    const pr = ph(mix.pris);
    $('mixCard').style.setProperty('--c', '#fff');
    $('mixCard').innerHTML = `<div><p class="eyebrow">Mixpaket</p><h2>Alla fyra.<br>En påse var.</h2><p>${esc(mix.kort)}</p>
      <div class="buy" style="justify-content:flex-start;gap:18px"><span class="price">${pr != null ? kr(pr) : 'Pris kommer snart'}</span>
      <button class="btn btn-neon" data-add="${mix.id}" ${pr == null || !mix.ilager ? 'disabled' : ''}>${!mix.ilager ? 'Slut för tillfället' : pr == null ? 'Snart i butik' : 'Lägg i varukorgen'}</button></div></div>
      <div class="mix-bags" id="mixBags">${(mix.innehall || []).map(id => BY[id]).filter(Boolean).map(bag).join('')}</div>`;
  }
  // footer: company details (required for a web shop)
  const co = CFG.foretag || {};
  document.querySelectorAll('[data-co]').forEach(e => { const k = e.dataset.co, v = co[k] || ''; e.textContent = k === 'orgnr' && v ? 'Org.nr ' + v : v; });
  const ins = document.querySelector('[data-insta]'); if (CFG.instagram) { ins.href = CFG.instagram; ins.hidden = false; ins.rel = 'noopener'; ins.target = '_blank'; }
  const F = DATA.frakt || {};
  if (ph(F.text)) document.querySelectorAll('[data-frakt-text]').forEach(e => e.textContent = F.text);
  document.querySelectorAll('[data-frakt-pris]').forEach(e => e.textContent = F.pris == null ? '[FRAKTPRIS]' : `${kr(F.pris)}${F.fritt_over != null ? `, fri frakt när du handlar för minst ${kr(F.fritt_over)}` : ''}.`);
  tiltCards();
}
function card(p) {
  const pr = ph(p.pris), sold = !p.ilager;
  return `<article class="card reveal" style="--c:${p.farg}">
    <button class="card-art" data-open="${p.id}" aria-label="Visa innehåll och näringsvärde för ${esc(p.namn)}">${bag(p)}</button>
    <div class="meta"><span class="tag c">${ph(p.protein_g) != null ? p.protein_g + ' g protein' : '[X] g protein'}</span><span class="tag">${ph(p.vikt_g) != null ? p.vikt_g + ' g' : '[VIKT] g'}</span></div>
    <h3>${esc(p.namn)}</h3><p class="kort">${esc(p.kort)}</p>
    <div class="buy"><span class="price">${pr != null ? kr(pr) : '<small>Pris kommer snart</small>'}</span>
      <button class="add" data-add="${p.id}" ${pr == null || sold ? 'disabled' : ''}>${sold ? 'Slut' : pr == null ? 'Snart' : 'Lägg i korgen'}</button></div>
  </article>`;
}
// one product's details: what it is, ingredients, allergens and nutrition (needed before purchase)
function openProduct(id) {
  const p = BY[id]; if (!p) return; const n = p.naring, pr = ph(p.pris);
  const rows = n ? [['Energi', n.energi_kcal, 'kcal'], ['Fett', n.fett_g, 'g'], ['Kolhydrater', n.kolhydrater_g, 'g'], ['varav sockerarter', n.varav_socker_g, 'g'], ['Protein', n.protein_g, 'g'], ['Salt', n.salt_g, 'g']]
    .map(([k, v, u]) => `<tr><th>${k}</th><td>${v == null ? '[–]' : String(v).replace('.', ',') + ' ' + u}</td></tr>`).join('') : '';
  $('pdBody').style.setProperty('--c', p.farg);
  $('pdBody').innerHTML = `<div class="pd-art">${bag(p)}</div><div class="pd-info">
    <button class="icon-btn pd-close" data-close aria-label="Stäng"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
    <h2 id="pdName">${esc(p.namn)}</h2><p>${esc(p.beskrivning)}</p>
    <div class="buy" style="justify-content:flex-start;gap:16px"><span class="price">${pr != null ? kr(pr) : '<small>Pris kommer snart</small>'}</span>
    <button class="add" style="--c:${p.farg}" data-add="${p.id}" ${pr == null || !p.ilager ? 'disabled' : ''}>${!p.ilager ? 'Slut' : pr == null ? 'Snart' : 'Lägg i korgen'}</button></div>
    <h4>INGREDIENSER</h4><p>${esc(p.ingredienser)}</p><h4>ALLERGENER</h4><p>${esc(p.allergener)}</p>
    ${n ? `<h4>NÄRINGSVÄRDE PER 100 G</h4><table class="nut">${rows}</table>` : ''}</div>`;
  $('pdlg').showModal();
}

/* ---------- cart ---------- */
const KEY = 'cg-cart';
let cart = {}; try { cart = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { } };
const sub = () => Object.entries(cart).reduce((s, [id, q]) => s + (BY[id] && ph(BY[id].pris) != null ? BY[id].pris * q : 0), 0);
function shipping(s) { const F = DATA.frakt || {}; if (!s) return 0; if (F.fritt_over != null && s >= F.fritt_over) return 0; return F.pris; }
function add(id, n = 1) {
  const p = BY[id]; if (!p || ph(p.pris) == null || !p.ilager) return;
  cart[id] = Math.max(0, Math.min(99, (cart[id] || 0) + n)); if (!cart[id]) delete cart[id];
  save(); drawCart();
  if (n > 0) { toast(`${p.namn} ligger i varukorgen`); const c = $('cartCount'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
}
function drawCart() {
  for (const id of Object.keys(cart)) if (!BY[id] || ph(BY[id].pris) == null) delete cart[id];
  const items = Object.entries(cart), count = items.reduce((s, [, q]) => s + q, 0), s = sub(), sh = shipping(s);
  $('cartCount').textContent = count;
  $('cartItems').innerHTML = items.length ? items.map(([id, q]) => { const p = BY[id]; return `<div class="line-item">${bag(p)}<div><b>${esc(p.namn)}</b><small>${kr(p.pris)} st</small></div>
    <div class="qty"><button data-q="${id}" data-d="-1" aria-label="En ${esc(p.namn)} mindre">–</button><span>${q}</span><button data-q="${id}" data-d="1" aria-label="En ${esc(p.namn)} till">+</button></div></div>`; }).join('')
    : '<p class="empty">Varukorgen är tom.<br>Välj en smak för att komma igång.</p>';
  $('cartSub').textContent = kr(s);
  $('cartShip').textContent = !s ? '–' : sh == null ? 'Beräknas i kassan' : sh === 0 ? 'Fri frakt' : kr(sh);
  $('cartTotal').textContent = kr(s + (sh || 0));
  $('checkoutBtn').disabled = !items.length;
  const F = DATA.frakt || {};
  $('cartNote').textContent = s && F.fritt_over != null && s < F.fritt_over ? `Handla för ${kr(F.fritt_over - s)} till så får du fri frakt.` : '';
}
let lastFocus = null;
function openCart(on) {
  $('cart').classList.toggle('open', on); $('cart').setAttribute('aria-hidden', !on); $('scrim').hidden = !on;
  if (on) { lastFocus = document.activeElement; setTimeout(() => $('cartClose').focus(), 50) } else if (lastFocus) lastFocus.focus();
}
async function checkout() {
  const items = Object.entries(cart).map(([id, antal]) => ({ id, antal }));
  if (!items.length) return;
  if (!CFG.kassaUrl) { $('cartNote').textContent = 'Betalningen kopplas på inom kort. Tack för tålamodet!'; return; }
  const b = $('checkoutBtn'); b.disabled = true; b.textContent = 'Öppnar kassan…'; $('cartNote').textContent = '';
  try {
    const r = await fetch(CFG.kassaUrl.replace(/\/$/, '') + '/kassa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.url) throw new Error(d.fel || 'Kassan svarade inte');
    location.href = d.url;
  } catch (e) { $('cartNote').textContent = `Det gick inte att öppna kassan: ${e.message}. Försök igen om en stund.`; b.disabled = false; b.textContent = 'Till kassan'; }
}
let toastT = 0; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); }

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'); if (a) { add(a.dataset.add, 1); return; }
  const o = e.target.closest('[data-open]'); if (o) { openProduct(o.dataset.open); return; }
  const q = e.target.closest('[data-q]'); if (q) { add(q.dataset.q, +q.dataset.d); return; }
  if (e.target.closest('[data-close]')) $('pdlg').close();
});
$('pdlg').addEventListener('click', e => { if (e.target === $('pdlg')) $('pdlg').close(); });
$('cartBtn').onclick = () => openCart(true); $('cartClose').onclick = () => openCart(false); $('scrim').onclick = () => openCart(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('cart').classList.contains('open')) openCart(false); });
$('checkoutBtn').onclick = checkout;

/* ---------- motion: the background follows the scroll ---------- */
const SHAPES = {
  bear: c => `<svg viewBox="0 0 100 120" width="100%" height="100%"><g fill="${c}" fill-opacity=".9"><circle cx="28" cy="22" r="13"/><circle cx="72" cy="22" r="13"/><circle cx="50" cy="38" r="26"/><ellipse cx="50" cy="82" rx="30" ry="32"/><circle cx="20" cy="66" r="10"/><circle cx="80" cy="66" r="10"/><circle cx="30" cy="110" r="11"/><circle cx="70" cy="110" r="11"/></g><ellipse cx="38" cy="30" rx="7" ry="4" fill="#fff" opacity=".45"/></svg>`,
  ring: c => `<svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="32" fill="none" stroke="${c}" stroke-width="20" stroke-opacity=".9"/><circle cx="36" cy="28" r="3" fill="#fff" opacity=".7"/><circle cx="70" cy="34" r="3" fill="#fff" opacity=".7"/><circle cx="64" cy="74" r="3" fill="#fff" opacity=".7"/></svg>`,
  bolt: c => `<svg viewBox="0 0 100 100" width="100%" height="100%"><path d="M58 4 18 58h28l-8 38 44-58H52Z" fill="${c}"/></svg>`,
  spark: c => `<svg viewBox="0 0 20 20" width="100%" height="100%"><path d="M10 0 12.5 7.5 20 10 12.5 12.5 10 20 7.5 12.5 0 10 7.5 7.5Z" fill="${c}"/></svg>`
};
const FL = [];
function makeFloaters() {
  const box = $('floaters'), cols = ['#C6FF3D', '#FF4D8D', '#FF8A1F', '#3DD6FF'], kinds = ['bear', 'ring', 'bear', 'spark', 'ring', 'bolt', 'spark', 'bear'];
  const n = innerWidth < 700 ? 9 : 16;
  for (let i = 0; i < n; i++) {
    const depth = .15 + Math.random() * .85, size = (kinds[i % kinds.length] === 'spark' ? 18 : 44) + depth * 50, c = cols[i % 4];
    const el = document.createElement('div'); el.className = 'floater'; el.style.setProperty('--c', c);
    el.style.width = size + 'px'; el.style.height = size + 'px'; el.style.left = (Math.random() * 100) + '%';
    // faint and soft at the back, clearer at the front; never strong enough to hide text in front of them
    el.style.opacity = (.12 + depth * .3).toFixed(2); el.style.setProperty('--blur', ((1 - depth) * 3).toFixed(1) + 'px'); el.innerHTML = SHAPES[kinds[i % kinds.length]](c);
    box.append(el); FL.push({ el, depth, y0: Math.random(), rot: Math.random() * 360, spin: (Math.random() - .5) * 40, sway: Math.random() * 6 });
  }
}
let mx = 0, my = 0, sy = 0, raf = 0;
function frame(t) {
  raf = 0; const H = innerHeight, still = RM.matches;
  // floaters drift up past you as you scroll, the deeper ones slower; they wrap around so there are always some
  FL.forEach(f => {
    const span = H + 200, y = ((f.y0 * span - sy * f.depth * .6) % span + span) % span - 100;
    const x = still ? 0 : Math.sin(t / 2600 + f.sway) * 12 * f.depth + mx * 18 * f.depth;
    f.el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${f.rot + (still ? 0 : sy * f.spin / 400 + t / 90 * f.spin / 40)}deg)`;
  });
  const root = document.documentElement.style;
  root.setProperty('--g1y', (sy * -.15) + 'px'); root.setProperty('--g2y', (sy * -.08) + 'px'); root.setProperty('--gy', (sy * .5 % 64) + 'px');
  // the hero bag turns with the mouse and leans as you scroll away
  const hb = $('heroBag'); if (hb) { hb.style.setProperty('--ry', (-12 + mx * 16) + 'deg'); hb.style.setProperty('--rx', (4 - my * 10 + Math.min(sy, 600) / 30) + 'deg'); hb.style.setProperty('--by', (still ? 0 : Math.sin(t / 900) * 8) + 'px'); }
  // the mix bags fan out as the section comes into view
  const mb = $('mixBags'); if (mb) { const r = mb.getBoundingClientRect(), k = Math.max(0, Math.min(1, 1 - (r.top - H * .2) / (H * .7))); [...mb.children].forEach((s, i, a) => { const o = i - (a.length - 1) / 2; s.style.transform = `translate(-50%,-50%) translateX(${o * 70 * k}px) rotate(${o * 12 * k}deg) translateY(${Math.abs(o) * 14 * k}px)`; s.style.zIndex = 10 - Math.abs(Math.round(o)); }); }
  $('top').classList.toggle('scrolled', sy > 10);
  if (!still) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
addEventListener('scroll', () => { sy = scrollY; kick(); }, { passive: true });
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; kick(); }, { passive: true });
RM.addEventListener?.('change', kick);
// each section's colour becomes the page's neon colour while it is on screen
const tints = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const c = e.target.dataset.tint, s = document.documentElement.style; s.setProperty('--tint2', getComputedStyle(document.documentElement).getPropertyValue('--tint')); s.setProperty('--tint', c); } }), { rootMargin: '-45% 0px -45% 0px' });
document.querySelectorAll('[data-tint]').forEach(s => tints.observe(s));
const reveal = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
function watchReveal() { document.querySelectorAll('.reveal:not(.in)').forEach(el => reveal.observe(el)); }
// cards lean toward the mouse
function tiltCards() {
  document.querySelectorAll('.card').forEach(c => {
    c.onpointermove = e => { if (e.pointerType !== 'mouse' || RM.matches) return; const r = c.getBoundingClientRect(); c.style.setProperty('--ty', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg'); c.style.setProperty('--tx', -((e.clientY - r.top) / r.height - .5) * 10 + 'deg'); };
    c.onpointerleave = () => { c.style.setProperty('--ty', '0deg'); c.style.setProperty('--tx', '0deg'); };
  });
}

/* ---------- start ---------- */
fetch('produkter.json', { cache: 'no-cache' }).then(r => r.json()).then(d => {
  DATA = d; DATA.produkter.forEach(p => BY[p.id] = p);
  render(); drawCart(); watchReveal(); makeFloaters(); sy = scrollY; kick();
  if (new URLSearchParams(location.search).has('korg')) openCart(true);
}).catch(e => { $('products').innerHTML = '<p class="muted">Kunde inte ladda produkterna. Ladda om sidan.</p>'; console.error(e); });
})();
