'use strict';
// Минимальная «VCL-совместимость»: вкладки, группы кнопок, события, таймеры.
window.$ = id => document.getElementById(id);
window.App = { handlers: {}, cfg: window.APP_CONFIG || {}, timers: {}, form: $('Form1') };
const warned = new Set();
function call(name, el, ev) {
  const h = App.handlers[name];
  if (!h) { if (!warned.has(name)) { warned.add(name); console.warn('Обработчик не реализован:', name); } return; }
  return h.call(App, el, ev);
}
App.call = call;

function selectTab(pc, tabId, notify) {
  pc.querySelectorAll(':scope > .tabbar > button').forEach(b => b.classList.toggle('on', b.dataset.tab === tabId));
  pc.querySelectorAll(':scope > .pages > .TTabSheet').forEach(s => s.classList.toggle('on', s.id === tabId));
  if (notify) pc.dispatchEvent(new CustomEvent('tabchange', { detail: { tab: tabId } }));
}
App.selectTab = (pcId, tabId) => selectTab($(pcId), tabId, true);
document.querySelectorAll('.TPageControl').forEach(pc =>
  pc.querySelector(':scope > .tabbar').addEventListener('click', e => {
    const b = e.target.closest('button[data-tab]'); if (b) selectTab(pc, b.dataset.tab, true);
  }));

document.querySelectorAll('[data-ev]').forEach(el => {
  const map = JSON.parse(el.dataset.ev);
  for (const [dom, name] of Object.entries(map))
    el.addEventListener(dom, e => { if (!el.classList.contains('dis') && !el.disabled) call(name, el, e); });
});

// TSpeedButton с GroupIndex: переключатель (AllowAllUp — можно отжать все)
document.querySelectorAll('button[data-group]').forEach(b => b.addEventListener('click', () => {
  const g = b.dataset.group, was = b.classList.contains('down');
  document.querySelectorAll(`button[data-group="${g}"]`).forEach(x => x.classList.remove('down'));
  if (!(was && b.dataset.allup)) b.classList.add('down');
}));

// Таймеры (TTimer): App.timers[id].start()/stop()
for (const t of App.cfg.timers || []) {
  let h = null;
  const api = App.timers[t.id] = {
    get enabled() { return h !== null; },
    set enabled(v) { v ? api.start() : api.stop(); },
    interval: t.interval,
    start() { api.stop(); h = setInterval(() => call(t.handler, null, null), api.interval); },
    stop() { if (h) clearInterval(h); h = null; },
  };
  if (t.enabled) api.start();
}

const fe = App.cfg.formEvents || {};
if (fe.OnKeyDown) document.addEventListener('keydown', e => call(fe.OnKeyDown, App.form, e));
window.addEventListener('load', () => {
  if (fe.OnCreate) call(fe.OnCreate, App.form, null);
  if (fe.OnShow) call(fe.OnShow, App.form, null);
});
if (fe.OnClose) window.addEventListener('beforeunload', () => call(fe.OnClose, App.form, null));
