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

/* ---------- drawings: the fruits and a bag ---------- */
const INK = '#2B1B17';
// one fruit per flavour, drawn in a 100×100 box
const FRUIT = {
  persika: (a, b) => `<circle cx="50" cy="50" r="34" fill="none" stroke="#FFB347" stroke-width="22"/><path d="M16 50 A34 34 0 0 1 84 50" fill="none" stroke="#FF6F61" stroke-width="22"/>${[[30, 24], [62, 18], [80, 40], [20, 62], [48, 84], [76, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff"/>`).join('')}`,
  apple: (a) => `<path d="M50 30 C30 18 10 32 14 56 C18 82 36 96 50 88 C64 96 82 82 86 56 C90 32 70 18 50 30 Z" fill="#8BD35A"/><path d="M50 30 L54 12" stroke="#6B4A2E" stroke-width="5" stroke-linecap="round"/><path d="M55 18 Q70 6 82 12 Q70 26 55 18 Z" fill="#3E8E2E"/><ellipse cx="32" cy="48" rx="8" ry="12" fill="#fff" opacity=".4"/>`,
  hallon: (a) => `<path d="M50 26 L36 14 L50 20 L64 14 Z" fill="#3E8E2E"/>${[[38, 36], [50, 34], [62, 36], [32, 52], [44, 52], [56, 52], [68, 52], [38, 67], [50, 67], [62, 67], [44, 81], [56, 81]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#E8456B"/>`).join('')}<circle cx="35" cy="33" r="3" fill="#fff" opacity=".7"/><circle cx="41" cy="49" r="3" fill="#fff" opacity=".7"/>`,
  citron: (a) => `<circle cx="50" cy="50" r="42" fill="#FFD84D"/><circle cx="50" cy="50" r="34" fill="#FFF6C2"/>${[[50, 18, 50, 82], [18, 50, 82, 50], [27, 27, 73, 73], [73, 27, 27, 73]].map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#FFD84D" stroke-width="4"/>`).join('')}<circle cx="50" cy="50" r="5" fill="#FFD84D"/>`
};
const fruit = (k, x, y, s) => FRUIT[k] ? `<g transform="translate(${x} ${y}) scale(${s / 100})">${FRUIT[k]()}</g>` : '';
const spark = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s / 20})" d="M10 0 12.5 7.5 20 10 12.5 12.5 10 20 7.5 12.5 0 10 7.5 7.5Z" fill="#fff"/>`;
// each flavour's own pattern on its bag, drawn in the flavour's strong colour
const PATTERN = {
  persika: c => `<pattern id="ID" width="44" height="44" patternUnits="userSpaceOnUse"><circle cx="22" cy="22" r="10" fill="none" stroke="${c}" stroke-width="6"/></pattern>`,
  apple: c => `<pattern id="ID" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="11" height="26" fill="${c}"/></pattern>`,
  hallon: c => `<pattern id="ID" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="6" fill="${c}"/><circle cx="23" cy="23" r="6" fill="${c}"/></pattern>`,
  citron: c => `<pattern id="ID" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="${c}"/><rect x="20" y="20" width="20" height="20" fill="${c}"/></pattern>`,
  mix: () => `<pattern id="ID" width="64" height="20" patternUnits="userSpaceOnUse">${['#FF8A5C', '#7CC24E', '#F06A8A', '#F2C230'].map((k, i) => `<rect x="${i * 16}" width="10" height="20" fill="${k}"/>`).join('')}</pattern>`
};
// a bag: the name big across the top, the flavour under it, a window with the sweets, a protein sticker and a wave at the bottom
function bag(p, opts = {}) {
  const c = p.farg || '#FF8A5C', bgc = p.pastell || '#FFD3C2', prot = ph(p.protein_g), vikt = ph(p.vikt_g), id = 'b' + Math.random().toString(36).slice(2, 7);
  const mix = p.typ === 'paket', kind = mix ? 'mix' : (PATTERN[p.frukt] ? p.frukt : 'persika');
  const name = esc(mix ? 'Mixpaket' : p.namn).toUpperCase(), fs = Math.min(32, Math.round(250 / (name.length * .74)));
  const sweets = mix ? ['persika', 'apple', 'hallon', 'citron', 'apple', 'persika'] : Array(6).fill(kind);
  const spots = [[78, 262, -12], [146, 252, 8], [214, 266, -4], [100, 330, 14], [170, 326, -10], [234, 338, 6]];
  return `<svg viewBox="0 0 300 480" ${opts.title ? `role="img" aria-label="${esc(p.namn)}"` : 'aria-hidden="true"'}>
  <defs><clipPath id="${id}"><path d="M24 0 H276 Q300 0 300 24 V446 Q300 480 266 480 H34 Q0 480 0 446 V24 Q0 0 24 0 Z"/></clipPath>
  <clipPath id="${id}w"><rect x="34" y="216" width="232" height="168" rx="40"/></clipPath>
  <pattern id="${id}p" width="13" height="22" patternUnits="userSpaceOnUse"><rect width="10" height="22" fill="${c}"/></pattern>
  ${PATTERN[kind](c).replace('id="ID"', `id="${id}m"`)}</defs>
  <g clip-path="url(#${id})"><rect width="300" height="480" fill="${bgc}"/><rect width="300" height="480" fill="url(#${id}m)" opacity=".2"/>
  <rect width="300" height="22" fill="url(#${id}p)"/>
  <path d="M0 412 Q75 388 150 412 T300 412 V480 H0 Z" fill="${c}"/></g>
  <text x="150" y="54" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-weight="800" font-size="12" letter-spacing="2" fill="${INK}">${prot != null ? prot + ' G' : '[X] G'} PROTEIN · SURT &amp; SEGT</text>
  <text x="150" y="146" text-anchor="middle" font-family="Titan One, Arial Black, sans-serif" font-size="100" textLength="236" lengthAdjust="spacingAndGlyphs" fill="${INK}">tjewi</text>
  <text x="150" y="194" text-anchor="middle" font-family="Titan One, Arial Black, sans-serif" font-size="${fs}" fill="${INK}">${name}</text>
  <rect x="34" y="216" width="232" height="168" rx="40" fill="#fff" fill-opacity=".55"/>
  <g clip-path="url(#${id}w)">${sweets.map((k, i) => `<g transform="rotate(${spots[i][2]} ${spots[i][0]} ${spots[i][1]})">${fruit(k, spots[i][0] - 30, spots[i][1] - 30, 60)}</g>`).join('')}
  <path d="M60 380 L120 220" stroke="#fff" stroke-width="18" stroke-opacity=".45" stroke-linecap="round"/></g>
  <rect x="34" y="216" width="232" height="168" rx="40" fill="none" stroke="#fff" stroke-width="4"/>
  <g transform="translate(244 380) rotate(-10)"><circle r="40" fill="#fff"/><text y="5" text-anchor="middle" font-family="Titan One, Arial Black, sans-serif" font-size="${prot != null && String(prot).length > 2 ? 19 : 23}" fill="${INK}">${prot != null ? prot + ' G' : '[X] G'}</text><text y="21" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-weight="800" font-size="10" letter-spacing="1" fill="${INK}">PROTEIN</text></g>
  <text x="26" y="454" font-family="Outfit, system-ui, sans-serif" font-weight="800" font-size="13" letter-spacing="1" fill="${INK}">PROTEINGODIS</text>
  <text x="274" y="454" text-anchor="end" font-family="Outfit, system-ui, sans-serif" font-weight="800" font-size="13" letter-spacing="1" fill="${INK}">${vikt != null ? vikt + ' G' : '[VIKT] G'}</text>
  </svg>`;
}

/* ---------- content ---------- */
function render() {
  const P = DATA.produkter, flavours = P.filter(p => p.typ !== 'paket'), mix = P.find(p => p.typ === 'paket');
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
  return `<article class="card reveal" style="--c:${p.farg};--p:${p.pastell || '#fff'}">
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
  $('pdBody').style.setProperty('--c', p.farg); $('pdBody').style.setProperty('--p', p.pastell || '#fff');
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
// the background's sweets: the flavours' fruits, and sparkles
const SHAPES = {
  persika: () => `<svg viewBox="0 0 100 100" width="100%" height="100%">${FRUIT.persika()}</svg>`,
  apple: () => `<svg viewBox="0 0 100 100" width="100%" height="100%">${FRUIT.apple()}</svg>`,
  hallon: () => `<svg viewBox="0 0 100 100" width="100%" height="100%">${FRUIT.hallon()}</svg>`,
  citron: () => `<svg viewBox="0 0 100 100" width="100%" height="100%">${FRUIT.citron()}</svg>`,
  spark: c => `<svg viewBox="0 0 20 20" width="100%" height="100%"><path d="M10 0 12.5 7.5 20 10 12.5 12.5 10 20 7.5 12.5 0 10 7.5 7.5Z" fill="${c}"/></svg>`
};
const FL = [];
function makeFloaters() {
  const box = $('floaters'), cols = ['#FF8A5C', '#7CC24E', '#F06A8A', '#F2C230'], kinds = ['persika', 'apple', 'spark', 'hallon', 'citron', 'spark', 'apple', 'persika'];
  const n = innerWidth < 700 ? 9 : 16;
  for (let i = 0; i < n; i++) {
    const depth = .15 + Math.random() * .85, size = (kinds[i % kinds.length] === 'spark' ? 18 : 44) + depth * 50, c = cols[i % 4];
    const el = document.createElement('div'); el.className = 'floater'; el.style.setProperty('--c', c);
    el.style.width = size + 'px'; el.style.height = size + 'px'; el.style.left = (Math.random() * 100) + '%';
    // faint and soft at the back, clearer at the front; never strong enough to hide text in front of them
    el.style.opacity = (.22 + depth * .4).toFixed(2); el.style.setProperty('--blur', ((1 - depth) * 3).toFixed(1) + 'px'); el.innerHTML = SHAPES[kinds[i % kinds.length]](c);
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
