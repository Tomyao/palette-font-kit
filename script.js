(function(){
  'use strict';

  /* ============================================================
     DATA — curated Google Font pairings & the three "no empty
     state" defaults (Minimal / Playful / Bold). Restricting
     shuffling to a hand-picked list (rather than any Google Font)
     is a deliberate quality-over-infinite-variety trade-off: every
     random result is guaranteed to look intentional.
     ============================================================ */
  const FONT_PAIRS = [
    { id:'playfair-source',      heading:{ family:'Playfair Display',   weights:[700] },     body:{ family:'Source Sans 3',   weights:[400,600] } },
    { id:'poppins-inter',        heading:{ family:'Poppins',            weights:[600,700] }, body:{ family:'Inter',           weights:[400,500] } },
    { id:'fraunces-karla',       heading:{ family:'Fraunces',           weights:[600,700] }, body:{ family:'Karla',           weights:[400,500] } },
    { id:'bebas-roboto',         heading:{ family:'Bebas Neue',         weights:[400] },     body:{ family:'Roboto',          weights:[400,500] } },
    { id:'space-work',           heading:{ family:'Space Grotesk',      weights:[600,700] }, body:{ family:'Work Sans',       weights:[400,500] } },
    { id:'dmserif-dmsans',       heading:{ family:'DM Serif Display',   weights:[400] },     body:{ family:'DM Sans',         weights:[400,500] } },
    { id:'archivo-nunito',       heading:{ family:'Archivo Black',      weights:[400] },     body:{ family:'Nunito Sans',     weights:[400,600] } },
    { id:'abril-lato',           heading:{ family:'Abril Fatface',      weights:[400] },     body:{ family:'Lato',            weights:[400,700] } },
    { id:'sora-rubik',           heading:{ family:'Sora',               weights:[600,700] }, body:{ family:'Rubik',           weights:[400,500] } },
    { id:'cormorant-mulish',     heading:{ family:'Cormorant Garamond', weights:[600,700] }, body:{ family:'Mulish',          weights:[400,500] } },
    { id:'righteous-karla',      heading:{ family:'Righteous',          weights:[400] },     body:{ family:'Karla',           weights:[400,500] } },
    { id:'oswald-merriweather',  heading:{ family:'Oswald',             weights:[500,600] }, body:{ family:'Merriweather',    weights:[300,400] } },
    { id:'comfortaa-quicksand',  heading:{ family:'Comfortaa',          weights:[600,700] }, body:{ family:'Quicksand',       weights:[400,500] } },
    { id:'anton-robotoslab',     heading:{ family:'Anton',              weights:[400] },     body:{ family:'Roboto Slab',     weights:[400,500] } },
    { id:'baskerville-nunito',   heading:{ family:'Libre Baskerville',  weights:[700] },     body:{ family:'Nunito Sans',     weights:[400,600] } }
  ];

  const DEFAULTS = {
    minimal:{ palette:['#111827','#4B5563','#9CA3AF','#D1D5DB','#F9FAFB'], fontId:'poppins-inter' },
    playful:{ palette:['#FF6B6B','#FFD93D','#6BCB77','#4D96FF','#9D4EDD'], fontId:'fraunces-karla' },
    bold:{    palette:['#0B0C10','#C5202E','#F2A900','#F5F5F5'],           fontId:'anton-robotoslab' }
  };

  function getFontPairById(id){ return FONT_PAIRS.find(f => f.id === id) || FONT_PAIRS[0]; }

  /* ============================================================
     COLOR MATH — HSL→HEX conversion and WCAG 2.1 relative
     luminance / contrast ratio.
     ============================================================ */
  function randInt(min, max){ return Math.floor(Math.random() * (max - min + 1)) + min; }

  function hslToHex(h, s, l){
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const toHex = x => Math.round(255 * x).toString(16).padStart(2, '0');
    return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase();
  }

  function hexToRgb(hex){
    const m = hex.replace('#', '');
    return {
      r: parseInt(m.substring(0, 2), 16),
      g: parseInt(m.substring(2, 4), 16),
      b: parseInt(m.substring(4, 6), 16)
    };
  }

  function relativeLuminance({ r, g, b }){
    const [R, G, B] = [r, g, b].map(c => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * R + 0.7152 * G + 0.0722 * B;
  }

  function contrastRatio(l1, l2){
    const [lighter, darker] = [l1, l2].sort((a, b) => b - a);
    return (lighter + 0.05) / (darker + 0.05);
  }

  // Inverse of hslToHex — needed so the saturation slider can adjust
  // *any* current palette (generated, curated default, or a loaded
  // favorite) without having to separately track its HSL origin.
  function hexToHsl(hex){
    let { r, g, b } = hexToRgb(hex);
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min){
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max){
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        default: h = (r - g) / d + 4;
      }
      h *= 60;
    }
    return { h, s: s * 100, l: l * 100 };
  }

  /**
   * withSaturation — scales a HEX color's saturation by `percent` (100 =
   * unchanged as generated, 0 = grayscale), preserving its hue and
   * lightness. Scaling relative to each color's own saturation (rather
   * than overriding to one flat value) keeps the palette's original
   * variety intact as the slider moves.
   */
  function withSaturation(hex, percent){
    const { h, s, l } = hexToHsl(hex);
    const adjustedS = Math.min(100, Math.max(0, s * (percent / 100)));
    return hslToHex(h, adjustedS, l);
  }

  /**
   * checkContrast — WCAG 2.1 contrast of a HEX color against pure white
   * and pure black, flagged pass/fail against the AA normal-text
   * threshold (4.5:1).
   */
  function checkContrast(hex){
    const lum = relativeLuminance(hexToRgb(hex));
    const vsWhite = contrastRatio(lum, 1);
    const vsBlack = contrastRatio(lum, 0);
    return {
      vsWhite: { ratio: vsWhite, passAA: vsWhite >= 4.5 },
      vsBlack: { ratio: vsBlack, passAA: vsBlack >= 4.5 }
    };
  }

  // Whichever of black/white reads best on a given background. Reused for
  // both swatch label legibility and the preview button's text color.
  function bestTextColor(hex){
    const { vsWhite, vsBlack } = checkContrast(hex);
    return vsWhite.ratio >= vsBlack.ratio ? '#FFFFFF' : '#000000';
  }

  /* ============================================================
     GENERATORS
     ============================================================ */

  /**
   * getRandomPalette — builds a color palette (2-6 swatches, 4-6 by
   * default) from one of five simple HSL harmony rules (analogous /
   * complementary / split-complementary / triadic / monochrome), with
   * lightness spread dark→light so the result reads as a usable
   * hierarchy rather than same-value colors. This is a simplified
   * color-theory model, not a full perceptual algorithm — traded off
   * deliberately to keep every generated result cohesive in a
   * dependency-free static file.
   *
   * When `mainColorHex` is given, its hue anchors the harmony scheme
   * (instead of a random hue) AND the color itself is placed in the
   * palette unaltered, so the exact color the user picked is guaranteed
   * to show up as a swatch rather than just influencing the mood.
   */
  function getRandomPalette(count = randInt(4, 6), mainColorHex = null){
    count = Math.min(6, Math.max(2, count));
    const baseHue = mainColorHex ? hexToHsl(mainColorHex).h : randInt(0, 359);
    const schemes = ['analogous', 'complementary', 'splitComplementary', 'triadic', 'monochrome'];
    const scheme = schemes[randInt(0, schemes.length - 1)];
    let hues = [];

    switch (scheme){
      case 'analogous':
        for (let i = 0; i < count; i++) hues.push((baseHue + (i - Math.floor(count / 2)) * 24 + 360) % 360);
        break;
      case 'complementary':
        for (let i = 0; i < count; i++) hues.push(i % 2 === 0 ? baseHue : (baseHue + 180) % 360);
        break;
      case 'splitComplementary': {
        const opts = [baseHue, (baseHue + 150) % 360, (baseHue + 210) % 360];
        for (let i = 0; i < count; i++) hues.push(opts[i % 3]);
        break;
      }
      case 'triadic': {
        const opts = [baseHue, (baseHue + 120) % 360, (baseHue + 240) % 360];
        for (let i = 0; i < count; i++) hues.push(opts[i % 3]);
        break;
      }
      case 'monochrome':
      default:
        for (let i = 0; i < count; i++) hues.push(baseHue);
    }

    const lightnessRamp = [20, 34, 50, 64, 78, 90].slice(0, count);

    const palette = hues.map((h, i) => {
      const s = randInt(55, 85);
      const l = Math.min(94, Math.max(8, lightnessRamp[i] + randInt(-6, 6)));
      return hslToHex(h, s, l);
    });

    // Swap the first swatch for the exact picked color (its randomized
    // saturation/lightness would otherwise drift from what was chosen).
    if (mainColorHex) palette[0] = mainColorHex.toUpperCase();

    return palette;
  }

  /**
   * pickFontPair — random pick from the curated list. When the current
   * pair is supplied, it's excluded so a shuffle always visibly changes
   * the fonts rather than occasionally re-picking the same pair.
   */
  function pickFontPair(current){
    if (FONT_PAIRS.length === 1) return FONT_PAIRS[0];
    let next;
    do { next = FONT_PAIRS[randInt(0, FONT_PAIRS.length - 1)]; }
    while (current && next.id === current.id);
    return next;
  }

  /* ============================================================
     STATE
     basePalette holds the last generated/loaded colors at their
     original saturation; palette is basePalette with the saturation
     slider applied, recomputed from basePalette (not from palette)
     each time so repeated adjustments never compound/drift.
     ============================================================ */
  const state = {
    basePalette: [], palette: [], fonts: null, saturation: 100, colorCount: 5,
    mainColorEnabled: false, mainColor: '#6366F1'
  };

  function recomputePalette(){
    state.palette = state.basePalette.map(hex => withSaturation(hex, state.saturation));
  }

  const el = {
    themeToggle: document.getElementById('themeToggle'),
    themeToggleIcon: document.getElementById('themeToggleIcon'),
    themeToggleLabel: document.getElementById('themeToggleLabel'),
    shuffleBtn: document.getElementById('shuffleBtn'),
    miniShuffleBtn: document.getElementById('miniShuffleBtn'),
    shuffleColorsEnabled: document.getElementById('shuffleColorsEnabled'),
    shuffleFontsEnabled: document.getElementById('shuffleFontsEnabled'),
    saveBtn: document.getElementById('saveBtn'),
    copyCssBtn: document.getElementById('copyCssBtn'),
    copyJsonBtn: document.getElementById('copyJsonBtn'),
    downloadJsonBtn: document.getElementById('downloadJsonBtn'),
    saturationSlider: document.getElementById('saturationSlider'),
    saturationValue: document.getElementById('saturationValue'),
    colorCountSelect: document.getElementById('colorCountSelect'),
    mainColorEnabled: document.getElementById('mainColorEnabled'),
    mainColorInput: document.getElementById('mainColorInput'),
    shuffleOptions: document.getElementById('shuffleOptions'),
    advancedOptions: document.getElementById('advancedOptions'),
    exportOptions: document.getElementById('exportOptions'),
    liveRegion: document.getElementById('liveRegion'),
    paletteList: document.getElementById('paletteList'),
    headingFontLabel: document.getElementById('headingFontLabel'),
    bodyFontLabel: document.getElementById('bodyFontLabel'),
    previewArea: document.getElementById('previewArea'),
    previewHeadline: document.getElementById('previewHeadline'),
    previewSubhead: document.getElementById('previewSubhead'),
    previewSwatchRow: document.getElementById('previewSwatchRow'),
    previewButton: document.getElementById('previewButton'),
    favoritesList: document.getElementById('favoritesList'),
    favoritesEmpty: document.getElementById('favoritesEmpty')
  };

  /* ============================================================
     FONT LOADING — a single <link> element is created once and its
     href swapped on every call, so only the currently-selected pair
     is ever fetched (no upfront loading of the full curated set).
     ============================================================ */
  function applyFonts(pair){
    let link = document.getElementById('generated-fonts-link');
    if (!link){
      link = document.createElement('link');
      link.id = 'generated-fonts-link';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    const h = `${encodeURIComponent(pair.heading.family)}:wght@${pair.heading.weights.join(';')}`;
    const b = `${encodeURIComponent(pair.body.family)}:wght@${pair.body.weights.join(';')}`;
    link.href = `https://fonts.googleapis.com/css2?family=${h}&family=${b}&display=swap`;

    // Scoped to the preview element only — the app shell keeps Inter /
    // Source Sans 3 no matter what pairing is generated.
    el.previewArea.style.setProperty('--font-heading', `'${pair.heading.family}', sans-serif`);
    el.previewArea.style.setProperty('--font-body', `'${pair.body.family}', sans-serif`);
    el.headingFontLabel.textContent = pair.heading.family;
    el.bodyFontLabel.textContent = pair.body.family;
  }

  /* ============================================================
     RENDERING
     ============================================================ */
  function formatRatio(r){ return `${r.toFixed(1)}:1`; }

  function renderPalette(palette){
    el.paletteList.innerHTML = '';
    palette.forEach(hex => {
      const contrast = checkContrast(hex);
      const textColor = bestTextColor(hex);

      const li = document.createElement('li');
      li.className = 'swatch-item';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch fade-in';
      btn.style.backgroundColor = hex;
      btn.style.color = textColor;
      btn.dataset.hex = hex;
      // Full contrast info lives in the accessible name so screen-reader
      // users get it without needing the (aria-hidden) visual badges below.
      btn.setAttribute('aria-label',
        `Color ${hex}. Contrast vs white ${formatRatio(contrast.vsWhite.ratio)}, ${contrast.vsWhite.passAA ? 'passes' : 'fails'} AA. ` +
        `Contrast vs black ${formatRatio(contrast.vsBlack.ratio)}, ${contrast.vsBlack.passAA ? 'passes' : 'fails'} AA. Activate to copy hex value.`
      );

      const hexLabel = document.createElement('span');
      hexLabel.className = 'swatch-hex';
      hexLabel.textContent = hex;

      const badges = document.createElement('span');
      badges.className = 'swatch-badges';
      badges.setAttribute('aria-hidden', 'true');
      badges.innerHTML =
        `<span class="badge">${contrast.vsWhite.passAA ? '✓' : '✕'} AA/white ${formatRatio(contrast.vsWhite.ratio)}</span>` +
        `<span class="badge">${contrast.vsBlack.passAA ? '✓' : '✕'} AA/black ${formatRatio(contrast.vsBlack.ratio)}</span>`;

      const hint = document.createElement('span');
      hint.className = 'swatch-copy-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = 'Copy'; // short, so it never wraps or crowds the hex label at narrow swatch widths

      btn.append(hexLabel, badges, hint);
      btn.addEventListener('click', () => copySwatch(btn, hex));
      li.appendChild(btn);
      el.paletteList.appendChild(li);
    });
  }

  function renderPreview(){
    const [c1, c2, c3] = state.palette;
    // Headline/subhead/button borrow palette colors as accents; the body
    // paragraph intentionally keeps --preview-text so long-form copy stays
    // readable even when a generated accent color has weak contrast on white.
    el.previewHeadline.style.color = c1 || 'inherit';
    el.previewSubhead.style.color = c2 || c1 || 'inherit';
    const buttonColor = c3 || c1;
    el.previewButton.style.backgroundColor = buttonColor;
    el.previewButton.style.color = bestTextColor(buttonColor);

    // Headline/subhead/button only ever use the first 3 colors, so the
    // remaining 4th-6th colors would otherwise never appear in the preview.
    // Render the full palette as a decorative strip instead.
    el.previewSwatchRow.innerHTML = '';
    state.palette.forEach(hex => {
      const swatch = document.createElement('span');
      swatch.style.backgroundColor = hex;
      el.previewSwatchRow.appendChild(swatch);
    });

    el.previewHeadline.classList.remove('fade-in');
    void el.previewHeadline.offsetWidth; // restart CSS animation
    el.previewHeadline.classList.add('fade-in');
  }

  /* ============================================================
     CLIPBOARD
     ============================================================ */
  async function copyText(text){
    try{
      if (navigator.clipboard && window.isSecureContext){
        await navigator.clipboard.writeText(text);
        return true;
      }
      throw new Error('Clipboard API unavailable');
    }catch(err){
      // Fallback for non-secure contexts (e.g. plain http://) or older browsers
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try{ ok = document.execCommand('copy'); }catch(e){ ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
  }

  function announce(message){
    el.liveRegion.textContent = '';
    // Clearing then re-setting on the next frame ensures repeated identical
    // messages (e.g. copying the same hex twice) still get announced.
    requestAnimationFrame(() => { el.liveRegion.textContent = message; });
  }

  async function copySwatch(btn, hex){
    const ok = await copyText(hex);
    announce(ok ? `Copied ${hex} to clipboard` : `Could not copy ${hex}`);
    if (ok){
      btn.classList.add('copied');
      setTimeout(() => btn.classList.remove('copied'), 900);
    }
  }

  /* ============================================================
     EXPORT
     ============================================================ */
  function exportCSSVars(){
    const lines = [':root {'];
    state.palette.forEach((hex, i) => lines.push(`  --color-${i + 1}: ${hex};`));
    lines.push(`  --font-heading: '${state.fonts.heading.family}', sans-serif;`);
    lines.push(`  --font-body: '${state.fonts.body.family}', sans-serif;`);
    lines.push('}');
    return lines.join('\n');
  }

  function exportJSON(){
    return JSON.stringify({
      palette: state.palette,
      fonts: { heading: state.fonts.heading.family, body: state.fonts.body.family }
    }, null, 2);
  }

  async function handleCopyCSS(){
    const ok = await copyText(exportCSSVars());
    announce(ok ? 'Copied CSS variables to clipboard' : 'Could not copy CSS variables');
  }

  async function handleCopyJSON(){
    const ok = await copyText(exportJSON());
    announce(ok ? 'Copied JSON to clipboard' : 'Could not copy JSON');
  }

  function handleDownloadJSON(){
    const blob = new Blob([exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aesthetic.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    announce('Downloaded aesthetic.json');
  }

  /* ============================================================
     FAVORITES — localStorage key: aesthetic.favorites
     ============================================================ */
  const FAVORITES_KEY = 'aesthetic.favorites';
  const SETTINGS_KEY = 'aesthetic.settings';

  function loadFavorites(){
    try{
      const parsed = JSON.parse(localStorage.getItem(FAVORITES_KEY));
      return Array.isArray(parsed) ? parsed : [];
    }catch(err){
      return [];
    }
  }

  function persistFavorites(favorites){
    try{ localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites)); }
    catch(err){ /* storage unavailable (quota / private mode) — fails silently, still works this session */ }
  }

  function saveFavorite(){
    const favorites = loadFavorites();
    favorites.unshift({
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      palette: state.palette.slice(),
      // basePalette + saturation let applyFavorite() restore the slider to
      // where it actually was, instead of resetting it to 100 every time —
      // recomputing basePalette at this saturation reproduces `palette` exactly.
      basePalette: state.basePalette.slice(),
      saturation: state.saturation,
      fonts: JSON.parse(JSON.stringify(state.fonts)),
      createdAt: new Date().toISOString()
    });
    persistFavorites(favorites);
    renderFavorites();
    announce('Saved current combination to favorites');
  }

  function deleteFavorite(id){
    persistFavorites(loadFavorites().filter(f => f.id !== id));
    renderFavorites();
    announce('Favorite deleted');
  }

  function applyFavorite(fav){
    // Restore the exact base colors + saturation % that were in effect when
    // saved, so the slider lands back where the user left it rather than
    // resetting to 100 (recomputing at that saturation reproduces fav.palette
    // exactly). Older favorites saved before basePalette/saturation existed
    // fall back to treating the saved colors as the base at 100%.
    state.basePalette = (fav.basePalette || fav.palette).slice();
    state.saturation = typeof fav.saturation === 'number' ? fav.saturation : 100;
    syncSaturationSlider();
    state.colorCount = fav.palette.length;
    syncColorCountSelect();
    // A loaded favorite is its own fixed set of colors, so any active
    // main-color anchor is turned off rather than being applied on top.
    state.mainColorEnabled = false;
    syncMainColorControl();
    recomputePalette();
    state.fonts = fav.fonts;
    applyFonts(state.fonts);
    renderPalette(state.palette);
    renderPreview();
    announce(`Applied favorite with ${fav.fonts.heading.family} and ${fav.fonts.body.family}`);
  }

  function renderFavorites(){
    const favorites = loadFavorites();
    el.favoritesList.innerHTML = '';
    el.favoritesEmpty.hidden = favorites.length > 0;

    favorites.forEach(fav => {
      const li = document.createElement('li');
      li.className = 'favorite-item';

      const strip = document.createElement('div');
      strip.className = 'favorite-swatch-strip';
      strip.setAttribute('aria-hidden', 'true');
      fav.palette.forEach(hex => {
        const s = document.createElement('span');
        s.style.backgroundColor = hex;
        strip.appendChild(s);
      });

      const meta = document.createElement('div');
      meta.className = 'favorite-meta';
      const fonts = document.createElement('div');
      fonts.className = 'favorite-fonts';
      fonts.textContent = `${fav.fonts.heading.family} + ${fav.fonts.body.family}`;
      const date = document.createElement('div');
      date.className = 'favorite-date';
      date.textContent = new Date(fav.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      meta.append(fonts, date);

      const actions = document.createElement('div');
      actions.className = 'favorite-actions';

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'btn btn-outline';
      applyBtn.textContent = 'Apply';
      applyBtn.setAttribute('aria-label', `Apply favorite: ${fav.fonts.heading.family} and ${fav.fonts.body.family}`);
      applyBtn.addEventListener('click', () => applyFavorite(fav));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-outline';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', `Delete favorite: ${fav.fonts.heading.family} and ${fav.fonts.body.family}`);
      deleteBtn.addEventListener('click', () => deleteFavorite(fav.id));

      actions.append(applyBtn, deleteBtn);
      li.append(strip, meta, actions);
      el.favoritesList.appendChild(li);
    });
  }

  /* ============================================================
     THEME — app shell only, persisted separately from favorites.
     ============================================================ */
  function loadSettings(){
    try{ return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; }
    catch(err){ return {}; }
  }
  function persistSettings(settings){
    try{ localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }catch(err){}
  }

  function applyTheme(theme){
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('theme-dark', isDark);
    el.themeToggle.setAttribute('aria-pressed', String(isDark));
    el.themeToggleIcon.textContent = isDark ? '☀️' : '🌙';
    el.themeToggleLabel.textContent = isDark ? 'Light mode' : 'Dark mode';
    persistSettings({ theme });
  }

  function toggleTheme(){
    const isDark = document.documentElement.classList.contains('theme-dark');
    applyTheme(isDark ? 'light' : 'dark');
  }

  /* ============================================================
     SHUFFLE — the Shuffle button (+ Space shortcut) regenerates
     colors and/or fonts depending on the "Shuffle Options" checkboxes;
     both are on by default so it behaves exactly like a combined
     shuffle until the user narrows the scope.
     ============================================================ */
  function shuffle(){
    const doColors = el.shuffleColorsEnabled.checked;
    const doFonts = el.shuffleFontsEnabled.checked;
    if (!doColors && !doFonts) return; // guarded against by handleShuffleScopeChange, but stay safe

    // The saturation slider, color count, and main color are standing
    // preferences ("I like muted 3-color palettes built around blue"),
    // so they intentionally carry over into the new colors rather than
    // resetting on every shuffle.
    if (doColors){
      state.basePalette = getRandomPalette(resolveColorCount(), resolveMainColor());
      recomputePalette();
      renderPalette(state.palette);
    }
    if (doFonts){
      state.fonts = pickFontPair(state.fonts);
      applyFonts(state.fonts);
    }
    renderPreview();

    announce(
      doColors && doFonts ? 'Generated a new palette and font pairing' :
      doColors ? 'Generated a new color palette' :
      'Generated a new font pairing'
    );
  }

  // At least one of Colors/Fonts must stay checked, otherwise Shuffle would
  // silently do nothing — revert whichever checkbox the user just cleared.
  function handleShuffleScopeChange(e){
    if (!el.shuffleColorsEnabled.checked && !el.shuffleFontsEnabled.checked){
      e.target.checked = true;
      announce('At least one of Colors or Fonts must stay selected');
    }
  }

  /* ============================================================
     SATURATION SLIDER
     ============================================================ */
  function syncSaturationSlider(){
    el.saturationSlider.value = String(state.saturation);
    el.saturationSlider.setAttribute('aria-valuetext', `${state.saturation}%`);
    el.saturationValue.textContent = `${state.saturation}%`;
  }

  /* ============================================================
     COLOR COUNT — lets users pin the palette to a specific size
     (2-6), or pick "Random" to have each shuffle roll a fresh count
     in that same 2-6 range instead of a fixed one.
     ============================================================ */
  function syncColorCountSelect(){
    el.colorCountSelect.value = String(state.colorCount);
  }

  // state.colorCount is either a fixed number (2-6) or the 'random'
  // sentinel; this resolves it to an actual count for getRandomPalette,
  // re-rolling on every call so "Random" picks a new size each shuffle.
  function resolveColorCount(){
    return state.colorCount === 'random' ? randInt(2, 6) : state.colorCount;
  }

  function handleColorCountChange(){
    state.colorCount = el.colorCountSelect.value === 'random' ? 'random' : Number(el.colorCountSelect.value);
    const count = resolveColorCount();
    state.basePalette = getRandomPalette(count, resolveMainColor());
    recomputePalette();
    renderPalette(state.palette);
    renderPreview();
    announce(`Generated a ${count}-color palette`);
  }

  /* ============================================================
     MAIN COLOR — lets users anchor the palette around a color of
     their choosing instead of a fully random hue. When enabled, that
     exact color is guaranteed to appear as a swatch (see the swap in
     getRandomPalette above), with the rest of the palette generated
     harmonically around its hue.
     ============================================================ */
  // Marks the color input inactive without the native `disabled` attribute —
  // a real `disabled` color input renders its swatch as flat gray in Chrome,
  // which would defeat the point of previewing the picked color while off.
  function setMainColorInputActive(active){
    el.mainColorInput.tabIndex = active ? 0 : -1;
    el.mainColorInput.setAttribute('aria-disabled', String(!active));
  }

  function syncMainColorControl(){
    el.mainColorEnabled.checked = state.mainColorEnabled;
    el.mainColorInput.value = state.mainColor;
    setMainColorInputActive(state.mainColorEnabled);
  }

  function resolveMainColor(){
    return state.mainColorEnabled ? state.mainColor : null;
  }

  function handleMainColorChange(){
    state.mainColorEnabled = el.mainColorEnabled.checked;
    state.mainColor = el.mainColorInput.value;
    setMainColorInputActive(state.mainColorEnabled);
    state.basePalette = getRandomPalette(resolveColorCount(), resolveMainColor());
    recomputePalette();
    renderPalette(state.palette);
    renderPreview();
    announce(state.mainColorEnabled
      ? `Generated a palette using ${state.mainColor.toUpperCase()} as the main color`
      : 'Generated a new color palette');
  }

  function handleSaturationInput(){
    state.saturation = Number(el.saturationSlider.value);
    el.saturationSlider.setAttribute('aria-valuetext', `${state.saturation}%`);
    el.saturationValue.textContent = `${state.saturation}%`;
    recomputePalette();
    renderPalette(state.palette);
    renderPreview();
  }

  /* ============================================================
     KEYBOARD SHORTCUTS
     Skipped while focus is on an interactive control, so native
     Enter/Space activation of that control (e.g. a swatch's own
     copy action, or the Save button itself) always wins over the
     global shortcut instead of double-firing.
     ============================================================ */
  function isInteractiveTarget(node){
    return !!node && (['BUTTON', 'A', 'INPUT', 'TEXTAREA', 'SELECT'].includes(node.tagName) || node.isContentEditable);
  }

  document.addEventListener('keydown', (e) => {
    if (isInteractiveTarget(document.activeElement)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return; // don't hijack browser shortcuts like Ctrl+C

    if (e.key === ' '){ e.preventDefault(); shuffle(); }
    else if (e.key.toLowerCase() === 's'){ e.preventDefault(); saveFavorite(); }
    else if (e.key.toLowerCase() === 'c'){ e.preventDefault(); handleCopyCSS(); }
  });

  /* ============================================================
     WIRE UP CONTROLS
     ============================================================ */
  el.shuffleBtn.addEventListener('click', shuffle);
  el.miniShuffleBtn.addEventListener('click', () => {
    shuffle();
    // Restart the spin flourish even on rapid repeat clicks.
    el.miniShuffleBtn.classList.remove('is-spinning');
    void el.miniShuffleBtn.offsetWidth;
    el.miniShuffleBtn.classList.add('is-spinning');
  });
  el.shuffleColorsEnabled.addEventListener('change', handleShuffleScopeChange);
  el.shuffleFontsEnabled.addEventListener('change', handleShuffleScopeChange);
  el.saveBtn.addEventListener('click', saveFavorite);
  el.copyCssBtn.addEventListener('click', handleCopyCSS);
  el.copyJsonBtn.addEventListener('click', handleCopyJSON);
  el.downloadJsonBtn.addEventListener('click', handleDownloadJSON);
  el.themeToggle.addEventListener('click', toggleTheme);
  el.saturationSlider.addEventListener('input', handleSaturationInput);
  el.colorCountSelect.addEventListener('change', handleColorCountChange);
  el.mainColorEnabled.addEventListener('change', handleMainColorChange);
  el.mainColorInput.addEventListener('input', handleMainColorChange);

  /* ============================================================
     INIT — starts from the "Minimal" default so the page never
     loads empty. "Playful" and "Bold" defaults live in DEFAULTS
     above and are reachable via Shuffle/Favorites-style reuse of
     the same render path (no separate code path needed).
     ============================================================ */
  function init(){
    const settings = loadSettings();
    applyTheme(settings.theme === 'dark' ? 'dark' : 'light');

    state.basePalette = DEFAULTS.minimal.palette.slice();
    state.saturation = 100;
    syncSaturationSlider();
    state.colorCount = DEFAULTS.minimal.palette.length;
    syncColorCountSelect();
    syncMainColorControl();
    recomputePalette();
    state.fonts = getFontPairById(DEFAULTS.minimal.fontId);

    applyFonts(state.fonts);
    renderPalette(state.palette);
    renderPreview();
    renderFavorites();

    // All three disclosures start collapsed on narrow screens (keeps the
    // primary actions above the fold on mobile) and expanded on wider ones.
    // This is only decided once at load — we don't fight a manual toggle
    // on resize.
    const startExpanded = !window.matchMedia('(max-width: 680px)').matches;
    el.shuffleOptions.open = startExpanded;
    el.advancedOptions.open = startExpanded;
    el.exportOptions.open = startExpanded;
  }

  init();
})();
