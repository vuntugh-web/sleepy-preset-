const EXTENSION_ID='sleepy_archive';
const STYLE_ID='sleepy-archive-theme-style';
const THEMES=[
{id:'rainbow-bright',name:'Rainbow Bright',label:'Радужный · яркий',file:'sleepy_regex_rainbow_bright.json',colors:['#ff4f91','#ffb347','#56c9b5']},
{id:'rainbow-alt',name:'Rainbow Bright v2',label:'Радужный · альтернативный вариант',file:'sleepy_regex_rainbow.json',colors:['#ff3d7f','#00b4d8','#ffb000']},
{id:'rainbow-pastel',name:'Rainbow Pastel',label:'Радужный · пастельный',file:'sleepy_regex_rainbow_pastel.json',colors:['#e9a9c6','#b8a7e8','#9bd4d2']},
{id:'palette-dark',name:'Palette Dark',label:'Палитра · тёмная',file:'sleepy_regex_palette_dark.json',colors:['#a98ad8','#65508e','#292238']},
{id:'palette-light',name:'Palette Light',label:'Палитра · светлая',file:'sleepy_regex_palette_light.json',colors:['#b69be8','#eee5fa','#fffaff']},
{id:'forest-dark-v2',name:'Forest Dark v2',label:'Лес · тёмный',file:'sleepy_regex_forest_dark_v2.json',colors:['#c49a6c','#8a9c62','#28352c']},
{id:'forest-light-v2',name:'Forest Light v2',label:'Лес · светлый',file:'sleepy_regex_forest_light_v2.json',colors:['#9a805a','#9aa97b','#f0f1e6']},
{id:'light-lilac',name:'Light Lilac',label:'Светлая сирень',file:'sleepy_regex_light_lilac.json',colors:['#b69ae2','#e9def8','#fffaff']},
{id:'original-violet',name:'Original Violet',label:'Оригинальный фиолетовый',file:'sleepy_regex_original_violet.json',colors:['#9c78d4','#51406e','#211a2d']},
{id:'mono-dark',name:'Mono Dark',label:'Монохром · тёмный',file:'sleepy_regex_mono_dark.json',colors:['#b7b2c4','#77727f','#24232a']},
{id:'mono-light',name:'Mono Light',label:'Монохром · светлый',file:'sleepy_regex_mono_light.json',colors:['#aaa4b5','#e9e7ed','#ffffff']},
{id:'nyan-cat',name:'Nyan Cat',label:'Специальная тема',file:'sleepy_regex_nyan_cat.json',colors:['#ff9fcb','#9d9cff','#8fe6e1']}
];
const DEFAULTS={activeTheme:null,previousTheme:null,selectedRegex:null,regexEnabled:false,injectedIds:[],version:1};
let context=null,state=null,modal=null,previewFrame=null,runtimeEnabled=true;
const assetCache=new Map();

function getState(){
 context=context||window.SillyTavern?.getContext?.();
 if(!context) throw new Error('SillyTavern context is not available');
 const all=context.extensionSettings||(context.extensionSettings={});
 all[EXTENSION_ID]={...DEFAULTS,...(all[EXTENSION_ID]||{})};
 state=all[EXTENSION_ID];
 if(!Array.isArray(state.injectedIds)) state.injectedIds=[];
 return state;
}
function notify(kind,message){
 const fn=window.toastr?.[kind];
 if(typeof fn==='function') fn(message); else console.log('[Sleepy Archive] '+message);
}
function save(){context?.saveSettingsDebounced?.();}
function makeId(){return context?.uuidv4?.()||(crypto.randomUUID?crypto.randomUUID():'sa-'+Date.now()+'-'+Math.random().toString(16).slice(2));}
function getTheme(id){return THEMES.find(x=>x.id===id)||null;}
async function loadPack(theme){
 if(!theme) throw new Error('Набор не выбран');
 if(!assetCache.has(theme.file)){
  const response=await fetch(new URL('./data/'+theme.file,import.meta.url));
  if(!response.ok) throw new Error('Не удалось загрузить '+theme.file+' ('+response.status+')');
  const data=await response.json();
  if(!Array.isArray(data)||!data.every(x=>x&&typeof x.findRegex==='string'&&typeof x.replaceString==='string')) throw new Error('Неверный формат Regex: '+theme.file);
  assetCache.set(theme.file,data);
 }
 return assetCache.get(theme.file);
}
function extractStyles(scripts){
 const styles=[];
 for(const script of scripts){
  const matches=String(script.replaceString||'').matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi);
  for(const match of matches){const css=match[1].trim();if(css&&!styles.includes(css))styles.push(css);}
 }
 return styles.join('\\n');
}
async function applyTheme(themeId,quiet=false){
 const theme=getTheme(themeId);
 if(!theme){removeTheme();return;}
 const scripts=await loadPack(theme),css=extractStyles(scripts);
 if(state.activeTheme&&state.activeTheme!==themeId) state.previousTheme=state.activeTheme;
 removeTheme();
 const style=document.createElement('style');style.id=STYLE_ID;style.dataset.sleepyArchive=theme.id;style.textContent=css;document.head.appendChild(style);
 document.documentElement.dataset.sleepyArchiveTheme=theme.id;
 state.activeTheme=theme.id;save();
 if(!quiet)notify('success','Оформление «'+theme.name+'» применено');
}
function removeTheme(){document.getElementById(STYLE_ID)?.remove();delete document.documentElement.dataset.sleepyArchiveTheme;}
function getGlobalRegexScripts(){
 const scripts=context?.extensionSettings?.regex;
 if(!Array.isArray(scripts)){context.extensionSettings.regex=[];return context.extensionSettings.regex;}
 return scripts;
}
function removeInjectedRegex(){
 const ids=new Set(state.injectedIds||[]);
 if(!ids.size)return;
 context.extensionSettings.regex=getGlobalRegexScripts().filter(x=>!ids.has(x.id));
 state.injectedIds=[];
}
async function applyRegexPack(themeId,quiet=false){
 const theme=getTheme(themeId);
 if(!theme)throw new Error('Сначала выбери набор Regex');
 if(context.extensionSettings.disabledExtensions?.includes('regex'))throw new Error('Встроенное расширение Regex в SillyTavern отключено. Включи его в панели Extensions.');
 const original=await loadPack(theme);
 removeInjectedRegex();
 const imported=original.map(script=>({...script,id:makeId(),scriptName:'[Sleepy Archive] '+(script.scriptName||'Regex script'),disabled:false,trimStrings:Array.isArray(script.trimStrings)?[...script.trimStrings]:[],placement:Array.isArray(script.placement)?[...script.placement]:[]}));
 getGlobalRegexScripts().push(...imported);
 state.injectedIds=imported.map(x=>x.id);state.selectedRegex=themeId;state.regexEnabled=true;save();
 await context.reloadCurrentChat?.();
 if(!quiet)notify('success','Regex-набор «'+theme.name+'» включён ('+imported.length+' правил)');
}
async function disableRegex(quiet=false){
 removeInjectedRegex();state.regexEnabled=false;save();await context.reloadCurrentChat?.();
 if(!quiet)notify('info','Sleepy Regex отключён');
}
async function activateSavedState(){
 getState();if(!runtimeEnabled)return;
 if(state.activeTheme){try{await applyTheme(state.activeTheme,true);}catch(e){console.error('[Sleepy Archive] Theme restore failed',e);}}
 if(state.regexEnabled&&state.selectedRegex){try{await applyRegexPack(state.selectedRegex,true);}catch(e){console.error('[Sleepy Archive] Regex restore failed',e);}}
}
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function previewHtml(theme,css){
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;padding:14px;background:#17131f;color:#e9e2f2;font:14px/1.5 system-ui,sans-serif}'+css+'.sa-demo{max-width:560px;margin:0 auto}.sa-note{font:11px system-ui;color:#b9abc9;text-align:center;margin:0 0 12px;letter-spacing:.08em}.se{padding:18px}.se-demo-title{font:17px Georgia,serif;text-align:center;margin:6px 0 12px}.se-demo-copy{font:14px/1.65 Georgia,serif}.se-demo-copy p{margin:8px 0}.se-demo-meta{display:flex;justify-content:space-between;gap:8px;font-size:11px;opacity:.8;margin-top:14px}.se-demo-info{margin-top:12px;padding:10px;border:1px solid currentColor;border-radius:10px;background:rgba(255,255,255,.08)}.se-demo-label{font-size:10px;letter-spacing:.15em;text-transform:uppercase;opacity:.75}</style></head><body><div class="sa-demo"><p class="sa-note">ПРЕДПРОСМОТР · '+esc(theme.name)+'</p><div class="se"><div class="se-hd"><i></i><span>☾ scene archive ☽</span><i></i></div><div class="se-demo-title">A quiet evening</div><div class="se-demo-copy"><p>Сумерки мягко опустились на старинную библиотеку. За высокими окнами мерцали первые звёзды.</p><p>«Кажется, сегодня мир решил немного помолчать».</p></div><div class="se-demo-info"><div class="se-demo-label">информация · пример</div><b>Место:</b> старая библиотека<br><b>Время:</b> 21:40 · вечер</div><div class="se-demo-meta"><span>✦ continuity</span><span>chapter 01 · moonlight</span></div></div></div></body></html>';
}
async function showPreview(id){
 const theme=getTheme(id);if(!theme||!previewFrame)return;
 try{previewFrame.srcdoc=previewHtml(theme,extractStyles(await loadPack(theme)));}
 catch(e){previewFrame.srcdoc='<body style="background:#17131f;color:#eee;padding:20px">'+esc(e.message)+'</body>';}
}
function setTab(tab){
 modal.querySelectorAll('[data-sa-tab]').forEach(x=>x.classList.toggle('active',x.dataset.saTab===tab));
 modal.querySelectorAll('[data-sa-view]').forEach(x=>x.hidden=x.dataset.saView!==tab);
}
function renderLibrary(){
 const list=modal.querySelector('#sa-theme-list');list.innerHTML='';
 THEMES.forEach(theme=>{
  const card=document.createElement('article');card.className='sa-theme-card';
  card.innerHTML='<div class="sa-swatch">'+theme.colors.map(c=>'<i style="background:'+c+'"></i>').join('')+'</div><div class="sa-theme-info"><strong>'+esc(theme.name)+'</strong><small>'+esc(theme.label)+'</small></div><button type="button" class="sa-apply" data-theme="'+theme.id+'">'+(state.activeTheme===theme.id?'Активно':'Применить')+'</button><button type="button" class="sa-preview-btn" data-preview="'+theme.id+'" aria-label="Предпросмотр">◉</button>';
  list.appendChild(card);
 });
 list.querySelectorAll('[data-theme]').forEach(b=>b.addEventListener('click',async()=>{try{await applyTheme(b.dataset.theme);renderLibrary();await showPreview(b.dataset.theme);}catch(e){notify('error',e.message);}}));
 list.querySelectorAll('[data-preview]').forEach(b=>b.addEventListener('click',()=>showPreview(b.dataset.preview)));
}
function renderRegexOptions(){
 const select=modal.querySelector('#sa-regex-select');
 select.innerHTML='<option value="">Не выбран</option>'+THEMES.map(t=>'<option value="'+t.id+'">'+esc(t.name)+'</option>').join('');
 select.value=state.selectedRegex||'';
 modal.querySelector('#sa-regex-state').textContent=state.regexEnabled?'Активен: '+(getTheme(state.selectedRegex)?.name||'неизвестный набор'):'Regex отключён';
}
function closeModal(){modal?.remove();modal=null;previewFrame=null;}
function openModal(){
 if(modal){modal.showModal();return;}getState();
 modal=document.createElement('dialog');modal.id='sleepy-archive-dialog';modal.className='sa-dialog';
 modal.innerHTML='<div class="sa-shell"><header class="sa-header"><div><span class="sa-kicker">☾ personal style library</span><h2>Sleepy Archive</h2><p>библиотека оформлений и regex-наборов</p></div><button type="button" class="sa-close" aria-label="Закрыть">×</button></header><nav class="sa-tabs"><button type="button" data-sa-tab="library" class="active">Оформления</button><button type="button" data-sa-tab="regex">Regex</button></nav><section data-sa-view="library" class="sa-view"><div class="sa-library-layout"><div><div class="sa-section-head"><b>Коллекция</b><small>выбери оформление и примени его</small></div><div id="sa-theme-list" class="sa-theme-list"></div></div><aside class="sa-preview"><div class="sa-section-head"><b>Предпросмотр</b><small>демонстрация · чат не изменяется</small></div><iframe title="Предпросмотр оформления" sandbox="" id="sa-preview-frame"></iframe></aside></div><div class="sa-bottom-actions"><button type="button" id="sa-restore-theme">Вернуть предыдущее оформление</button><button type="button" id="sa-clear-theme">Сбросить оформление</button></div></section><section data-sa-view="regex" class="sa-view" hidden><div class="sa-section-head"><b>Наборы Regex</b><small>одновременно активен только один набор Sleepy Archive</small></div><label class="sa-label" for="sa-regex-select">Выбрать набор</label><select id="sa-regex-select"></select><div class="sa-regex-actions"><button type="button" id="sa-regex-enable" class="sa-primary">Включить выбранный набор</button><button type="button" id="sa-regex-disable">Отключить Regex</button></div><p id="sa-regex-state" class="sa-status"></p><p class="sa-hint">Sleepy Archive добавляет свои правила в глобальный список Regex SillyTavern и удаляет только собственные правила. Другие пользовательские Regex не изменяются. Для работы должен быть включён встроенный модуль Regex.</p></section><footer class="sa-footer"><span>sleepy archive · v1.0.0</span><span>settings saved locally</span></footer></div>';
 document.body.appendChild(modal);previewFrame=modal.querySelector('#sa-preview-frame');
 modal.querySelector('.sa-close').addEventListener('click',closeModal);
 modal.querySelectorAll('[data-sa-tab]').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.saTab)));
 modal.querySelector('#sa-regex-enable').addEventListener('click',async()=>{const id=modal.querySelector('#sa-regex-select').value;if(!id){notify('warning','Сначала выбери Regex-набор');return;}try{await applyRegexPack(id);renderRegexOptions();}catch(e){notify('error',e.message);}});
 modal.querySelector('#sa-regex-disable').addEventListener('click',async()=>{try{await disableRegex();renderRegexOptions();}catch(e){notify('error',e.message);}});
 modal.querySelector('#sa-clear-theme').addEventListener('click',()=>{state.activeTheme=null;removeTheme();save();renderLibrary();notify('info','Оформление сброшено');});
 modal.querySelector('#sa-restore-theme').addEventListener('click',async()=>{if(!state.previousTheme){notify('info','Предыдущее оформление ещё не сохранено');return;}const old=state.activeTheme;try{await applyTheme(state.previousTheme);state.previousTheme=old;save();renderLibrary();}catch(e){notify('error',e.message);}});
 renderLibrary();renderRegexOptions();if(state.activeTheme)showPreview(state.activeTheme);
 modal.addEventListener('cancel',e=>{e.preventDefault();closeModal();});modal.showModal();
}
function installButton(){
 if(document.getElementById('sleepy-archive-open'))return true;
 const host=document.querySelector('#extensions_settings');if(!host)return false;
 const button=document.createElement('button');button.id='sleepy-archive-open';button.type='button';button.className='menu_button sa-open-button';
 button.innerHTML='<span class="sa-open-icon">☾</span><span>Sleepy Archive</span><span class="sa-open-arrow">↗</span>';
 button.addEventListener('click',openModal);host.prepend(button);return true;
}
function watchForHost(){
 if(installButton())return;
 const observer=new MutationObserver(()=>{if(installButton())observer.disconnect();});
 observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),30000);
}
export async function init(){getState();runtimeEnabled=true;watchForHost();await activateSavedState();}
export async function enable(){runtimeEnabled=true;watchForHost();await activateSavedState();}
export async function disable(){runtimeEnabled=false;removeTheme();removeInjectedRegex();save();document.getElementById('sleepy-archive-open')?.remove();closeModal();}
