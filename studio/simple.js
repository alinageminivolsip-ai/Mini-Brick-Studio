/* Visual shell over the existing draft, renderer and cart. */
const simpleCategories = [
  ['heroes', 'Герои', '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>'],
  ['background', 'Фон', '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="15.5" cy="8.5" r="1.5"/><path d="m3 17 5-5 4 4 2-2 7 6"/>'],
  ['text', 'Текст', '<path d="M5 7V5h14v2M12 5v14m-4 0h8"/>'],
  ['details', 'Детали', '<path d="M12 3c0 6 3 9 9 9-6 0-9 3-9 9 0-6-3-9-9-9 6 0 9-3 9-9Z"/>']
];
const simpleSizes = [
  ['small', 'M'], ['square', 'L'], ['big', 'XL']
];
const frameControls = el('frameControls');
const placementButton = document.createElement('button');
placementButton.type = 'button';
placementButton.textContent = 'Расположение';
placementButton.id = 'previewPlacement';
placementButton.onclick = () => goFlow(2);
el('previewZoom').after(placementButton);
const frameSizeName = size => frames.find(item => item.id === 'white-' + size).name;
const selectedFrameColor = () => frame.startsWith('black-') ? 'black' : 'white';

for (const button of frameControls.querySelectorAll('[data-preview-color]')) {
  button.onclick = () => changeFrame(button.dataset.previewColor, frameType());
}
const sizeWheel = el('previewSizes');
const sizeOptions = [];
for (const [size] of simpleSizes) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.previewSize = size;
  button.textContent = frameSizeName(size);
  button.setAttribute('aria-label', frameSizeName(size) + ' см');
  button.onclick = () => changeFrame(selectedFrameColor(), size);
  button.tabIndex = -1;
  sizeOptions.push(button);
  sizeWheel.append(button);
}

function sizeOffset(button) {
  return button.offsetTop - sizeOptions[0].offsetTop;
}

function centerFrameSize() {
  const current = sizeOptions.find(button => button.dataset.previewSize === frameType());
  sizeWheel.scrollTop = sizeOffset(current);
}

function nearestFrameSize() {
  return sizeOptions.filter(button => !button.disabled).reduce((nearest, button) =>
    !nearest || Math.abs(sizeOffset(button) - sizeWheel.scrollTop) < Math.abs(sizeOffset(nearest) - sizeWheel.scrollTop)
      ? button : nearest, null);
}

function settleFrameSize() {
  if (!sizeWheel.clientHeight) return;
  const next = nearestFrameSize();
  if (!next) return;
  changeFrame(selectedFrameColor(), next.dataset.previewSize);
  centerFrameSize();
}

let sizeScrollDelay;
sizeWheel.addEventListener('scroll', () => {
  const centered = nearestFrameSize();
  for (const button of sizeOptions) button.classList.toggle('wheel-current', button === centered);
  if (!('onscrollend' in sizeWheel)) {
    clearTimeout(sizeScrollDelay);
    sizeScrollDelay = setTimeout(settleFrameSize, 160);
  }
});
sizeWheel.addEventListener('scrollend', settleFrameSize);
sizeWheel.addEventListener('keydown', event => {
  const direction = {ArrowDown:1, ArrowUp:-1}[event.key];
  if (!direction) return;
  event.preventDefault();
  const index = sizeOptions.findIndex(button => button.dataset.previewSize === frameType());
  const next = sizeOptions[index + direction];
  if (next && !next.disabled) next.click();
});
new ResizeObserver(centerFrameSize).observe(sizeWheel);

function updateFrameControls() {
  for (const button of frameControls.querySelectorAll('[data-preview-color]')) {
    button.setAttribute('aria-pressed', String(button.dataset.previewColor === selectedFrameColor()));
  }
  for (const button of sizeOptions) {
    const size = button.dataset.previewSize;
    const capacity = GuidedProduct.capacity[size];
    button.setAttribute('aria-pressed', String(size === frameType()));
    button.classList.toggle('wheel-current', size === frameType());
    button.disabled = people.length > capacity;
    button.title = button.disabled ? 'До ' + capacity + ' фигурок' : '';
  }
  sizeWheel.setAttribute('aria-label', 'Размер рамки, ' + frameSizeName(frameType()) + ' см. Используйте стрелки вверх и вниз');
  centerFrameSize();
}

let simpleCategory = 'heroes';
const simpleRender = renderEditor;
const simpleChrome = updateStudioChrome;
const simpleReduced = matchMedia('(prefers-reduced-motion: reduce)');
document.body.classList.add('simple-studio');

function simpleOpen(category, part = 'skin') {
  simpleCategory = category;
  flow = ['heroes', 'details'].includes(category) ? 1 : category === 'frame' ? 2 : 3;
  detailTab = category === 'background' ? 'photo' : 'text';
  step = flow === 1 ? (category === 'details' ? 'accessory' : part) : 'frame';
  sync();
}

const accessoryPlaces = [
  ['outfitBlock', 'Костюмы'], ['bagBlock', 'Сумки'],
  ['rightHandBlock', 'Правая рука'], ['leftHandBlock', 'Левая рука'],
  ['centerBlock', 'В обе руки'], ['boardBlock', 'Под ноги']
];
let accessoryPlace = 'outfitBlock';

function showAccessoryPlace(body) {
  const nav = document.createElement('div');
  nav.className = 'simple-accessory-places';
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Куда добавить аксессуар');
  for (const [id, label] of accessoryPlaces) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(accessoryPlace === id));
    button.onclick = event => {
      accessoryPlace = id;
      renderEditor();
      if (!event.detail) body.querySelector('.simple-accessory-places button[aria-pressed="true"]')?.focus({preventScroll:true});
    };
    nav.append(button);
    const block = body.querySelector('#' + id);
    if (block) block.hidden = id !== accessoryPlace;
  }
  const colorControls = [
    ['.board-color-panel', accessoryPlace === 'boardBlock'],
    ['.icecream-color-panel',
      (accessoryPlace === 'rightHandBlock' && isIcecreamAccessory(p().rightAccessory)) ||
      (accessoryPlace === 'leftHandBlock' && isIcecreamAccessory(p().leftAccessory))]
  ];
  for (const [selector, visible] of colorControls) {
    const panel = body.querySelector(selector);
    if (!panel) continue;
    if (!visible) { panel.remove(); continue; }
    for (const swatch of panel.querySelectorAll('button')) {
      swatch.setAttribute('aria-label', swatch.title);
      swatch.setAttribute('aria-pressed', String(swatch.classList.contains('active')));
    }
  }
  body.querySelector('#accCats')?.replaceWith(nav);
  body.querySelector('.section-title')?.remove();
  body.querySelectorAll('.acc-hand-title').forEach(title => title.remove());
}

function showOptionPrices(body) {
  const paidOptions = [
    ['#outfitGrid .choice.acc.active', PRICING.outfitSurcharge, 'Костюм'],
    ['.acc-hand-block:not(#outfitBlock) .choice.acc.active', PRICING.accessorySurcharge, 'Аксессуары героя, одна доплата за все'],
    ['#printsGrid .choice.print.active', PRICING.printSurcharge, 'Принт'],
    ['.file-label:has(#printInput)', /^(data:|blob:)/.test(p().print || '') ? PRICING.printSurcharge : 0, 'Свой принт'],
    ['.file-label:has(#bgInput)', frameBgData ? PRICING.customBgSurcharge : 0, 'Свой фон']
  ];
  for (const [selector, value, label] of paidOptions) {
    if (!value) continue;
    for (const target of body.querySelectorAll(selector)) {
      const badge = document.createElement('span');
      badge.className = 'option-price';
      badge.textContent = '+' + value + ' ₽';
      badge.title = label;
      badge.setAttribute('aria-label', label + ', доплата ' + value + ' рублей');
      target.classList.add('priced-option');
      target.append(badge);
    }
  }
}

renderEditor = function () {
  if (flow === 0) { flow = 1; step = 'skin'; simpleCategory = 'heroes'; }
  if (flow === 1 && step === 'accessory') {
    activeAccessoryCategory = accessoryPlace === 'bagBlock' ? 'bags' : 'all';
  }
  simpleRender();
  const body = el('editorBody');
  if (flow === 1 && step === 'accessory') showAccessoryPlace(body);
  if (flow === 3 && detailTab === 'text') {
    body.querySelector('.frame-text-move-hint')?.remove();
    const date = document.createElement('input');
    date.type = 'date';
    date.setAttribute('aria-label', 'Памятная дата');
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn ghost';
    add.textContent = '+ Добавить дату';
    add.disabled = true;
    date.oninput = () => { add.disabled = !date.value; };
    add.onclick = () => {
      if (!date.value) return;
      snap();
      const item = makeFrameTextItem(date.value.split('-').reverse().join('.'));
      frameTexts.push(item);
      activeFrameTextId = item.id;
      sync();
    };
    body.append(date, add);
  }
  if (flow === 4) body.querySelector('.review-notice')?.remove();
  if (flow === 2) {
    body.querySelector('#frameBgGrid')?.remove();
    body.querySelectorAll('.section-title').forEach(node => {
      if (['Рамка', 'Фон', 'Фон рамки'].includes(node.textContent.trim())) node.remove();
    });
    body.querySelector('.frame-row')?.remove();
    body.querySelector('.frame-size-grid')?.remove();
  }
  if (flow === 3) {
    body.querySelector('.detail-tabs')?.remove();
    body.querySelector('.guided-intro')?.remove();
    if (detailTab === 'photo') {
      const gallery = document.createElement('div');
      gallery.className = 'frame-bg-grid';
      for (const bg of framePresetBackgrounds) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'frame-bg-choice';
        button.setAttribute('aria-pressed', String(!frameBgData && framePresetBg === bg.id));
        const tile = document.createElement('span');
        tile.className = 'frame-bg-thumb';
        if (bg.src) tile.style.backgroundImage = 'url("' + bg.src + '")';
        button.append(tile, bg.name);
        button.onclick = () => {
          snap();
          framePresetBg = bg.id;
          frameBgData = '';
          sync();
        };
        gallery.append(button);
      }
      body.prepend(gallery);
      const collage = document.createElement('a');
      collage.className = 'btn ghost';
      collage.href = '../miglik/tools/kollazh-iz-foto/';
      collage.textContent = 'Создать коллаж';
      collage.onclick = async event => {
        event.preventDefault();
        await window.miglikStorage.pending;
        if (window.miglikStorage.failed) return notify('Черновик не сохранён. Проверьте свободное место.');
        location.assign(collage.href);
      };
      body.append(collage);
    }
  }
  showOptionPrices(body);
};

updateStudioChrome = function () {
  simpleChrome();
  updateFrameControls();
  placementButton.hidden = flow === 2;
  const category = flow === 1 ? (step === 'accessory' ? 'details' : 'heroes') :
    flow === 2 ? 'frame' : flow === 3 ? (detailTab === 'photo' ? 'background' : 'text') : null;
  el('characterTabs').querySelector('[data-part-tab=accessory]')?.remove();
  if (category === 'details') el('characterTabs').hidden = true;
  const nav = el('flowNav');
  nav.setAttribute('aria-label', 'Настройки рамки');
  nav.innerHTML = simpleCategories.map(([id, label, icon]) =>
    '<button type="button" data-category="' + id + '" aria-label="' + label + '" aria-pressed="' + (category === id) +
    '"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + icon + '</svg><b>' + label + '</b></button>').join('');
  nav.querySelectorAll('button').forEach(button => {
    button.onclick = () => simpleOpen(button.dataset.category);
  });
  el('editorHeading').textContent = flow === 4 ? 'Перед добавлением' :
    category === 'frame' ? 'Композиция' : simpleCategories.find(([id]) => id === category)?.[1] || 'Редактор';
  el('editorDescription').textContent = '';
  el('stepCounter').textContent = '';
  el('studioPrev').hidden = flow !== 4;
  el('studioPrev').textContent = 'К рамке';
  el('studioNext').textContent = editingCartItemId ? 'Сохранить изменения' : 'Оформить заказ';
  el('studioNext').disabled = false;
  miniGrid.querySelectorAll('.mini-figure').forEach(figure =>
    figure.classList.toggle('simple-selected', flow === 1 && Number(figure.dataset.index) === active));

};

el('studioPrev').onclick = () => simpleOpen(simpleCategory);
el('studioNext').onclick = () => {
  if (!capacityOK()) return;
  if (!editingCartItemId && !currentDraftStarted && cart.length) {
    openCompletionDialog(true, cart);
    return;
  }
  const editing = Boolean(editingCartItemId);
  saveGuidedFrame(editing ? 'cart' : 'checkout');
};
el('cartCheckoutBtn').onclick = () => {
  if (!cart.length) return;
  closeCartModal();
  openCompletionDialog(true, cart);
};

const simpleRenderFrame = renderFrame;
renderFrame = function () {
  simpleRenderFrame();
  miniGrid.querySelectorAll('.mini-figure').forEach(figure => {
    const index = Number(figure.dataset.index);
    figure.tabIndex = 0;
    figure.setAttribute('role', 'button');
    figure.setAttribute('aria-label', 'Настроить ' + people[index].name);
    figure.classList.toggle('simple-selected', flow === 1 && index === active);
    const edit = () => { active = index; simpleOpen('heroes'); };
    figure.onclick = edit;
    figure.onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); edit(); }
    };
  });
};
miniGrid.addEventListener('click', event => {
  const text = event.target.closest('.frame-text-overlay');
  if (text && flow !== 3) {
    activeFrameTextId = text.dataset.textId;
    simpleOpen('text');
  } else if (event.target === miniGrid) simpleOpen('background');
});

const quick = document.createElement('dialog');
quick.className = 'simple-quick';
quick.setAttribute('aria-labelledby', 'simple-question');
document.body.append(quick);
let quickStep = 0;
let quickCount;
let quickSize;
function quickRender() {
  const titles = ['Сколько фигурок?', 'Какой размер рамки?', 'Какой фон?'];
  quick.dataset.step = String(quickStep);
  quick.innerHTML = (quickStep < 2
    ? '<img class="quick-art" src="./assets/onboarding/step-' + (quickStep + 1) + '.png" alt="">'
    : '') + '<div class="quick-progress" aria-label="Шаг ' + (quickStep + 1) + ' из 3">' +
    titles.map((_, index) => '<span aria-hidden="true"' + (index === quickStep ? ' class="current"' : '') + '></span>').join('') +
    '</div><h2 id="simple-question" tabindex="-1">' + titles[quickStep] +
    '</h2><div class="simple-options"></div><div class="simple-quick-actions"></div>';
  if (quick.open) quick.querySelector('h2').focus({preventScroll: true});
  quick.scrollTop = 0;
  const options = quick.querySelector('.simple-options');
  const actions = quick.querySelector('.simple-quick-actions');
  function option(parent, label, action, visual) {
    const button = document.createElement('button');
    button.type = 'button';
    if (visual) button.append(visual);
    button.append(document.createTextNode(label));
    button.onclick = action;
    parent.append(button);
    return button;
  }
  if (quickStep === 0) {
    for (let count = 1; count <= GuidedProduct.capacity.big; count++) {
      option(options, String(count), () => {
        quickCount = count;
        quickStep = 1;
        quickRender();
      }).setAttribute('aria-label', 'Количество фигурок: ' + count);
    }
  } else if (quickStep === 1) {
    for (const [id, name] of simpleSizes) {
      const visual = document.createElement('span');
      visual.className = 'simple-size ' + id;
      const button = option(options, name + ' · ' + frameSizeName(id) + ' см', () => {
        quickSize = id;
        quickStep = 2;
        quickRender();
      }, visual);
      button.disabled = quickCount > GuidedProduct.capacity[id];
    }
  } else {
    for (const bg of framePresetBackgrounds) {
      const visual = document.createElement('span');
      visual.className = 'simple-bg';
      if (bg.src) visual.style.backgroundImage = 'url("' + bg.src + '")';
      option(options, bg.name, () => finishQuick(bg.id), visual);
    }
    option(options, 'Своя фотография', () => {
      finishQuick('none', 'background');
      el('bgInput')?.click();
    });
    option(options, 'Создать коллаж', async () => {
      finishQuick('none', 'background');
      await window.miglikStorage.pending;
      if (!window.miglikStorage.failed) location.assign('../miglik/tools/kollazh-iz-foto/');
    });
  }
  if (quickStep > 0) option(actions, 'Назад', () => { quickStep--; quickRender(); });
  option(actions, quickStep === 2 ? 'Оставить светлый фон' : 'Сразу в редактор', () => finishQuick(quickStep === 2 ? 'none' : undefined));
  if (!simpleReduced.matches && window.gsap) gsap.from(options, {opacity: .55, y: 5, duration: .18});
}
function finishQuick(background, category = 'heroes') {
  if (quickCount !== undefined) {
    snap();
    while (people.length < quickCount) people.push(newPerson(people.length + 1));
    people = people.slice(0, quickCount);
    active = Math.min(active, people.length - 1);
    const size = quickSize || (people.length <= 5 ? 'small' : people.length <= 8 ? 'square' : 'big');
    frame = frame.split('-')[0] + '-' + size;
    invalidateFramePreviewBase();
    ensureFramePositions(true);
  }
  if (background !== undefined) { framePresetBg = background; frameBgData = ''; }
  quick.close();
  draftStorage.setItem('miglik_simple_started', '1');
  simpleOpen(category);
}
quick.addEventListener('cancel', event => { event.preventDefault(); finishQuick(); });
const openQuick = !window.miglikHadDraft && !giftTemplate && !editingCartItemId &&
  !new URLSearchParams(location.search).has('collage') && !draftStorage.getItem('miglik_simple_started');
function showQuick() {
  quickStep = 0;
  quickCount = undefined;
  quickSize = undefined;
  quickRender();
  quick.showModal();
  quick.querySelector('h2').focus({preventScroll: true});
}
const simpleAnother = el('addAnotherFrame').onclick;
el('addAnotherFrame').onclick = event => {
  const canStart = !editingCartItemId && !currentDraftStarted;
  simpleAnother.call(el('addAnotherFrame'), event);
  if (canStart) showQuick();
};
if (openQuick) {
  showQuick();
}
if (flow !== 4) simpleOpen(flow === 2 ? 'frame' : flow === 3 ? 'text' : 'heroes', step === 'frame' ? 'skin' : step);
