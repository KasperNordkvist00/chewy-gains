# Chewy Gains

Webbutiken för Chewy Gains, surt och segt proteingodis.

- **Butiken** ligger i `docs/` och visas av GitHub Pages.
- **Kassan** ligger i `worker/` och körs på Cloudflare (gratis). Den skapar betalsidan hos Stripe.

## Lägga till eller ändra en produkt

Allt om varorna står i **`docs/produkter.json`**. Det är den enda filen du behöver röra.

1. Öppna `docs/produkter.json` här på GitHub och klicka på pennan (Edit).
2. Ändra det du vill:
   - `pris`: pris i kronor, t.ex. `39` eller `39.90`. Står det `null` visas "Pris kommer snart" och varan går inte att köpa.
   - `protein_g`, `vikt_g`: gram protein och vikt per påse.
   - `ilager`: `false` visar "Slut" och stoppar köp.
   - `farg`: smakens starka färg (t.ex. `"#FF8A5C"`), `pastell`: påsens ljusa färg, `frukt`: vilken frukt som ritas på påsen (`persika`, `apple`, `hallon` eller `citron`).
   - `kort`, `beskrivning`, `ingredienser`, `allergener`, `naring`: texterna i produktrutan. Ingredienser, allergener och näringsvärde måste enligt lag finnas med innan kunden köper.
3. Ny smak: kopiera en hel produkt (från `{` till `},`), klistra in den och byt `id` (små bokstäver och bindestreck, t.ex. `"sur-cola"`), namn och färg.
4. Spara (Commit changes). Sidan är uppdaterad efter någon minut.

Frakten ställs in överst i samma fil: `frakt.pris` och `frakt.fritt_over` (fri frakt över ett belopp, eller `null`).

Företagsuppgifter (namn, org.nr, adress, e-post) står i `docs/config.js`. De visas i sidfoten och i köpvillkoren, och måste finnas med i en webbutik.

## Koppla på betalningen (en gång)

Kunderna betalar på Stripes betalsida: kort, Apple Pay, Google Pay och Klarna. Vilka sätt som visas väljer ni i Stripe under Settings → Payment methods.

1. **Stripe**: skapa ett konto på stripe.com och fyll i företagsuppgifter och bankkonto. Hämta den hemliga nyckeln under Developers → API keys (börja gärna med testnyckeln `sk_test_…`).
2. **Cloudflare**: logga in (samma konto som Minion). Workers & Pages → Create → Import a repository → välj `chewy-gains`. Bygget hittar `wrangler.jsonc` själv.
3. Under workerns Settings → Variables and Secrets:
   - `STRIPE_SECRET_KEY` (typ Secret): nyckeln från Stripe.
   - `SITE_URL`: butikens adress, t.ex. `https://kaspernordkvist00.github.io/chewy-gains`.
4. Kopiera workerns adress (t.ex. `https://chewy-gains-kassa.<namn>.workers.dev`) och klistra in den som `kassaUrl` i `docs/config.js`.
5. Testa ett köp med Stripes testkort `4242 4242 4242 4242`. Byt sedan till den riktiga nyckeln (`sk_live_…`).

Priserna läses av kassan direkt från `produkter.json`, så ingen kan ändra dem i webbläsaren.

## Innan ni börjar sälja

- Fyll i alla `[PLATSHÅLLARE]`: priser, protein, vikt, ingredienser, näringsvärde, frakt, företagsuppgifter.
- Läs igenom köpvillkoren (`docs/kopvillkor.html`) och integritetspolicyn (`docs/integritet.html`). De är mallar.
- Livsmedel: verksamheten behöver vara registrerad hos kommunen (livsmedelsanläggning), och påståenden om protein på förpackning och sida följer EU:s regler för närings- och hälsopåståenden.

## Testa lokalt

Öppna `docs/` med valfri lokal webbserver, t.ex. `npx serve docs`.
