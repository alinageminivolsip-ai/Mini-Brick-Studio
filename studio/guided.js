/* MIGLIK guided product shell. Real composition, pricing and export remain in engine.js. */
const GuidedProduct={id:'character-frame',steps:['История','Герои','Оформление','Личные детали','Проверка'],capacity:{small:5,square:8,big:10}};
let flow=Math.max(0,Math.min(4,Number(draftStorage.getItem('miglik_flow_v2')||0))),story=draftStorage.getItem('miglik_story_v2')||'',detailTab='text',keyboardMode=false,zoomMode=false,deletedFrame=null,fontExpanded=false;
const legacyRenderEditor=renderEditor,legacyRenderFigure=renderFigure,legacyAddCart=addCurrentFrameToCart,legacyEditCart=editCartItem,legacyReset=resetCurrentFrameState,legacyCancelCart=cancelCartEdit;
let parkedDraft=null;try{parkedDraft=JSON.parse(draftStorage.getItem('miglik_parked_draft')||'null');}catch{}
let savedUI={};try{savedUI=JSON.parse(draftStorage.getItem('miglik_ui_v2')||'{}');}catch{}
if (giftTemplate && (giftTemplate.hero !== null || giftTemplate.frameOverride || !draftStorage.getItem('miglik_flow_v2'))) {
  flow = 1;
  savedUI = { ...savedUI, active: giftTemplate.hero ?? 0, part: 'hair' };
}
active=Math.max(0,Math.min(people.length-1,Number(savedUI.active)||0));if(flow===1&&['skin','hair','torso','legs','accessory'].includes(savedUI.part))step=savedUI.part;
const money=n=>n.toLocaleString('ru-RU')+' ₽',el=id=>document.getElementById(id),escape=escapeHTML;
const labels={skin:'Лицо',hair:'Волосы',torso:'Одежда',accessory:'Детали',legs:'Брюки'};
const hairNames={f1:'Рыжие волны',f2:'Светлые волосы',f3:'Собранные волосы',f4:'Рыжее каре',f5:'Тёмные волны',f6:'Высокий пучок',f7:'Два пучка',m1:'Каштановые короткие',m2:'Причёска с бородой',m3:'Тёмные короткие'};
const faceNames={A1:'Улыбка и очки',A2:'Выражение 2',A3:'Выражение 3',A4:'Выражение 4',A5:'Выражение 5',A6:'Выражение 6',A7:'Выражение 7',A8:'Выражение 8',A9:'Выражение 9'};
const accNames={spider:'Паук',bag:'Сумка',beer:'Напиток',bunny:'Зайчик',child:'Ребёнок',banana:'Банан',croissant:'Круассан','icecream-right':'Мороженое',playstation:'Приставка',scate:'Скейт','wedding-dress':'Свадебное платье','wedding-suit':'Свадебный костюм',gloves:'В две руки',star:'Волшебная палочка'};
const sectionCopy={skin:['Лицо и настроение','Выберите оттенок кожи и выражение лица.'],hair:['Причёска '+p().name,'Выберите знакомую форму и цвет волос.'],torso:['Одежда героя','Цвет, рукава, брюки и любимый принт.'],legs:['Цвет брюк','Любой оттенок из вашей палитры.'],accessory:['Личные детали героя','Добавьте то, что делает образ узнаваемым.']};
document.body.classList.add('guided');
el('onboardModal').remove();document.querySelectorAll('.onboard-emoji').forEach(n=>n.remove());
document.querySelector('.studio-brand').innerHTML='MIGLIK<span>.</span>';
el('cartBtn').setAttribute('aria-label','Ваша корзина');
document.querySelector('.studio-flow').remove();
document.querySelector('.topbar').insertAdjacentHTML('afterend','<nav id="flowNav" class="flow-progress" aria-label="Этапы подарка"></nav>');
el('viewer').insertAdjacentHTML('beforeend','<p id="previewName" class="preview-name"></p><div class="preview-actions"><button id="previewZoom" type="button">Увеличить</button><button id="previewReset" type="button">Вся композиция</button></div>');
el('figureViewport').insertAdjacentHTML('beforeend','<span class="hero-zoom-label" id="heroZoomLabel"></span>');
const characterStrip=document.createElement('section');characterStrip.id='guidedPeople';characterStrip.className='guided-people';characterStrip.setAttribute('aria-label','Герои в рамке');document.querySelector('.editor-heading').before(characterStrip);
document.querySelector('.editor-heading').insertAdjacentHTML('afterend','<nav class="character-tabs" id="characterTabs" aria-label="Настройки героя"></nav><div id="guidedWarnings" role="status"></div>');
document.querySelector('.editor-footer').innerHTML='<div class="guided-price"><span>Эта рамка <small id="cartTotalLabel"></small></span><strong id="guidedPrice" aria-live="polite"></strong></div><div class="guided-footer-actions"><button id="studioPrev" type="button" class="btn ghost">Назад</button><button id="studioNext" type="button" class="btn dark">Далее</button></div>';
document.querySelector('#cartModal h2').textContent='Ваша корзина';document.querySelector('.cart-current-note').hidden=true;

el('cartItemsList').after(Object.assign(document.createElement('button'),{id:'addAnotherFrame',className:'btn ghost cart-add-another',textContent:'Добавить ещё одну рамку',type:'button'}));
const undoBar=document.createElement('div');undoBar.id='cartUndo';undoBar.className='cart-undo';undoBar.hidden=true;undoBar.innerHTML='<span>Рамка удалена</span><button type="button">Отменить</button>';el('cartItemsList').after(undoBar);
let lastFlow=-1;
function goFlow(next){flow=Math.max(0,Math.min(4,next));step=flow===1?(step==='frame'?'hair':step):'frame';draftStorage.setItem('miglik_flow_v2',flow);zoomMode=false;document.body.classList.remove('preview-enlarged');sync();window.scrollTo({top:0,behavior:'instant'});el('editorHeading').focus({preventScroll:true});if(!keyboardMode&&!matchMedia('(prefers-reduced-motion:reduce)').matches)gsap.fromTo(el('editorBody'),{opacity:.65,y:6},{opacity:1,y:0,duration:.18,ease:'power2.out',overwrite:true});}
function selectPart(part){flow=1;step=part;draftStorage.setItem('miglik_flow_v2',flow);sync();}
renderSteps=()=>{};
applyFrameBoxSize=function(){if(!frameBox)return;const ratio=({small:15.5/20.5,square:1,big:22.5/31.5})[frameType()]||1;const region=el('frameView');const maxW=Math.max(80,region.clientWidth-18),maxH=Math.max(100,region.clientHeight-(innerWidth>=1024?66:28));const w=Math.min(maxW,maxH*ratio);frameBox.style.setProperty('width',Math.round(w)+'px','important');frameBox.style.setProperty('height',Math.round(w/ratio)+'px','important');frameBox.style.setProperty('max-width','none','important');frameBox.style.setProperty('max-height','none','important');};
setStepFocus=function(){constructorView.className='figure-wrap focus-full';frameView.classList.remove('hidden');updateHairFlipControls();};
renderFigure=function(){legacyRenderFigure();el('heroZoomLabel').textContent=(p().name||'Герой')+' · крупно';};
renderMobilePeople=()=>{};
renderPeople=function(){
 const region=el('guidedPeople');
 if(!region)return;
 region.replaceChildren();
 people.forEach((person,i)=>{
  const name=person.name || `Герой ${i+1}`;
  const card=document.createElement('div');
  card.className='guided-person person-select'+(i===active?' selected':'');
  const choose=document.createElement('button');
  choose.type='button';
  choose.className='person-avatar';
  choose.setAttribute('aria-pressed',String(i===active));
  choose.setAttribute('aria-label','Настроить '+name);
  choose.innerHTML=miniHTML(person);
  choose.onclick=()=>{active=i;simpleOpen('heroes',flow===1 && step!=='accessory' ? step : 'skin');window.scrollTo({top:0,behavior:'instant'});};
  const rename=document.createElement('button');
  rename.type='button';
  rename.className='person-rename';
  rename.textContent=name;
  rename.setAttribute('aria-label','Изменить имя: '+name);
  rename.onclick=()=>{
   const dialog=document.createElement('dialog');
   dialog.className='simple-quick person-name-dialog';
   dialog.setAttribute('aria-labelledby','rename-title');
   dialog.innerHTML='<form method="dialog"><h2 id="rename-title">Имя героя</h2><input class="person-name-input" aria-label="Имя героя" maxlength="40" required><div class="simple-quick-actions"><button type="button">Отмена</button><button type="submit">Сохранить</button></div></form>';
   const input=dialog.querySelector('input');
   input.value=name;
   dialog.querySelector('[type="button"]').onclick=()=>dialog.close();
   dialog.querySelector('form').onsubmit=event=>{
    event.preventDefault();
    const next=input.value.trim();
    if(!next)return;
    dialog.close();
    if(next!==name && people[i]){
     snap();
     people[i].name=next;
     sync();
    }
   };
   dialog.addEventListener('close',()=>{
    dialog.remove();
    region.querySelectorAll('.person-rename')[i]?.focus({preventScroll:true});
   },{once:true});
   document.body.append(dialog);
   dialog.showModal();
   input.focus();
   input.select();
  };
  card.append(choose,rename);
  region.append(card);
 });
 const add=document.createElement('button');add.type='button';add.className='person-add';add.textContent='+ Герой';add.disabled=people.length>=10;add.onclick=()=>{addPersonFn();simpleOpen('heroes');window.scrollTo({top:0,behavior:'instant'});};region.append(add);
};
function addPersonTools(){if(flow!==1)return;const tools=document.createElement('details');tools.className='person-tools';tools.innerHTML='<summary>Управлять героем</summary><div><button type="button" data-person="undo">Отменить последнее</button><button type="button" data-person="random">Случайный образ</button><button type="button" data-person="duplicate">Сделать копию</button><button type="button" data-person="before">Передвинуть влево</button><button type="button" data-person="after">Передвинуть вправо</button><button type="button" data-person="delete">Удалить героя</button></div>';
 tools.querySelector('[data-person=undo]').disabled=!undo.length;tools.querySelector('[data-person=undo]').onclick=restore;tools.querySelector('[data-person=random]').onclick=()=>el('randomBtn').click();tools.querySelector('[data-person=duplicate]').onclick=()=>dupPerson(active);tools.querySelector('[data-person=delete]').onclick=()=>askDelPerson(active);for(const[dir,delta]of [['before',-1],['after',1]]){const b=tools.querySelector('[data-person='+dir+']');b.disabled=active+delta<0||active+delta>=people.length;b.onclick=()=>{snap();const target=active+delta;[people[active],people[target]]=[people[target],people[active]];active=target;people.forEach(x=>{x.frameX=null;x.frameY=null;});sync();};}tools.querySelector('[data-person=undo]').remove();tools.append(buildHeroPositioning());el('editorBody').append(tools);
}
function storyScreen(){
 const data=[['pair','Для пары',2],['friends','Для друзей',2],['family','Для семьи',3],['self','Для себя',1],['other','Другая история',1]];
 el('editorBody').innerHTML='<p class="guided-intro">Начните с истории. Все детали можно изменить на следующих шагах.</p><div class="story-choices"></div><p class="helper-note">Есть сохранённый подарок? Его настройки останутся, пока вы их не измените.</p>';
 for(const[id,title,count]of data){const b=document.createElement('button');b.type='button';b.className='story-choice'+(story===id?' selected':'');b.setAttribute('aria-pressed',String(story===id));b.innerHTML='<div class="story-figures">'+Array.from({length:Math.min(count,3)},(_,i)=>miniHTML({...newPerson(i+1),hair:i%2?'f5':'m1',torso:i%2?36:19})).join('')+'</div><strong>'+title+'</strong>';b.onclick=()=>{const empty=!currentDraftStarted||(!story&&MiglikGuideModel.isPristineDraft({people,frame,photo:frameBgData,texts:frameTexts,background:framePresetBg,cartCount:cart.length}));story=id;draftStorage.setItem('miglik_story_v2',id);if(empty){people=Array.from({length:count},(_,i)=>({...newPerson(i+1),hair:i%2?'f5':'m1',torso:i%2?36:19}));active=0;if(framePresetBackgrounds.some(x=>x.id==='love'))framePresetBg='love';}currentDraftStarted=true;sync();};el('editorBody').querySelector('.story-choices').append(b);}
}
function labelChoices(){
 for(const button of el('editorBody').querySelectorAll('.choice')){const img=button.querySelector('img');if(!img)continue;const code=img.dataset.assetId||img.alt;img.dataset.assetId=code;const name=hairNames[code]||faceNames[code]||accNames[code]||({'print-sketch-heart':'Сердце','swoosh-character':'Спортивный принт','drip-smile':'Улыбка'}[code])||'Выбрать вариант';img.alt=name;button.setAttribute('aria-label',name);button.title=name;}
 el('editorBody').querySelectorAll('img').forEach(img=>{img.loading='lazy';img.decoding='async';});
 el('editorBody').querySelectorAll('.section-title .badge').forEach(b=>b.remove());
 for(const block of el('editorBody').querySelectorAll('.acc-block-title')){block.textContent=block.textContent.replace(/[★🛹↔]/gu,'').replace(/^R\s*/,'').replace(/^L\s*/,'').trim();}
 el('editorBody').querySelector('#nextStepBtn')?.remove();el('editorBody').querySelectorAll('.choice,.hair-cat,.swatch-btn,.acc-cat').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))));
}
function validateUpload(file){if(!file)return false;if(!['image/jpeg','image/png','image/webp'].includes(file.type)){notify('Выберите фото JPG, PNG или WebP. Другой формат не поддерживается.');return false;}if(file.size>10*1024*1024){notify('Изображение больше 10 МБ. Уменьшите файл и попробуйте ещё раз.');return false;}return true;}
function wireSafeUploads(){
 for(const id of ['bgInput','printInput']){const input=el(id);if(!input)continue;input.accept='image/jpeg,image/png,image/webp';const note=document.createElement('p');note.className='upload-help';note.textContent='JPG, PNG или WebP, до 10 МБ. Изображение остаётся на этом устройстве.';input.closest('label').after(note);const old=input.onchange;input.onchange=async event=>{const file=event.target.files?.[0];if(!validateUpload(file)){input.value='';return;}try{const bitmap=await createImageBitmap(file);bitmap.close();old(event);}catch{notify('Не удалось прочитать изображение. Выберите другое фото.');}};}
 if(el('bgInput')){const replace=document.createElement('button');replace.type='button';replace.className='btn ghost';replace.textContent='Убрать загруженное фото';replace.disabled=!frameBgData;replace.onclick=()=>{snap();frameBgData='';draftStorage.removeItem('mb_frame_bg');sync();};el('bgInput').closest('label').after(replace);}
}
function shiftFrameHero(index, x, y) {
  const person = people[index];
  const [left, top] = getPersonFramePos(index);
  snap();
  person.frameX = Math.max(5, Math.min(95, left + x));
  person.frameY = Math.max(15, Math.min(95, top + y));
  frameLayoutTouched = true;
  draftStorage.setItem('mb_frame_layout_touched', '1');
  save();
  renderFrame();
  el('undoBtn').disabled = false;
}
function buildHeroPositioning() {
 const positioning=document.createElement('fieldset');positioning.className='hero-positioning';positioning.innerHTML='<legend>Положение в рамке</legend><label>Герой<select id="positionPerson">'+people.map((x,i)=>'<option value="'+i+'" '+(i===active?'selected':'')+'>'+escape(x.name)+'</option>').join('')+'</select></label><div class="position-controls"><button data-shift="-3,0">Левее</button><button data-shift="3,0">Правее</button><button data-shift="0,-3">Выше</button><button data-shift="0,3">Ниже</button><button data-center>Выровнять всех</button></div>';positioning.querySelector('select').onchange=e=>{active=Number(e.target.value);renderPeople();renderFigure();};positioning.querySelectorAll('[data-shift]').forEach(b=>b.onclick=()=>{const[x,y]=b.dataset.shift.split(',').map(Number);shiftFrameHero(active,x,y);});positioning.querySelector('[data-center]').onclick=()=>{snap();ensureFramePositions(true);save();renderFrame();};return positioning;
}
function buildFrameSettings(){legacyRenderEditor();document.querySelector('[data-frame-size=big] .frame-size-label')?.replaceChildren(document.createTextNode('до 10 фигурок'));const body=el('editorBody');el('addFrameToCartBtn')?.remove();el('openOrderFromEditor')?.remove();
 if(flow===2){body.querySelector('.file-label')?.parentElement;const input=el('bgInput');input?.closest('label').remove();el('bgScale')?.closest('label')?.remove();const slider=el('bgScale');if(slider)slider.closest('.range-row')?.remove();const textStart=el('addFrameText')?.closest('.frame-text-panel');if(textStart)textStart.remove();else{const titles=[...body.querySelectorAll('.section-title')];const textTitle=titles.find(x=>x.textContent.includes('Надписи'));if(textTitle){let n=textTitle;while(n){let next=n.nextSibling;n.remove();n=next;}}}

 }else{
 const controls=document.createElement('nav');controls.className='detail-tabs';controls.setAttribute('aria-label','Личные детали');for(const[id,label]of [['text','Подписи и дата'],['photo','Фото / свой фон']]){const b=document.createElement('button');b.textContent=label;b.type='button';b.className=detailTab===id?'active':'';b.setAttribute('aria-pressed',String(detailTab===id));b.onclick=()=>{detailTab=id;sync();};controls.append(b);}body.prepend(controls);
 const frameSection=body.querySelector('.frame-row');frameSection?.remove();body.querySelector('.frame-size-grid')?.remove();el('customSizeBtn')?.remove();el('frameBgGrid')?.remove();const titles=[...body.querySelectorAll('.section-title')];titles.filter(x=>!x.textContent.includes('Надписи')).forEach(x=>x.remove());
 const photoNodes=[el('bgInput')?.closest('label'),el('bgScale')?.closest('.range-row')||el('bgScale')?.parentElement];if(detailTab==='text')photoNodes.filter(Boolean).forEach(n=>n.remove());else{const textTitle=titles.find(x=>x.textContent.includes('Надписи'));if(textTitle){let n=textTitle;while(n){const next=n.nextSibling;n.remove();n=next;}}const help=document.createElement('p');help.className='guided-intro';help.textContent='Фото используется как фон всей рамки. Масштаб можно изменить ниже. Для аккуратного полароида напишите пожелание менеджеру.';controls.after(help);}
 wireSafeUploads();if(el('frameTextInput')){el('frameTextInput').setAttribute('aria-label','Текст надписи');el('frameTextInput').maxLength=200;const label=document.createElement('label');label.htmlFor='frameTextInput';label.textContent='Ваша подпись или дата';el('frameTextInput').before(label);el('frameTextInput').after(Object.assign(document.createElement('p'),{className:'upload-help',textContent:'До 200 символов. Можно добавить несколько надписей.'}));const advanced=document.createElement('details');advanced.className='advanced';advanced.open=fontExpanded;advanced.innerHTML='<summary>Шрифт, цвет и размер</summary>';advanced.ontoggle=()=>{fontExpanded=advanced.open;};for(const n of [el('fontPicker')?.parentElement,el('frameTextColors')?.parentElement,el('frameTextSizeSlider')?.closest('.frame-text-slider-row'),el('clearFrameText')])if(n)advanced.append(n);el('editorBody').append(advanced);el('frameTextSizeSlider')?.setAttribute('aria-label','Размер надписи');el('frameTextColors')?.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-label',['Белый','Чёрный','Розовый','Светло-розовый','Золотой','Пыльная роза'][i]));}
 }
}
function reviewScreen(){
 const fd=frames.find(x=>x.id===frame),price=calcOrderPrice();el('editorBody').innerHTML='<div class="review-notice">Проверьте подарок перед добавлением в корзину. Это предпросмотр, а не утверждённый производственный макет.</div><dl class="review-summary"><div><dt>Герои</dt><dd>'+escape(people.map(x=>x.name).join(', '))+'</dd><button data-edit-flow="1">Изменить</button></div><div><dt>Рамка</dt><dd>'+escape((frame.startsWith('black')?'Чёрная':'Белая')+' · '+fd.name+' см')+'</dd><button data-edit-flow="2">Изменить</button></div><div><dt>Личные детали</dt><dd>'+escape(frameTexts.map(x=>x.content).join(' · ')||(frameBgData?'Ваше фото':'Без надписей'))+'</dd><button data-edit-flow="3">Изменить</button></div></dl><div class="review-prices">'+price.lines.map(line=>'<p>'+escape(line)+'</p>').join('')+'<strong>Эта рамка '+money(price.total)+'</strong></div>';
 el('editorBody').querySelectorAll('[data-edit-flow]').forEach(b=>b.onclick=()=>goFlow(Number(b.dataset.editFlow)));
}
renderEditor=function(){
 if(flow===0)storyScreen();else if(flow===1){if(step==='frame')step='hair';legacyRenderEditor();labelChoices();wireSafeUploads();if(step==='hair'){el('editorBody').querySelector('.section-title')?.remove();el('editorBody').querySelector('.small')?.remove();const cats=el('hairCats');if(cats){const filters=document.createElement('details');filters.className='advanced';filters.innerHTML='<summary>Фильтр причёсок</summary>';filters.append(cats);el('editorBody').append(filters);}if(hasHairBack(p().hair)){const back=document.createElement('button');back.type='button';back.className='btn ghost';back.textContent=hairBackView?'Показать спереди':'Посмотреть сзади';back.onclick=()=>{toggleHairBackView();sync();};el('hairGrid').after(back);}}if(step==='torso'||step==='legs'){const b=document.createElement('button');b.type='button';b.className='btn ghost clothing-switch';b.textContent=step==='torso'?'Выбрать цвет брюк':'Вернуться к верху';b.onclick=()=>selectPart(step==='torso'?'legs':'torso');el('editorBody').prepend(b);}addPersonTools();}else if(flow===4)reviewScreen();else{step='frame';buildFrameSettings();}labelChoices();
};
function capacityOK(){const max=GuidedProduct.capacity[frameType()];if(people.length<=max)return true;notify('Для '+people.length+' героев выберите рамку побольше. Настройки сохранены.');goFlow(2);return false;}
function updateStudioChrome(){
 if(!el('flowNav'))return;draftStorage.setItem('miglik_flow_v2',flow);draftStorage.setItem('miglik_ui_v2',JSON.stringify({active,part:step,flow}));const names=GuidedProduct.steps;el('flowNav').innerHTML=names.map((name,i)=>'<button type="button" data-flow-step="'+i+'" class="'+(i===flow?'active':i<flow?'done':'')+'" aria-current="'+(i===flow?'step':'false')+'"><span>'+String(i+1)+'</span><b>'+name+'</b></button>').join('');el('flowNav').querySelectorAll('button').forEach(b=>b.onclick=()=>goFlow(Number(b.dataset.flowStep)));
 const titles=['Для кого создаём подарок?','Настроим ваших героев','Как оформим историю?','Добавим ваши детали?','Посмотрим, что получилось?'];el('editorHeading').textContent=flow===1?(step==='hair'?'Волосы · '+(p().name||'Герой'):(sectionCopy[step]?.[0]||titles[flow])):titles[flow];el('editorHeading').tabIndex=-1;el('editorDescription').textContent=flow===1?(sectionCopy[step]?.[1]||''):['Выберите историю или продолжите свой подарок.','','Размер, цвет, фон и расположение.','Фото и надписи — по желанию.','Любой раздел можно изменить.'][flow];el('stepCounter').textContent=`${flow+1} / 5 · ${names[flow]}`;
 el('guidedPeople').hidden=flow!==1&&flow!==2;el('characterTabs').hidden=flow!==1;el('characterTabs').innerHTML=['skin','hair','torso','accessory'].map(k=>'<button type="button" data-part-tab="'+k+'" aria-pressed="'+(step===k||(k==='torso'&&step==='legs'))+'" class="'+(step===k||(k==='torso'&&step==='legs')?'active':'')+'">'+labels[k]+'</button>').join('');el('characterTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>selectPart(b.dataset.partTab));
 el('guidedPrice').textContent=money(calcOrderPrice().total);el('cartTotalLabel').textContent=cart.length?'В корзине: '+money(cart.reduce((sum,item)=>sum+cartItemPrice(item).total,0)):'';el('studioPrev').disabled=flow===0;el('studioPrev').textContent='Назад';el('studioNext').textContent=flow===4?(editingCartItemId?'Сохранить изменения':'Добавить в корзину'):['Далее: герои','Далее: оформление','Далее: ваши детали','Посмотреть подарок'][flow];el('studioNext').disabled=flow===0&&!story&&!currentDraftStarted&&!editingCartItemId;
 el('draftStatus').textContent=(storageFailed||window.miglikStorage.failed)?'Не удалось сохранить на устройстве':window.miglikStorage.saving?'Сохраняем…':'Сохранено на устройстве';el('undoBtn').disabled=!undo.length;document.body.dataset.flow=String(flow);document.body.dataset.builderStep=step;el('cartBadge')&&(el('cartBadge').textContent=cart.length);
 document.querySelectorAll('.edit-cancel').forEach(b=>b.remove());el('guidedWarnings').innerHTML='';if(window.miglikCatalogFailed){const p=document.createElement('p');p.className='warning';p.textContent='Не удалось загрузить полный каталог. Настройки сохранены. ';const b=document.createElement('button');b.type='button';b.textContent='Повторить';b.onclick=async()=>{window.miglikCatalogFailed=false;await loadCatalog();sync();};p.append(b);el('guidedWarnings').append(p);}if(editingCartItemId){const b=document.createElement('button');b.type='button';b.className='edit-cancel';b.textContent='Отменить изменения рамки';b.onclick=()=>{cancelCartEdit();sync();};el('editorBody').append(b);}
 el('previewName').textContent='Ваша рамка · '+frames.find(f=>f.id===frame)?.name+' см';document.querySelectorAll('.choice,.swatch-btn,.hair-cat,.acc-cat,.frame-choice,.frame-size-card,.frame-bg-choice').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('active'))));if(lastFlow!==flow){el('editorBody').scrollTop=0;lastFlow=flow;}
}
let savingGuidedFrame = false;
async function saveGuidedFrame(destination) {
  if (savingGuidedFrame || !capacityOK()) return;
  savingGuidedFrame = true;
  try {
    const hadEdit = !!editingCartItemId;
    legacyAddCart();
    await window.miglikStorage.pending;
    if (hadEdit) restoreParkedDraft();
    else flow = 0;
    draftStorage.setItem('miglik_flow_v2', flow);
    renderCartModal();
    if (window.miglikStorage.failed) {
      notify('Рамка в корзине, но не сохранена на устройстве. Не закрывайте страницу.');
    }
    if (destination === 'checkout') openCompletionDialog(true, cart);
    else cartModal.classList.add('open');
  } finally {
    savingGuidedFrame = false;
  }
}
el('studioPrev').onclick=()=>goFlow(flow-1);
el('studioNext').onclick=()=>{
  if (flow === 4) return saveGuidedFrame('cart');
  if (flow !== 2 || capacityOK()) goFlow(flow+1);
};
editCartItem=function(id){if(!editingCartItemId&&currentDraftStarted){parkedDraft={config:snapshotCurrentFrame(),active,flow,step,story};draftStorage.setItem('miglik_parked_draft',JSON.stringify(parkedDraft));}legacyEditCart(id);if(editingCartItemId===id){flow=4;step='frame';sync();}};
resetCurrentFrameState=function(){legacyReset();story='';draftStorage.removeItem('miglik_story_v2');flow=0;draftStorage.setItem('miglik_flow_v2',0);};

function restoreParkedDraft(){if(!parkedDraft)return false;const parked=parkedDraft,c=parked.config;people=JSON.parse(JSON.stringify(c.people));frame=c.frame;frameBgData=c.frameBgData||'';frameBgScale=c.frameBgScale||'1';framePresetBg=c.framePresetBg||'none';frameTexts=JSON.parse(JSON.stringify(c.frameTexts||[]));activeFrameTextId=c.activeFrameTextId||'';active=Math.min(people.length-1,parked.active||0);flow=parked.flow||0;step=parked.step||'skin';story=parked.story||'';currentDraftStarted=true;parkedDraft=null;draftStorage.removeItem('miglik_parked_draft');draftStorage.setItem('miglik_flow_v2',flow);draftStorage.setItem('miglik_story_v2',story);sync();return true;}
cancelCartEdit=function(){legacyCancelCart();restoreParkedDraft();renderCartModal();};

function frameThumb(item){const fd=frames.find(f=>f.id===item.frame);const bg=item.frameBgData||getFramePresetBackground(item.framePresetBg)?.src||'';const inner=document.createElement('div');inner.className='cart-composition '+(item.frame.startsWith('black')?'dark-frame':'');inner.style.aspectRatio=String((fd?.m==='square'?1:fd?.m==='small'?15.5/20.5:22.5/31.5));if(bg)inner.style.setProperty('background-image','url("'+bg.replaceAll('"','%22')+'")','important');inner.style.setProperty('background-size',(Number(item.frameBgScale)||1)*100+'%','important');
 item.people.forEach((person,i)=>{const fig=document.createElement('div');fig.className='thumb-figure';fig.style.left=(person.frameX??(50+(i-(item.people.length-1)/2)*18))+'%';fig.style.top=(person.frameY??62)+'%';fig.style.height=(4/(fd?.m==='small'?20.5:fd?.m==='big'?31.5:22)*100)+'%';fig.innerHTML=miniHTML(person);inner.append(fig);});(item.frameTexts||[]).forEach(t=>{const label=document.createElement('span');label.className='thumb-text';label.textContent=t.content;label.style.left=(Number(t.x)||50)+'%';label.style.top=(Number(t.y)||88)+'%';label.style.fontFamily=FRAME_FONTS.some(f=>f.id===t.font)?t.font:'Onest';label.style.color=/^#[0-9a-f]{6}$/i.test(t.color)?t.color:'#272421';label.style.fontSize=Math.max(4,Number(t.size)||4)+'px';inner.append(label);});return inner;
}
renderCartModal=function(){const list=el('cartItemsList');list.innerHTML='';if(!cart.length)list.innerHTML='<p class="cart-empty">Пока нет сохранённых рамок. Соберите свой первый подарок.</p>';cart.forEach((item,index)=>{const row=document.createElement('article');row.className='guided-cart-item';const thumb=frameThumb(item);const info=document.createElement('div');const fd=frames.find(f=>f.id===item.frame);info.innerHTML='<h3>Рамка '+(index+1)+'</h3><p>'+escape((item.frame.startsWith('black')?'Чёрная':'Белая')+' · '+fd?.name+' см')+'</p><p>'+escape(item.people.map(x=>x.name).join(', '))+'</p><strong>'+money(cartItemPrice(item).total)+'</strong>';const actions=document.createElement('div');actions.className='cart-item-buttons';for(const[label,action]of [['Изменить',()=>editCartItem(item.id)],['Копия',()=>{duplicateCartItem(item.id);renderCartModal();}],['Удалить',()=>{if(item.id===editingCartItemId){notify('Сначала сохраните или отмените изменения рамки.');return;}deletedFrame={item:JSON.parse(JSON.stringify(item)),index};cart=cart.filter(x=>x.id!==item.id);saveCart();renderCartModal();el('cartUndo').hidden=false;} ]]){const b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=action;actions.append(b);}row.append(thumb,info,actions);list.append(row);});el('cartSummary').textContent='Итого: '+money(cart.reduce((sum,x)=>sum+cartItemPrice(x).total,0));el('cartCheckoutBtn').disabled=!cart.length;updateCartBadge();el('cartBtn').innerHTML='Корзина <span id="cartBadge" class="cart-badge">'+cart.length+'</span>';normalizeAllAccessoryElements();updateStudioChrome();};
el('cartUndo').querySelector('button').onclick=()=>{if(deletedFrame){cart.splice(Math.min(deletedFrame.index,cart.length),0,deletedFrame.item);saveCart();deletedFrame=null;el('cartUndo').hidden=true;renderCartModal();}};
el('cartBtn').onclick=()=>{renderCartModal();cartModal.classList.add('open');};el('addAnotherFrame').onclick=()=>{if(editingCartItemId){notify('Сначала сохраните или отмените изменения рамки.');return;}if(currentDraftStarted){closeCartModal();notify('Ваш незавершённый подарок открыт. Сначала сохраните его в корзину.');return;}resetCurrentFrameState();closeCartModal();sync();};
el('cartCheckoutBtn').onclick=()=>{if(currentDraftStarted){notify('Сначала добавьте текущую рамку в корзину или завершите её редактирование.');closeCartModal();goFlow(4);return;}closeCartModal();openOrderModal();};
el('previewZoom').onclick=()=>{zoomMode=!zoomMode;document.body.classList.toggle('preview-enlarged',zoomMode);el('previewZoom').textContent=zoomMode?'Уменьшить':'Увеличить';renderFrame();};el('previewReset').onclick=()=>{zoomMode=false;document.body.classList.remove('preview-enlarged');renderFrame();};
let activeModal=null,returnFocus=null;
new MutationObserver(()=>{const open=[...document.querySelectorAll('.modal.open')].filter(n=>getComputedStyle(n).display!=='none').at(-1)||null;if(open===activeModal)return;if(open){if(!activeModal)returnFocus=document.activeElement;activeModal=open;open.setAttribute('role','dialog');open.setAttribute('aria-modal','true');const title=open.querySelector('h2');if(title){if(!title.id)title.id=open.id+'Title';open.setAttribute('aria-labelledby',title.id);}document.querySelector('.app').inert=true;queueMicrotask(()=>open.querySelector('button:not(:disabled),a[href],input')?.focus());}else{activeModal=null;document.querySelector('.app').inert=false;returnFocus?.focus();returnFocus=null;}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
document.addEventListener('keydown',event=>{keyboardMode=true;document.documentElement.classList.add('keyboard-mode');if(event.key==='Escape'){if(activeModal){event.preventDefault();if(activeModal.id==='orderModal')closeCompletionDialog();else activeModal.classList.remove('open');}else if(zoomMode){zoomMode=false;document.body.classList.remove('preview-enlarged');renderFrame();}}if(event.key==='Tab'&&activeModal){const all=[...activeModal.querySelectorAll('button:not(:disabled),a[href],input,textarea,select,[tabindex="0"]')].filter(n=>n.getClientRects().length);if(event.shiftKey&&document.activeElement===all[0]){event.preventDefault();all.at(-1)?.focus();}else if(!event.shiftKey&&document.activeElement===all.at(-1)){event.preventDefault();all[0]?.focus();}}});document.addEventListener('pointerdown',()=>{keyboardMode=false;document.documentElement.classList.remove('keyboard-mode');});
window.addEventListener('miglikstorageerror',()=>{storageFailed=true;notify('Не удалось сохранить фото или настройки на устройстве. Не закрывайте страницу; освободите место и повторите сохранение.');});
new ResizeObserver(()=>{requestAnimationFrame(()=>{applyFrameBoxSize();renderFrame();});}).observe(el('frameView'));
window.visualViewport?.addEventListener('resize',()=>document.body.classList.toggle('keyboard-open',visualViewport.height<innerHeight*.75));
if(flow!==1)step='frame';else if(step==='frame')step='hair';sync();renderCartModal();

window.addEventListener('miglikstoragechange',()=>{el('draftStatus').textContent=window.miglikStorage.failed?'Не удалось сохранить на устройстве':window.miglikStorage.saving?'Сохраняем…':'Сохранено на устройстве';});
