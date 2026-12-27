const WIKI = (file: string) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=160`;

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#FEF3C7"/><circle cx="24" cy="26" r="8" fill="#D97706"/><circle cx="40" cy="26" r="8" fill="#B45309"/><circle cx="32" cy="40" r="9" fill="#92400E"/></svg>`
  );

export function getProductImageUrl(name: string, sku = ''): string {
  const q = `${name} ${sku}`.toLowerCase();

  if (q.includes('pumpkin')) {
    return WIKI('Pumpkin_seeds.jpg');
  }
  if (q.includes('sunflower')) {
    return WIKI('Sunflower_seeds.jpg');
  }
  if (q.includes('chia') || q.includes('seed')) {
    return WIKI('Pumpkin_seeds.jpg');
  }
  if (q.includes('tulasi') || q.includes('tulsi') || q.includes('basil')) {
    return WIKI('Ocimum_tenuiflorum_(Tulsi)_in_Hyderabad_W_IMG_0016.jpg');
  }
  if (q.includes('golden') || q.includes('gld')) {
    return WIKI('Golden_Jumbo_Raisins.jpg');
  }
  if (q.includes('black') || q.includes('kali') || q.includes('blk')) {
    return WIKI('Black_Raisin.JPG');
  }
  if (q.includes('munakka') || q.includes('mun') || q.includes('afghani')) {
    return WIKI('Black_Raisin.JPG');
  }
  if (q.includes('green') || q.includes('kishmish') || q.includes('raisin') || q.includes('grn')) {
    return WIKI('Raisins_01.jpg');
  }
  if (q.includes('almond') || q.includes('badam')) {
    return WIKI('Almonds.jpg');
  }
  if (q.includes('cashew') || q.includes('kaju')) {
    return WIKI('Cashew_nuts.jpg');
  }
  if (q.includes('pista') || q.includes('pistachio')) {
    return WIKI('Pistachio_nuts.jpg');
  }
  if (q.includes('walnut') || q.includes('akhrot')) {
    return WIKI('Walnuts.jpg');
  }
  if (q.includes('fig') || q.includes('anjeer')) {
    return WIKI('Dried_figs.jpg');
  }
  if (q.includes('date') || q.includes('khajoor')) {
    return WIKI('Dates_fruits.jpg');
  }
  if (q.includes('saffron') || q.includes('kesar')) {
    return WIKI('Saffron_crocus_threads.jpg');
  }

  return WIKI('Raisins_01.jpg');
}

export const PRODUCT_IMAGE_FALLBACK = FALLBACK_SVG;
