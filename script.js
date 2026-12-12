(() => {
  'use strict';

  // ---------- Theme toggle ----------
  const THEME_KEY = 'therealtotal:theme';
  const SUN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><line x1="12" y1="2" x2="12" y2="4"></line><line x1="12" y1="20" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"></line><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="4" y2="12"></line><line x1="20" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"></line><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"></line></svg>';
  const MOON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

  const EYE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
  const EYE_OFF_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';

  // Purely decorative — does not encode anything.
  const BARCODE_SVG = (() => {
    const widths = [3, 1, 2, 1, 4, 1, 2];
    let x = 0;
    const bars = [];
    let i = 0;
    while (x < 200) {
      const w = widths[i % widths.length];
      if (x + w > 200) break;
      bars.push(`<rect class="bar" x="${x}" y="0" width="${w}" height="36"></rect>`);
      x += w + 2 + (i % 3 === 1 ? 1 : 0);
      i += 1;
    }
    return `<svg class="rt-barcode" viewBox="0 0 200 36" preserveAspectRatio="none" aria-hidden="true">${bars.join('')}</svg>`;
  })();

  const themeToggle = document.getElementById('theme-toggle');

  function getStoredTheme() {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
  }

  // Light by default, regardless of the device's dark mode setting — dark
  // only when the shopper has picked it with the toggle.
  function effectiveTheme() {
    return getStoredTheme() === 'dark' ? 'dark' : 'light';
  }

  function applyTheme() {
    const current = effectiveTheme();
    document.documentElement.setAttribute('data-theme', current);
    themeToggle.innerHTML = current === 'dark' ? SUN_ICON : MOON_ICON;
    themeToggle.setAttribute('aria-label', current === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }

  themeToggle.addEventListener('click', () => {
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage unavailable */ }
    applyTheme();
  });

  applyTheme();

  // ---------- Reference data ----------
  // Approximate average combined state + local sales tax rates.
  // These are starting points only — the field is editable so a shopper
  // can match their exact store's rate.
  const STATES = [
    ['AL','Alabama',9.29], ['AK','Alaska',1.82], ['AZ','Arizona',8.40], ['AR','Arkansas',9.46],
    ['CA','California',8.82], ['CO','Colorado',7.81], ['CT','Connecticut',6.35], ['DE','Delaware',0.00],
    ['DC','District of Columbia',6.00], ['FL','Florida',7.02], ['GA','Georgia',7.38], ['HI','Hawaii',4.50],
    ['ID','Idaho',6.02], ['IL','Illinois',8.86], ['IN','Indiana',7.00], ['IA','Iowa',6.94],
    ['KS','Kansas',8.70], ['KY','Kentucky',6.00], ['LA','Louisiana',9.56], ['ME','Maine',5.50],
    ['MD','Maryland',6.00], ['MA','Massachusetts',6.25], ['MI','Michigan',6.00], ['MN','Minnesota',8.02],
    ['MS','Mississippi',7.07], ['MO','Missouri',8.39], ['MT','Montana',0.00], ['NE','Nebraska',6.94],
    ['NV','Nevada',8.23], ['NH','New Hampshire',0.00], ['NJ','New Jersey',6.60], ['NM','New Mexico',7.72],
    ['NY','New York',8.53], ['NC','North Carolina',6.98], ['ND','North Dakota',6.96], ['OH','Ohio',7.24],
    ['OK','Oklahoma',8.98], ['OR','Oregon',0.00], ['PA','Pennsylvania',6.34], ['RI','Rhode Island',7.00],
    ['SC','South Carolina',7.46], ['SD','South Dakota',6.11], ['TN','Tennessee',9.55], ['TX','Texas',8.20],
    ['UT','Utah',7.19], ['VT','Vermont',6.24], ['VA','Virginia',5.77], ['WA','Washington',8.92],
    ['WV','West Virginia',6.41], ['WI','Wisconsin',5.70], ['WY','Wyoming',5.44],
  ];

  const BASKET_PRESETS = {
    'none':   { enabled: false, amount: 0,  threshold: 0 },
    '5-25':   { enabled: true,  amount: 5,  threshold: 25 },
    '10-30':  { enabled: true,  amount: 10, threshold: 30 },
    '10-40':  { enabled: true,  amount: 10, threshold: 40 },
  };

  const STORAGE_KEY = 'therealtotal:v1';

  // ---------- Helpers ----------
  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(round2(n)).toFixed(2);
  const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // ---------- Elements ----------
  const stateSelect = $('#state-select');
  const taxRateInput = $('#tax-rate');
  const rateStateName = $('#rate-state-name');
  const customFields = $('#custom-basket-fields');
  const customAmount = $('#custom-amount');
  const customThreshold = $('#custom-threshold');
  const thresholdStatus = $('#threshold-status');
  const itemsList = $('#items-list');
  const addItemBtn = $('#add-item');
  const clearAllBtn = $('#clear-all');
  const receipt = $('#receipt');
  const stickyTotal = $('#sticky-total');
  const stickyTotalAmount = $('#sticky-total-amount');
  const spendList = $('#spend-list');
  const addSpendBtn = $('#add-spend');
  const saveToBoughtBtn = $('#save-to-bought');

  let itemCounter = 0;
  let spendCounter = 0;
  const newUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ---------- Populate state dropdown ----------
  STATES.forEach(([code, name, rate]) => {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = `${name} — ${rate.toFixed(2)}%`;
    opt.dataset.rate = rate;
    opt.dataset.name = name;
    stateSelect.appendChild(opt);
  });

  // ---------- Multi-buy deal sentence builder ----------
  // Every item can carry up to three independent multi-buy deals at once —
  // one Store offer, one DG coupon, and one manufacturer coupon — mirroring
  // the real-world rule of one DG coupon + one manufacturer coupon per item
  // (plus whatever store-level promo is on the shelf tag). A deal in the DG
  // or manufacturer slot locks the matching plain coupon field, since that
  // slot already uses up the one-per-item allowance; the two slots never
  // lock each other.
  const DEAL_SLOTS = [
    { key: 'sale', label: 'Store offer deal', tag: 'Store', lockField: null },
    { key: 'dg', label: 'DG coupon deal', tag: 'DG', lockField: 'f-dg' },
    { key: 'mfr', label: 'Manufacturer coupon deal', tag: 'Mfr', lockField: 'f-mfr' },
  ];

  const DEAL_LABELS = {
    none: 'No deal',
    free: 'Buy X Get Y Free',
    pct: 'Buy X Get Y at % off',
    dollar: 'Buy X Get Y at $ off',
    bundle: 'X for $ (bundle price)',
    flat: 'Buy X, Save $ flat',
    group: 'Any X items (mixed)',
  };

  const emptyDeal = () => ({ type: 'none', x: 1, y: 1, amt: 0 });

  function migrateDeals(data) {
    if (data.deals) return data.deals;
    const deals = { sale: emptyDeal(), dg: emptyDeal(), mfr: emptyDeal() };
    // Older saved data had a single deal with a "source" field instead of
    // three independent slots — fold it into the matching slot on upgrade.
    if (data.deal && data.deal.type && data.deal.type !== 'none') {
      const slot = data.deal.source || 'sale';
      deals[slot] = { type: data.deal.type, x: data.deal.x ?? 1, y: data.deal.y ?? 1, amt: data.deal.amt ?? 0 };
    }
    return deals;
  }

  function dealTypeOptionsHTML(selected) {
    return Object.entries(DEAL_LABELS).map(([val, label]) => `<option value="${val}" ${selected === val ? 'selected' : ''}>${label}</option>`).join('');
  }

  function dealFieldsHTML(type, v, slot) {
    const x = v.x ?? 1, y = v.y ?? 1, amt = v.amt ?? '';
    const cx = `f-deal-x-${slot}`, cy = `f-deal-y-${slot}`, ca = `f-deal-amt-${slot}`;
    switch (type) {
      case 'free':
        return `
          <label class="mini-field"><span>Buy</span><input type="number" class="${cx}" min="1" step="1" value="${x}"></label>
          <label class="mini-field"><span>Get</span><input type="number" class="${cy}" min="1" step="1" value="${y}"></label>
          <span class="deal-word">free</span>
        `;
      case 'pct':
        return `
          <label class="mini-field"><span>Buy</span><input type="number" class="${cx}" min="1" step="1" value="${x}"></label>
          <label class="mini-field"><span>Get</span><input type="number" class="${cy}" min="1" step="1" value="${y}"></label>
          <label class="mini-field"><span>at</span><input type="number" class="${ca}" min="0" max="100" step="1" placeholder="50" value="${amt}"><span class="deal-word">% off</span></label>
        `;
      case 'dollar':
        return `
          <label class="mini-field"><span>Buy</span><input type="number" class="${cx}" min="1" step="1" value="${x}"></label>
          <label class="mini-field"><span>Get</span><input type="number" class="${cy}" min="1" step="1" value="${y}"></label>
          <label class="mini-field"><span>at $</span><input type="number" class="${ca}" min="0" step="0.01" placeholder="2.00" value="${amt}"><span class="deal-word">off each</span></label>
        `;
      case 'bundle':
        return `
          <label class="mini-field"><span>Qty</span><input type="number" class="${cx}" min="1" step="1" value="${x}"></label>
          <label class="mini-field"><span>for $</span><input type="number" class="${ca}" min="0" step="0.01" placeholder="15.00" value="${amt}"></label>
        `;
      case 'flat':
        return `
          <label class="mini-field"><span>Buy</span><input type="number" class="${cx}" min="1" step="1" value="${x}"></label>
          <label class="mini-field"><span>Save $</span><input type="number" class="${ca}" min="0" step="0.01" placeholder="5.00" value="${amt}"></label>
        `;
      // A coupon shared by different items ("Save $2 on any 2 Clorox"). The
      // math lives in a "buy any X items" spend & save deal; this just picks
      // or creates that deal and links the item to it. syncGroupDealUI fills
      // in the choices and the linked deal's values.
      case 'group':
        return `
          <div class="group-deal" data-slot="${slot}" data-group-id="${escapeAttr(v.groupId || '')}">
            <label class="mini-field group-pick"><span>Coupon</span><select class="f-group-${slot}"></select></label>
            <div class="group-fields" hidden>
              <label class="mini-field group-name"><span>Name</span><input type="text" class="g-name" placeholder="e.g. Clorox"></label>
              <label class="mini-field"><span>Save $</span><input type="number" class="g-amt" min="0" step="0.01" placeholder="2.00"></label>
              <label class="mini-field"><span>on any</span><input type="number" class="g-count" min="1" step="1" placeholder="2"></label>
              <span class="deal-word">items</span>
            </div>
            <p class="group-note" hidden></p>
          </div>
        `;
      default:
        return '';
    }
  }

  function dealSlotBlockHTML(slot, deal) {
    const active = deal.type !== 'none';
    return `
      <div class="deal-fields-row" data-slot="${slot.key}" ${active ? '' : 'hidden'}>
        <span class="deal-slot-tag">${slot.tag}:</span>
        <div class="deal-fields-${slot.key}">${dealFieldsHTML(deal.type, deal, slot.key)}</div>
      </div>
    `;
  }

  function syncCouponFieldStates(row) {
    DEAL_SLOTS.forEach((slot) => {
      if (!slot.lockField) return;
      const typeEl = row.querySelector(`.f-deal-type-${slot.key}`);
      const input = row.querySelector(`.${slot.lockField}`);
      const active = typeEl.value !== 'none';
      input.disabled = active;
      input.title = active
        ? `Already using a ${slot.key === 'dg' ? 'DG' : 'manufacturer'} coupon via the multi-buy deal above — only one ${slot.key === 'dg' ? 'DG' : 'manufacturer'} coupon per item.`
        : '';
    });
  }

  // ---------- Item row template ----------
  function addItemRow(data = {}) {
    itemCounter += 1;
    const deals = migrateDeals(data);
    const row = document.createElement('div');
    row.className = 'item-row';
    row.dataset.id = itemCounter;
    // Stable id so spend & save deals can remember which items they cover.
    row.dataset.uid = data.uid || newUid();
    row.innerHTML = `
      <div class="item-row-top">
        <input type="text" class="item-name" placeholder="Item name" value="${escapeAttr(data.name || '')}">
        <button type="button" class="remove-item" aria-label="Remove item">&times;</button>
        <button type="button" class="hide-item"></button>
      </div>
      <div class="item-grid">
        <label>
          <span class="field-label">Qty</span>
          <input type="number" class="f-qty" min="1" step="1" value="${data.qty ?? 1}">
        </label>
        <label>
          <span class="field-label">Retail price</span>
          <input type="number" class="f-retail" min="0" step="0.01" placeholder="0.00" value="${data.retail ?? ''}">
        </label>
        <label>
          <span class="field-label">Sale price</span>
          <input type="number" class="f-sale" min="0" step="0.01" placeholder="= retail" value="${data.sale ?? ''}"
            title="The price you'll actually be charged before any coupons — fold in Instant Savings here too.">
        </label>
        <label>
          <span class="field-label">DG coupon</span>
          <input type="number" class="f-dg" min="0" step="0.01" placeholder="0.00" value="${data.dg ?? ''}"
            ${deals.dg.type !== 'none' ? 'disabled title="Already using a DG coupon via the multi-buy deal above — only one DG coupon per item."' : ''}>
        </label>
        <label>
          <span class="field-label">Manufacturer coupon</span>
          <input type="number" class="f-mfr" min="0" step="0.01" placeholder="0.00" value="${data.mfr ?? ''}"
            ${deals.mfr.type !== 'none' ? 'disabled title="Already using a manufacturer coupon via the multi-buy deal above — only one manufacturer coupon per item."' : ''}>
        </label>
      </div>
      <div class="deal-block">
        <div class="deal-row-top">
          ${DEAL_SLOTS.map((slot) => `
            <label class="field field-narrow">
              <span class="field-label">${slot.label}</span>
              <select class="f-deal-type-${slot.key}">${dealTypeOptionsHTML(deals[slot.key].type)}</select>
            </label>
          `).join('')}
        </div>
        ${DEAL_SLOTS.map((slot) => dealSlotBlockHTML(slot, deals[slot.key])).join('')}
      </div>
      <div class="item-footer">
        <label class="taxable-toggle">
          <input type="checkbox" class="f-taxable" ${data.taxable === false ? '' : 'checked'}>
          Taxable item
        </label>
        <label class="taxable-toggle" title="Trips the finder suggests always include this item">
          <input type="checkbox" class="f-must" ${data.mustHave === true ? 'checked' : ''}>
          Must have
        </label>
      </div>
    `;
    row.querySelector('.remove-item').addEventListener('click', () => {
      row.remove();
      persistAndRender();
    });
    // Hiding keeps the item in the list but drops it from every total, so
    // shoppers can try scenarios without deleting and re-entering items.
    row.querySelector('.hide-item').addEventListener('click', () => {
      setItemHidden(row, !row.classList.contains('is-hidden'));
      persistAndRender();
    });
    setItemHidden(row, data.hidden === true);
    itemsList.appendChild(row);
    return row;
  }

  function setItemHidden(row, hidden) {
    row.classList.toggle('is-hidden', hidden);
    const btn = row.querySelector('.hide-item');
    btn.innerHTML = hidden ? EYE_OFF_ICON : EYE_ICON;
    btn.setAttribute('aria-pressed', hidden ? 'true' : 'false');
    btn.setAttribute('aria-label', hidden ? 'Add item back to the total' : 'Hide item from the total');
    btn.title = hidden ? 'Hidden from the total — tap to add it back' : 'Hide from the total without deleting';
  }

  // ---------- Spend & save deals ----------
  // Cart-level offers like "Save $5 when you spend $25 on select items".
  // Each deal covers a chosen set of items and splits its savings across them.
  const SPEND_MODES = ['spend', 'qty', 'bundle', 'free'];
  const REPEAT_OFF = ['qty', 'bundle'];
  const SPEND_KINDS = {
    sale: 'Instant Savings / store offer',
    dg: 'DG coupon',
    mfr: 'Manufacturer coupon',
  };

  function addSpendRow(data = {}) {
    spendCounter += 1;
    const row = document.createElement('div');
    row.className = 'spend-row';
    row.dataset.id = spendCounter;
    // Stable id so items can link to this deal from their coupon dropdowns.
    row.dataset.uid = data.uid || newUid();
    row.dataset.selected = JSON.stringify(Array.isArray(data.items) ? data.items : []);
    const kind = SPEND_KINDS[data.kind] ? data.kind : 'dg';
    const split = data.split === 'even' ? 'even' : 'price';
    const mode = SPEND_MODES.includes(data.mode) ? data.mode : 'spend';
    const reward = data.reward === 'other' ? 'other' : 'same';
    const repeat = data.repeat !== undefined ? data.repeat !== false : !REPEAT_OFF.includes(mode);
    row.dataset.mode = mode;
    row.dataset.reward = reward;
    row.dataset.rewardSelected = JSON.stringify(Array.isArray(data.rewardItems) ? data.rewardItems : []);
    const free = mode === 'free';
    row.innerHTML = `
      <div class="item-row-top">
        <input type="text" class="spend-name" placeholder="Deal name" value="${escapeAttr(data.name || '')}">
        <button type="button" class="remove-item remove-spend" aria-label="Remove deal">&times;</button>
      </div>
      <div class="field-row spend-fields">
        <label class="field field-narrow spend-mode-field">
          <span class="field-label">Deal type</span>
          <select class="s-mode">
            <option value="spend" ${mode === 'spend' ? 'selected' : ''}>Spend $X, save $</option>
            <option value="qty" ${mode === 'qty' ? 'selected' : ''}>Buy any X items, save $</option>
            <option value="bundle" ${mode === 'bundle' ? 'selected' : ''}>Any X items for $ (3 for $10)</option>
            <option value="free" ${free ? 'selected' : ''}>Buy any X items, get Y free</option>
          </select>
        </label>
        <label class="field field-narrow s-amount-field" ${free ? 'hidden' : ''}>
          <span class="field-label s-amount-label">${mode === 'bundle' ? 'For' : 'Save'}</span>
          <div class="unit-input"><span class="unit">$</span><input type="number" class="s-amount" min="0" step="0.01" placeholder="${mode === 'bundle' ? '10.00' : '5.00'}" value="${data.amount ?? ''}"></div>
        </label>
        <label class="field field-narrow s-threshold-field" ${mode !== 'spend' ? 'hidden' : ''}>
          <span class="field-label">When you spend</span>
          <div class="unit-input"><span class="unit">$</span><input type="number" class="s-threshold" min="0" step="0.01" placeholder="25.00" value="${data.threshold ?? ''}"></div>
        </label>
        <label class="field field-narrow s-count-field" ${mode === 'spend' ? 'hidden' : ''}>
          <span class="field-label s-count-label">${free || mode === 'bundle' ? 'Buy any' : 'When you buy any'}</span>
          <div class="unit-input"><input type="number" class="s-count" min="1" step="1" inputmode="numeric" placeholder="2" value="${data.count ?? ''}"><span class="unit">items</span></div>
        </label>
        <label class="field field-narrow s-get-field" ${free ? '' : 'hidden'}>
          <span class="field-label">Get</span>
          <div class="unit-input"><input type="number" class="s-get" min="1" step="1" inputmode="numeric" placeholder="1" value="${data.getCount ?? ''}"><span class="unit">free</span></div>
        </label>
        <label class="field field-narrow s-reward-field" ${free ? '' : 'hidden'}>
          <span class="field-label">Free item is</span>
          <select class="s-reward">
            <option value="same" ${reward === 'same' ? 'selected' : ''}>The cheapest of these items</option>
            <option value="other" ${reward === 'other' ? 'selected' : ''}>A different item</option>
          </select>
        </label>
        <label class="field field-narrow">
          <span class="field-label">Counts as</span>
          <select class="s-kind">${Object.entries(SPEND_KINDS).map(([v, l]) => `<option value="${v}" ${v === kind ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </label>
        <label class="field field-narrow s-split-field" ${free || mode === 'bundle' ? 'hidden' : ''}>
          <span class="field-label">Split savings</span>
          <select class="s-split">
            <option value="price" ${split === 'price' ? 'selected' : ''}>By price</option>
            <option value="even" ${split === 'even' ? 'selected' : ''}>Evenly</option>
          </select>
        </label>
      </div>
      <label class="taxable-toggle spend-repeat">
        <input type="checkbox" class="s-repeat" ${repeat ? 'checked' : ''}>
        <span class="s-repeat-text">${repeatText(mode)}</span>
      </label>
      <span class="field-label spend-items-label">${itemsLabel(mode, reward)}</span>
      <div class="chip-grid s-items"></div>
      <div class="s-reward-block" ${free && reward === 'other' ? '' : 'hidden'}>
        <span class="field-label spend-items-label">Free item</span>
        <div class="chip-grid s-reward-items"></div>
      </div>
      <p class="threshold-status spend-status" hidden></p>
    `;
    row.querySelector('.remove-spend').addEventListener('click', () => {
      row.remove();
      persistAndRender();
    });
    spendList.appendChild(row);
    return row;
  }

  function repeatText(mode) {
    if (mode === 'bundle') return 'Repeats for each full set (buy 6, get two sets at the deal price) — leave off for a one-time coupon';
    if (mode === 'free') return 'Repeats for each full set (buy 4, get 2 free) — leave off if it’s limit one';
    return mode === 'qty'
      ? 'Repeats for each full set (buy 2× the items, save 2×) — leave off for a one-time coupon'
      : 'Repeats as you spend more (spend 2× as much, save 2× as much)';
  }

  function itemsLabel(mode, reward) {
    if (mode !== 'free') return 'Items that count toward it';
    return reward === 'other' ? 'Items you buy' : 'Items in the deal (mix and match)';
  }

  function syncSpendModeUI(row) {
    const mode = $('.s-mode', row).value;
    const reward = $('.s-reward', row).value;
    const free = mode === 'free';
    row.dataset.mode = mode;
    row.dataset.reward = reward;
    $('.s-amount-field', row).hidden = free;
    $('.s-threshold-field', row).hidden = mode !== 'spend';
    $('.s-count-field', row).hidden = mode === 'spend';
    $('.s-count-label', row).textContent = free || mode === 'bundle' ? 'Buy any' : 'When you buy any';
    $('.s-amount-label', row).textContent = mode === 'bundle' ? 'For' : 'Save';
    $('.s-amount', row).placeholder = mode === 'bundle' ? '10.00' : '5.00';
    $('.s-get-field', row).hidden = !free;
    $('.s-reward-field', row).hidden = !free;
    $('.s-split-field', row).hidden = free || mode === 'bundle';
    $('.s-reward-block', row).hidden = !(free && reward === 'other');
    $('.spend-items-label', row).textContent = itemsLabel(mode, reward);
    $('.s-repeat-text', row).textContent = repeatText(mode);
  }

  // Switching deal type swaps in that type's boxes. Item-count and bundle
  // price coupons are usually one per transaction, so repeat starts off;
  // get-free offers are usually store offers that repeat.
  spendList.addEventListener('change', (e) => {
    const row = e.target.closest('.spend-row');
    if (!row) return;
    if (e.target.classList.contains('s-mode')) {
      const mode = e.target.value;
      $('.s-repeat', row).checked = !REPEAT_OFF.includes(mode);
      if (mode === 'free') $('.s-kind', row).value = 'sale';
      syncSpendModeUI(row);
    } else if (e.target.classList.contains('s-reward')) {
      syncSpendModeUI(row);
    }
  });

  // Which items each spend & save deal is linked to from the items' own
  // "Any X items (mixed)" coupon dropdowns, keyed by the deal's uid.
  function groupLinks() {
    const links = new Map();
    $$('.item-row').forEach((row) => {
      DEAL_SLOTS.forEach((slot) => {
        const deal = readDealSlot(row, slot.key);
        if (deal.type !== 'group' || !deal.groupId) return;
        if (!links.has(deal.groupId)) links.set(deal.groupId, new Set());
        links.get(deal.groupId).add(row.dataset.uid);
      });
    });
    return links;
  }

  // Keep each deal's item checklist in step with the item rows, preserving
  // which items were ticked. Only rebuilds when the item list actually changed.
  // Items linked from their own coupon dropdown show as ticked and locked.
  function syncSpendChips() {
    const itemRows = $$('.item-row');
    const links = groupLinks();
    const signature = itemRows.map((r, i) => r.dataset.uid + ':' + ($('.item-name', r).value.trim() || `Item ${i + 1}`) + (r.classList.contains('is-hidden') ? ':hidden' : '')).join('|');
    $$('.spend-row', spendList).forEach((row) => {
      fillChips($('.s-items', row), row.dataset.selected, links.get(row.dataset.uid) || new Set());
      fillChips($('.s-reward-items', row), row.dataset.rewardSelected, new Set());
    });

    function fillChips(container, savedSelected, linked) {
      const sig = signature + '#' + Array.from(linked).join(',');
      if (container.dataset.sig === sig) return;
      const selected = new Set(container.dataset.sig === undefined
        ? JSON.parse(savedSelected || '[]')
        : $$('input:checked:not(:disabled)', container).map((c) => c.value));
      container.dataset.sig = sig;
      container.innerHTML = itemRows.length
        ? itemRows.map((r, i) => {
            const uid = r.dataset.uid;
            const name = $('.item-name', r).value.trim() || `Item ${i + 1}`;
            const hidden = r.classList.contains('is-hidden');
            const isLinked = linked.has(uid);
            const title = isLinked ? 'Linked from this item’s coupon dropdown' : hidden ? 'Hidden from the total' : '';
            return `<label class="check-chip${hidden ? ' chip-hidden' : ''}${isLinked ? ' chip-linked' : ''}"${title ? ` title="${title}"` : ''}><input type="checkbox" value="${uid}" ${selected.has(uid) || isLinked ? 'checked' : ''} ${isLinked ? 'disabled' : ''}><span>${escapeHtml(name)}</span></label>`;
          }).join('')
        : '<span class="hint">Add items below first.</span>';
    }
  }

  // Fills each item's "Any X items (mixed)" picker with the matching deals
  // and mirrors the chosen deal's name / amount / count into the item.
  function syncGroupDealUI() {
    const spendRows = $$('.spend-row', spendList);
    $$('.group-deal', itemsList).forEach((box) => {
      const slot = box.dataset.slot;
      const select = $(`.f-group-${slot}`, box);
      const choices = spendRows.filter((r) => $('.s-mode', r).value === 'qty' && $('.s-kind', r).value === slot);
      const current = choices.find((r) => r.dataset.uid === box.dataset.groupId);
      const label = (r) => {
        const name = $('.spend-name', r).value.trim() || 'Unnamed coupon';
        const count = Math.round(num($('.s-count', r).value));
        return `${name} — $${num($('.s-amount', r).value).toFixed(2)} off any ${count || '?'}`;
      };
      const opts = (current ? '' : '<option value="">Choose a coupon…</option>')
        + choices.map((r) => `<option value="${r.dataset.uid}">${escapeHtml(label(r))}</option>`).join('')
        + '<option value="__new">+ New mixed coupon</option>';
      if (select.dataset.opts !== opts) {
        select.innerHTML = opts;
        select.dataset.opts = opts;
      }
      select.value = current ? current.dataset.uid : '';
      box.dataset.groupId = current ? current.dataset.uid : '';
      $('.group-fields', box).hidden = !current;
      if (!current) return;
      [['.g-name', '.spend-name'], ['.g-amt', '.s-amount'], ['.g-count', '.s-count']].forEach(([mine, theirs]) => {
        const input = $(mine, box);
        if (document.activeElement !== input) input.value = $(theirs, current).value;
      });
    });
  }

  // Shows the linked deal's status ("1 of 2 items — add 1 more…") under
  // each item that's part of it.
  function renderGroupNotes() {
    $$('.group-deal', itemsList).forEach((box) => {
      const note = $('.group-note', box);
      const deal = box.dataset.groupId && $$('.spend-row', spendList).find((r) => r.dataset.uid === box.dataset.groupId);
      const status = deal && $('.spend-status', deal);
      note.hidden = !status || status.hidden;
      if (status) {
        note.textContent = status.textContent;
        note.className = `group-note ${status.classList.contains('met') ? 'met' : 'unmet'}`;
      }
    });
  }

  // Makes a new "buy any X items" deal for an item's coupon slot and links
  // the item to it. Repeat starts off — these coupons are usually one-time.
  function createGroupDeal(box) {
    const row = addSpendRow({ mode: 'qty', kind: box.dataset.slot, repeat: false });
    box.dataset.groupId = row.dataset.uid;
    return row;
  }

  function readSpendDeals() {
    return $$('.spend-row', spendList).map((row) => ({
      el: row,
      name: $('.spend-name', row).value.trim(),
      amount: num($('.s-amount', row).value),
      threshold: num($('.s-threshold', row).value),
      mode: $('.s-mode', row).value,
      count: Math.max(0, Math.round(num($('.s-count', row).value))),
      getCount: Math.max(0, Math.round(num($('.s-get', row).value))),
      reward: $('.s-reward', row).value,
      kind: $('.s-kind', row).value,
      split: $('.s-split', row).value,
      repeat: $('.s-repeat', row).checked,
      itemUids: $$('.s-items input:checked', row).map((c) => c.value),
      rewardUids: $$('.s-reward-items input:checked', row).map((c) => c.value),
    }));
  }

  function spendLabel(d) {
    const offer = (d.mode === 'free' ? `Buy ${d.count} Get ${d.getCount} Free`
      : d.mode === 'bundle' ? `${d.count} for $${d.amount.toFixed(2)}`
      : d.mode === 'qty' ? `Save $${d.amount.toFixed(2)} on any ${d.count}` : `Save $${d.amount.toFixed(2)} on $${d.threshold.toFixed(2)}`)
      + (d.times > 1 ? ` (×${d.times})` : '');
    return (d.name ? `${d.name}: ${offer}` : offer) + (SLOT_SUFFIX[d.kind] ?? '');
  }

  // Splits each qualifying deal of this kind across its items, either in
  // proportion to what each item still costs (how registers do it) or evenly,
  // never pushing an item below $0. `field` is the running price to reduce.
  function applySpendDeals(deals, kind, items, field) {
    deals.filter((d) => d.kind === kind && d.qualifies).forEach((d) => {
      // Get-free and bundle price deals already know what each item gets off.
      if (d.mode === 'free' || d.mode === 'bundle') {
        let given = 0;
        items.forEach((i) => {
          const amount = round2(Math.min(d.freeAllocs.get(i.uid) || 0, i[field]));
          if (amount <= 0) return;
          i[field] = Math.max(0, round2(i[field] - amount));
          i.spendLines.push({ kind, label: spendLabel(d), amount });
          given = round2(given + amount);
        });
        d.capped = given < d.earned;
        return;
      }
      const members = items.filter((i) => d.itemUids.includes(i.uid) && i[field] > 0);
      const pool = members.reduce((s, i) => s + i[field], 0);
      if (pool <= 0) return;
      const total = round2(Math.min(d.earned, pool));
      d.capped = d.earned > pool;

      const allocs = new Map();
      if (d.split === 'even') {
        // Hand out equal shares; anything an item can't absorb rolls to the rest.
        let left = total;
        let open = members.slice();
        while (left > 0.004 && open.length) {
          const share = Math.floor((left / open.length) * 100) / 100 || 0.01;
          const next = [];
          open.forEach((i) => {
            const have = allocs.get(i) || 0;
            const give = round2(Math.min(share, i[field] - have, left));
            if (give <= 0) return;
            allocs.set(i, round2(have + give));
            left = round2(left - give);
            if (i[field] - allocs.get(i) > 0.004) next.push(i);
          });
          open = next;
        }
      } else {
        let allocated = 0;
        members.forEach((i) => {
          const a = Math.min(i[field], round2(total * (i[field] / pool)));
          allocs.set(i, a);
          allocated = round2(allocated + a);
        });
        const remainder = round2(total - allocated);
        if (remainder !== 0) {
          const largest = members.reduce((a, b) => (b[field] > a[field] ? b : a), members[0]);
          allocs.set(largest, round2(allocs.get(largest) + remainder));
        }
      }

      const label = spendLabel(d) + (members.length > 1 ? ' (share)' : '');
      allocs.forEach((amount, i) => {
        if (amount <= 0) return;
        i[field] = Math.max(0, round2(i[field] - amount));
        i.spendLines.push({ kind, label, amount });
      });
    });
  }

  addSpendBtn.addEventListener('click', () => {
    addSpendRow();
    persistAndRender();
  });
  spendList.addEventListener('input', persistAndRender);
  spendList.addEventListener('change', persistAndRender);

  function escapeAttr(str) {
    return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  }

  // ---------- Basket coupon selection ----------
  function getBasketConfig() {
    const selected = $('input[name="basket"]:checked').value;
    if (selected === 'custom') {
      return {
        enabled: true,
        amount: num(customAmount.value),
        threshold: num(customThreshold.value),
        label: `$${num(customAmount.value).toFixed(0)} off $${num(customThreshold.value).toFixed(0)}`,
      };
    }
    const preset = BASKET_PRESETS[selected] || BASKET_PRESETS['none'];
    return { ...preset, label: selected === 'none' ? null : `$${preset.amount} off $${preset.threshold}` };
  }

  $$('input[name="basket"]').forEach((r) => r.addEventListener('change', () => {
    customFields.hidden = r.value !== 'custom' ? true : false;
    if ($('input[name="basket"]:checked').value === 'custom') customFields.hidden = false;
    persistAndRender();
  }));
  customAmount.addEventListener('input', persistAndRender);
  customThreshold.addEventListener('input', persistAndRender);

  stateSelect.addEventListener('change', () => {
    const opt = stateSelect.selectedOptions[0];
    taxRateInput.value = opt.dataset.rate;
    rateStateName.textContent = opt.dataset.name;
    persistAndRender();
  });
  taxRateInput.addEventListener('input', persistAndRender);

  addItemBtn.addEventListener('click', () => {
    addItemRow();
    persistAndRender();
  });

  clearAllBtn.addEventListener('click', async () => {
    if (!await window.appConfirm({
      title: 'Clear everything?',
      message: 'This removes every item and deal and resets the calculator.',
      confirmText: 'Clear everything', cancelText: 'Keep', danger: true,
    })) return;
    localStorage.removeItem(STORAGE_KEY);
    setActiveScenario(null);
    itemsList.innerHTML = '';
    spendList.innerHTML = '';
    addItemRow();
    addItemRow();
    stateSelect.value = 'KY';
    stateSelect.dispatchEvent(new Event('change'));
    $('input[name="basket"][value="none"]').checked = true;
    customFields.hidden = true;
    persistAndRender();
  });

  itemsList.addEventListener('change', (e) => {
    const slot = DEAL_SLOTS.find((s) => e.target.classList.contains(`f-deal-type-${s.key}`));
    if (!slot) return;
    const row = e.target.closest('.item-row');
    const fieldsContainer = row.querySelector(`.deal-fields-${slot.key}`);
    fieldsContainer.innerHTML = dealFieldsHTML(e.target.value, {}, slot.key);
    row.querySelector(`.deal-fields-row[data-slot="${slot.key}"]`).hidden = e.target.value === 'none';
    syncCouponFieldStates(row);
    // Picking "Any X items (mixed)" joins the first matching coupon if one
    // exists (the usual case for the second item), or starts a new one.
    if (e.target.value === 'group') {
      const box = $('.group-deal', fieldsContainer);
      const existing = $$('.spend-row', spendList).find((r) => $('.s-mode', r).value === 'qty' && $('.s-kind', r).value === slot.key);
      if (existing) box.dataset.groupId = existing.dataset.uid;
      else createGroupDeal(box);
      persistAndRender();
      if (!existing) $('.g-name', box).focus();
    }
  });

  // The coupon picker inside an item's "Any X items (mixed)" deal. Handles
  // "input" too: it fires before "change", and the re-render it triggers
  // would otherwise reset the picker before "change" ever saw the choice.
  function onGroupPick(e) {
    const box = e.target.closest('.group-deal');
    if (!box || !e.target.matches(`.f-group-${box.dataset.slot}`)) return;
    if (e.target.value === '__new') {
      createGroupDeal(box);
      persistAndRender();
      $('.g-name', box).focus();
    } else if (e.target.value) {
      box.dataset.groupId = e.target.value;
    }
  }
  itemsList.addEventListener('input', onGroupPick);
  itemsList.addEventListener('change', onGroupPick);

  // Editing the name / amount / count from an item edits the shared deal.
  itemsList.addEventListener('input', (e) => {
    const box = e.target.closest('.group-deal');
    if (!box || !box.dataset.groupId) return;
    const target = { 'g-name': '.spend-name', 'g-amt': '.s-amount', 'g-count': '.s-count' };
    const key = Object.keys(target).find((k) => e.target.classList.contains(k));
    const deal = key && $$('.spend-row', spendList).find((r) => r.dataset.uid === box.dataset.groupId);
    if (deal) $(target[key], deal).value = e.target.value;
  });

  itemsList.addEventListener('input', persistAndRender);
  itemsList.addEventListener('change', persistAndRender);

  // Hands the finished receipt to the Bought tab (bought.js) as a new trip.
  saveToBoughtBtn.addEventListener('click', async () => {
    const items = calculate().items
      .filter((it) => it.retail > 0 || it.lineSale > 0)
      .map((it) => ({
        name: it.name || 'Item',
        qty: it.qty,
        unitRetail: it.retail || it.unitPrice,
        totalPaid: round2(it.finalLine + it.taxShare),
        taxPaid: it.taxShare,
      }));
    if (!items.length) return;
    document.dispatchEvent(new CustomEvent('realtotal:save-haul', { detail: { items } }));
    if (!await window.appConfirm({
      title: 'Saved to Bought',
      message: 'Clear the calculator for your next trip?',
      confirmText: 'Clear calculator', cancelText: 'Keep it',
    })) return;
    setActiveScenario(null);
    itemsList.innerHTML = '';
    spendList.innerHTML = '';
    addItemRow();
    addItemRow();
    $('input[name="basket"][value="none"]').checked = true;
    customFields.hidden = true;
    persistAndRender();
  });

  stickyTotal.addEventListener('click', () => {
    receipt.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ---------- Core calculation ----------
  function readDealSlot(row, key) {
    const typeEl = row.querySelector(`.f-deal-type-${key}`);
    const xEl = row.querySelector(`.f-deal-x-${key}`);
    const yEl = row.querySelector(`.f-deal-y-${key}`);
    const amtEl = row.querySelector(`.f-deal-amt-${key}`);
    const groupBox = row.querySelector(`.deal-fields-${key} .group-deal`);
    const type = typeEl ? typeEl.value : 'none';
    return {
      type,
      x: xEl ? Math.max(1, Math.round(num(xEl.value) || 1)) : 1,
      y: yEl ? Math.max(1, Math.round(num(yEl.value) || 1)) : 1,
      amt: amtEl ? num(amtEl.value) : 0,
      ...(type === 'group' ? { groupId: (groupBox && groupBox.dataset.groupId) || '' } : {}),
    };
  }

  function readItems() {
    return $$('.item-row').map((row) => {
      const deals = { sale: readDealSlot(row, 'sale'), dg: readDealSlot(row, 'dg'), mfr: readDealSlot(row, 'mfr') };
      return {
        el: row,
        uid: row.dataset.uid,
        name: $('.item-name', row).value.trim(),
        qty: Math.max(1, Math.round(num($('.f-qty', row).value) || 1)),
        retail: num($('.f-retail', row).value),
        sale: $('.f-sale', row).value === '' ? null : num($('.f-sale', row).value),
        // A deal in the DG or manufacturer slot already uses that item's one
        // DG-coupon / one-manufacturer-coupon allowance, so the matching
        // plain field is ignored rather than stacking two of the same type.
        dg: deals.dg.type !== 'none' ? 0 : num($('.f-dg', row).value),
        mfr: deals.mfr.type !== 'none' ? 0 : num($('.f-mfr', row).value),
        taxable: $('.f-taxable', row).checked,
        mustHave: $('.f-must', row).checked,
        hidden: row.classList.contains('is-hidden'),
        deals,
      };
    });
  }

  // Discount from a "Buy X Get Y ..." or "Buy X, Save $" deal, in dollars for the whole line.
  function computeDealDiscount(deal, unitPrice, qty, lineSale) {
    // A mixed-item coupon is worked out by its spend & save deal instead.
    if (!deal || deal.type === 'none' || deal.type === 'group' || unitPrice <= 0) return 0;

    if (deal.type === 'flat') {
      const groupSize = Math.max(1, deal.x);
      const cycles = Math.floor(qty / groupSize);
      return Math.min(cycles * Math.max(0, deal.amt), lineSale);
    }

    if (deal.type === 'bundle') {
      const groupSize = Math.max(1, deal.x);
      const cycles = Math.floor(qty / groupSize);
      const bundleRetail = groupSize * unitPrice;
      const perCycleDiscount = Math.max(0, bundleRetail - Math.max(0, deal.amt));
      return Math.min(cycles * perCycleDiscount, lineSale);
    }

    const groupSize = Math.max(2, deal.x + deal.y);
    const cycles = Math.floor(qty / groupSize);
    const discountedUnits = cycles * deal.y;
    let perUnit = 0;
    if (deal.type === 'free') perUnit = unitPrice;
    else if (deal.type === 'pct') perUnit = unitPrice * (Math.min(100, Math.max(0, deal.amt)) / 100);
    else if (deal.type === 'dollar') perUnit = Math.min(Math.max(0, deal.amt), unitPrice);
    return Math.min(discountedUnits * perUnit, lineSale);
  }

  function dealCycles(deal, qty) {
    if (!deal || deal.type === 'none' || deal.type === 'group') return 0;
    const groupSize = (deal.type === 'flat' || deal.type === 'bundle') ? Math.max(1, deal.x) : Math.max(2, deal.x + deal.y);
    return Math.floor(qty / groupSize);
  }

  const SLOT_SUFFIX = { sale: '', dg: ' — DG coupon', mfr: ' — manufacturer coupon' };

  function describeDeal(deal, cycles, slotKey) {
    if (!deal || deal.type === 'none' || cycles <= 0) return null;
    const times = cycles > 1 ? ` (×${cycles})` : '';
    const suffix = SLOT_SUFFIX[slotKey] ?? '';
    let base;
    switch (deal.type) {
      case 'free': base = `Buy ${deal.x} Get ${deal.y} Free`; break;
      case 'pct': base = `Buy ${deal.x} Get ${deal.y} at ${deal.amt}% off`; break;
      case 'dollar': base = `Buy ${deal.x} Get ${deal.y} at $${deal.amt.toFixed(2)} off`; break;
      case 'bundle': base = `${deal.x} for $${deal.amt.toFixed(2)}`; break;
      case 'flat': base = `Buy ${deal.x}, Save $${deal.amt.toFixed(2)}`; break;
      default: return null;
    }
    return base + times + suffix;
  }

  // "Buy any X, get Y free" across mixed items. Every unit is valued at its
  // price after sale prices and store offer deals. When the free item comes
  // from the same mix, the cheapest units are the free ones (the register
  // never gives away the pricier item). When it's a different item, each
  // full set of X bought items unlocks Y of the ticked free item(s).
  function qualifyFreeDeal(d, shelfItems) {
    const other = d.reward === 'other';
    const buyers = shelfItems.filter((i) => d.itemUids.includes(i.uid) && !(other && d.rewardUids.includes(i.uid)));
    const rewards = other ? shelfItems.filter((i) => d.rewardUids.includes(i.uid)) : buyers;
    const unitsOf = (list) => list.flatMap((i) => Array.from({ length: i.qty }, () => ({ uid: i.uid, price: i.qty ? i.shelf / i.qty : 0 })));
    d.memberCount = buyers.length;
    d.units = buyers.reduce((s, i) => s + i.qty, 0);
    d.rewardUnits = rewards.reduce((s, i) => s + i.qty, 0);
    d.rewardCount = rewards.length;
    d.freeAllocs = new Map();
    d.capped = false;
    const setSize = other ? d.count : d.count + d.getCount;
    const valid = d.count > 0 && d.getCount > 0 && buyers.length > 0 && (!other || rewards.length > 0);
    const fullSets = valid ? Math.floor(d.units / setSize) : 0;
    let sets = d.repeat ? fullSets : Math.min(1, fullSets);
    // A different free item only pays out for as many as you're getting.
    if (other && valid) sets = Math.min(sets, Math.ceil(d.rewardUnits / d.getCount));
    d.times = sets;
    d.qualifies = sets > 0;
    d.freeUnits = Math.min(sets * d.getCount, other ? d.rewardUnits : Infinity);
    unitsOf(rewards).sort((a, b) => a.price - b.price).slice(0, d.freeUnits).forEach((u) => {
      d.freeAllocs.set(u.uid, round2((d.freeAllocs.get(u.uid) || 0) + u.price));
    });
    d.earned = round2(Array.from(d.freeAllocs.values()).reduce((s, v) => s + v, 0));
  }

  // "Any X items for $Y" across mixed items ("3 for $10" on any Gain).
  // Each full set of X units costs $Y; the priciest units go into the sets
  // first, so leftover units are the cheap ones at full price. A set's
  // savings are split across its units by price.
  function qualifyBundleDeal(d, shelfItems) {
    const members = shelfItems.filter((i) => d.itemUids.includes(i.uid));
    const units = members
      .flatMap((i) => Array.from({ length: i.qty }, () => ({ uid: i.uid, price: i.qty ? i.shelf / i.qty : 0 })))
      .sort((a, b) => b.price - a.price);
    d.memberCount = members.length;
    d.units = units.length;
    d.freeAllocs = new Map();
    d.capped = false;
    d.overpriced = false;
    const valid = d.count > 0 && d.amount > 0 && members.length > 0;
    const fullSets = valid ? Math.floor(d.units / d.count) : 0;
    d.times = d.repeat ? fullSets : Math.min(1, fullSets);
    d.qualifies = d.times > 0;
    for (let n = 0; n < d.times; n += 1) {
      const set = units.slice(n * d.count, (n + 1) * d.count);
      const setTotal = set.reduce((t, u) => t + u.price, 0);
      const off = round2(setTotal - d.amount);
      if (off <= 0) { d.overpriced = true; continue; }
      set.forEach((u) => {
        d.freeAllocs.set(u.uid, (d.freeAllocs.get(u.uid) || 0) + off * (u.price / setTotal));
      });
    }
    d.freeAllocs.forEach((v, k) => d.freeAllocs.set(k, round2(v)));
    d.earned = round2(Array.from(d.freeAllocs.values()).reduce((t, v) => t + v, 0));
  }

  // `trial` lets the trip finder price a made-up cart without touching the
  // page: { items, basket, spendDeals, rate }, all read once up front.
  function calculate(trial) {
    const basket = trial ? trial.basket : getBasketConfig();
    const rawItems = trial ? trial.items : readItems().filter((it) => !it.hidden);
    // Deals pick up per-run results (qualifies, earned…), so each trial gets fresh copies.
    const spendDeals = trial ? trial.spendDeals.map((d) => ({ ...d })) : readSpendDeals();

    const shelfItems = rawItems.map((it) => {
      const unitPrice = it.sale !== null ? it.sale : it.retail;
      const lineRetail = it.retail * it.qty;
      const lineSale = unitPrice * it.qty;

      let base = lineSale;

      // Store offer deal — always applies if set, never locks anything, and
      // always counts toward the basket-coupon threshold.
      const saleDeal = it.deals.sale;
      const saleDealRaw = round2(computeDealDiscount(saleDeal, unitPrice, it.qty, lineSale));
      const saleDealLabel = describeDeal(saleDeal, dealCycles(saleDeal, it.qty), 'sale');
      const saleDealApplied = saleDeal.type !== 'none' ? Math.min(saleDealRaw, base) : 0;
      const saleDealCapped = saleDeal.type !== 'none' && saleDealRaw > base;
      base = Math.max(0, base - saleDealApplied);

      return {
        ...it, unitPrice, lineRetail, lineSale,
        saleDealApplied: round2(saleDealApplied), saleDealCapped, saleDealLabel,
        shelf: base, base, spendLines: [],
      };
    });

    // Spend & save thresholds are checked against the chosen items' price
    // after sale prices and store offer deals — before any coupons.
    spendDeals.forEach((d) => {
      if (d.mode === 'free') { qualifyFreeDeal(d, shelfItems); return; }
      if (d.mode === 'bundle') { qualifyBundleDeal(d, shelfItems); return; }
      const members = shelfItems.filter((i) => d.itemUids.includes(i.uid));
      d.memberCount = members.length;
      d.spend = round2(members.reduce((s, i) => s + i.shelf, 0));
      // "Buy any X" deals count units across every ticked item, so 1 bleach
      // + 1 wipes meets "any 2", and so does 2 of the same bleach.
      d.units = members.reduce((s, i) => s + i.qty, 0);
      const have = d.mode === 'qty' ? d.units : d.spend;
      const need = d.mode === 'qty' ? d.count : d.threshold;
      d.qualifies = d.amount > 0 && need > 0 && members.length > 0 && have >= need;
      // A repeating deal pays out once per full threshold reached —
      // "$5 off $15" becomes $10 off at $30, $15 off at $45, and so on.
      d.times = d.qualifies ? (d.repeat ? Math.floor(round2(have / need) + 1e-9) : 1) : 0;
      d.earned = round2(d.amount * d.times);
      d.capped = false;
    });

    // Instant Savings / store-offer spend deals come off right away.
    applySpendDeals(spendDeals, 'sale', shelfItems, 'base');

    const items = shelfItems.map((it) => {
      const { unitPrice, lineSale } = it;
      let base = it.base;

      // DG slot — either a DG-sourced deal or the plain DG coupon field,
      // never both (readItems already zeroed the field when the deal is set).
      // Both count toward the basket-coupon threshold.
      const dgDeal = it.deals.dg;
      const dgDealRaw = round2(computeDealDiscount(dgDeal, unitPrice, it.qty, lineSale));
      const dgDealLabel = describeDeal(dgDeal, dealCycles(dgDeal, it.qty), 'dg');
      const dgDealApplied = dgDeal.type !== 'none' ? Math.min(dgDealRaw, base) : 0;
      const dgDealCapped = dgDeal.type !== 'none' && dgDealRaw > base;
      base = Math.max(0, base - dgDealApplied);

      const dgFieldApplied = Math.min(it.dg, base);
      const dgFieldCapped = it.dg > base;
      base = Math.max(0, base - it.dg);

      // Manufacturer slot — deferred until after the basket coupon and never
      // counts toward its threshold (same as the plain manufacturer field).
      const mfrDeal = it.deals.mfr;
      const mfrDealLabel = describeDeal(mfrDeal, dealCycles(mfrDeal, it.qty), 'mfr');

      return {
        ...it,
        dgDealApplied: round2(dgDealApplied), dgDealCapped, dgDealLabel,
        dgFieldApplied: round2(dgFieldApplied), dgFieldCapped,
        mfrDealLabel,
        base,
      };
    });

    // DG-coupon spend deals come off alongside the other DG coupons, so they
    // count toward the basket coupon threshold and lower the taxed price.
    applySpendDeals(spendDeals, 'dg', items, 'base');
    items.forEach((it) => { it.storeSubtotal = it.base; });

    const hasAnyInput = items.some((it) => it.retail > 0 || it.lineSale > 0);
    const thresholdSubtotal = items.reduce((s, it) => s + it.storeSubtotal, 0);
    const qualifies = basket.enabled && basket.threshold > 0 && thresholdSubtotal >= basket.threshold;
    const basketDiscountTotal = qualifies ? Math.min(basket.amount, thresholdSubtotal) : 0;

    // Proportionally distribute the basket discount across qualifying (non-zero) lines.
    let allocated = 0;
    const withAlloc = items.map((it) => {
      if (!qualifies || thresholdSubtotal <= 0 || it.storeSubtotal <= 0) {
        return { ...it, basketAlloc: 0 };
      }
      const share = it.storeSubtotal / thresholdSubtotal;
      const alloc = round2(basketDiscountTotal * share);
      allocated = round2(allocated + alloc);
      return { ...it, basketAlloc: alloc };
    });
    const remainder = round2(basketDiscountTotal - allocated);
    if (remainder !== 0 && withAlloc.length) {
      const largest = withAlloc.reduce((a, b) => (b.storeSubtotal > a.storeSubtotal ? b : a), withAlloc[0]);
      largest.basketAlloc = round2(largest.basketAlloc + remainder);
    }

    const finalItems = withAlloc.map((it) => {
      const afterBasket = Math.max(0, it.storeSubtotal - it.basketAlloc);
      // Tax is calculated on the price before manufacturer coupons come off.
      // A manufacturer coupon is reimbursed to the store by the manufacturer,
      // not a store price cut — most states still tax the pre-coupon price
      // even though you only pay the discounted amount out of pocket.
      const taxBasisLine = afterBasket;

      // The register values a manufacturer deal (e.g. Buy 1 Get 1 Free) at
      // each unit's price after every store discount, not its shelf price.
      const mfrDeal = it.deals.mfr;
      const mfrDealPending = mfrDeal.type !== 'none' && it.qty > 0
        ? round2(computeDealDiscount(mfrDeal, round2(afterBasket / it.qty), it.qty, Infinity))
        : 0;

      let remaining = afterBasket;
      const mfrDealApplied = Math.min(mfrDealPending, remaining);
      const mfrDealCapped = mfrDealPending > remaining;
      remaining = Math.max(0, remaining - mfrDealApplied);

      const mfrFieldApplied = Math.min(it.mfr, remaining);
      const mfrFieldCapped = it.mfr > remaining;
      remaining = Math.max(0, remaining - mfrFieldApplied);

      return {
        ...it, afterBasket, taxBasisLine,
        mfrDealApplied: round2(mfrDealApplied), mfrDealCapped,
        mfrFieldApplied: round2(mfrFieldApplied), mfrFieldCapped,
        remaining,
      };
    });

    // Manufacturer spend deals come off last, after tax is figured — no overage.
    applySpendDeals(spendDeals, 'mfr', finalItems, 'remaining');
    finalItems.forEach((it) => { it.finalLine = round2(Math.max(0, it.remaining)); });

    const taxableBasis = finalItems.filter((i) => i.taxable).reduce((s, i) => s + i.taxBasisLine, 0);
    const taxableSubtotal = finalItems.filter((i) => i.taxable).reduce((s, i) => s + i.finalLine, 0);
    const nonTaxableSubtotal = finalItems.filter((i) => !i.taxable).reduce((s, i) => s + i.finalLine, 0);
    const rate = trial ? trial.rate : Math.max(0, num(taxRateInput.value));
    const tax = round2(taxableBasis * (rate / 100));

    // Each taxable line's share of the tax, with rounding pennies landing on
    // the largest line so the shares add up to the receipt's tax exactly.
    // Used when a receipt is saved to the Bought tab as real per-item cost.
    finalItems.forEach((it) => { it.taxShare = it.taxable ? round2(it.taxBasisLine * (rate / 100)) : 0; });
    const taxRemainder = round2(tax - finalItems.reduce((s, it) => s + it.taxShare, 0));
    const taxedLines = finalItems.filter((it) => it.taxable && it.taxBasisLine > 0);
    if (taxRemainder !== 0 && taxedLines.length) {
      const largest = taxedLines.reduce((a, b) => (b.taxBasisLine > a.taxBasisLine ? b : a), taxedLines[0]);
      largest.taxShare = round2(largest.taxShare + taxRemainder);
    }
    const preTaxSubtotal = round2(taxableSubtotal + nonTaxableSubtotal);
    const total = round2(preTaxSubtotal + tax);
    const totalRetail = finalItems.reduce((s, i) => s + i.lineRetail, 0);
    const totalSaved = round2(totalRetail - preTaxSubtotal);

    return { basket, spendDeals, items: finalItems, hasAnyInput, thresholdSubtotal, qualifies, rate, tax, taxableBasis, preTaxSubtotal, total, totalRetail, totalSaved };
  }

  // ---------- Rendering ----------
  function renderThresholdStatus(result) {
    const { basket, thresholdSubtotal, qualifies } = result;
    if (!basket.enabled) { thresholdStatus.hidden = true; return; }
    thresholdStatus.hidden = false;
    if (qualifies) {
      thresholdStatus.textContent = `Qualified — ${basket.label} is applied below.`;
      thresholdStatus.className = 'threshold-status met';
    } else {
      const needed = Math.max(0, basket.threshold - thresholdSubtotal);
      thresholdStatus.textContent = needed > 0
        ? `Add ${money(needed)} more before coupons to unlock ${basket.label}.`
        : `Set a threshold above $0 to use ${basket.label || 'this coupon'}.`;
      thresholdStatus.className = 'threshold-status unmet';
    }
  }

  function renderSpendStatus(result) {
    result.spendDeals.forEach((d) => {
      const el = $('.spend-status', d.el);
      el.hidden = false;
      if (d.mode === 'free') { renderFreeStatus(d, el); return; }
      if (d.mode === 'bundle') { renderBundleStatus(d, el); return; }
      const qty = d.mode === 'qty';
      const plural = (n) => `${n} item${n === 1 ? '' : 's'}`;
      const more = (n) => `${n} more item${n === 1 ? '' : 's'}`;
      if (d.amount <= 0 || (qty ? d.count <= 0 : d.threshold <= 0)) {
        el.textContent = qty ? 'Enter how much you save and how many items you need to buy.' : 'Enter how much you save and how much you need to spend.';
        el.className = 'threshold-status spend-status unmet';
      } else if (!d.memberCount) {
        el.textContent = 'Tick at least one item that counts toward this deal.';
        el.className = 'threshold-status spend-status unmet';
      } else if (d.qualifies) {
        const split = d.memberCount > 1 ? ` split ${d.split === 'even' ? 'evenly' : 'by price'} across ${d.memberCount} items` : '';
        const times = d.times > 1 ? ` (${d.times} × ${money(d.amount)})` : '';
        const next = !d.repeat ? ''
          : qty ? ` Add ${more(d.count * (d.times + 1) - d.units)} for another ${money(d.amount)} off.`
          : ` Spend ${money(round2(d.threshold * (d.times + 1) - d.spend))} more for another ${money(d.amount)} off.`;
        el.textContent = `Qualified — ${qty ? `${plural(d.units)} bought` : `${money(d.spend)} spent`}, ${money(d.earned)} off${times}${split}.` + (d.capped ? ' (Capped at what the items cost.)' : '') + next;
        el.className = 'threshold-status spend-status met';
      } else {
        el.textContent = qty
          ? `${d.units} of ${d.count} items — add ${more(d.count - d.units).replace("more", "more qualifying")} to unlock it.`
          : `${money(d.spend)} of ${money(d.threshold)} — spend ${money(d.threshold - d.spend)} more on these items to unlock it.`;
        el.className = 'threshold-status spend-status unmet';
      }
    });
  }

  function renderBundleStatus(d, el) {
    const moreItems = (n) => `${n} more item${n === 1 ? '' : 's'}`;
    let text;
    let met = false;
    if (d.count <= 0 || d.amount <= 0) {
      text = 'Enter how many items and the deal price.';
    } else if (!d.memberCount) {
      text = 'Tick the items in this deal.';
    } else if (d.qualifies && d.earned <= 0) {
      text = `These ${d.count} items already cost ${money(d.amount)} or less, so the deal saves nothing.`;
    } else if (d.qualifies) {
      met = true;
      const left = d.units - d.times * d.count;
      const next = !d.repeat ? ''
        : ` Add ${moreItems(d.count * (d.times + 1) - d.units)} for another set at ${money(d.amount)}.`;
      text = `Qualified — ${d.times > 1 ? `${d.times} sets of ${d.count}` : `${d.count} items`} for ${money(round2(d.amount * d.times))}, ${money(d.earned)} off.`
        + (left > 0 ? ` ${left} extra item${left === 1 ? '' : 's'} at regular price.` : '')
        + (d.overpriced ? ' (A set already cost less than the deal price.)' : '')
        + (d.capped ? ' (Capped at what the items cost.)' : '') + next;
    } else {
      text = `${d.units} of ${d.count} items — add ${moreItems(d.count - d.units)} to get them for ${money(d.amount)}.`;
    }
    el.textContent = text;
    el.className = `threshold-status spend-status ${met ? 'met' : 'unmet'}`;
  }

  function renderFreeStatus(d, el) {
    const other = d.reward === 'other';
    const items = (n) => `${n} item${n === 1 ? '' : 's'}`;
    const moreItems = (n) => `${n} more item${n === 1 ? '' : 's'}`;
    const setSize = other ? d.count : d.count + d.getCount;
    let text;
    let met = false;
    if (d.count <= 0 || d.getCount <= 0) {
      text = 'Enter how many you buy and how many you get free.';
    } else if (!d.memberCount) {
      text = other ? 'Tick the items you buy for this deal.' : 'Tick the items in this deal.';
    } else if (other && !d.rewardCount) {
      text = 'Tick the free item below.';
    } else if (d.qualifies) {
      met = true;
      const next = !d.repeat ? ''
        : other && d.units >= d.count * (d.times + 1) ? ` Add ${d.getCount} more of the free item to get ${d.getCount === 1 ? 'it' : 'them'} free too.`
        : ` Add ${moreItems(setSize * (d.times + 1) - d.units)} to get ${d.getCount} more free.`;
      text = `Qualified — ${items(d.freeUnits)} free, ${money(d.earned)} off${d.times > 1 ? ` (×${d.times})` : ''}.` + (d.capped ? ' (Capped at what the items cost.)' : '') + next;
    } else if (other && d.units >= d.count) {
      text = `${items(d.units)} bought — add the free item to your list to get it free.`;
    } else if (other) {
      text = `${d.units} of ${d.count} items — add ${moreItems(d.count - d.units)} to get the free item.`;
    } else {
      text = `${d.units} of ${setSize} items — add ${moreItems(setSize - d.units)} to get ${d.getCount} free. The free one${d.getCount === 1 ? '' : 's'} must be on your list too.`;
    }
    el.textContent = text;
    el.className = `threshold-status spend-status ${met ? 'met' : 'unmet'}`;
  }

  function renderReceipt(result) {
    const { items, hasAnyInput, basket, qualifies, rate, tax, taxableBasis, preTaxSubtotal, total, totalRetail, totalSaved } = result;

    if (!hasAnyInput) {
      receipt.innerHTML = `
        <div class="rt-store">
          <div class="rt-store-name">Estimated Receipt</div>
          <div class="rt-store-accent"></div>
          <div class="rt-store-sub">Not a real transaction</div>
        </div>
        <hr class="rt-rule">
        <p class="rt-empty">Add an item on the left and your running total prints out here.</p>
      `;
      stickyTotal.dataset.visible = 'false';
      saveToBoughtBtn.hidden = true;
      return;
    }

    const lines = items.filter((i) => i.retail > 0 || i.lineSale > 0).map((it) => {
      const label = (it.name || 'Item') + (it.qty > 1 ? ` ×${it.qty}` : '');
      let html = `
        <div class="rt-item">
          <div class="rt-line name"><span>${escapeHtml(label)}</span><span class="fill"></span><span class="amt">${money(it.lineSale)}</span></div>
      `;
      if (it.lineRetail !== it.lineSale) {
        html += deductionLine('Sale price', it.lineRetail - it.lineSale);
      }
      if (it.saleDealApplied > 0) html += deductionLine(it.saleDealLabel, it.saleDealApplied);
      if (it.saleDealCapped) html += cappedLine('Multi-buy deal capped — can\'t exceed the item price.');
      html += spendLinesHTML(it, 'sale');
      if (it.dgDealApplied > 0) html += deductionLine(it.dgDealLabel, it.dgDealApplied);
      if (it.dgDealCapped) html += cappedLine('Multi-buy deal capped — can\'t exceed the item price.');
      if (it.dgFieldApplied > 0) html += deductionLine('DG coupon', it.dgFieldApplied);
      if (it.dgFieldCapped) html += cappedLine('DG coupon capped — can\'t exceed the item price.');
      html += spendLinesHTML(it, 'dg');
      if (it.basketAlloc > 0) html += deductionLine(basket.label + ' (share)', it.basketAlloc);
      if (it.mfrDealApplied > 0) html += deductionLine(it.mfrDealLabel, it.mfrDealApplied);
      if (it.mfrDealCapped) html += cappedLine('Multi-buy deal capped — no overage allowed.');
      if (it.mfrFieldApplied > 0) html += deductionLine('Manufacturer coupon', it.mfrFieldApplied);
      if (it.mfrFieldCapped) html += cappedLine('Manufacturer coupon capped — no overage allowed.');
      html += spendLinesHTML(it, 'mfr');
      html += percentOffLine(it);
      html += `</div>`;
      return html;
    }).join('');

    const itemCount = items.filter((i) => i.retail > 0 || i.lineSale > 0).reduce((s, i) => s + i.qty, 0);
    const mfrCouponsUsed = items.some((i) => i.mfrDealApplied > 0 || i.mfrFieldApplied > 0 || i.spendLines.some((l) => l.kind === 'mfr'));

    receipt.innerHTML = `
      <div class="rt-store">
        <div class="rt-store-name">Estimated Receipt</div>
        <div class="rt-store-accent"></div>
        <div class="rt-store-sub">Not a real transaction</div>
      </div>
      <hr class="rt-rule">
      ${lines || '<p class="rt-empty">Fill in a retail or sale price to start.</p>'}
      <hr class="rt-rule">
      <div class="rt-summary">
        <div class="rt-line"><span>Items</span><span class="fill"></span><span class="amt">${itemCount}</span></div>
        <div class="rt-line retail"><span>Retail price</span><span class="fill"></span><span class="amt">${money(totalRetail)}</span></div>
        <div class="rt-line"><span>Subtotal after discounts</span><span class="fill"></span><span class="amt">${money(preTaxSubtotal)}</span></div>
        <div class="rt-line"><span>Tax (${rate.toFixed(2)}%)</span><span class="fill"></span><span class="amt">${money(tax)}</span></div>
        ${mfrCouponsUsed ? `<p class="tax-note">Tax is based on ${money(taxableBasis)} — the price before manufacturer coupons. Most states still tax the pre-coupon price even though you pay less.</p>` : ''}
        <hr class="rt-rule strong">
        <div class="rt-line total"><span>Total</span><span class="fill"></span><span class="amt">${money(total)}</span></div>
        ${itemCount > 0 ? `<div class="rt-line per-item"><span>Per item</span><span class="fill"></span><span class="amt">${money(round2(total / itemCount))}</span></div>` : ''}
        ${totalSaved > 0 ? `<div class="rt-line saved"><span>You saved ${money(totalSaved)} off retail${totalRetail > 0 ? ` (${Math.round((totalSaved / totalRetail) * 100)}%)` : ''}</span></div>` : ''}
      </div>
      <div class="rt-barcode-block">
        ${BARCODE_SVG}
        <div class="rt-barcode-caption">ESTIMATE ONLY · NOT A RECEIPT</div>
      </div>
    `;

    stickyTotalAmount.textContent = money(total);
    stickyTotal.dataset.visible = 'true';
    saveToBoughtBtn.hidden = !lines;
  }

  // How much of the item's retail price all its deals knock off, before tax.
  // 50% or better is flagged green as a good deal, anything less red.
  function percentOffLine(it) {
    const reference = it.lineRetail || it.lineSale;
    if (reference <= 0) return '';
    const pct = Math.max(0, Math.round(((reference - it.finalLine) / reference) * 100));
    const subject = it.qty > 1 ? 'Items are' : 'Item is';
    return `<div class="rt-line pct-off ${pct >= 50 ? 'good' : 'bad'}"><span>${subject} ${pct}% off</span></div>`;
  }
  function spendLinesHTML(it, kind) {
    return it.spendLines.filter((l) => l.kind === kind).map((l) => deductionLine(l.label, l.amount)).join('');
  }
  function deductionLine(label, amount) {
    return `<div class="rt-line deduction"><span>${escapeHtml(label)}</span><span class="fill"></span><span class="amt">-${money(amount).replace('-', '')}</span></div>`;
  }
  function cappedLine(text) {
    return `<div class="rt-line capped"><span>${escapeHtml(text)}</span></div>`;
  }
  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ---------- Persistence ----------
  function serializeState() {
    return {
      state: stateSelect.value,
      taxRate: taxRateInput.value,
      basket: $('input[name="basket"]:checked').value,
      customAmount: customAmount.value,
      customThreshold: customThreshold.value,
      spendDeals: readSpendDeals().map((d) => ({
        uid: d.el.dataset.uid,
        name: d.name, amount: $('.s-amount', d.el).value, threshold: $('.s-threshold', d.el).value,
        mode: d.mode, count: $('.s-count', d.el).value,
        getCount: $('.s-get', d.el).value, reward: d.reward,
        kind: d.kind, split: d.split, repeat: d.repeat,
        // Only hand-ticked items — linked ones are restored from the item's own deal.
        items: $$('.s-items input:checked:not(:disabled)', d.el).map((c) => c.value),
        rewardItems: d.rewardUids,
      })),
      items: readItems().map((it) => ({
        uid: it.uid, name: it.name, qty: it.qty, retail: $('.f-retail', it.el).value, sale: $('.f-sale', it.el).value,
        dg: $('.f-dg', it.el).value, mfr: $('.f-mfr', it.el).value,
        taxable: it.taxable, mustHave: it.mustHave, hidden: it.hidden, deals: it.deals,
      })),
    };
  }

  // `notify` is false only when a build is loaded from the Google Sheet, so
  // that load isn't pushed straight back. (Event listeners pass an Event.)
  function persistAndRender(notify = true) {
    syncGroupDealUI();
    syncSpendChips();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeState())); } catch (e) { /* storage unavailable */ }
    if (notify !== false) document.dispatchEvent(new CustomEvent('calc:change'));
    // Suggested trips go stale as soon as an item, deal or coupon changes.
    if (trips.length && !applyingTrip) {
      clearTrips();
      showTripStatus('Something changed, so tap Find again for fresh trips.', 'unmet');
    }
    const result = calculate();
    renderScenarioFlag();
    renderThresholdStatus(result);
    renderSpendStatus(result);
    renderGroupNotes();
    renderReceipt(result);
  }

  // ---------- Saved-build cleaning ----------
  // A saved build can come back from a Google Sheet, so every value is checked
  // before it reaches the row templates, some of which insert values as-is.
  const UID_RE = /^[A-Za-z0-9_-]{1,40}$/;
  const MAX_SAVED_TEXT = 200;
  const MAX_SAVED_ROWS = 500;
  const hasKey = (obj, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(obj, k);
  const cleanUid = (v) => (typeof v === 'string' && UID_RE.test(v) ? v : undefined);
  const cleanName = (v) => (typeof v === 'string' ? v.slice(0, MAX_SAVED_TEXT) : '');
  // Number boxes are saved as the text typed in them; anything else is blanked.
  const cleanNumText = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
    return typeof v === 'string' && /^-?\d{0,9}(\.\d{0,6})?$/.test(v.trim()) ? v.trim() : '';
  };
  const cleanCount = (v, fallback) => { const n = Math.round(num(v)); return n >= 1 && n < 1e6 ? n : fallback; };

  function cleanDeal(d) {
    if (!d || typeof d !== 'object' || !hasKey(DEAL_LABELS, d.type)) return emptyDeal();
    const deal = { type: d.type, x: cleanCount(d.x, 1), y: cleanCount(d.y, 1), amt: Math.max(0, num(d.amt)) };
    if (d.type === 'group') deal.groupId = cleanUid(d.groupId) || '';
    return deal;
  }

  function cleanSaved(s) {
    if (!s || typeof s !== 'object') return null;
    const rows = (v) => (Array.isArray(v) ? v.slice(0, MAX_SAVED_ROWS) : []).filter((r) => r && typeof r === 'object');
    const seen = new Set();
    const uniqueUid = (v) => { const uid = cleanUid(v); return uid && !seen.has(uid) && seen.add(uid) ? uid : undefined; };
    return {
      state: STATES.some(([code]) => code === s.state) ? s.state : 'KY',
      taxRate: s.taxRate === undefined ? undefined : cleanNumText(s.taxRate),
      basket: s.basket === 'custom' || hasKey(BASKET_PRESETS, s.basket) ? s.basket : 'none',
      customAmount: cleanNumText(s.customAmount),
      customThreshold: cleanNumText(s.customThreshold),
      items: rows(s.items).map((it) => {
        const deals = migrateDeals(it) || {};
        return {
          uid: uniqueUid(it.uid), name: cleanName(it.name), qty: cleanCount(it.qty, 1),
          retail: cleanNumText(it.retail), sale: cleanNumText(it.sale), dg: cleanNumText(it.dg), mfr: cleanNumText(it.mfr),
          taxable: it.taxable !== false, mustHave: it.mustHave === true, hidden: it.hidden === true,
          deals: { sale: cleanDeal(deals.sale), dg: cleanDeal(deals.dg), mfr: cleanDeal(deals.mfr) },
        };
      }),
      spendDeals: rows(s.spendDeals).map((d) => ({
        uid: uniqueUid(d.uid), name: cleanName(d.name),
        amount: cleanNumText(d.amount), threshold: cleanNumText(d.threshold),
        mode: SPEND_MODES.includes(d.mode) ? d.mode : 'spend', count: cleanNumText(d.count),
        getCount: cleanNumText(d.getCount), reward: d.reward === 'other' ? 'other' : 'same',
        kind: hasKey(SPEND_KINDS, d.kind) ? d.kind : 'dg',
        split: d.split === 'even' ? 'even' : 'price',
        repeat: typeof d.repeat === 'boolean' ? d.repeat : undefined,
        items: (Array.isArray(d.items) ? d.items.slice(0, MAX_SAVED_ROWS) : []).map(cleanUid).filter(Boolean),
        rewardItems: (Array.isArray(d.rewardItems) ? d.rewardItems.slice(0, MAX_SAVED_ROWS) : []).map(cleanUid).filter(Boolean),
      })),
    };
  }

  // Replaces whatever is on screen with a cleaned build (or a blank one).
  function applySaved(saved) {
    itemsList.innerHTML = '';
    spendList.innerHTML = '';
    stateSelect.value = saved ? saved.state : 'KY';
    const opt = stateSelect.selectedOptions[0];
    rateStateName.textContent = opt ? opt.dataset.name : 'Kentucky';
    taxRateInput.value = saved && saved.taxRate !== undefined ? saved.taxRate : (opt ? opt.dataset.rate : 6);

    const basket = saved ? saved.basket : 'none';
    $(`input[name="basket"][value="${basket}"]`).checked = true;
    customFields.hidden = basket !== 'custom';
    customAmount.value = saved ? saved.customAmount : '';
    customThreshold.value = saved ? saved.customThreshold : '';

    if (saved && saved.items.length) {
      saved.items.forEach((it) => addItemRow(it));
    } else {
      addItemRow();
      addItemRow();
    }
    if (saved) saved.spendDeals.forEach((d) => addSpendRow(d));
  }

  function restoreState() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) { saved = null; }
    applySaved(cleanSaved(saved));
  }

  // ---------- Saved scenarios ----------
  // Named copies of the calculator, so a few different shopping plans can be
  // kept and switched between. The calculator itself is still the working
  // copy; a scenario only changes when you save over it.
  const SCENARIOS_KEY = 'therealtotal:scenarios:v1';
  const ACTIVE_SCENARIO_KEY = 'therealtotal:scenario-active';
  const MAX_SCENARIOS = 100;
  const scenarioNameInput = $('#scenario-name');
  const scenarioSaveBtn = $('#scenario-save');
  const scenarioSaveNewBtn = $('#scenario-save-new');
  const scenarioStatus = $('#scenario-status');
  const scenarioList = $('#scenario-list');

  function cleanScenarios(raw) {
    const seen = new Set();
    return (Array.isArray(raw) ? raw.slice(0, MAX_SCENARIOS) : [])
      .filter((sc) => sc && typeof sc === 'object' && cleanUid(sc.id) && !seen.has(sc.id) && seen.add(sc.id))
      .map((sc) => ({
        id: sc.id,
        name: cleanName(sc.name).slice(0, 60) || 'Untitled',
        savedAt: Number.isFinite(sc.savedAt) ? sc.savedAt : Date.now(),
        units: Math.max(0, Math.round(num(sc.units))),
        total: round2(num(sc.total)),
        saved: round2(num(sc.saved)),
        build: cleanSaved(sc.build) || cleanSaved({}),
      }));
  }

  let scenarios = [];
  let activeScenarioId = null;
  try { scenarios = cleanScenarios(JSON.parse(localStorage.getItem(SCENARIOS_KEY))); } catch (e) { scenarios = []; }
  try { activeScenarioId = localStorage.getItem(ACTIVE_SCENARIO_KEY); } catch (e) { activeScenarioId = null; }
  if (!scenarios.some((sc) => sc.id === activeScenarioId)) activeScenarioId = null;

  const activeScenario = () => scenarios.find((sc) => sc.id === activeScenarioId) || null;
  // Builds go through cleanSaved on the way in, so compare cleaned copies.
  const sameBuild = (a, b) => JSON.stringify(cleanSaved(a)) === JSON.stringify(cleanSaved(b));

  function isBlankBuild() {
    const s = serializeState();
    return s.basket === 'none' && !s.spendDeals.length && s.items.every((it) =>
      !it.name && !it.retail && !it.sale && !it.dg && !it.mfr && Object.values(it.deals).every((d) => d.type === 'none'));
  }

  // True when what's on screen would be lost by switching away.
  function hasUnsavedChanges() {
    const active = activeScenario();
    return active ? !sameBuild(serializeState(), active.build) : !isBlankBuild();
  }

  function setActiveScenario(id) {
    activeScenarioId = id;
    try {
      if (id) localStorage.setItem(ACTIVE_SCENARIO_KEY, id);
      else localStorage.removeItem(ACTIVE_SCENARIO_KEY);
    } catch (e) { /* storage unavailable */ }
    const active = activeScenario();
    scenarioNameInput.value = active ? active.name : '';
    renderScenarioFlag();
  }

  function scenariosChanged(notify = true) {
    try { localStorage.setItem(SCENARIOS_KEY, JSON.stringify(scenarios)); } catch (e) { /* storage unavailable */ }
    renderScenarios();
    if (notify) document.dispatchEvent(new CustomEvent('calc:change'));
  }

  function showScenarioStatus(text, tone = 'met') {
    scenarioStatus.hidden = !text;
    scenarioStatus.textContent = text || '';
    scenarioStatus.className = `threshold-status ${tone}`;
  }

  // Rebuilt only when the list itself changes — rebuilding while typing
  // would swap out a button between a tap's press and release.
  function renderScenarios() {
    scenarioList.innerHTML = '';
    [...scenarios].sort((a, b) => b.savedAt - a.savedAt).forEach((sc) => {
      const li = document.createElement('li');
      li.className = 'scenario-row';
      li.dataset.id = sc.id;
      li.innerHTML = `
        <button type="button" class="scenario-open">
          <span class="scenario-title"><span class="scenario-name"></span><span class="scenario-flag"></span></span>
          <span class="scenario-meta"></span>
        </button>
        <button type="button" class="remove-item" aria-label="Delete scenario">&times;</button>
      `;
      // Names are set as text, never markup — they can come from the sheet.
      $('.scenario-name', li).textContent = sc.name;
      const when = new Date(sc.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      $('.scenario-meta', li).textContent = `${sc.units} item${sc.units === 1 ? '' : 's'} · ${money(sc.total)} total`
        + (sc.saved > 0 ? ` · saves ${money(sc.saved)}` : '') + ` · ${when}`;
      scenarioList.appendChild(li);
    });
    renderScenarioFlag();
  }

  // Marks the open scenario and whether it has unsaved edits.
  function renderScenarioFlag() {
    const active = activeScenario();
    const edited = active && hasUnsavedChanges();
    scenarioSaveBtn.textContent = active ? 'Save changes' : 'Save scenario';
    scenarioSaveNewBtn.hidden = !active;
    $$('.scenario-row', scenarioList).forEach((li) => {
      const on = li.dataset.id === activeScenarioId;
      li.classList.toggle('is-active', on);
      $('.scenario-flag', li).textContent = on ? (edited ? 'Open · unsaved changes' : 'Open') : '';
    });
  }

  scenarioList.addEventListener('click', (e) => {
    const li = e.target.closest('.scenario-row');
    if (!li) return;
    if (e.target.closest('.remove-item')) deleteScenario(li.dataset.id);
    else if (e.target.closest('.scenario-open')) openScenario(li.dataset.id);
  });

  function snapshot(id, name) {
    const result = calculate();
    return {
      id, name, savedAt: Date.now(),
      units: result.items.filter((it) => it.retail > 0 || it.lineSale > 0).reduce((n, it) => n + it.qty, 0),
      total: round2(result.total),
      saved: round2(result.totalSaved),
      build: cleanSaved(serializeState()),
    };
  }

  // Saves over the open scenario, or as a new one. Returns false if it
  // couldn't (the list is full).
  function saveScenario(asNew) {
    const active = asNew ? null : activeScenario();
    let name = scenarioNameInput.value.trim().slice(0, 60);
    if (!name) name = active ? active.name : `Scenario ${scenarios.length + 1}`;
    let id;
    if (active) {
      id = active.id;
      scenarios = scenarios.map((sc) => (sc.id === id ? snapshot(id, name) : sc));
    } else {
      if (scenarios.length >= MAX_SCENARIOS) {
        showScenarioStatus(`You can keep up to ${MAX_SCENARIOS} scenarios — delete one first.`, 'unmet');
        return false;
      }
      id = newUid();
      scenarios.push(snapshot(id, name));
    }
    setActiveScenario(id);
    scenariosChanged();
    showScenarioStatus(`Saved “${name}”.`);
    return true;
  }

  // Before replacing what's on screen, offer to save it.
  async function okToLeave(goingTo) {
    if (!hasUnsavedChanges()) return true;
    const active = activeScenario();
    const choice = await window.appChoose({
      title: active ? `Save changes to “${active.name}”?` : 'Save what’s on the calculator?',
      message: `${active ? 'Your changes aren’t saved yet.' : 'It isn’t saved as a scenario yet.'} ${goingTo}`,
      confirmText: 'Save it first',
      altText: 'Don’t save',
      cancelText: 'Cancel',
    });
    if (choice === 'cancel') return false;
    return choice === 'alt' || saveScenario(false);
  }

  async function openScenario(id) {
    const target = scenarios.find((sc) => sc.id === id);
    if (!target) return;
    if (id === activeScenarioId) {
      if (!hasUnsavedChanges()) return;
      // Re-opening the open scenario just throws away its unsaved edits.
      if (!await window.appConfirm({
        title: `Undo changes to “${target.name}”?`,
        message: 'This goes back to how it was last saved.',
        confirmText: 'Undo changes', cancelText: 'Keep editing', danger: true,
      })) return;
    } else if (!await okToLeave(`Opening “${target.name}” will replace it.`)) {
      return;
    }
    applySaved(target.build);
    setActiveScenario(id);
    showScenarioStatus('');
    persistAndRender();
  }

  async function deleteScenario(id) {
    const target = scenarios.find((sc) => sc.id === id);
    if (!target || !await window.appConfirm({
      title: `Delete “${target.name}”?`,
      message: id === activeScenarioId ? 'What’s on the calculator stays; it just won’t be saved as a scenario.' : 'This can’t be undone.',
      confirmText: 'Delete', cancelText: 'Keep', danger: true,
    })) return;
    scenarios = scenarios.filter((sc) => sc.id !== id);
    if (id === activeScenarioId) setActiveScenario(null);
    showScenarioStatus('');
    scenariosChanged();
  }

  scenarioSaveBtn.addEventListener('click', () => saveScenario(false));
  scenarioSaveNewBtn.addEventListener('click', () => saveScenario(true));
  scenarioNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); saveScenario(false); }
  });

  $('#scenario-new').addEventListener('click', async () => {
    if (!await okToLeave('Starting a new scenario clears the calculator.')) return;
    // A new scenario keeps your tax setting but starts with an empty cart.
    const keep = cleanSaved(serializeState());
    applySaved({ ...keep, basket: 'none', customAmount: '', customThreshold: '', items: [], spendDeals: [] });
    setActiveScenario(null);
    showScenarioStatus('');
    persistAndRender();
    scenarioNameInput.focus();
  });

  // ---------- Cheapest trip finder ----------
  // Prices mixes of the items (none up to each item's Qty, at least one of a
  // must-have) and keeps the cheapest trip for each number of items. A trip
  // is shown only if no cheaper trip gets as many items or more, so each
  // suggestion is "the cheapest way to get this many items".
  const findTripsBtn = $('#find-trips');
  const tripStatus = $('#trip-status');
  const tripList = $('#trip-list');
  const MAX_TRIPS = 4;
  const TRY_EVERY_LIMIT = 60000;
  const SEARCH_BUDGET = 40000;
  let trips = [];
  let applyingTrip = false;

  const pause = () => new Promise((resolve) => setTimeout(resolve, 0));
  const itemCount = (n) => `${n} item${n === 1 ? '' : 's'}`;

  function showTripStatus(text, tone = 'met') {
    tripStatus.hidden = !text;
    tripStatus.textContent = text || '';
    tripStatus.className = `threshold-status ${tone}`;
  }

  function clearTrips() {
    trips = [];
    tripList.innerHTML = '';
  }

  async function findTrips() {
    const named = readItems().map((it, i) => ({ ...it, name: it.name || `Item ${i + 1}` }));
    const all = named.filter((it) => it.retail > 0 || (it.sale !== null && it.sale > 0));
    clearTrips();
    if (!all.length) { showTripStatus('Add items with prices first.', 'unmet'); return; }

    const trial = { basket: getBasketConfig(), spendDeals: readSpendDeals(), rate: Math.max(0, num(taxRateInput.value)) };
    const lo = all.map((it) => (it.mustHave ? 1 : 0));
    const hi = all.map((it) => it.qty);
    // With a basket coupon picked, every trip has to reach it.
    const needsBasket = trial.basket.enabled && trial.basket.threshold > 0;
    const best = new Map(); // item count -> cheapest trip found
    const cache = new Map(); // quantities -> cost

    // A trip's cost for ranking. One that misses the basket coupon is never
    // kept, and costs far more, less the closer it gets to the minimum, so
    // the search for long lists still climbs toward trips that reach it.
    const priceOf = (qtys) => {
      const key = qtys.join(',');
      if (cache.has(key)) return cache.get(key);
      const items = [];
      let units = 0;
      qtys.forEach((q, i) => { if (q > 0) { items.push({ ...all[i], qty: q }); units += q; } });
      let cost = Infinity;
      if (units) {
        const r = calculate({ ...trial, items });
        cost = r.total;
        if (needsBasket && !r.qualifies) {
          cost += 1000 + (trial.basket.threshold - r.thresholdSubtotal);
        } else {
          const prev = best.get(units);
          if (!prev || r.total < prev.total) best.set(units, { total: r.total, saved: r.totalSaved, units, qtys: qtys.slice() });
        }
      }
      cache.set(key, cost);
      return cost;
    };

    findTripsBtn.disabled = true;
    showTripStatus('Searching…');
    await pause();
    const combos = hi.reduce((n, h, i) => n * (h - lo[i] + 1), 1);
    const triedEvery = combos <= TRY_EVERY_LIMIT;
    try {
      if (triedEvery) {
        const q = lo.slice();
        for (let n = 0; n < combos; n += 1) {
          priceOf(q);
          for (let i = 0; i < q.length; i += 1) {
            if (q[i] < hi[i]) { q[i] += 1; break; }
            q[i] = lo[i];
          }
          if (n % 2000 === 1999) {
            showTripStatus(`Searching… ${Math.floor((n / combos) * 100)}%`);
            await pause();
          }
        }
      } else {
        // Too many mixes to try them all. From many starting carts, keep
        // adding, dropping or swapping one unit while it helps, for several
        // trade-offs between a lower total and more items. Then try swaps on
        // the best trip for each item count (a swap keeps the count). Seeded,
        // so the same list always gives the same suggestions.
        let seed = 925;
        const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
        const starts = [lo.slice(), hi.slice()];
        for (let s = 0; s < 12; s += 1) starts.push(lo.map((l, i) => l + Math.floor(rand() * (hi[i] - l + 1))));
        const unitsOf = (q) => q.reduce((t, v) => t + v, 0);
        const outOfBudget = () => cache.size >= SEARCH_BUDGET;
        // Every cart one step away: one unit more or less of an item, or one
        // unit of an item traded for one unit of another.
        const neighbours = (q) => {
          const out = [];
          for (let i = 0; i < q.length; i += 1) {
            if (q[i] < hi[i]) { const n = q.slice(); n[i] += 1; out.push(n); }
            if (q[i] > lo[i]) { const n = q.slice(); n[i] -= 1; out.push(n); }
            for (let j = 0; j < q.length; j += 1) {
              if (i === j || q[i] >= hi[i] || q[j] <= lo[j]) continue;
              const n = q.slice(); n[i] += 1; n[j] -= 1; out.push(n);
            }
          }
          return out;
        };
        const climb = async (start, score, keepCount) => {
          let cur = start;
          let curScore = score(cur);
          let improved = true;
          while (improved && !outOfBudget()) {
            improved = false;
            for (const next of neighbours(cur)) {
              if (keepCount && unitsOf(next) !== unitsOf(cur)) continue;
              const s = score(next);
              if (s < curScore - 0.004) { cur = next; curScore = s; improved = true; break; }
            }
          }
          showTripStatus(`Searching… ${Math.min(99, Math.floor((cache.size / SEARCH_BUDGET) * 100))}%`);
          await pause();
        };
        for (const perItem of [0, 0.1, 0.25, 0.5, 1, 2, 4]) {
          for (const start of starts) {
            if (outOfBudget()) break;
            await climb(start.slice(), (q) => priceOf(q) - perItem * unitsOf(q), false);
          }
        }
        for (const t of Array.from(best.values())) {
          if (outOfBudget()) break;
          await climb(t.qtys.slice(), priceOf, true);
        }
      }
    } finally {
      findTripsBtn.disabled = false;
    }

    const ranked = Array.from(best.values()).sort((a, b) => a.total - b.total || b.units - a.units);
    let most = 0;
    ranked.forEach((t) => {
      if (t.units <= most || trips.length >= MAX_TRIPS) return;
      most = t.units;
      trips.push({
        ...t,
        uids: all.map((it) => it.uid),
        items: all.map((it, i) => ({ uid: it.uid, name: it.name, qty: t.qtys[i] })).filter((it) => it.qty > 0),
      });
    });
    renderTrips();
    if (!trips.length) {
      showTripStatus(needsBasket
        ? `No mix of your items reaches $${trial.basket.threshold.toFixed(2)} for the ${trial.basket.label} coupon (counted after sale prices and store deals). Add items or raise a Qty.`
        : 'No trip found — check that items have prices.', 'unmet');
      return;
    }
    showTripStatus((needsBasket ? `Every trip uses ${trial.basket.label}. ` : '') + (triedEvery ? `Tried all ${combos.toLocaleString()} mixes.` : `Too many mixes to try them all, so these are the best of ${cache.size.toLocaleString()} tried.`)
      + ' Tap a trip to put it on the calculator.');
  }

  function renderTrips() {
    tripList.innerHTML = '';
    trips.forEach((t, n) => {
      const li = document.createElement('li');
      li.className = 'scenario-row';
      li.dataset.n = n;
      li.innerHTML = `
        <button type="button" class="scenario-open">
          <span class="scenario-title"><span class="scenario-name"></span><span class="scenario-flag"></span></span>
          <span class="scenario-meta"></span>
        </button>
      `;
      // Item names are set as text, never markup.
      $('.scenario-name', li).textContent = `${money(t.total)} for ${itemCount(t.units)}`
        + (t.units > 1 ? ` (${money(t.total / t.units)} each)` : '');
      $('.scenario-meta', li).textContent = t.items.map((it) => (it.qty > 1 ? `${it.name} ×${it.qty}` : it.name)).join(', ')
        + (t.saved > 0 ? ` · saves ${money(t.saved)}` : '');
      tripList.appendChild(li);
    });
  }

  findTripsBtn.addEventListener('click', findTrips);

  tripList.addEventListener('click', async (e) => {
    const li = e.target.closest('.scenario-row');
    const trip = li && trips[Number(li.dataset.n)];
    if (!trip) return;
    if (!await okToLeave('Using this trip changes which items are hidden and their quantities.')) return;
    const want = new Map(trip.items.map((it) => [it.uid, it.qty]));
    const inSearch = new Set(trip.uids);
    $$('.item-row', itemsList).forEach((row) => {
      if (!inSearch.has(row.dataset.uid)) return;
      const qty = want.get(row.dataset.uid);
      if (qty) $('.f-qty', row).value = qty;
      setItemHidden(row, !qty);
    });
    applyingTrip = true;
    try { persistAndRender(); } finally { applyingTrip = false; }
    $$('.scenario-row', tripList).forEach((row) => {
      const on = row === li;
      row.classList.toggle('is-active', on);
      $('.scenario-flag', row).textContent = on ? 'On the calculator' : '';
    });
    showTripStatus('That trip is on the calculator, with the other items hidden. Save it as a scenario to keep it.');
  });

  // ---------- Google Sheet sync hooks (used by bought.js) ----------
  // The sheet keeps the calculator's working copy and the saved scenarios.
  window.calcSync = {
    get: () => ({ build: serializeState(), scenarios }),
    // True when there's nothing worth keeping — no scenarios, just empty item rows.
    isBlank: () => !scenarios.length && isBlankBuild(),
    load(raw) {
      if (!raw || typeof raw !== 'object') return;
      scenarios = cleanScenarios(raw.scenarios);
      setActiveScenario(activeScenario() ? activeScenarioId : null);
      const saved = cleanSaved(raw.build);
      if (saved && !sameBuild(serializeState(), saved)) applySaved(saved);
      scenariosChanged(false);
      persistAndRender(false);
    },
  };

  // ---------- Init ----------
  restoreState();
  renderScenarios();
  setActiveScenario(activeScenarioId);
  persistAndRender();
})();
