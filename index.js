const EXTENSION_ID = 'sleepy_archive';
const STYLE_ID = 'sleepy-archive-theme-style';
const CURRENT_SETTINGS_VERSION = 3;

const THEMES = [
 {id:'rainbow-bright',name:'Rainbow Bright',label:'Радужный · яркий',file:'sleepy_regex_rainbow_bright.json',colors:['#ff4f91','#ffb347','#56c9b5']},
 {id:'rainbow-alt',name:'Rainbow Bright v2',label:'Радужный · альтернативный вариант',file:'sleepy_regex_rainbow.json',colors:['#ff3d7f','#00b4d8','#ffb000']},
 {id:'rainbow-pastel',name:'Rainbow Pastel',label:'Радужный · пастельный',file:'sleepy_regex_rainbow_pastel.json',colors:['#e9a9c6','#b8a7e8','#9bd4d2']},
 {id:'palette-dark',name:'Palette Dark',label:'Палитра · тёмная',file:'sleepy_regex_palette_dark.json',colors:['#d94a5a','#8f2638','#29171f']},
 {id:'palette-light',name:'Palette Light',label:'Палитра · светлая',file:'sleepy_regex_palette_light.json',colors:['#e58b96','#f4c8ce','#fff7f8']},
 {id:'forest-dark-v2',name:'Forest Dark v2',label:'Лес · тёмный',file:'sleepy_regex_forest_dark_v2.json',colors:['#c49a6c','#8a9c62','#28352c']},
 {id:'forest-light-v2',name:'Forest Light v2',label:'Лес · светлый',file:'sleepy_regex_forest_light_v2.json',colors:['#9a805a','#9aa97b','#f0f1e6']},
 {id:'light-lilac',name:'Light Lilac',label:'Светлая сирень',file:'sleepy_regex_light_lilac.json',colors:['#b69ae2','#e9def8','#fffaff']},
 {id:'original-violet',name:'Original Violet',label:'Оригинальный фиолетовый',file:'sleepy_regex_original_violet.json',colors:['#9c78d4','#51406e','#211a2d']},
 {id:'mono-dark',name:'Mono Dark',label:'Монохром · тёмный',file:'sleepy_regex_mono_dark.json',colors:['#b7b2c4','#77727f','#24232a']},
 {id:'mono-light',name:'Mono Light',label:'Монохром · светлый',file:'sleepy_regex_mono_light.json',colors:['#aaa4b5','#e9e7ed','#ffffff']},
 {id:'forest-light-new',name:'Forest Light New',label:'Лес · светлый · новый вариант',file:'sleepy_regex_forest_light_new.json',colors:['#a4b58a','#d7dfc5','#f3f0df']},
 {id:'forest-dark-new',name:'Forest Dark New',label:'Лес · тёмный · новый вариант',file:'sleepy_regex_forest_dark_new.json',colors:['#b8a078','#6f8567','#202b25']},
 {id:'light-lilac-new',name:'Light Lilac New',label:'Светлая сирень · новый вариант',file:'sleepy_regex_light_lilac_new.json',colors:['#c3a8e8','#e9def8','#fffaff']},
 {id:'rainbow-pastel-new',name:'Rainbow Pastel New',label:'Радужный · пастельный · новый вариант',file:'sleepy_regex_rainbow_pastel_new.json',colors:['#f0a9c8','#b9b0eb','#9bd9cf']},
 {id:'palette-vintage-new',name:'Palette Vintage',label:'Палитра · винтажная',file:'sleepy_regex_palette_vintage_new.json',colors:['#bd8c68','#d3b98c','#6e7961']},
 {id:'mono-dark-new',name:'Mono Dark New',label:'Монохром · тёмный · новый вариант',file:'sleepy_regex_mono_dark_new.json',colors:['#b9b4c2','#77717f','#24232a']},
 {id:'mono-light-new',name:'Mono Light New',label:'Монохром · светлый · новый вариант',file:'sleepy_regex_mono_light_new.json',colors:['#aaa4b5','#e9e7ed','#ffffff']},
 {id:'rainbow-bright-new',name:'Rainbow Bright New',label:'Радужный · яркий · новый вариант',file:'sleepy_regex_rainbow_bright_new.json',colors:['#ff4f91','#ffb347','#56c9b5']}
];

const DEFAULTS = {
 activeTheme:null, previousTheme:null, selectedRegex:null, regexEnabled:false,
 injectedIds:[], contextCleanerEnabled:true, contextCleanerAge:10,
 telegramUrl:'https://t.me/katsuhosleep', version:CURRENT_SETTINGS_VERSION
};
let context=null, state=null, modal=null, previewFrame=null, runtimeEnabled=true;
const assetCache = new Map();

function getState() {
 context = context || window.SillyTavern?.getContext?.();
 if (!context) throw new Error('Контекст SillyTavern недоступен.');
 const settings = context.extensionSettings || (context.extensionSettings = {});
 const saved = settings[EXTENSION_ID] || {};
 const oldVersion = Number(saved.version || 1);
 state = {...DEFAULTS, ...saved};
 if (!Array.isArray(state.injectedIds)) state.injectedIds = [];
 state.contextCleanerAge = clampAge(state.contextCleanerAge);
 if (oldVersion < 3) {
  state.contextCleanerEnabled = saved.contextCleanerEnabled !== false;
  state.version = CURRENT_SETTINGS_VERSION;
  settings[EXTENSION_ID] = state;
  context.saveSettingsDebounced?.();
 } else {
  state.version = CURRENT_SETTINGS_VERSION;
  settings[EXTENSION_ID] = state;
 }
 return state;
}
function clampAge(value) {
 const n = Number.parseInt(value, 10);
 return Number.isFinite(n) ? Math.min(100, Math.max(1, n)) : 10;
}
function save() { context?.saveSettingsDebounced?.(); }
function notify(kind, message) {
 const fn = window.toastr?.[kind];
 if (typeof fn === 'function') fn(message);
 else console[kind === 'error' ? 'error' : 'log']('[Sleepy Archive] ' + message);
}
function makeId() {
 return context?.uuidv4?.() || (globalThis.crypto?.randomUUID?.() || 'sa-' + Date.now() + '-' + Math.random().toString(16).slice(2));
}
function getTheme(id) { return THEMES.find(theme => theme.id === id) || null; }

function parseRegexLiteral(source) {
 const value = String(source || '').trim();
 if (value.startsWith('/') && value.lastIndexOf('/') > 0) {
  const end = value.lastIndexOf('/');
  const pattern = value.slice(1, end);
  const flags = value.slice(end + 1);
  return new RegExp(pattern, flags);
 }
 return new RegExp(value);
}
function validatePack(data, filename) {
 if (!Array.isArray(data) || data.length === 0) throw new Error('Файл ' + filename + ': набор пуст или имеет неверный формат.');
 const ids = new Set();
 data.forEach((script, index) => {
  if (!script || typeof script !== 'object') throw new Error('Правило ' + (index + 1) + ': ожидался объект.');
  if (typeof script.findRegex !== 'string' || !script.findRegex.trim()) throw new Error('Правило ' + (index + 1) + ': отсутствует findRegex.');
  if (typeof script.replaceString !== 'string') throw new Error('Правило ' + (index + 1) + ': replaceString должен быть строкой.');
  try { parseRegexLiteral(script.findRegex); }
  catch (error) { throw new Error('Ошибка регулярного выражения в правиле ' + (index + 1) + ': ' + error.message); }
  if (script.id && ids.has(script.id)) throw new Error('Повторяющийся ID в правиле ' + (index + 1) + '.');
  if (script.id) ids.add(script.id);
  if (script.placement != null && !Array.isArray(script.placement)) throw new Error('Некорректный placement в правиле ' + (index + 1) + '.');
 });
 return data;
}
async function loadPack(theme) {
 if (!theme) throw new Error('Набор не выбран.');
 if (!assetCache.has(theme.file)) {
  const response = await fetch(new URL('./data/' + theme.file, import.meta.url));
  if (!response.ok) throw new Error('Не удалось загрузить ' + theme.file + ' (' + response.status + ').');
  const data = validatePack(await response.json(), theme.file);
  assetCache.set(theme.file, data);
 }
 return assetCache.get(theme.file);
}
function extractStyles(scripts) {
 const styles = [];
 for (const script of scripts) {
  for (const match of String(script.replaceString || '').matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
   const css = match[1].trim();
   if (css && !styles.includes(css)) styles.push(css);
  }
 }
 return styles.join('\n');
}
function removeTheme() {
 document.getElementById(STYLE_ID)?.remove();
 delete document.documentElement.dataset.sleepyArchiveTheme;
}
let selectionRequest = 0;

function installThemeStyles(theme, scripts) {
 const css = extractStyles(scripts);
 if (!css) throw new Error('В выбранном наборе не найден CSS оформления.');
 const previous = state.activeTheme;
 const style = document.createElement('style');
 style.id = STYLE_ID;
 style.dataset.sleepyArchive = theme.id;
 style.textContent = css;
 removeTheme();
 document.head.appendChild(style);
 document.documentElement.dataset.sleepyArchiveTheme = theme.id;
 if (previous && previous !== theme.id) state.previousTheme = previous;
 state.activeTheme = theme.id;
}

async function applySelection(themeId, quiet=false, includeRegex=true, reloadChat=true) {
 const request = ++selectionRequest;
 const theme = getTheme(themeId);
 if (!theme) throw new Error('Оформление или Regex-набор не найден.');
 const scripts = await loadPack(theme);
 if (request !== selectionRequest) return false;

 let imported = null;
 let conflicts = 0;
 if (includeRegex) {
  if (context.extensionSettings.disabledExtensions?.includes('regex')) {
   throw new Error('Встроенное расширение Regex в SillyTavern отключено. Включи его в панели Extensions.');
  }
  conflicts = findConflicts(scripts);
  imported = scripts.map(script => ({
   ...script,
   id:makeId(),
   scriptName:'[Sleepy Archive] ' + (script.scriptName || 'Regex script'),
   sleepyArchiveOwned:true,
   disabled:false,
   trimStrings:Array.isArray(script.trimStrings) ? [...script.trimStrings] : [],
   placement:Array.isArray(script.placement) ? [...script.placement] : []
  }));
 }

 // All resources are loaded and validated before replacing the current selection.
 if (request !== selectionRequest) return false;
 installThemeStyles(theme, scripts);
 if (includeRegex) {
  removeInjectedRegex();
  getGlobalRegexScripts().push(...imported);
  state.injectedIds = imported.map(script => script.id);
  state.selectedRegex = themeId;
  state.regexEnabled = true;
 }
 save();

 // Startup restoration must not reload or redirect the active chat.
  if (includeRegex && reloadChat) await context.reloadCurrentChat?.();
 if (!quiet) {
  if (includeRegex) {
   const suffix = conflicts ? ' Совпадающих с пользовательскими правилами: ' + conflicts + '.' : '';
   notify(conflicts ? 'warning' : 'success', 'Оформление и набор «' + theme.name + '» применены: ' + imported.length + ' правил.' + suffix);
  } else {
   notify('success', 'Оформление «' + theme.name + '» применено.');
  }
 }
 return true;
}

async function applyTheme(themeId, quiet=false) {
 return applySelection(themeId, quiet, true);
}
async function applyRegexPack(themeId, quiet=false) {
 return applySelection(themeId, quiet, true);
}
function getGlobalRegexScripts() {
 const scripts = context?.extensionSettings?.regex;
 if (!Array.isArray(scripts)) {
  if (!context) throw new Error('Контекст SillyTavern недоступен.');
  context.extensionSettings.regex = [];
  return context.extensionSettings.regex;
 }
 return scripts;
}
function isOwnedRegex(script, ids) {
 return !!script && (
  ids.has(script.id) ||
  script.sleepyArchiveOwned === true ||
  String(script.scriptName || '').startsWith('[Sleepy Archive] ')
 );
}
function removeInjectedRegex() {
 const ids = new Set(state.injectedIds || []);
 context.extensionSettings.regex = getGlobalRegexScripts().filter(script => !isOwnedRegex(script, ids));
 state.injectedIds = [];
}
function findConflicts(scripts) {
 const own = new Set(state.injectedIds || []);
 const external = getGlobalRegexScripts().filter(script => script?.id && !isOwnedRegex(script, own));
 const keys = new Set(external.map(script => String(script.findRegex || '').trim()).filter(Boolean));
 return scripts.filter(script => keys.has(String(script.findRegex || '').trim())).length;
}

async function disableRegex(quiet=false) {
 removeInjectedRegex();
 state.regexEnabled = false;
 save();
 await context.reloadCurrentChat?.();
 if (!quiet) notify('info', 'Sleepy Regex отключён. Остальные правила не затронуты.');
}
function restoreSavedState() {
 getState();
 if (!runtimeEnabled) return;
 const themeId = state.regexEnabled && state.selectedRegex ? state.selectedRegex : state.activeTheme;
 if (!themeId) return;
 const includeRegex = !!(state.regexEnabled && state.selectedRegex);
 applySelection(themeId, true, includeRegex, false).catch(error => {
  if (includeRegex) {
   state.regexEnabled = false;
   state.injectedIds = [];
  } else {
   state.activeTheme = null;
  }
  save();
  notify('error', 'Не удалось восстановить выбранное оформление: ' + error.message);
 });
}

// Removes only recognized Sleepy service metadata from the prompt copy.
// Visible chat history and ordinary roleplay text are not edited.
function stripSleepyServiceBlocks(value) {
 let text = String(value || '');
 const patterns = [
  /<sleepy_think\b[^>]*>[\s\S]*?<\/sleepy_think\s*>/gi,
  /<think_protocol\b[^>]*>[\s\S]*?<\/think_protocol\s*>/gi,
  /<infoblock\b[^>]*>[\s\S]*?<\/infoblock\s*>/gi,
  /<mini_info\b[^>]*>[\s\S]*?<\/mini_info\s*>/gi,
  /<readers\b[^>]*>[\s\S]*?<\/readers\s*>/gi,
  /<comments?\b[^>]*>[\s\S]*?<\/comments?\s*>/gi,
  /<tarot_scene_image\b[^>]*>[\s\S]*?<\/tarot_scene_image\s*>/gi,
  /\[TAROT:[\s\S]*?\[\/TAROT\]/gi,
  /\[MANGA:[\s\S]*?\[\/MANGA\]/gi,
  /^\s*\[(?:INFO|INFO_EN|MINI_INFO|MINI|MINI_EN|READERS|CLOCK):?[^\]\r\n]*\][^\r\n]*$/gim
 ];
 for (const pattern of patterns) text = text.replace(pattern, '');
 return text.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n').trim();
}
globalThis.sleepyArchiveContextInterceptor = async function(chat) {
 try {
  const settings = getState();
  if (!settings.contextCleanerEnabled || !Array.isArray(chat)) return;
  const age = clampAge(settings.contextCleanerAge);
  if (chat.length <= age) return;
  const cutoff = Math.max(0, chat.length - age);
  for (let i = 0; i < cutoff; i++) {
   const message = chat[i];
   if (!message || message.is_user || message.is_system || typeof message.mes !== 'string') continue;
   const cleaned = stripSleepyServiceBlocks(message.mes);
   if (cleaned !== message.mes) {
    const copy = typeof structuredClone === 'function' ? structuredClone(message) : {...message};
    copy.mes = cleaned;
    chat[i] = copy;
   }
  }
 } catch (error) { console.error('[Sleepy Archive] Context Cleaner failed', error); }
};

function esc(value) {
 return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function previewHtml(theme, css) {
 return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;padding:14px;background:#17131f;color:#e9e2f2;font:14px/1.5 system-ui,sans-serif}'+css+'.sa-demo{max-width:560px;margin:0 auto}.sa-note{font:10px system-ui;color:#b9abc9;text-align:center;margin:0 0 12px;letter-spacing:.12em}.se{padding:18px}.se-demo-title{font:17px Georgia,serif;text-align:center;margin:6px 0 12px}.se-demo-copy{font:14px/1.65 Georgia,serif}.se-demo-copy p{margin:8px 0}.se-demo-info{margin-top:12px;padding:10px;border:1px solid currentColor;border-radius:10px;background:rgba(255,255,255,.08)}</style></head><body><div class="sa-demo"><p class="sa-note">ПРЕДПРОСМОТР · '+esc(theme.name)+'</p><div class="se"><div class="se-hd"><i></i><span>SCENE ARCHIVE</span><i></i></div><div class="se-demo-title">A quiet evening</div><div class="se-demo-copy"><p>Сумерки мягко опустились на старинную библиотеку. За высокими окнами мерцали первые звёзды.</p><p>«Кажется, сегодня мир решил немного помолчать».</p></div><div class="se-demo-info"><b>Место:</b> старая библиотека<br><b>Время:</b> 21:40 · вечер</div></div></div></body></html>';
}
async function showPreview(id) {
 const theme = getTheme(id);
 if (!theme || !previewFrame) return;
 try { previewFrame.srcdoc = previewHtml(theme, extractStyles(await loadPack(theme))); }
 catch (error) { previewFrame.srcdoc = '<body style="background:#17131f;color:#eee;padding:20px">' + esc(error.message) + '</body>'; }
}
function setTab(tab) {
 modal.querySelectorAll('[data-sa-tab]').forEach(button => button.classList.toggle('active', button.dataset.saTab === tab));
 modal.querySelectorAll('[data-sa-view]').forEach(view => view.hidden = view.dataset.saView !== tab);
}
function closeModal() { modal?.remove(); modal = null; previewFrame = null; }
function openTelegram() {
 let url = state.telegramUrl || '';
 if (!url) {
  url = window.prompt('Вставь ссылку на Telegram-канал:');
  if (!url) return;
  url = url.trim();
  if (!/^https?:\/\/(t\.me|telegram\.me)\//i.test(url)) { notify('warning', 'Нужна ссылка формата https://t.me/channel_name'); return; }
  state.telegramUrl = url; save();
 }
 window.open(url, '_blank', 'noopener,noreferrer');
}
function getThemeColorGroup(theme) {
 if (theme.id.startsWith('rainbow')) return 'Радужные';
 if (theme.id.startsWith('forest')) return 'Зелёные';
 if (theme.id.startsWith('light-lilac') || theme.id === 'original-violet') return 'Сиреневые и фиолетовые';
 if (theme.id.startsWith('mono')) return 'Монохромные';
 if (theme.id.startsWith('palette-vintage')) return 'Природные и винтажные';
 if (theme.id.startsWith('palette')) return 'Розовые и красные';
 return 'Другие';
}
function getThemeMode(theme) {
 if (theme.id.includes('dark')) return 'Тёмная';
 if (theme.id.includes('light') || theme.id.includes('pastel')) return 'Светлая';
 if (theme.id.includes('bright')) return 'Яркая';
 if (theme.id.includes('vintage')) return 'Светлая';
 return 'Смешанная';
}
function renderLibrary() {
 const activeLabel = modal.querySelector('#sa-active-theme');
 if (activeLabel) activeLabel.textContent = getTheme(state.activeTheme)?.name || 'Не выбрано';
 const list = modal.querySelector('#sa-theme-list');
 const colorFilter = modal.querySelector('#sa-theme-color');
 const modeFilter = modal.querySelector('#sa-theme-mode');
 const colorValue = colorFilter?.value || 'all';
 const modeValue = modeFilter?.value || 'all';
 list.innerHTML = '';
 const groups = new Map();
 const order = ['Розовые и красные','Зелёные','Сиреневые и фиолетовые','Монохромные','Природные и винтажные','Радужные','Другие'];
 const filtered = THEMES.filter(theme =>
  (colorValue === 'all' || getThemeColorGroup(theme) === colorValue) &&
  (modeValue === 'all' || getThemeMode(theme) === modeValue)
 );
 filtered.forEach(theme => {
  const group = getThemeColorGroup(theme);
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group).push(theme);
 });
 order.forEach(group => {
  const themes = groups.get(group);
  if (!themes?.length) return;
  const heading = document.createElement('div');
  heading.className = 'sa-theme-group-title';
  heading.textContent = group;
  list.appendChild(heading);
  themes.forEach(theme => {
   const card = document.createElement('article');
   card.className = 'sa-theme-card';
   card.innerHTML = '<div class="sa-swatch">' + theme.colors.map(color => '<i style="background:'+color+'"></i>').join('') + '</div><div class="sa-theme-info"><strong>'+esc(theme.name)+'</strong><small>'+esc(theme.label)+' · '+getThemeMode(theme).toLowerCase()+'</small></div><button type="button" class="sa-apply" data-theme="'+theme.id+'">'+(state.activeTheme===theme.id?'Активно':'Применить')+'</button><button type="button" class="sa-preview-btn" data-preview="'+theme.id+'">Просмотр</button>';
   list.appendChild(card);
  });
 });
 if (!filtered.length) list.innerHTML = '<p class="sa-empty">По этим фильтрам тем не найдено.</p>';
 list.querySelectorAll('[data-theme]').forEach(button => button.addEventListener('click', async () => {
  button.disabled = true;
  try { await applySelection(button.dataset.theme, false, true); renderLibrary(); renderRegexOptions(); await showPreview(button.dataset.theme); }
  catch (error) { notify('error', error.message); }
  finally { button.disabled = false; }
 }));
 list.querySelectorAll('[data-preview]').forEach(button => button.addEventListener('click', () => showPreview(button.dataset.preview)));
}
function renderRegexOptions() {
 const select = modal.querySelector('#sa-regex-select');
 select.innerHTML = '<option value="">Не выбран</option>' + THEMES.map(theme => '<option value="'+theme.id+'">'+esc(theme.name)+'</option>').join('');
 select.value = state.selectedRegex || '';
 const count = (state.injectedIds || []).length;
 modal.querySelector('#sa-regex-state').textContent = state.regexEnabled ? 'Активен: '+(getTheme(state.selectedRegex)?.name || 'неизвестный набор')+' · '+count+' правил' : 'Sleepy Regex отключён';
}
function renderCleaner() {
 modal.querySelector('#sa-cleaner-enabled').checked = !!state.contextCleanerEnabled;
 modal.querySelector('#sa-cleaner-age').value = String(clampAge(state.contextCleanerAge));
 modal.querySelector('#sa-cleaner-state').textContent = state.contextCleanerEnabled
  ? 'Очистка включена. Служебные блоки удаляются только из копии истории, передаваемой модели.'
  : 'Очистка отключена. История передаётся без изменений.';
 modal.querySelector('#sa-cleaner-age-value').textContent = clampAge(state.contextCleanerAge) + ' последних сообщений сохраняются без очистки.';
}
function openModal() {
 if (modal) { modal.showModal(); return; }
 getState();
 modal = document.createElement('dialog');
 modal.id = 'sleepy-archive-dialog';
 modal.className = 'sa-dialog';
 modal.innerHTML = '<div class="sa-shell"><header class="sa-header"><div class="sa-brand"><span class="sa-kicker">SLEEPY PRESET · EXTENSION</span><h2>Sleepy Archive</h2><p>Библиотека оформлений и инструменты контекста</p></div><div class="sa-header-actions"><button type="button" class="sa-telegram-button" id="sa-telegram">Telegram</button><button type="button" class="sa-close" aria-label="Закрыть">×</button></div></header><div class="sa-dashboard"><article class="sa-info-card"><span class="sa-card-label">ВЕРСИЯ</span><strong>Sleepy Archive 1.2.1</strong><small>Менеджер оформлений и Regex</small></article><article class="sa-info-card"><span class="sa-card-label">АКТИВНОЕ ОФОРМЛЕНИЕ</span><strong id="sa-active-theme">'+esc(getTheme(state.activeTheme)?.name || 'Не выбрано')+'</strong><small>Библиотека тем</small></article><article class="sa-info-card"><span class="sa-card-label">CONTEXT CLEANER</span><strong id="sa-cleaner-summary"></strong><small>Очистка служебных блоков в контексте</small></article></div><nav class="sa-tabs"><button type="button" data-sa-tab="library" class="active">Оформления</button><button type="button" data-sa-tab="regex">Regex</button><button type="button" data-sa-tab="cleaner">Context Cleaner</button><button type="button" data-sa-tab="guide">Инструкция</button></nav><section data-sa-view="library" class="sa-view"><div class="sa-library-layout"><div><div class="sa-section-head"><b>Коллекция оформлений</b><small>Фильтруй темы по цвету и типу палитры</small></div><div class="sa-theme-filters"><label><span>Цветовая группа</span><select id="sa-theme-color"><option value="all">Все цвета</option><option>Розовые и красные</option><option>Зелёные</option><option>Сиреневые и фиолетовые</option><option>Монохромные</option><option>Природные и винтажные</option><option>Радужные</option></select></label><label><span>Освещение</span><select id="sa-theme-mode"><option value="all">Любая тема</option><option>Тёмная</option><option>Светлая</option><option>Яркая</option><option>Смешанная</option></select></label><button type="button" id="sa-theme-reset">Сбросить</button></div><div id="sa-theme-list" class="sa-theme-list"></div></div><aside class="sa-preview"><div class="sa-section-head"><b>Предпросмотр</b><small>История чата не изменяется</small></div><iframe title="Предпросмотр оформления" sandbox="" id="sa-preview-frame"></iframe></aside></div><div class="sa-bottom-actions"><button type="button" id="sa-restore-theme">Вернуть предыдущее</button><button type="button" id="sa-clear-theme">Сбросить оформление</button></div></section><section data-sa-view="regex" class="sa-view" hidden><div class="sa-section-head"><b>Менеджер Regex</b><small>Одновременно активен один набор Sleepy Archive</small></div><label class="sa-label" for="sa-regex-select">Набор оформления</label><select id="sa-regex-select"></select><div class="sa-regex-actions"><button type="button" id="sa-regex-enable" class="sa-primary">Применить набор</button><button type="button" id="sa-regex-disable">Отключить Sleepy Regex</button></div><p id="sa-regex-state" class="sa-status"></p><p class="sa-hint">Перед импортом расширение проверяет JSON и синтаксис регулярных выражений. При совпадениях с пользовательскими Regex появится предупреждение. Удаляются только правила, добавленные Sleepy Archive.</p></section><section data-sa-view="cleaner" class="sa-view" hidden><div class="sa-cleaner-panel"><div class="sa-section-head"><b>Очистка контекста</b><small>Управление служебными блоками Sleepy, которые не должны занимать контекст модели</small></div><label class="sa-toggle-row"><span><strong>Включить Context Cleaner</strong><small>Видимая история переписки не изменяется.</small></span><input id="sa-cleaner-enabled" type="checkbox"></label><div class="sa-cleaner-setting"><label for="sa-cleaner-age">Последние сообщения без очистки</label><input id="sa-cleaner-age" type="number" min="1" max="100" step="1"><small id="sa-cleaner-age-value"></small></div><p id="sa-cleaner-state" class="sa-status"></p><div class="sa-cleaner-note"><b>Что удаляется из контекста</b><p>Служебные блоки THINK, INFO, MINI_INFO, READERS, CLOCK, COMMENTS, TAROT и MANGA в более старых сообщениях.</p><p>Обычный текст ролевой переписки сохраняется. Очистка применяется к копии истории, которую получает генерация, а не к сохранённым сообщениям.</p></div><button type="button" id="sa-cleaner-save" class="sa-primary">Сохранить настройки</button></div></section><section data-sa-view="guide" class="sa-view" hidden><div class="sa-guide"><div class="sa-section-head"><b>Инструкция</b><small>Установка и настройка Sleepy Archive</small></div><article class="sa-guide-card"><span class="sa-step">01</span><div><h3>Включи встроенный Regex</h3><p>Открой SillyTavern → Extensions и убедись, что системное расширение Regex включено.</p></div></article><article class="sa-guide-card"><span class="sa-step">02</span><div><h3>Выбери оформление</h3><p>В библиотеке можно применить тему для оформления служебных блоков и посмотреть её в изолированном предпросмотре.</p></div></article><article class="sa-guide-card"><span class="sa-step">03</span><div><h3>Настрой Regex</h3><p>Выбери набор и нажми «Применить набор». Для отключения нажми «Отключить Sleepy Regex». Другие пользовательские правила сохраняются.</p></div></article><article class="sa-guide-card"><span class="sa-step">04</span><div><h3>Настрой Context Cleaner</h3><p>Во вкладке Context Cleaner можно включить или отключить очистку и выбрать, сколько последних сообщений оставлять без обработки.</p></div></article></div></section><footer class="sa-footer"><span>SLEEPY ARCHIVE · 1.2.1</span><span>Настройки сохраняются локально</span></footer></div>';
 document.body.appendChild(modal);
 previewFrame = modal.querySelector('#sa-preview-frame');
 modal.querySelector('#sa-theme-color').addEventListener('change', renderLibrary);
 modal.querySelector('#sa-theme-mode').addEventListener('change', renderLibrary);
 modal.querySelector('#sa-theme-reset').addEventListener('click', () => {
  modal.querySelector('#sa-theme-color').value = 'all';
  modal.querySelector('#sa-theme-mode').value = 'all';
  renderLibrary();
 });
 modal.querySelector('.sa-close').addEventListener('click', closeModal);
 modal.querySelectorAll('[data-sa-tab]').forEach(button => button.addEventListener('click', () => setTab(button.dataset.saTab)));
 modal.querySelector('#sa-regex-enable').addEventListener('click', async () => {
  const id = modal.querySelector('#sa-regex-select').value;
  if (!id) { notify('warning', 'Сначала выбери Regex-набор.'); return; }
  const button = modal.querySelector('#sa-regex-enable'); button.disabled = true;
  try { await applySelection(id, false, true); renderRegexOptions(); renderLibrary(); }
  catch (error) { notify('error', error.message); }
  finally { button.disabled = false; }
 });
 modal.querySelector('#sa-regex-disable').addEventListener('click', async () => {
  try { await disableRegex(); renderRegexOptions(); }
  catch (error) { notify('error', 'Не удалось отключить Regex: ' + error.message); }
 });
 modal.querySelector('#sa-clear-theme').addEventListener('click', () => {
  state.activeTheme = null; removeTheme(); save(); renderLibrary(); notify('info', 'Оформление сброшено.');
 });
 modal.querySelector('#sa-restore-theme').addEventListener('click', async () => {
  const previous = state.previousTheme;
  if (!previous || !getTheme(previous)) { notify('info', 'Предыдущее оформление не сохранено.'); return; }
  try { await applyTheme(previous); renderLibrary(); await showPreview(previous); }
  catch (error) { notify('error', 'Не удалось вернуть оформление: ' + error.message); }
 });
 modal.querySelector('#sa-cleaner-enabled').addEventListener('change', event => {
  state.contextCleanerEnabled = event.target.checked; save(); renderCleaner(); updateCleanerSummary();
 });
 modal.querySelector('#sa-cleaner-age').addEventListener('change', event => {
  state.contextCleanerAge = clampAge(event.target.value); event.target.value = String(state.contextCleanerAge);
  save(); renderCleaner();
 });
 modal.querySelector('#sa-cleaner-save').addEventListener('click', () => {
  state.contextCleanerEnabled = modal.querySelector('#sa-cleaner-enabled').checked;
  state.contextCleanerAge = clampAge(modal.querySelector('#sa-cleaner-age').value);
  save(); renderCleaner(); updateCleanerSummary(); notify('success', 'Настройки Context Cleaner сохранены.');
 });
 modal.querySelector('#sa-telegram').addEventListener('click', openTelegram);
 renderLibrary(); renderRegexOptions(); renderCleaner(); updateCleanerSummary();
 if (state.activeTheme) showPreview(state.activeTheme);
 modal.addEventListener('cancel', event => { event.preventDefault(); closeModal(); });
 modal.showModal();
}
function updateCleanerSummary() {
 const summary = modal?.querySelector('#sa-cleaner-summary');
 if (summary) summary.textContent = state.contextCleanerEnabled ? 'Включён · '+clampAge(state.contextCleanerAge)+' последних' : 'Отключён';
}
function installButton() {
 if (document.getElementById('sleepy-archive-open')) return true;
 const host = document.querySelector('#extensions_settings');
 if (!host) return false;
 const button = document.createElement('button');
 button.id = 'sleepy-archive-open'; button.type = 'button'; button.className = 'menu_button sa-open-button';
 button.innerHTML = '<span class="sa-open-mark" aria-hidden="true"></span><span>Sleepy Archive</span><span class="sa-open-arrow" aria-hidden="true">OPEN</span>';
 button.addEventListener('click', openModal);
 host.prepend(button);
 return true;
}
function watchForHost() {
 if (installButton()) return;
 const observer = new MutationObserver(() => { if (installButton()) observer.disconnect(); });
 observer.observe(document.body, {childList:true,subtree:true});
 setTimeout(() => observer.disconnect(), 30000);
}
export async function init() {
 getState(); runtimeEnabled = true; watchForHost(); restoreSavedState();
}
export async function enable() {
 runtimeEnabled = true; watchForHost(); restoreSavedState();
}
export async function disable() {
 runtimeEnabled = false; removeTheme(); removeInjectedRegex(); save();
 document.getElementById('sleepy-archive-open')?.remove(); closeModal();
}
