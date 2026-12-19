// Inställningar för sidan. Ändra här, inte i app.js.
window.CG_CONFIG = {
  // Adressen till kassan (Cloudflare-workern i mappen worker/). Tom = kassan är inte påkopplad ännu,
  // då visar varukorgen att betalningen öppnar snart. Se README.md, "Koppla på betalningen".
  kassaUrl: '',
  // Visas i sidfoten och i köpvillkoren. Krävs i lag för en webbutik (e-handelslagen).
  foretag: {
    namn: '[FÖRETAGSNAMN]',
    orgnr: '[ORG.NR]',
    adress: '[ADRESS, POSTNUMMER ORT]',
    epost: '[E-POST]',
    telefon: '[TELEFON]'
  },
  instagram: '' // t.ex. 'https://instagram.com/chewygains'
};
