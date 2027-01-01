/* Display the original Wiki icons and retain the existing local sprite as a fallback. */
window.elestHdIcons = (() => {
  const wikiImages = 'https://elementalstory.com/resource/wiki_res/images/';
  const itemImages = {
    'EvolveIcons__evolveicon_0256.png': wikiImages + 'EvolveIcons/evolveicon_0256.png',
    'MonsterPieces__monsterpiece_0039_r06.png': wikiImages + 'MonsterPieces/monsterpiece_0039_r06.png',
    'Shop__Clystal_01.png': wikiImages + 'Shop/Clystal_01.png',
    'Shop__Mana_01.png': wikiImages + 'Shop/Mana_01.png',
  };
  // Altema's material guides provide these portraits by name.
  const materialArt = {
    '神の供物': { file: '2023/08/2023y08m02d_2000197826.jpg' },
    '竜脈結晶': { file: '2023/08/2023y08m02d_194703586.jpg' },
    '星渡りの心臓': { file: '2023/08/2023y08m02d_1955359531.jpg' },
    '滅亡の涙': { file: '2023/08/2023y08m03d_1254533694.jpg' },
    'ラピス': { file: '2023/07/2023y07m25d_1946571046.jpg', crop: true },
    'デスティニーピース': { file: '2021/06/2021y06m01d_0025549595.jpg', crop: true },
  };
  const failed = new Set();

  function source(kind, id, name) {
    id = String(id);
    if (kind === 'I') {
      if (/^\d{4}\.png$/.test(id)) return wikiImages + 'ItemResources/item_' + id;
      if (Object.hasOwn(materialArt, name)) return 'https://img.altema.jp/elesto/uploads/' + materialArt[name].file;
      return itemImages[id];
    }
    if (!/^\d+$/.test(id)) return '';
    if (kind === 'M') {
      if (DB.ZM?.[id]) return DB.ZM[id].startsWith('/assets/art/') ? DB.ZM[id] : 'data:image/webp;base64,' + DB.ZM[id];
      return wikiImages + 'MonsterIcons/MonsterIcon_' + id.padStart(4, '0') + '.png';
    }
    if (kind === 'W') return wikiImages + 'WeaponIcons/WeaponIcon_' + id.padStart(4, '0') + '.png';
    if (kind === 'K') return wikiImages + 'ArtifactIcons/ArtifactIcon_' + id.padStart(3, '0') + '.png';
    return '';
  }

  function render(kind, id, name, fallback, zoom = true) {
    const url = source(kind, id, name);
    if (!url || failed.has(url)) return fallback;
    const canZoom = zoom && (kind === 'M' || kind === 'W');
    const label = name || '';
    const imageClass = kind === 'I' && materialArt[name]?.crop ? 'hd-image hd-image-crop' : 'hd-image';
    return '<span class="ic hd-icon" role="img" aria-label="' + esc(label) + '" title="' + esc(label) + '"' +
      (canZoom ? ' data-z="' + kind + ':' + esc(id) + '"' : '') +
      '><span class="hd-fallback" aria-hidden="true">' + fallback + '</span>' +
      '<img class="' + imageClass + '" src="' + esc(url) + '" alt="" width="128" height="128" loading="lazy" decoding="async" referrerpolicy="no-referrer">' +
      '</span>';
  }

  document.addEventListener('load', event => {
    const img = event.target;
    if (img.matches?.('.hd-icon > .hd-image')) img.parentElement.classList.add('hd-ready');
  }, true);
  document.addEventListener('error', event => {
    const img = event.target;
    if (!img.matches?.('.hd-icon > .hd-image')) return;
    failed.add(img.src);
    img.remove();
  }, true);

  return { render };
})();
