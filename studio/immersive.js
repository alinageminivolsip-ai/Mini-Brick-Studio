/* Mobile camera changes only the isolated hero preview. */
const immersiveMobile = matchMedia('(max-width: 767px)');
let immersiveEditing = false;
const immersivePose = {zoom: 1, offset: 0};
const immersiveCamera = {
  skin: {zoom: 1.95, offset: 27},
  hair: {zoom: 1.92, offset: 31},
  torso: {zoom: 1.12, offset: 0},
  legs: {zoom: 1.12, offset: 0},
  accessory: {zoom: 1.22, offset: -4}
};
let immersiveTarget = null;
const immersiveDone = document.createElement('button');
immersiveDone.type = 'button';
immersiveDone.className = 'immersive-done';
immersiveDone.textContent = 'Готово';
immersiveDone.hidden = true;
document.querySelector('.editor-footer').append(immersiveDone);
const undoControl = el('undoBtn');
undoControl.textContent = '↶';
undoControl.title = 'Отменить последнее изменение';
undoControl.setAttribute('aria-label', 'Отменить последнее изменение');
el('viewer').prepend(undoControl);
undoControl.onclick = () => restore({keepSection: true});

// Capture the previous value before the range handler changes the draft.
const pendingRanges = new WeakSet();
el('editorBody').addEventListener('input', event => {
  const range = event.target;
  if (!range.matches('#bgScale, #printScale, #frameTextSizeSlider') || pendingRanges.has(range)) return;
  pendingRanges.add(range);
  snap();
  undoControl.disabled = false;
}, true);
el('editorBody').addEventListener('change', event => pendingRanges.delete(event.target), true);

function setImmersiveCamera(pose, motion = true, onComplete) {
  if (motion && !onComplete && immersiveTarget?.zoom === pose.zoom && immersiveTarget.offset === pose.offset) return;
  immersiveTarget = pose;
  const apply = () => {
    constructorView.style.setProperty('--hero-zoom', immersivePose.zoom);
    constructorView.style.setProperty('--hero-offset', immersivePose.offset + '%');
  };
  gsap.killTweensOf(immersivePose);
  if (!motion || simpleReduced.matches) {
    Object.assign(immersivePose, pose);
    apply();
    onComplete?.();
    return;
  }
  gsap.to(immersivePose, {...pose, duration: .36, ease: 'power2.out', onUpdate: apply, onComplete});
}

const immersiveOpen = simpleOpen;
simpleOpen = function (category, part) {
  if (immersiveMobile.matches && ['heroes', 'details'].includes(category)) {
    const entering = !immersiveEditing;
    immersiveEditing = true;
    immersiveOpen(category, part);
    if (entering) {
      setImmersiveCamera({zoom:1, offset:0}, false);
      setImmersiveCamera(immersiveCamera[step] || {zoom:1, offset:0});
    }
  } else {
    immersiveEditing = false;
    immersiveOpen(category, part);
  }
};

const immersiveRenderEditor = renderEditor;
renderEditor = function () {
  const body = el('editorBody');
  const oldStep = body.dataset.cameraPart;
  const oldGrids = [...body.querySelectorAll('.choice-grid')];
  const offsets = new Map(oldGrids.filter(grid => grid.id).map(grid => [grid.id, grid.scrollLeft]));
  immersiveRenderEditor();
  body.dataset.cameraPart = step;
  if (!immersiveMobile.matches || !immersiveEditing || flow !== 1) return;
  for (const grid of body.querySelectorAll('.choice-grid')) {
    for (const img of grid.querySelectorAll('img')) img.loading = 'eager';
    if (oldStep === step) grid.scrollLeft = offsets.get(grid.id) || 0;
  }
};

const clothingTargets = el('clothingTargets');
const clothingGlow = clothingTargets.querySelector('.clothing-glow');
const clothingButtons = [...clothingTargets.querySelectorAll('button')];
let highlightedClothing = '';
let clothingPulse;

function pulseClothing() {
  clothingPulse?.cancel();
  if (!highlightedClothing || simpleReduced.matches) return;
  clothingPulse = clothingGlow.animate(
    [{opacity:.16}, {opacity:.62}, {opacity:.16}],
    {duration:1050, easing:'ease-in-out'}
  );
}

for (const button of clothingButtons) {
  button.onclick = () => {
    const next = button.dataset.clothingPart;
    if (step === next) pulseClothing();
    else selectPart(next);
  };
}
el('editorBody').addEventListener('click', event => {
  if (highlightedClothing && event.target.closest('.swatch-btn, .sleeve-choice, .choice.print, #clearPrint')) {
    queueMicrotask(pulseClothing);
  }
});

const heroReaction = document.createElement('span');
heroReaction.className = 'hero-reaction';
heroReaction.setAttribute('aria-hidden', 'true');
heroReaction.hidden = true;
el('figureViewport').append(heroReaction);
const heroReactions = {
  skin:'Вот это улыбка!',
  hair:'О, мне идёт!',
  torso:'Вот это мой стиль!',
  legs:'Вот это мой стиль!',
  accessory:'Вот чего не хватало!'
};
let reactionDelay;
let reactionEnd;
let reactionContext = '';

function hideHeroReaction() {
  clearTimeout(reactionDelay);
  clearTimeout(reactionEnd);
  heroReaction.hidden = true;
}

el('editorBody').addEventListener('click', event => {
  const option = event.target.closest('.choice, .swatch-btn, .sleeve-choice, .icecream-color-btn, .board-color-btn');
  if (!option || flow !== 1 || !heroReactions[step]) return;
  const before = JSON.stringify(p());
  const part = step;
  const hero = active;
  queueMicrotask(() => {
    if (flow !== 1 || step !== part || active !== hero || JSON.stringify(p()) === before) return;
    hideHeroReaction();
    reactionDelay = setTimeout(() => {
      heroReaction.textContent = heroReactions[part];
      heroReaction.hidden = false;
      reactionEnd = setTimeout(hideHeroReaction, 1300);
    }, 160);
  });
}, true);

const immersiveChrome = updateStudioChrome;
updateStudioChrome = function () {
  immersiveChrome();
  const nextReactionContext = [flow, step, active].join(':');
  if (nextReactionContext !== reactionContext) {
    reactionContext = nextReactionContext;
    hideHeroReaction();
  }
  const clothing = flow === 1 && ['torso', 'legs'].includes(step) ? step : '';
  clothingTargets.hidden = !clothing;
  clothingTargets.dataset.selected = clothing;
  for (const button of clothingButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.clothingPart === clothing));
  }
  if (clothing !== highlightedClothing) {
    highlightedClothing = clothing;
    pulseClothing();
  }
  const enabled = immersiveMobile.matches && immersiveEditing && flow === 1;
  document.body.classList.toggle('immersive-mobile', immersiveMobile.matches);
  document.body.classList.toggle('immersive-editing', enabled);
  immersiveDone.hidden = flow !== 1;
  if (!enabled) return;
  el('characterTabs').hidden = false;
  if (!el('characterTabs').querySelector('[data-part-tab=accessory]')) {
    const details = document.createElement('button');
    details.type = 'button';
    details.dataset.partTab = 'accessory';
    details.textContent = 'Детали';
    details.setAttribute('aria-pressed', String(step === 'accessory'));
    details.onclick = () => selectPart('accessory');
    el('characterTabs').append(details);
  }
  for (const button of el('characterTabs').querySelectorAll('button')) {
    const part = button.dataset.partTab;
    button.onclick = () => {
      if (part === step) {
        if (part === 'torso') pulseClothing();
        return;
      }
      selectPart(part);
      el('characterTabs').querySelector('[data-part-tab="' + part + '"]')?.focus({preventScroll:true});
    };
  }
  setImmersiveCamera(immersiveCamera[step] || {zoom:1, offset:0});
};

const immersiveNext = el('studioNext').onclick;
el('studioNext').onclick = event => {
  immersiveEditing = false;
  return immersiveNext.call(el('studioNext'), event);
};
immersiveDone.onclick = () => {
  setImmersiveCamera({zoom:1, offset:0}, true, () => {
    immersiveEditing = false;
    simpleOpen('frame');
    window.scrollTo({top:0,behavior:'instant'});
    requestAnimationFrame(() => { applyFrameBoxSize(); renderFrame(); });
    if (keyboardMode) el('previewSizes').focus({preventScroll:true});
  });
};
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && immersiveEditing && !document.querySelector('dialog[open], .modal.open')) {
    immersiveDone.click();
  }
});
immersiveMobile.addEventListener('change', () => {
  immersiveEditing = false;
  updateStudioChrome();
  requestAnimationFrame(() => {applyFrameBoxSize(); renderFrame();});
});
updateStudioChrome();
