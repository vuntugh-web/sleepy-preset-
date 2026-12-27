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
const DEFAULTS={activeTheme:null,previousTheme:null,selectedRegex:null,regexEnabled:false,injectedIds:[],contextCleanerEnabled:true,contextCleanerAge:10,telegramUrl:'https://t.me/katsuhosleep',version:2};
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

// Strip recognized Sleepy output blocks from the prompt copy only.
// The saved chat and all ordinary roleplay prose remain untouched.
function stripSleepyServiceBlocks(value){
 let text=String(value||'');
 const patterns=[
  /<sleepy_think\b[^>]*>[\s\S]*?<\/sleepy_think\s*>/gi,
  /<think_protocol\b[^>]*>[\s\S]*?<\/think_protocol\s*>/gi,
  /<infoblock\b[^>]*>[\s\S]*?<\/infoblock\s*>/gi,
  /<mini_info\b[^>]*>[\s\S]*?<\/mini_info\s*>/gi,
  /<readers\b[^>]*>[\s\S]*?<\/readers\s*>/gi,
  /<comments?\b[^>]*>[\s\S]*?<\/comments?\s*>/gi,
  /<tarot_scene_image\b[^>]*>[\s\S]*?<\/tarot_scene_image\s*>/gi,
  /\[TAROT:[\s\S]*?\[\/TAROT\]/gi,
  /\[MANGA:[\s\S]*?\[\/MANGA\]/gi,
  /^\s*\[(?:INFO|INFO_EN|MINI_INFO|READERS|CLOCK)[^\]\r\n]*\][^\r\n]*$/gim
 ];
 for(const pattern of patterns) text=text.replace(pattern,'');
 return text.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g,'\n\n').trim();
}

globalThis.sleepyArchiveContextInterceptor=async function(chat){
 try{
  const settings=getState();
  const age=Math.max(1,Number(settings.contextCleanerAge)||10);
  if(!settings.contextCleanerEnabled||!Array.isArray(chat)||chat.length<=age)return;
  const cutoff=Math.max(0,chat.length-age);
  for(let i=0;i<cutoff;i++){
   const message=chat[i];
   if(!message||message.is_user||message.is_system||typeof message.mes!=='string')continue;
   const cleaned=stripSleepyServiceBlocks(message.mes);
   if(cleaned!==message.mes){
    const copy=typeof structuredClone==='function'?structuredClone(message):{...message};
    copy.mes=cleaned;
    chat[i]=copy;
   }
  }
 }catch(error){console.error('[Sleepy Archive] Context Cleaner failed',error);}
};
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
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;padding:14px;background:#17131f;color:#e9e2f2;font:14px/1.5 system-ui,sans-serif}'+css+'.sa-demo{max-width:560px;margin:0 auto}.sa-note{font:11px system-ui;color:#b9abc9;text-align:center;margin:0 0 12px;letter-spacing:.08em}.se{padding:18px}.se-demo-title{font:17px Georgia,serif;text-align:center;margin:6px 0 12px}.se-demo-copy{font:14px/1.65 Georgia,serif}.se-demo-copy p{margin:8px 0}.se-demo-meta{display:flex;justify-content:space-between;gap:8px;font-size:11px;opacity:.8;margin-top:14px}.se-demo-info{margin-top:12px;padding:10px;border:1px solid currentColor;border-radius:10px;background:rgba(255,255,255,.08)}.se-demo-label{font-size:10px;letter-spacing:.15em;text-transform:uppercase;opacity:.75}</style></head><body><div class="sa-demo"><p class="sa-note">ПРЕДПРОСМОТР · '+esc(theme.name)+'</p><div class="se"><div class="se-hd"><i></i><span>SCENE ARCHIVE</span><i></i></div><div class="se-demo-title">A quiet evening</div><div class="se-demo-copy"><p>Сумерки мягко опустились на старинную библиотеку. За высокими окнами мерцали первые звёзды.</p><p>«Кажется, сегодня мир решил немного помолчать».</p></div><div class="se-demo-info"><div class="se-demo-label">информация · пример</div><b>Место:</b> старая библиотека<br><b>Время:</b> 21:40 · вечер</div><div class="se-demo-meta"><span>CONTINUITY</span><span>chapter 01 · moonlight</span></div></div></div></body></html>';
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
 const activeLabel=modal.querySelector('#sa-active-theme');if(activeLabel)activeLabel.textContent=getTheme(state.activeTheme)?.name||'Not selected';
 const list=modal.querySelector('#sa-theme-list');list.innerHTML='';
 THEMES.forEach(theme=>{
  const card=document.createElement('article');card.className='sa-theme-card';
  card.innerHTML='<div class="sa-swatch">'+theme.colors.map(c=>'<i style="background:'+c+'"></i>').join('')+'</div><div class="sa-theme-info"><strong>'+esc(theme.name)+'</strong><small>'+esc(theme.label)+'</small></div><button type="button" class="sa-apply" data-theme="'+theme.id+'">'+(state.activeTheme===theme.id?'Активно':'Применить')+'</button><button type="button" class="sa-preview-btn" data-preview="'+theme.id+'" aria-label="Предпросмотр">VIEW</button>';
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
function openTelegram(){
 let url=state.telegramUrl||'';
 if(!url){
  url=window.prompt('Вставь ссылку на Telegram-канал Sleepy:');
  if(!url)return;
  url=url.trim();
  if(!/^https?:\/\/(t\.me|telegram\.me)\//i.test(url)){notify('warning','Нужна ссылка формата https://t.me/channel_name');return;}
  state.telegramUrl=url;save();
 }
 window.open(url,'_blank','noopener,noreferrer');
}
function openModal(){
 if(modal){modal.showModal();return;}getState();
 modal=document.createElement('dialog');modal.id='sleepy-archive-dialog';modal.className='sa-dialog';
 modal.innerHTML='<div class="sa-shell"><header class="sa-header"><div class="sa-brand"><span class="sa-kicker">SLEEPY PRESET · EXTENSION</span><h2>Sleepy Archive</h2><p>Theme library and Regex manager</p></div><div class="sa-header-actions"><button type="button" class="sa-telegram-button" id="sa-telegram" aria-label="Telegram channel" title="Telegram channel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 3.5 18.2 20c-.25 1.16-.92 1.45-1.86.9l-5.15-3.8-2.48 2.38c-.28.28-.52.52-1.07.52l.38-5.24 9.54-8.62c.42-.38-.09-.59-.65-.21L5.12 13.3.06 11.72c-1.1-.34-1.12-1.1.23-1.62L20.1 2.46c.92-.34 1.72.22 1.4 1.04Z"/></svg><span>Telegram</span></button><button type="button" class="sa-close" aria-label="Закрыть">×</button></div></header><div class="sa-dashboard"><article class="sa-info-card"><span class="sa-card-label">CURRENT VERSION</span><strong>Sleepy Archive 1.1.0</strong><small>Extension interface and context tools</small></article><article class="sa-info-card"><span class="sa-card-label">ACTIVE THEME</span><strong id="sa-active-theme">'+esc(getTheme(state.activeTheme)?.name||'Not selected')+'</strong><small>Appearance pack</small></article><article class="sa-info-card"><span class="sa-card-label">CONTEXT CLEANER</span><strong>Enabled · 10 messages</strong><small>Service blocks excluded from prompt history</small></article></div><nav class="sa-tabs"><button type="button" data-sa-tab="library" class="active">Оформления</button><button type="button" data-sa-tab="regex">Regex</button><button type="button" data-sa-tab="guide">Regex Guide</button></nav><section data-sa-view="library" class="sa-view"><div class="sa-library-layout"><div><div class="sa-section-head"><b>Коллекция оформлений</b><small>Выбери тему для сообщений и примени её</small></div><div id="sa-theme-list" class="sa-theme-list"></div></div><aside class="sa-preview"><div class="sa-section-head"><b>Предпросмотр</b><small>Демонстрация · история чата не изменяется</small></div><iframe title="Предпросмотр оформления" sandbox="" id="sa-preview-frame"></iframe></aside></div><div class="sa-bottom-actions"><button type="button" id="sa-restore-theme">Вернуть предыдущее оформление</button><button type="button" id="sa-clear-theme">Сбросить оформление</button></div></section><section data-sa-view="regex" class="sa-view" hidden><div class="sa-section-head"><b>Менеджер Regex</b><small>Одновременно активен только один набор Sleepy Archive</small></div><label class="sa-label" for="sa-regex-select">Выбрать оформление</label><select id="sa-regex-select"></select><div class="sa-regex-actions"><button type="button" id="sa-regex-enable" class="sa-primary">Применить набор</button><button type="button" id="sa-regex-disable">Отключить Sleepy Regex</button></div><p id="sa-regex-state" class="sa-status"></p><p class="sa-hint">Расширение добавляет свои правила в глобальный список Regex SillyTavern и удаляет только собственные правила. Остальные пользовательские Regex не изменяются. Встроенное расширение Regex должно быть включено.</p></section><section data-sa-view="guide" class="sa-view" hidden><div class="sa-guide"><div class="sa-section-head"><b>Regex Guide</b><small>Настройка и использование оформлений Sleepy</small></div><article class="sa-guide-card"><span class="sa-step">01</span><div><h3>Включи встроенный Regex</h3><p>Открой SillyTavern → Extensions и убедись, что системное расширение Regex включено. Sleepy Archive использует его механизм обработки сообщений.</p></div></article><article class="sa-guide-card"><span class="sa-step">02</span><div><h3>Выбери набор</h3><p>Перейди во вкладку Regex, выбери нужную тему из списка и нажми «Применить набор». Одновременно применяется один набор Sleepy Archive.</p></div></article><article class="sa-guide-card"><span class="sa-step">03</span><div><h3>Поменяй или отключи оформление</h3><p>Чтобы сменить тему, выбери другую и примени её. Чтобы убрать правила Sleepy Archive, нажми «Отключить Sleepy Regex». Другие твои Regex останутся нетронутыми.</p></div></article><article class="sa-guide-card"><span class="sa-step">04</span><div><h3>Если оформление не работает</h3><p>Проверь, включён ли встроенный Regex, повторно примени набор и перезагрузи текущий чат. Если проблема сохраняется, проверь конфликты с другими Regex, меняющими те же блоки.</p></div></article><p class="sa-guide-note">Полная инструкция: <a href="https://github.com/vuntugh-web/sleepy-preset-/blob/main/docs/regex-guide.md" target="_blank" rel="noopener noreferrer">документация Regex на GitHub</a>.</p></div></section><footer class="sa-footer"><span>SLEEPY ARCHIVE · v1.1.0</span><span>Settings saved locally</span></footer></div>';
 document.body.appendChild(modal);previewFrame=modal.querySelector('#sa-preview-frame');
 modal.querySelector('.sa-close').addEventListener('click',closeModal);
 modal.querySelectorAll('[data-sa-tab]').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.saTab)));
 modal.querySelector('#sa-regex-enable').addEventListener('click',async()=>{const id=modal.querySelector('#sa-regex-select').value;if(!id){notify('warning','Сначала выбери Regex-набор');return;}try{await applyRegexPack(id);renderRegexOptions();}catch(e){notify('error',e.message);}});
 modal.querySelector('#sa-regex-disable').addEventListener('click',async()=>{try{await disableRegex();renderRegexOptions();}catch(e){notify('error',e.message);}});
 modal.querySelector('#sa-clear-theme').addEventListener('click',()=>{state.activeTheme=null;removeTheme();save();renderLibrary();notify('info','Оформление сброшено');});
 modal.querySelector('#sa-restore-theme').addEventListener('click',async()=>{if(!state.previousTheme){notify('info','Предыдущее оформление ещё не сохранено');return;}const old=state.activeTheme;try{await applyTheme(state.previousTheme);state.previousTheme=old;save();renderLibrary();}catch(e){notify('error',e.message);}});
 modal.querySelector('#sa-telegram').addEventListener('click',openTelegram);
 renderLibrary();renderRegexOptions();if(state.activeTheme)showPreview(state.activeTheme);
 modal.addEventListener('cancel',e=>{e.preventDefault();closeModal();});modal.showModal();
}
function installButton(){
 if(document.getElementById('sleepy-archive-open'))return true;
 const host=document.querySelector('#extensions_settings');if(!host)return false;
 const button=document.createElement('button');button.id='sleepy-archive-open';button.type='button';button.className='menu_button sa-open-button';
 button.innerHTML='<span class="sa-open-mark" aria-hidden="true"></span><span>Sleepy Archive</span><span class="sa-open-arrow" aria-hidden="true">OPEN</span>';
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
