/* YLCN Architecture — proje takip uygulaması (prototip)
   Veriler bu sürümde tarayıcıda (localStorage) tutulur. Sunucu sürümü için README'ye bakın. */
{
const KEY = 'ylcn-arch-v1', SKEY = 'ylcn-arch-user';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => ymd(new Date());
const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const fd = s => s ? parse(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fds = s => s ? parse(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : '—';
const ft = ts => new Date(ts).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const tl = n => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(+n || 0);
const daysTo = s => Math.round((parse(s) - parse(today())) / 864e5);
const pct = x => Math.round(x * 100);
const TEMPLATE = [['Yıkım ve hazırlık', 10], ['Sıhhi tesisat', 15], ['Elektrik', 15], ['Sıva ve alçı', 15], ['Seramik ve zemin', 20], ['Boya', 10], ['Doğrama ve montaj', 10], ['Teslim ve temizlik', 5]];

/* ---------- örnek fotoğraflar (çizim) ---------- */
function shot(kind, label) {
  const pal = { tile: ['#cfc8bc', '#8d8478'], elec: ['#dcd7cc', '#6f7478'], paint: ['#ebe4d6', '#b8a98f'], pipe: ['#d3d7da', '#7d868c'], frame: ['#d8cfc1', '#9a8b77'] }[kind];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pal[0]}"/><stop offset="1" stop-color="${pal[1]}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/>`;
  if (kind === 'tile') for (let y = 0; y < 270; y += 50) for (let x = (y / 50 % 2) * 25 - 25; x < 400; x += 50) s += `<rect x="${x + 2}" y="${y + 2}" width="46" height="46" fill="#fff" opacity=".4"/>`;
  if (kind === 'elec') { s += `<rect x="140" y="60" width="120" height="160" rx="6" fill="#f4f2ee" stroke="#555" stroke-width="3"/>`; for (let i = 0; i < 5; i++) s += `<rect x="${153 + i * 20}" y="95" width="14" height="44" rx="2" fill="#2b2b2b"/>`; s += `<path d="M185 220 V300 M200 220 V300 M215 220 V300" stroke="#c0272d" stroke-width="5"/>`; }
  if (kind === 'paint') s += `<rect width="230" height="300" fill="#f7f4ee"/><rect x="205" y="110" width="80" height="40" rx="10" fill="#1f4fd1"/><rect x="238" y="150" width="10" height="120" fill="#333"/>`;
  if (kind === 'pipe') s += `<path d="M0 190 H250 V30" stroke="#b87333" stroke-width="18" fill="none"/><path d="M0 235 H320 V50" stroke="#f1f1f1" stroke-width="14" fill="none"/>`;
  if (kind === 'frame') s += `<rect x="110" y="40" width="180" height="210" fill="#9fb6ef" stroke="#fff" stroke-width="14"/><path d="M200 40 V250 M110 145 H290" stroke="#fff" stroke-width="8"/>`;
  s += `<rect y="262" width="400" height="38" fill="#000" opacity=".45"/><text x="14" y="287" font-family="Arial" font-size="16" fill="#fff">${label}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
}

/* ---------- örnek veri ---------- */
function seed() {
  const users = [
    { id: 'u1', name: 'YLCN Mimarlık', role: 'admin', pin: '1234', phone: '' },
    { id: 'u2', name: 'Ayşe Demir', role: 'client', pin: '2468', phone: '0555 000 11 22' },
    { id: 'u3', name: 'Mehmet Kaya', role: 'client', pin: '1357', phone: '0555 000 33 44' },
    { id: 'u4', name: 'Hasan Yıldız', role: 'worker', trade: 'Elektrik', pin: '1111', phone: '0555 000 55 66' },
    { id: 'u5', name: 'Ali Çelik', role: 'worker', trade: 'Seramik', pin: '2222', phone: '0555 000 77 88' },
    { id: 'u6', name: 'Murat Şahin', role: 'worker', trade: 'Boya ve alçı', pin: '3333', phone: '0555 000 99 00' },
    { id: 'u7', name: 'Kemal Aydın', role: 'worker', trade: 'Sıhhi tesisat', pin: '4444', phone: '0555 000 12 34' }];
  const projects = [
    { id: 'p1', name: 'Yalıkavak Villa', clientId: 'u2', address: 'Yalıkavak, Bodrum', start: plus(-60), end: plus(45), budget: 2850000, note: 'Komple iç mekân yenileme' },
    { id: 'p2', name: 'Moda Daire', clientId: 'u3', address: 'Moda, Kadıköy', start: plus(-20), end: plus(70), budget: 1180000, note: '3+1 daire renovasyonu' }];
  const phases = [], tasks = [];
  const span = [[-60, -45], [-45, -25], [-28, 5], [-10, 8], [-5, 20], [15, 28], [25, 40], [40, 45]];
  TEMPLATE.forEach(([n, w], i) => phases.push({ id: 'f1' + i, projectId: 'p1', name: n, weight: w, start: plus(span[i][0]), end: plus(span[i][1]) }));
  const span2 = [[-20, -10], [-10, 10], [5, 20], [18, 35], [30, 50], [45, 60], [55, 66], [66, 70]];
  TEMPLATE.forEach(([n, w], i) => phases.push({ id: 'f2' + i, projectId: 'p2', name: n, weight: w, start: plus(span2[i][0]), end: plus(span2[i][1]) }));
  const now = Date.now(), H = 36e5;
  const T = (p, f, title, w, due, status, x = {}) => tasks.push(Object.assign({
    id: uid(), projectId: p, phaseId: f, title, workerId: w, due: plus(due), status, size: 2, desc: '', checklist: [], photos: [], note: '', reject: '',
    doneAt: status === 'done' || status === 'review' ? now - Math.max(1, -due) * 24 * H : null, approvedAt: status === 'done' ? now - Math.max(1, -due - 1) * 20 * H : null
  }, x));
  T('p1', 'f10', 'Mevcut seramiklerin sökülmesi', 'u5', -50, 'done', { photos: [shot('tile', 'Söküm sonrası banyo duvarı')] });
  T('p1', 'f10', 'Moloz tahliyesi', 'u5', -47, 'done', { size: 1 });
  T('p1', 'f11', 'Banyo temiz su hatları', 'u7', -35, 'done', { photos: [shot('pipe', 'Temiz su hatları, ana banyo')], size: 3 });
  T('p1', 'f11', 'Mutfak atık su hattı', 'u7', -30, 'done');
  T('p1', 'f11', 'Basınç testi', 'u7', -26, 'done', { size: 1 });
  T('p1', 'f12', 'Salon priz hatları', 'u4', -20, 'done', { photos: [shot('elec', 'Salon priz kutuları')] });
  T('p1', 'f12', 'Elektrik panosu yenileme', 'u4', -10, 'done', { photos: [shot('elec', 'Yeni sigorta panosu')], size: 3 });
  T('p1', 'f12', 'Aydınlatma tesisatı', 'u4', -2, 'review', { photos: [shot('elec', 'Salon spot hatları')], note: 'Salon ve koridor spot hatları çekildi, test edildi.', checklist: [{ t: 'Salon spotları', d: true }, { t: 'Koridor', d: true }, { t: 'Yatak odaları', d: true }] });
  T('p1', 'f12', 'Zayıf akım (internet, TV)', 'u4', 3, 'doing', { checklist: [{ t: 'Salon TV hattı', d: true }, { t: 'Çalışma odası internet', d: false }, { t: 'Modem yeri', d: false }] });
  T('p1', 'f13', 'Salon alçı sıva', 'u6', -5, 'done', { photos: [shot('paint', 'Salon alçı sıva bitti')], size: 3 });
  T('p1', 'f13', 'Yatak odaları alçı sıva', 'u6', 2, 'doing', { size: 3, checklist: [{ t: 'Ebeveyn yatak odası', d: true }, { t: 'Çocuk odası', d: false }, { t: 'Misafir odası', d: false }] });
  T('p1', 'f14', 'Ana banyo duvar seramiği', 'u5', -1, 'review', { photos: [shot('tile', 'Ana banyo duvar seramiği')], note: 'Derz dolgusu yarın kuruyunca silikon çekilecek.', size: 3 });
  T('p1', 'f14', 'Mutfak tezgâh arası seramik', 'u5', 6, 'todo');
  T('p1', 'f14', 'Zemin parke döşemesi', 'u5', 14, 'todo', { size: 3 });
  T('p1', 'f15', 'Astar', 'u6', 17, 'todo');
  T('p1', 'f15', 'Son kat boya', 'u6', 24, 'todo', { size: 3 });
  T('p1', 'f16', 'İç kapı montajı', 'u5', 32, 'todo');
  T('p1', 'f16', 'Pencere doğrama değişimi', 'u6', 36, 'todo', { photos: [] });
  T('p1', 'f17', 'İnce temizlik ve teslim', 'u6', 44, 'todo', { size: 1 });
  T('p2', 'f20', 'Mutfak sökümü', 'u5', -15, 'done', { photos: [shot('tile', 'Mutfak söküm')] });
  T('p2', 'f20', 'Banyo sökümü', 'u5', -12, 'done');
  T('p2', 'f21', 'Banyo tesisat yenileme', 'u7', -1, 'doing', { size: 3, checklist: [{ t: 'Temiz su', d: true }, { t: 'Atık su', d: false }, { t: 'Basınç testi', d: false }] });
  T('p2', 'f21', 'Kombi hattı', 'u7', 5, 'todo');
  T('p2', 'f22', 'Komple kablo yenileme', 'u4', 12, 'todo', { size: 3 });
  T('p2', 'f25', 'İç cephe boya', 'u6', 52, 'todo', { size: 3 });
  const pay = (p, title, amount, due, paid) => ({ id: uid(), projectId: p, title, amount, due: plus(due), paid });
  const payments = [
    pay('p1', 'Sözleşme avansı', 855000, -60, true), pay('p1', 'Kaba işler hakedişi', 570000, -25, true),
    pay('p1', 'Tesisat ve elektrik hakedişi', 570000, 5, false), pay('p1', 'İnce işler hakedişi', 570000, 30, false), pay('p1', 'Teslim ödemesi', 285000, 45, false),
    pay('p2', 'Sözleşme avansı', 354000, -20, true), pay('p2', 'Ara hakediş', 413000, 15, false), pay('p2', 'Teslim ödemesi', 413000, 70, false)];
  const changes = [
    { id: uid(), projectId: 'p1', title: 'Ana banyoya gömme rezervuar', desc: 'Klozet yerine gömme rezervuarlı asma klozet.', cost: 42000, days: 3, status: 'pending', at: now - 30 * H },
    { id: uid(), projectId: 'p1', title: 'Salona 12 adet ek spot', desc: 'Kitaplık önüne yönlendirilebilir spotlar.', cost: 18500, days: 2, status: 'approved', at: now - 12 * 24 * H }];
  const messages = [
    { id: uid(), projectId: 'p1', userId: 'u1', text: 'Elektrik tesisatı bu hafta tamamlanıyor, cuma günü banyo seramiğine geçiyoruz.', at: now - 50 * H },
    { id: uid(), projectId: 'p1', userId: 'u2', text: 'Harika. Seramik rengini yerinde görebilir miyiz?', at: now - 47 * H },
    { id: uid(), projectId: 'p1', userId: 'u1', text: 'Tabii, cumartesi 11:00 şantiyede buluşalım.', at: now - 46 * H }];
  const issues = [{ id: uid(), projectId: 'p1', userId: 'u5', kind: 'Malzeme', text: 'Ana banyo için 4 m² daha duvar seramiği gerekiyor (aynı seri).', at: now - 5 * H, done: false }];
  const logs = [
    { id: uid(), projectId: 'p1', text: 'Salon alçı sıva onaylandı.', at: now - 4 * 24 * H },
    { id: uid(), projectId: 'p1', text: 'Elektrik panosu yenileme onaylandı.', at: now - 9 * 24 * H },
    { id: uid(), projectId: 'p1', text: 'Ek iş onaylandı: Salona 12 adet ek spot.', at: now - 11 * 24 * H },
    { id: uid(), projectId: 'p2', text: 'Banyo sökümü onaylandı.', at: now - 11 * 24 * H }];
  const notes = [
    { id: uid(), userId: 'u1', text: 'Ali Çelik "Ana banyo duvar seramiği" işini bitirdi, onayınızı bekliyor.', at: now - 20 * H, read: false },
    { id: uid(), userId: 'u1', text: 'Hasan Yıldız "Aydınlatma tesisatı" işini bitirdi, onayınızı bekliyor.', at: now - 40 * H, read: false },
    { id: uid(), userId: 'u2', text: 'Yeni ek iş teklifi: Ana banyoya gömme rezervuar.', at: now - 30 * H, read: false },
    { id: uid(), userId: 'u5', text: 'Yeni görev: Mutfak tezgâh arası seramik (Yalıkavak Villa).', at: now - 60 * H, read: false }];
  return { v: 1, settings: { approval: true }, users, projects, phases, tasks, payments, changes, messages, issues, logs, notes };
}

/* ---------- depolama ---------- */
const CFG = window.YLCN_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseKey);   // Supabase bilgileri girildiyse sunucu modu
const CODE_LEN = LIVE ? 8 : 4;
const blank = () => ({ v: 1, settings: { approval: true }, users: [], projects: [], phases: [], tasks: [], payments: [], changes: [], messages: [], issues: [], logs: [], notes: [] });
let sb = null, db;
if (LIVE) db = blank();
else { try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; } if (!db || db.v !== 1) db = seed(); }
function save() {
  if (LIVE) return;
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { setTimeout(() => toast('Kayıt alanı doldu: eski fotoğrafları silin ya da sunucu sürümüne geçin.')); }
}
save();
let session = null;
if (!LIVE) try { session = localStorage.getItem(SKEY); } catch (e) { }
const ui = { view: '', pid: null, tab: 'genel', modal: null, pick: null, filter: 'aktif', draft: [] };

ui.lr = null; ui.pin = '';
/* telefona kurulum */
let installEvt = null;
const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => { installEvt = null; toast('Uygulama telefonunuza kuruldu.'); });

/* ---------- simgeler ---------- */
const IC = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
  checkc: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.2.7 3.5 2.7 3.5 5.7"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  chat: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.7"/><path d="M21 16l-5-5-9 8"/>',
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6 3 8 3 8H3s3-2 3-8M10 21h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  box: '<path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5L12 11.5l8.5-4M12 11.5v9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M8 5.5l11 6.5-11 6.5z"/>',
  send: '<path d="M4 12l16-8-5 16-3-6.5z"/>',
  logout: '<path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 8l-4 4 4 4M6 12h10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  file: '<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5M12 11v6M9 14h6"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.5 17.2a1.6 1.6 0 0 0 2.3 2.3l5.8-5.8a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.3-.6-.6-2.3z"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10.5 21v-3h3v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.8z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-2-2l.8-1-1-2z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  share: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M7 10H5.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H17"/>',
  more: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
  del: '<path d="M21 6H9l-6 6 6 6h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1zM17 10l-4 4M13 10l4 4"/>'
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
const logo = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="8" fill="#2350d8"/><path d="M8 24V12.5l8-5 8 5V24M8 24h16M13 24v-6h6v6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>`;

/* ---------- yardımcılar ---------- */
const me = () => db.users.find(u => u.id === session);
const user = id => db.users.find(u => u.id === id) || { name: 'Silinmiş kişi', id: '' };
const proj = id => db.projects.find(p => p.id === id);
const phasesOf = pid => db.phases.filter(f => f.projectId === pid);
const tasksOf = pid => db.tasks.filter(t => t.projectId === pid);
const late = t => t.status !== 'done' && t.status !== 'review' && daysTo(t.due) < 0;
function phaseProg(f) {
  const ts = db.tasks.filter(t => t.phaseId === f.id); if (!ts.length) return 0;
  const tot = ts.reduce((a, t) => a + (+t.size || 1), 0);
  return ts.filter(t => t.status === 'done').reduce((a, t) => a + (+t.size || 1), 0) / tot;
}
function projProg(pid) {
  const fs = phasesOf(pid); const tw = fs.reduce((a, f) => a + (+f.weight || 0), 0) || 1;
  return fs.reduce((a, f) => a + (+f.weight || 0) * phaseProg(f), 0) / tw;
}
const curPhase = pid => phasesOf(pid).find(f => phaseProg(f) < 1);
function notify(ids, text, kind = 'bell') { [].concat(ids).filter(Boolean).forEach(userId => db.notes.push({ id: uid(), userId, text, kind, at: Date.now(), read: false })); }
function log(projectId, text) { db.logs.push({ id: uid(), projectId, text, at: Date.now() }); }
const admins = () => db.users.filter(u => u.role === 'admin').map(u => u.id);
let tt = 0;
function toast(m, err) { const t = $('#toast'); if (!t) return; t.classList.toggle('err', !!err); t.innerHTML = ic(err ? 'alert' : 'checkc') + '<span></span>'; t.lastChild.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
const initials = n => String(n).split(' ').filter(Boolean).slice(0, 2).map(s => s[0]).join('').toLocaleUpperCase('tr-TR');
const hue = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const av = (u, c = '') => `<span class="av ${c}" style="--h:${hue(u.name)}" aria-hidden="true">${esc(initials(u.name))}</span>`;
const person = (u, sub) => `<span class="person">${av(u)}<span><b>${esc(u.name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span></span>`;
const ST = { todo: 'Başlanmadı', doing: 'Yapılıyor', review: 'Onayda', done: 'Onaylandı' };
const chip = t => late(t) ? `<span class="chip late">Gecikti</span>` : `<span class="chip ${t.status}">${ST[t.status]}</span>`;
const bar = (p, c = '') => `<div class="bar ${c}" role="img" aria-label="Yüzde ${pct(p)}"><i style="width:${pct(p)}%"></i></div>`;
const opt = (v, l, sel) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`;
const dueTxt = s => { const d = daysTo(s); return d === 0 ? 'Bugün' : d === 1 ? 'Yarın' : d === -1 ? 'Dün' : d > 0 ? `${d} gün sonra` : `${-d} gün önce`; };
function due(t) {
  if (t.status === 'done') return `<span class="due">${ic('check')}${t.approvedAt ? ft(t.approvedAt) : 'Tamam'}</span>`;
  const d = daysTo(t.due), c = late(t) ? 'late' : d <= 1 && t.status !== 'review' ? 'soon' : '';
  return `<span class="due ${c}">${ic('clock')}${late(t) ? `${-d} gün gecikti` : `${dueTxt(t.due)} · ${fds(t.due)}`}</span>`;
}
function steps(t) {
  const order = ['todo', 'doing', 'review', 'done'], i = order.indexOf(t.status);
  return `<ol class="steps ${t.status}" aria-label="Durum: ${ST[t.status]}">${order.map((s, j) => `<li class="${j < i ? 'past' : j === i ? 'now' : ''}"><i></i><span>${ST[s]}</span></li>`).join('')}</ol>`;
}
const empty = (icon, text, extra = '') => `<div class="empty"><span class="ico grey">${ic(icon)}</span><p>${text}</p>${extra}</div>`;

let bc = 0;
function bldg(p) {
  const id = 'cl' + (++bc), top = 40, base = 360, h = base - top, fy = base - h * p;
  let win = '', fl = '';
  for (let f = 0; f < 8; f++) for (let i = 0; i < 5; i++) { if (f === 7 && i === 2) continue; win += `<rect x="${62 + i * 42}" y="${top + f * 40 + 9}" width="28" height="22"/>`; }
  for (let f = 1; f < 8; f++) fl += `<line x1="40" x2="280" y1="${top + f * 40}" y2="${top + f * 40}"/>`;
  const show = p > 0.02 && p < 0.99;
  return `<svg class="bldg" viewBox="0 0 320 372" role="img" aria-label="Bina çizimi: yüzde ${pct(p)} tamamlandı">
<defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--glass2)"/><stop offset="1" style="stop-color:var(--glass1)"/></linearGradient>
<clipPath id="${id}"><rect x="0" y="${fy}" width="320" height="${base - fy}"/></clipPath></defs>
<g class="plan"><rect x="40" y="${top}" width="240" height="${h}"/>${fl}${win}<rect x="146" y="${base - 34}" width="28" height="34"/><line x1="28" x2="292" y1="${top - 10}" y2="${top - 10}"/></g>
<g clip-path="url(#${id})"><rect class="mass" x="40" y="${top}" width="240" height="${h}"/><rect class="shade" x="252" y="${top}" width="28" height="${h}"/><g fill="url(#g${id})">${win}</g><rect class="mass2" x="146" y="${base - 34}" width="28" height="34"/></g>
${show ? `<line class="lvl" x1="8" x2="312" y1="${fy}" y2="${fy}"/><text class="lvlt" x="312" y="${fy - 7}" text-anchor="end">%${pct(p)}</text>` : ''}
<path class="shadow" d="M280 ${base} H316 L300 ${base + 10} H280Z"/><line class="gnd" x1="0" x2="320" y1="${base}" y2="${base}"/></svg>`;
}

/* ---------- giriş ---------- */
const ROLES = [
  ['client', 'Müşteriyim', 'Projemin ilerleyişini görmek istiyorum', 'home'],
  ['worker', 'Ustayım', 'Görevlerimi görmek ve işi bildirmek istiyorum', 'tool'],
  ['admin', 'Mimarım / ofisteyim', 'Projeleri yönetmek ve onay vermek istiyorum', 'building']];
function vLoginLive() {
  const right = `<div style="display:grid;justify-items:center;gap:10px;text-align:center"><span class="ico" style="width:56px;height:56px;border-radius:50%">${ic('user')}</span><h2>Giriş</h2><p class="mute">Mimarınızın size verdiği 8 haneli giriş kodunu girin</p></div>
<div class="dots" id="dots" aria-live="polite" aria-label="${ui.pin.length} hane girildi">${Array.from({ length: CODE_LEN }, (_, i) => `<i class="${i < ui.pin.length ? 'on' : ''}"></i>`).join('')}</div>
<div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="key" data-id="${n}">${n}</button>`).join('')}<span></span><button data-a="key" data-id="0">0</button><button class="ghost" data-a="key" data-id="del" aria-label="Sil">${ic('del')}</button></div>
<p class="sample" style="text-align:center">Kodunuz yoksa mimarınızdan isteyin. Bir kez girmeniz yeterli, telefon sizi hatırlar.</p>`;
  return `<div class="login">
<section class="lhero"><div class="brand">${logo}<span>YLCN <b>Architecture</b></span></div>
${bldg(0.62)}
<div><h1>Projeniz, adım adım gözünüzün önünde.</h1>
<ul class="how"><li><span class="ico">${ic('camera')}</span>Usta işi bitirir, fotoğrafını çeker.</li><li><span class="ico">${ic('checkc')}</span>Mimar kontrol eder ve onaylar.</li><li><span class="ico">${ic('home')}</span>Müşteri ilerlemeyi anında görür.</li></ul></div></section>
<section class="lform">${right}${!standalone() ? `<button class="install" data-a="install">${ic('phone')}<span><b>Telefona uygulama olarak kur</b><small>iPhone ve Android · ana ekranda simgesiyle açılır</small></span>${ic('next')}</button>` : ''}</section></div>`;
}
function vLogin() {
  if (LIVE) return vLoginLive();
  let right;
  if (!ui.lr) {
    right = `<div><h2>Hoş geldiniz</h2><p class="mute" style="margin-top:6px">Başlamak için kim olduğunuzu seçin.</p></div>
<div class="roles">${ROLES.map(([r, t, d, i]) => `<button class="role" data-a="lrole" data-id="${r}"><span class="ico">${ic(i)}</span><span><b>${t}</b><small>${d}</small></span>${ic('next')}</button>`).join('')}</div>`;
  } else if (!ui.pick) {
    const ps = db.users.filter(u => u.role === ui.lr);
    right = `<button class="ghost back" data-a="lback">${ic('back')}Geri</button><div><h2>Adınızı seçin</h2><p class="mute" style="margin-top:6px">${ROLES.find(r => r[0] === ui.lr)[1]}</p></div>
<div class="people">${ps.map(u => `<button data-a="pick" data-id="${u.id}">${person(u, u.trade || (u.role === 'client' ? db.projects.filter(p => p.clientId === u.id).map(p => p.name).join(', ') : ''))}</button>`).join('') || '<p class="mute">Bu rolde kayıtlı kişi yok.</p>'}</div>`;
  } else {
    const u = user(ui.pick);
    right = `<button class="ghost back" data-a="lback">${ic('back')}Geri</button>
<div style="display:grid;justify-items:center;gap:10px;text-align:center">${av(u, 'l')}<h2>${esc(u.name)}</h2><p class="mute">4 haneli giriş kodunuzu girin</p></div>
<div class="dots" id="dots" aria-live="polite" aria-label="${ui.pin.length} hane girildi">${[0, 1, 2, 3].map(i => `<i class="${i < ui.pin.length ? 'on' : ''}"></i>`).join('')}</div>
<div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="key" data-id="${n}">${n}</button>`).join('')}<span></span><button data-a="key" data-id="0">0</button><button class="ghost" data-a="key" data-id="del" aria-label="Sil">${ic('del')}</button></div>
<p class="sample" style="text-align:center">Deneme hesabı · kod: ${esc(u.pin)}</p>`;
  }
  return `<div class="login${ui.lr ? ' step' : ''}">
<section class="lhero"><div class="brand">${logo}<span>YLCN <b>Architecture</b></span></div>
${bldg(0.62)}
<div><h1>Projeniz, adım adım gözünüzün önünde.</h1>
<ul class="how"><li><span class="ico">${ic('camera')}</span>Usta işi bitirir, fotoğrafını çeker.</li><li><span class="ico">${ic('checkc')}</span>Mimar kontrol eder ve onaylar.</li><li><span class="ico">${ic('home')}</span>Müşteri ilerlemeyi anında görür.</li></ul></div></section>
<section class="lform">${right}${!ui.lr && !standalone() ? `<button class="install" data-a="install">${ic('phone')}<span><b>Telefona uygulama olarak kur</b><small>iPhone ve Android · ana ekranda simgesiyle açılır</small></span>${ic('next')}</button>` : ''}</section></div>`;
}

/* ---------- gezinme ---------- */
function navFor(u) {
  if (u.role === 'admin') {
    const r = db.tasks.filter(t => t.status === 'review').length;
    return [['panel', 'Panel', 'home', 0], ['projeler', 'Projeler', 'folder', 0], ['onaylar', 'Onaylar', 'checkc', r], ['kisiler', 'Kişiler', 'users', 0], ['ayarlar', 'Ayarlar', 'sliders', 0]].map(x => [...x, ui.view === x[0] || (x[0] === 'projeler' && ui.view === 'proje')]);
  }
  if (u.role === 'client') {
    const pend = db.changes.filter(c => c.projectId === ui.pid && c.status === 'pending').length;
    return [['genel', 'Genel', 'home', 0], ['foto', 'Fotoğraflar', 'image', 0], ['odeme', 'Ödemeler', 'wallet', 0], ['ekis', 'Ek işler', 'file', pend], ['mesaj', 'Mesajlar', 'chat', 0]].map(x => [...x, ui.tab === x[0]]);
  }
  const mine = db.tasks.filter(t => t.workerId === u.id);
  return [['aktif', 'Yapılacak', 'tool', mine.filter(t => t.status === 'todo' || t.status === 'doing').length], ['onay', 'Onayda', 'clock', 0], ['bitti', 'Biten', 'checkc', 0], ['talep', 'Bildir', 'alert', 0]].map(x => [...x, ui.filter === x[0]]);
}
function vTop(u) {
  const unread = db.notes.filter(n => n.userId === u.id && !n.read).length;
  const nav = navFor(u);
  const btn = ([k, l, i, b, cur]) => `<button data-a="nav" data-id="${k}" aria-current="${!!cur}">${ic(i)}<span>${l}</span>${b ? `<i class="badge">${b}</i>` : ''}</button>`;
  return `<header class="top"><div class="wrap">
<button class="brand" data-a="home" aria-label="Ana sayfa">${logo}<span>YLCN <b>Architecture</b></span></button>
<span class="me">${av(u, 's')}<span>${esc(u.name)}<small>${{ admin: 'Mimar', client: 'Müşteri', worker: 'Usta' + (u.trade ? ' · ' + u.trade : '') }[u.role]}</small></span></span>
<button class="bell iconbtn" data-a="notes" aria-label="Bildirimler, ${unread} okunmamış">${ic('bell')}${unread ? `<i class="badge">${unread}</i>` : ''}</button>
<button class="iconbtn" data-a="logout" aria-label="Çıkış yap" title="Çıkış">${ic('logout')}</button>
</div><div class="wrap"><nav class="tnav" aria-label="Menü">${nav.map(btn).join('')}</nav></div></header>
<nav class="bnav" aria-label="Menü">${nav.map(btn).join('')}</nav>`;
}

/* ---------- yönetici: panel ---------- */
function vPanel() {
  const rev = db.tasks.filter(t => t.status === 'review');
  const lateT = db.tasks.filter(late);
  const soon = db.payments.filter(p => !p.paid && daysTo(p.due) <= 14);
  const open = db.issues.filter(i => !i.done);
  const h = new Date().getHours(), hi = h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
  return `<div class="wrap sec"><p class="mute">${new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>${hi}</h1></div>
<div class="wrap"><div class="kpis">
<button class="kpi" data-a="nav" data-id="onaylar"><span class="ico amber">${ic('checkc')}</span><span><b>${rev.length}</b><span>Onay bekleyen iş</span></span></button>
<button class="kpi" data-a="nav" data-id="projeler"><span class="ico">${ic('folder')}</span><span><b>${db.projects.length}</b><span>Aktif proje</span></span></button>
<div class="kpi card"><span class="ico ${lateT.length ? 'red' : 'green'}">${ic('clock')}</span><span><b>${lateT.length}</b><span>Geciken görev</span></span></div>
<div class="kpi card"><span class="ico green">${ic('wallet')}</span><span><b>${tl(soon.reduce((a, p) => a + p.amount, 0))}</b><span>14 gün içinde tahsilat</span></span></div>
</div></div>
<div class="wrap sec cols">
<section><div class="head"><h2>Onayınızı bekleyenler</h2>${rev.length > 2 ? `<button class="sm" data-a="nav" data-id="onaylar">Tümü (${rev.length})</button>` : ''}</div>
${rev.length ? `<div class="grid">${rev.slice(0, 2).map(aCard).join('')}</div>` : `<div class="card">${empty('checkc', 'Her şey onaylı. Usta bir işi bitirdiğinde burada görünecek.')}</div>`}</section>
<div class="stack">
<section class="card"><div class="head"><h2>Projeler</h2><button class="sm pri" data-a="m" data-id="project">${ic('plus')}Yeni</button></div><div class="list">${db.projects.map(p => { const pr = projProg(p.id), c = curPhase(p.id); return `<button class="ghost pcard" style="box-shadow:none;padding:14px 0;border-radius:0" data-a="open" data-id="${p.id}"><span class="row between"><b style="font-size:17px">${esc(p.name)}</b><b style="font-size:20px">%${pct(pr)}</b></span>${bar(pr)}<span class="small mute">${c ? esc(c.name) + ' aşamasında' : 'Tamamlandı'} · Teslim ${fds(p.end)}</span></button>`; }).join('')}</div></section>
${lateT.length ? `<section class="card"><div class="head"><h2>Gecikenler</h2></div><div class="list">${lateT.map(t => `<div class="row between"><span>${person(user(t.workerId), t.title)}</span>${due(t)}</div>`).join('')}</div></section>` : ''}
<section class="card"><div class="head"><h2>Ustalardan gelen talepler</h2></div>${vIssues(open)}</section>
</div></div>`;
}
function aCard(t) {
  const p = proj(t.projectId);
  return `<article class="card acard">${t.photos.length ? `<button class="pic" data-a="photo" data-id="${t.id}:0" aria-label="Fotoğrafı büyüt"><img src="${esc(t.photos[0])}" alt="${esc(t.title)}">${t.photos.length > 1 ? `<i class="badge">+${t.photos.length - 1} fotoğraf</i>` : ''}</button>` : `<div class="nopic">${ic('image')}Fotoğraf eklenmemiş</div>`}
<div class="body"><div class="row between"><span class="small mute">${esc(p?.name)}</span><span class="chip review">Onay bekliyor</span></div>
<h3 style="font-size:19px">${esc(t.title)}</h3>${person(user(t.workerId), 'Bitirdi · ' + (t.doneAt ? ft(t.doneAt) : ''))}
${t.note ? `<p class="note">${ic('chat')}<span>${esc(t.note)}</span></p>` : ''}
<div class="acts"><button class="ok lg" data-a="approve" data-id="${t.id}">${ic('check')}Onayla</button><button class="lg" data-a="m" data-id="reject:${t.id}">${ic('undo')}Düzelttir</button></div></div></article>`;
}
function vIssues(list) {
  if (!list.length) return empty('box', 'Açık talep yok.');
  return `<div class="list">${list.map(i => `<div class="feed"><span class="ico ${i.kind === 'Malzeme' ? '' : 'amber'}">${ic(i.kind === 'Malzeme' ? 'box' : 'alert')}</span><div style="display:grid;gap:6px"><p><b>${esc(i.kind)}:</b> ${esc(i.text)}</p><span class="small mute">${esc(user(i.userId).name)} · ${esc(proj(i.projectId)?.name)} · ${ft(i.at)}</span><div><button class="sm" data-a="resolve" data-id="${i.id}">${ic('check')}Halledildi</button></div></div></div>`).join('')}</div>`;
}
function vProjects() {
  return `<div class="wrap sec"><div class="head"><h1>Projeler</h1><button class="pri" data-a="m" data-id="project">${ic('plus')}Yeni proje</button></div></div>
<div class="wrap grid">${db.projects.map(p => { const pr = projProg(p.id), c = curPhase(p.id); return `<button class="card pcard" data-a="open" data-id="${p.id}"><span class="row between"><span><h2>${esc(p.name)}</h2><span class="small mute">${esc(p.address)}</span></span><span class="pc">%${pct(pr)}</span></span>${bar(pr)}
<span class="row between">${person(user(p.clientId), 'Müşteri')}<span class="chip doing">${c ? esc(c.name) : 'Bitti'}</span></span>
<span class="row small mute" style="gap:16px"><span class="due">${ic('cal')}Teslim ${fd(p.end)}</span><span class="due">${ic('wallet')}${tl(p.budget)}</span></span></button>`; }).join('') || `<div class="card">${empty('folder', 'Henüz proje yok.')}</div>`}</div>`;
}

/* ---------- proje (yönetici + müşteri) ---------- */
function vProject(u) {
  const p = proj(ui.pid); if (!p) return `<div class="wrap sec">${empty('folder', 'Proje bulunamadı.')}</div>`;
  const pr = projProg(p.id), c = curPhase(p.id), left = daysTo(p.end);
  const isA = u.role === 'admin';
  const tabs = isA ? [['genel', 'Genel', 'home'], ['gorevler', 'Görevler', 'tool'], ['foto', 'Fotoğraflar', 'image'], ['odeme', 'Ödemeler', 'wallet'], ['ekis', 'Ek işler', 'file'], ['mesaj', 'Mesajlar', 'chat']] : [];
  if (!['genel', 'gorevler', 'foto', 'odeme', 'ekis', 'mesaj'].includes(ui.tab) || (!isA && ui.tab === 'gorevler')) ui.tab = 'genel';
  const mine = !isA ? db.projects.filter(x => x.clientId === u.id) : [];
  const body = { genel: vGenel, gorevler: vTasksAdmin, foto: vPhotos, odeme: vPay, ekis: vChanges, mesaj: vChat }[ui.tab](p, u);
  return `<section class="hero"><div class="wrap"><div>
${mine.length > 1 ? `<label class="vh" for="psel">Proje seç</label><select id="psel" data-a="psel">${mine.map(x => opt(x.id, x.name, p.id)).join('')}</select>` : ''}
${isA ? `<button class="sm ghost" style="color:inherit;margin:-6px 0 8px -10px" data-a="nav" data-id="projeler">${ic('back')}Projeler</button>` : ''}
<p class="mute">${esc(p.address)}${isA ? ' · ' + esc(user(p.clientId).name) : ''}</p><h1>${esc(p.name)}</h1>
<p class="big">%${pct(pr)}</p><p class="bigl">tamamlandı</p>
<div class="facts"><div><b>${c ? esc(c.name) : 'Bitti'}</b><span>Şu anki aşama</span></div><div><b>${fds(p.end)}</b><span>Teslim tarihi</span></div><div><b>${left >= 0 ? left + ' gün' : -left + ' gün geçti'}</b><span>Teslime kalan</span></div></div></div>
${bldg(pr)}</div></section>
${isA ? `<div class="wrap"><nav class="tabs" aria-label="Proje bölümleri">${tabs.map(([k, l, i]) => `<button data-a="tab" data-id="${k}" aria-current="${ui.tab === k}">${ic(i)}${l}${k === 'gorevler' && tasksOf(p.id).some(t => t.status === 'review') ? `<i class="badge">${tasksOf(p.id).filter(t => t.status === 'review').length}</i>` : ''}</button>`).join('')}</nav></div>` : ''}
<div class="wrap sec">${body}</div>`;
}
function vGenel(p, u) {
  const fs = phasesOf(p.id), c = curPhase(p.id);
  const lg = db.logs.filter(l => l.projectId === p.id).sort((a, b) => b.at - a.at).slice(0, 6);
  const nextPay = db.payments.filter(x => x.projectId === p.id && !x.paid).sort((a, b) => a.due.localeCompare(b.due))[0];
  const pend = db.changes.filter(x => x.projectId === p.id && x.status === 'pending');
  const pics = tasksOf(p.id).filter(t => t.status === 'done' && t.photos.length).sort((a, b) => (b.approvedAt || 0) - (a.approvedAt || 0)).slice(0, 4);
  const isA = u.role === 'admin';
  return `<div class="cols">
<section class="card"><div class="head"><h2>Aşamalar</h2>${isA ? `<button class="sm" data-a="m" data-id="phase">${ic('plus')}Aşama</button>` : ''}</div>
<ol class="vsteps">${fs.map((f, i) => { const pp = phaseProg(f), st = pp >= 1 ? 'done' : f === c ? 'now' : 'next'; return `<li class="${st}"><span class="dot">${st === 'done' ? ic('check') : i + 1}</span><div class="txt"><b>${esc(f.name)}</b><span class="small mute">${fds(f.start)} – ${fds(f.end)}${st === 'now' ? ' · şu an burada' : ''}</span>${st === 'now' ? bar(pp) : ''}</div><em>${st === 'done' ? 'Bitti' : '%' + pct(pp)}</em></li>`; }).join('') || '<li>Aşama eklenmemiş.</li>'}</ol></section>
<div class="stack">
${pend.length && !isA ? `<section class="card" style="border:2px solid var(--amber)"><div class="feed"><span class="ico amber">${ic('file')}</span><div style="display:grid;gap:10px"><h3>Onayınızı bekleyen ${pend.length} ek iş var</h3><p class="small mute">Fiyatını ve süreye etkisini görüp karar verin.</p><div><button class="pri" data-a="nav" data-id="ekis">İncele</button></div></div></div></section>` : ''}
${pics.length ? `<section class="card"><div class="head"><h2>Son fotoğraflar</h2><button class="sm ghost" data-a="${isA ? 'tab' : 'nav'}" data-id="foto">Tümü ${ic('next')}</button></div><div class="strip">${pics.map(t => `<button data-a="photo" data-id="${t.id}:0" aria-label="${esc(t.title)}"><img src="${esc(t.photos[0])}" alt="${esc(t.title)}"></button>`).join('')}</div></section>` : ''}
${nextPay ? `<section class="card"><div class="feed"><span class="ico green">${ic('wallet')}</span><div><p class="small mute">Sıradaki ödeme · ${dueTxt(nextPay.due)}</p><p style="font-size:26px;font-weight:800">${tl(nextPay.amount)}</p><p class="small mute">${esc(nextPay.title)} · ${fd(nextPay.due)}</p></div></div></section>` : ''}
<section class="card"><div class="head"><h2>Son gelişmeler</h2></div><div class="list">${lg.map(l => `<div class="feed"><span class="ico">${ic(/onayl|tamamland/.test(l.text) ? 'check' : /ödeme/.test(l.text) ? 'wallet' : 'tool')}</span><div><p>${esc(l.text)}</p><span class="small mute">${ft(l.at)}</span></div></div>`).join('') || '<p class="mute">Henüz hareket yok.</p>'}</div></section>
</div></div>`;
}
function vTasksAdmin(p) {
  const fs = phasesOf(p.id);
  if (!fs.length) return `<div class="card">${empty('tool', 'Önce bir aşama ekleyin.', `<button class="pri" data-a="m" data-id="phase">${ic('plus')}Aşama ekle</button>`)}</div>`;
  return `<div class="head"><h2>Görevler</h2><button class="sm" data-a="m" data-id="phase">${ic('plus')}Aşama ekle</button></div>
<div class="stack">${fs.map(f => { const ts = db.tasks.filter(t => t.phaseId === f.id); return `<section class="card"><div class="head"><div><h3>${esc(f.name)}</h3><span class="small mute">%${pct(phaseProg(f))} tamam · projedeki payı %${f.weight}</span></div><div class="row"><button class="sm ghost" data-a="m" data-id="phase:${f.id}" aria-label="Aşamayı düzenle">${ic('edit')}</button><button class="sm pri" data-a="m" data-id="task::${f.id}">${ic('plus')}Görev</button></div></div>
<div class="list">${ts.map(t => `<div style="display:grid;gap:10px"><div class="row between"><b style="font-size:16px">${esc(t.title)}</b>${chip(t)}</div><div class="row between">${person(user(t.workerId), user(t.workerId).trade)}${due(t)}</div>
<div class="row">${t.status === 'review' ? `<button class="ok sm" data-a="approve" data-id="${t.id}">${ic('check')}Onayla</button><button class="sm" data-a="m" data-id="reject:${t.id}">${ic('undo')}Düzelttir</button>` : ''}${t.photos.length ? `<button class="sm ghost" data-a="photo" data-id="${t.id}:0">${ic('image')}${t.photos.length}</button>` : ''}<button class="sm ghost" data-a="m" data-id="task:${t.id}">${ic('edit')}Düzenle</button>${t.status === 'done' ? `<button class="sm ghost" data-a="reopen" data-id="${t.id}">${ic('undo')}Onayı geri al</button>` : ''}</div></div>`).join('') || '<p class="mute small">Bu aşamada görev yok.</p>'}</div></section>`; }).join('')}</div>`;
}
function vPhotos(p, u) {
  const ts = tasksOf(p.id).filter(t => t.photos.length && (u.role === 'admin' || t.status === 'done')).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  if (!ts.length) return `<div class="card">${empty('image', 'Henüz fotoğraf yok. Ustalar işi bitirdikçe burada görünecek.')}</div>`;
  return `<div class="head"><h2>Şantiye fotoğrafları</h2><span class="mute small">${ts.reduce((a, t) => a + t.photos.length, 0)} fotoğraf</span></div><div class="photos">${ts.flatMap(t => t.photos.map((src, i) => `<figure><button data-a="photo" data-id="${t.id}:${i}" aria-label="${esc(t.title)} fotoğrafını büyüt"><img src="${esc(src)}" alt="${esc(t.title)}" loading="lazy"></button><figcaption><b>${esc(t.title)}</b><span class="mute">${t.doneAt ? ft(t.doneAt) : ''}${t.status !== 'done' ? ' · onay bekliyor' : ''}</span></figcaption></figure>`)).join('')}</div>`;
}
function vPay(p, u) {
  const ps = db.payments.filter(x => x.projectId === p.id).sort((a, b) => a.due.localeCompare(b.due));
  const tot = ps.reduce((a, x) => a + x.amount, 0), paid = ps.filter(x => x.paid).reduce((a, x) => a + x.amount, 0);
  const extra = db.changes.filter(x => x.projectId === p.id && x.status === 'approved').reduce((a, x) => a + (+x.cost || 0), 0);
  return `<div class="cols"><section class="card"><div class="head"><h2>Ödeme planı</h2>${u.role === 'admin' ? `<button class="pri sm" data-a="m" data-id="pay">${ic('plus')}Ödeme</button>` : ''}</div>
<div class="list">${ps.map(x => { const st = x.paid ? ['green', 'check', 'Ödendi', 'done'] : daysTo(x.due) < 0 ? ['red', 'alert', 'Vadesi geçti', 'late'] : ['grey', 'clock', dueTxt(x.due), 'todo']; return `<div class="prow"><span class="ico ${st[0]}">${ic(st[1])}</span><div><b>${esc(x.title)}</b><br><span class="small mute">${fd(x.due)}</span></div><div class="amt">${tl(x.amount)}<span class="chip ${st[3]}">${st[2]}</span>${u.role === 'admin' ? `<button class="sm ghost" data-a="paid" data-id="${x.id}">${x.paid ? 'Geri al' : 'Ödendi işaretle'}</button>` : ''}</div></div>`; }).join('') || '<p class="mute">Ödeme planı girilmemiş.</p>'}</div></section>
<section class="card"><h2 style="margin-bottom:16px">Özet</h2><div class="paysum"><div><b style="color:var(--green)">${tl(paid)}</b><span>Ödenen</span></div><div><b>${tl(tot - paid)}</b><span>Kalan</span></div><div><b>${tl(tot)}</b><span>Toplam</span></div></div>${bar(tot ? paid / tot : 0, 'green')}<p class="small mute" style="margin-top:10px">Ödemelerin %${pct(tot ? paid / tot : 0)}'i tamamlandı.</p>${extra ? `<p class="small" style="margin-top:14px">Onaylanan ek işler: <b>${tl(extra)}</b></p>` : ''}</section></div>`;
}
function vChanges(p, u) {
  const cs = db.changes.filter(x => x.projectId === p.id).sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || b.at - a.at);
  const lbl = { pending: ['review', 'Karar bekleniyor'], approved: ['done', 'Onaylandı'], declined: ['late', 'İstenmedi'] };
  return `<div class="head"><div><h2>Ek işler</h2><p class="mute small" style="margin-top:4px">Sözleşme dışı her iş, fiyatı ve süreye etkisiyle onayınıza sunulur.</p></div>${u.role === 'admin' ? `<button class="pri" data-a="m" data-id="change">${ic('plus')}Ek iş teklifi</button>` : ''}</div>
<div class="grid">${cs.map(x => `<article class="card" style="display:grid;gap:14px${x.status === 'pending' ? ';border:2px solid var(--amber)' : ''}"><div class="row between"><span class="chip ${lbl[x.status][0]}">${lbl[x.status][1]}</span><span class="small mute">${ft(x.at)}</span></div><h3 style="font-size:19px">${esc(x.title)}</h3>${x.desc ? `<p class="mute">${esc(x.desc)}</p>` : ''}
<div class="paysum" style="grid-template-columns:1fr 1fr;margin:0"><div><b>${tl(x.cost)}</b><span>Ek maliyet</span></div><div><b>+${esc(x.days)} gün</b><span>Süreye etkisi</span></div></div>
${x.status === 'pending' && u.role === 'client' ? `<div class="acts" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="ok lg" data-a="chg" data-id="${x.id}:approved">${ic('check')}Onaylıyorum</button><button class="lg" data-a="chg" data-id="${x.id}:declined">${ic('x')}İstemiyorum</button></div>` : ''}</article>`).join('') || `<div class="card">${empty('file', 'Ek iş yok.')}</div>`}</div>`;
}
function vChat(p, u) {
  const ms = db.messages.filter(m => m.projectId === p.id).sort((a, b) => a.at - b.at);
  return `<section class="card" style="display:grid;gap:14px;max-width:820px"><div><h2>Mesajlar</h2><p class="small mute" style="margin-top:4px">${u.role === 'client' ? 'Mimarınızla yazışın. Konuşulanlar burada kayıtlı kalır.' : esc(user(p.clientId).name) + ' ile yazışma'}</p></div>
<div class="chat" id="chat">${ms.map(m => { const w = user(m.userId); return `<div class="msg${m.userId === u.id ? ' mine' : ''}">${av(w, 's')}<div class="b">${esc(m.text)}<small>${m.userId === u.id ? '' : esc(w.name) + ' · '}${ft(m.at)}</small></div></div>`; }).join('') || empty('chat', 'Henüz mesaj yok. İlk mesajı siz yazın.')}</div>
<form data-f="msg" class="composer"><label for="msgtext" class="vh">Mesaj</label><input id="msgtext" name="text" placeholder="Mesajınızı yazın…" required autocomplete="off"><button class="pri iconbtn" aria-label="Gönder">${ic('send')}</button></form></section>`;
}

/* ---------- onaylar, kişiler, ayarlar ---------- */
function vApprovals() {
  const rev = db.tasks.filter(t => t.status === 'review').sort((a, b) => (a.doneAt || 0) - (b.doneAt || 0));
  return `<div class="wrap sec"><h1>Onaylar</h1><p class="mute" style="margin-top:8px;max-width:60ch">Ustalar bu işleri bitirdiğini bildirdi. Fotoğrafa bakın: <b>Onayla</b> derseniz ilerleme müşteriye yansır, <b>Düzelttir</b> derseniz iş notunuzla ustaya geri döner.</p></div>
<div class="wrap">${rev.length ? `<div class="grid">${rev.map(aCard).join('')}</div>` : `<div class="card">${empty('checkc', 'Onay bekleyen iş yok.')}</div>`}</div>`;
}
function vPeople() {
  const grp = (r, title, icon) => `<section class="card"><div class="head"><h2>${title}</h2><span class="ico ${r === 'worker' ? 'amber' : r === 'client' ? '' : 'grey'}">${ic(icon)}</span></div><div class="list">${db.users.filter(u => u.role === r).map(u => {
    const n = r === 'worker' ? db.tasks.filter(t => t.workerId === u.id && t.status !== 'done').length + ' açık görev' : r === 'client' ? db.projects.filter(p => p.clientId === u.id).map(p => p.name).join(', ') || 'Proje yok' : 'Ofis';
    const appUrl = location.origin + location.pathname;
    const msg = encodeURIComponent(LIVE ? `Merhaba ${u.name}, YLCN Architecture uygulamasını ${appUrl} adresinden açıp ${u.pin} giriş kodunu yazabilirsiniz. Açtıktan sonra telefonunuza uygulama olarak da kurabilirsiniz.` : `Merhaba ${u.name}, YLCN Architecture uygulamasına adınızı seçip ${u.pin} kodu ile giriş yapabilirsiniz.`);
    return `<div style="display:grid;gap:10px">${person(u, (u.trade ? u.trade + ' · ' : '') + n)}<div class="row"><span class="chip">Kod ${esc(u.pin)}</span><a class="btn sm" href="https://wa.me/?text=${msg}" target="_blank" rel="noopener">${ic('wa')}Davet et</a><button class="sm ghost" data-a="m" data-id="newcode:${u.id}">Yeni kod</button>${r !== 'admin' ? `<button class="sm ghost danger" data-a="m" data-id="deluser:${u.id}" aria-label="${esc(u.name)} kaldır">${ic('trash')}</button>` : ''}</div></div>`;
  }).join('') || '<p class="mute">Kimse yok.</p>'}</div></section>`;
  return `<div class="wrap sec"><div class="head"><h1>Kişiler</h1><button class="pri" data-a="m" data-id="person">${ic('plus')}Kişi ekle</button></div></div>
<div class="wrap grid">${grp('client', 'Müşteriler', 'home')}${grp('worker', 'Ustalar', 'tool')}${grp('admin', 'Ofis', 'building')}</div>`;
}
function vSettings() {
  return `<div class="wrap sec"><h1>Ayarlar</h1></div><div class="wrap grid">
<section class="card form"><h2>Onay akışı</h2><label class="switch" for="appr"><span>Usta işi bitirince önce mimar onaylasın</span><input type="checkbox" id="appr" data-a="appr" ${db.settings.approval ? 'checked' : ''}></label><p class="small mute">Kapatırsanız usta “Bitirdim” dediği anda iş tamamlanmış sayılır ve müşteri hemen görür.</p></section>
<section class="card form"><h2>Telefona kurulum</h2><p class="small mute">Müşteri ve ustalarınız uygulamayı telefonlarına kurup ana ekrandan açabilir. Uygulama mağazası gerekmez.</p><div><button data-a="install">${ic('phone')}Nasıl kurulur?</button></div></section>
${LIVE ? `<section class="card form"><h2>Sunucu</h2><p class="small mute">Uygulama ortak sunucuya bağlı. Herkes aynı veriyi görür, değişiklikler diğer telefonlara anında düşer.</p><div class="row"><button data-a="copy">${ic('copy')}Verileri kopyala</button></div></section></div>` : `<section class="card form"><h2>Veriler</h2><p class="small mute">Bu deneme sürümünde veriler yalnızca bu cihazda saklanır.</p><div class="row"><button data-a="copy">${ic('copy')}Verileri kopyala</button><button class="danger" data-a="m" data-id="reset">${ic('undo')}Örnek verilere dön</button></div></section></div>`}`;
}

/* ---------- usta ---------- */
function vWorker(u) {
  const mine = db.tasks.filter(t => t.workerId === u.id), f = ui.filter;
  const list = mine.filter(t => f === 'aktif' ? (t.status === 'todo' || t.status === 'doing') : f === 'onay' ? t.status === 'review' : t.status === 'done').sort((a, b) => f === 'bitti' ? (b.approvedAt || 0) - (a.approvedAt || 0) : a.due.localeCompare(b.due));
  const act = mine.filter(t => t.status === 'todo' || t.status === 'doing');
  const groups = f === 'aktif' ? [['Geciken', list.filter(late)], ['Bugün ve yarın', list.filter(t => !late(t) && daysTo(t.due) <= 1)], ['Bu hafta', list.filter(t => daysTo(t.due) > 1 && daysTo(t.due) <= 7)], ['Daha sonra', list.filter(t => daysTo(t.due) > 7)]] : [['', list]];
  const title = f === 'aktif' ? `Merhaba ${esc(u.name.split(' ')[0])}` : f === 'onay' ? 'Onay bekleyen işlerin' : 'Onaylanan işlerin';
  const sub = f === 'aktif' ? (act.length ? `${act.length} işin var. Bitirdiğinde fotoğrafını çekip gönder.` : 'Şu an açık işin yok.') : f === 'onay' ? 'Mimar kontrol ediyor. Onaylanınca sana bildirim gelecek.' : 'Tebrikler, bu işler tamam.';
  return `<div class="wrap sec"><h1>${title}</h1><p class="mute" style="margin-top:8px">${sub}</p></div>
<div class="wrap">${groups.filter(g => g[1].length).map(([h, ts]) => `${h ? `<h2 style="margin:8px 0 12px;${h === 'Geciken' ? 'color:var(--red)' : ''}">${h}</h2>` : ''}<div class="grid" style="margin-bottom:24px">${ts.map(vTaskCard).join('')}</div>`).join('') || `<div class="card">${empty(f === 'aktif' ? 'checkc' : 'clock', f === 'aktif' ? 'Yapılacak işin kalmadı. Eline sağlık!' : 'Bu listede iş yok.')}</div>`}</div>`;
}
function vTaskCard(t) {
  const p = proj(t.projectId), f = db.phases.find(x => x.id === t.phaseId);
  const n = t.checklist.length, k = t.checklist.filter(x => x.d).length;
  return `<article class="card tcard${late(t) ? ' is-late' : ''}"><div class="top2"><span>${esc(p?.name)} · ${esc(f?.name)}</span>${due(t)}</div>
<h3>${esc(t.title)}</h3>${steps(t)}
${n ? `<div style="display:grid;gap:6px"><span class="small mute">${k}/${n} adım tamam</span>${bar(k / n, 'thin green')}</div>` : ''}
${t.reject && t.status !== 'done' ? `<p class="note bad">${ic('alert')}<span><b>Mimar düzeltme istedi:</b> ${esc(t.reject)}</span></p>` : ''}
<div class="row">${t.status === 'todo' ? `<button class="pri lg" style="flex:1" data-a="start" data-id="${t.id}">${ic('play')}İşe başla</button>` : ''}${t.status === 'doing' ? `<button class="ok lg" style="flex:1" data-a="m" data-id="finish:${t.id}">${ic('camera')}Bitirdim</button>` : ''}<button class="lg" data-a="m" data-id="detail:${t.id}"${t.status === 'review' || t.status === 'done' ? ' style="flex:1"' : ''}>Detay</button></div></article>`;
}

/* ---------- pencereler ---------- */
function sheet(title, body, wide) { return `<div class="modal" data-a="bg"><div class="sheet${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button class="ghost iconbtn" data-a="close" aria-label="Kapat">${ic('x')}</button></header>${body}</div></div>`; }
function vModal(u) {
  const m = ui.modal; if (!m) return '';
  const i0 = m.indexOf(':'), k = i0 < 0 ? m : m.slice(0, i0), id = i0 < 0 ? '' : m.slice(i0 + 1);
  const workers = db.users.filter(x => x.role === 'worker'), clients = db.users.filter(x => x.role === 'client');
  if (k === 'notes') {
    const ns = db.notes.filter(n => n.userId === u.id).sort((a, b) => b.at - a.at).slice(0, 30);
    return sheet('Bildirimler', ns.length ? `<div class="list">${ns.map(n => `<div class="feed${n.read ? '' : ' unread'}"><span class="ico ${/onaylandı|tamamlandı|alındı/.test(n.text) ? 'green' : /düzeltme|bildirdi/.test(n.text) ? 'amber' : ''}">${ic(/onaylandı|tamamlandı/.test(n.text) ? 'check' : /ödeme/.test(n.text) ? 'wallet' : /ek iş/i.test(n.text) ? 'file' : /görev/i.test(n.text) ? 'tool' : 'bell')}</span><div><p>${esc(n.text)}</p><span class="small mute">${ft(n.at)}</span></div></div>`).join('')}</div>` : empty('bell', 'Bildirim yok.'));
  }
  if (k === 'photo') {
    const j = id.lastIndexOf(':'), t = db.tasks.find(x => x.id === id.slice(0, j)), n = +id.slice(j + 1);
    if (!t) return '';
    const nav = t.photos.length > 1 ? `<div class="row between"><button data-a="photo" data-id="${t.id}:${(n - 1 + t.photos.length) % t.photos.length}">${ic('back')}Önceki</button><span class="mute small">${n + 1} / ${t.photos.length}</span><button data-a="photo" data-id="${t.id}:${(n + 1) % t.photos.length}">Sonraki${ic('next')}</button></div>` : '';
    return sheet(t.title, `<div class="lightbox"><img src="${esc(t.photos[n])}" alt="${esc(t.title)}"></div>${nav}${person(user(t.workerId), t.doneAt ? ft(t.doneAt) : '')}${t.note ? `<p class="note">${ic('chat')}<span>${esc(t.note)}</span></p>` : ''}${u.role === 'admin' && t.status === 'review' ? `<div class="acts" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="ok lg" data-a="approve" data-id="${t.id}">${ic('check')}Onayla</button><button class="lg" data-a="m" data-id="reject:${t.id}">${ic('undo')}Düzelttir</button></div>` : ''}`, true);
  }
  if (k === 'project') {
    const p = proj(id) || { name: '', clientId: clients[0]?.id, address: '', start: today(), end: plus(90), budget: '', note: '' };
    return sheet(id ? 'Projeyi düzenle' : 'Yeni proje', `<form class="form" data-f="project" data-id="${esc(id)}">
<label for="pn">Proje adı<input id="pn" name="name" required value="${esc(p.name)}" placeholder="Örn. Bebek Daire Yenileme"></label>
<div class="two"><label for="pc">Müşteri<select id="pc" name="clientId">${clients.map(c => opt(c.id, c.name, p.clientId)).join('')}</select></label><label for="pa">Adres<input id="pa" name="address" value="${esc(p.address)}"></label></div>
<div class="two"><label for="ps">Başlangıç<input id="ps" type="date" name="start" value="${esc(p.start)}" required></label><label for="pe">Teslim tarihi<input id="pe" type="date" name="end" value="${esc(p.end)}" required></label></div>
<label for="pb">Bütçe (TL)<input id="pb" name="budget" type="number" min="0" step="1000" inputmode="numeric" value="${esc(p.budget)}"></label>
${id ? '' : '<label class="check"><input type="checkbox" name="tpl" checked> Hazır aşamaları ekle (yıkım, tesisat, elektrik, sıva, seramik, boya, doğrama, teslim)</label>'}
<button class="pri lg">${ic('check')}Kaydet</button>${id ? `<button type="button" class="danger ghost" data-a="delproj" data-id="${esc(id)}">${ic('trash')}Projeyi sil</button>` : ''}</form>`);
  }
  if (k === 'phase') {
    const f = db.phases.find(x => x.id === id) || { name: '', weight: 10, start: today(), end: plus(14) };
    return sheet(id ? 'Aşamayı düzenle' : 'Aşama ekle', `<form class="form" data-f="phase" data-id="${esc(id)}">
<label for="fn">Aşama adı<input id="fn" name="name" required value="${esc(f.name)}" placeholder="Örn. Mutfak montajı"></label>
<label for="fw">Projedeki payı (%)<input id="fw" name="weight" type="number" min="1" max="100" inputmode="numeric" value="${esc(f.weight)}"></label>
<div class="two"><label for="fs">Başlangıç<input id="fs" type="date" name="start" value="${esc(f.start)}"></label><label for="fe">Bitiş<input id="fe" type="date" name="end" value="${esc(f.end)}"></label></div>
<p class="small mute">Pay, bu aşama bitince projenin ne kadar ilerleyeceğidir. Örneğin seramik %20 ise, bitince proje %20 ilerler.</p>
<button class="pri lg">${ic('check')}Kaydet</button>${id ? `<button type="button" class="danger ghost" data-a="delphase" data-id="${esc(id)}">${ic('trash')}Aşamayı sil</button>` : ''}</form>`);
  }
  if (k === 'task') {
    const [tid, fid] = id.split(':');
    const p = proj(ui.pid), fs = phasesOf(ui.pid);
    const t = db.tasks.find(x => x.id === tid) || { title: '', phaseId: fid || curPhase(ui.pid)?.id || fs[0]?.id, workerId: workers[0]?.id, due: plus(7), size: 2, desc: '', checklist: [] };
    return sheet(tid ? 'Görevi düzenle' : 'Yeni görev', `<form class="form" data-f="task" data-id="${esc(tid || '')}"><p class="mute small">${esc(p.name)}</p>
<label for="tt">Yapılacak iş<input id="tt" name="title" required value="${esc(t.title)}" placeholder="Örn. Mutfak tezgâh arası seramik"></label>
<div class="two"><label for="tw">Usta<select id="tw" name="workerId">${workers.map(w => opt(w.id, w.name + (w.trade ? ' · ' + w.trade : ''), t.workerId)).join('')}</select></label><label for="td">Termin<input id="td" type="date" name="due" value="${esc(t.due)}" required></label></div>
<div class="two"><label for="tf">Aşama<select id="tf" name="phaseId">${fs.map(f => opt(f.id, f.name, t.phaseId)).join('')}</select></label><label for="tz">İşin büyüklüğü<select id="tz" name="size">${[[1, 'Küçük'], [2, 'Orta'], [3, 'Büyük']].map(([v, l]) => opt(String(v), l, String(t.size))).join('')}</select></label></div>
<label for="tx">Açıklama (isteğe bağlı)<textarea id="tx" name="desc" placeholder="Ustanın bilmesi gerekenler">${esc(t.desc)}</textarea></label>
<label for="tc">Adımlar (her satıra bir adım)<textarea id="tc" name="checklist" placeholder="Temiz su hattı&#10;Atık su hattı&#10;Basınç testi">${esc(t.checklist.map(x => x.t).join('\n'))}</textarea></label>
<button class="pri lg">${ic('check')}${tid ? 'Kaydet' : 'Ustaya gönder'}</button>${tid ? `<button type="button" class="danger ghost" data-a="deltask" data-id="${esc(tid)}">${ic('trash')}Görevi sil</button>` : ''}</form>`);
  }
  if (k === 'reject') {
    const t = db.tasks.find(x => x.id === id);
    return sheet('Düzeltme iste', `<form class="form" data-f="reject" data-id="${esc(id)}">${person(user(t.workerId), t.title)}<label for="rr">Ustaya ne söylemek istersiniz?<textarea id="rr" name="reason" required placeholder="Örn. Duşakabin köşesindeki derzler eşit değil, yeniden çekilmeli."></textarea></label><button class="pri lg">${ic('send')}Ustaya gönder</button></form>`);
  }
  if (k === 'finish') {
    const t = db.tasks.find(x => x.id === id);
    return sheet('İşi bitirdim', `<form class="form" data-f="finish" data-id="${esc(id)}"><div><h3>${esc(t.title)}</h3><p class="small mute">${esc(proj(t.projectId)?.name)}</p></div>
${t.checklist.length ? `<div style="display:grid;gap:8px"><b class="small">Adımları işaretle</b>${t.checklist.map((c, i) => `<label class="check"><input type="checkbox" data-a="cl" data-id="${t.id}:${i}" ${c.d ? 'checked' : ''}> ${esc(c.t)}</label>`).join('')}</div>` : ''}
<label class="shoot" for="ph"><span class="ico">${ic('camera')}</span><b>Fotoğraf çek veya seç</b><span class="small mute">İşin son hali görünsün, birden fazla seçebilirsin</span></label><input id="ph" class="vh" type="file" accept="image/*" capture="environment" multiple data-a="files">
<div class="thumbs" id="draft">${draftHtml()}</div>
<label for="nt">Not (isteğe bağlı)<textarea id="nt" name="note" placeholder="Örn. Derz dolgusu kuruyunca silikon çekilecek.">${esc(t.note)}</textarea></label>
<p class="small mute">${db.settings.approval ? 'Gönderince mimar kontrol edecek. Onaylanınca sana haber gelir.' : 'Gönderince iş tamamlanır ve müşteri görür.'}</p>
<button class="ok lg">${ic('send')}Gönder</button></form>`);
  }
  if (k === 'detail') {
    const t = db.tasks.find(x => x.id === id), f = db.phases.find(x => x.id === t.phaseId), lock = t.status === 'done' || t.status === 'review';
    return sheet(t.title, `<p class="mute">${esc(proj(t.projectId)?.name)} · ${esc(f?.name)}</p>${steps(t)}<div>${due(t)}</div>
${t.desc ? `<p>${esc(t.desc)}</p>` : ''}
${t.reject && t.status !== 'done' ? `<p class="note bad">${ic('alert')}<span><b>Mimar düzeltme istedi:</b> ${esc(t.reject)}</span></p>` : ''}
${t.checklist.length ? `<div style="display:grid;gap:8px"><b class="small">Adımlar</b>${t.checklist.map((c, i) => `<label class="check"><input type="checkbox" data-a="cl" data-id="${t.id}:${i}" ${c.d ? 'checked' : ''} ${lock ? 'disabled' : ''}> ${esc(c.t)}</label>`).join('')}</div>` : ''}
${t.photos.length ? `<div class="thumbs">${t.photos.map((s, i) => `<button data-a="photo" data-id="${t.id}:${i}" aria-label="Fotoğrafı büyüt"><img src="${esc(s)}" alt=""></button>`).join('')}</div>` : ''}
${t.note ? `<p class="note">${ic('chat')}<span>${esc(t.note)}</span></p>` : ''}
<div style="display:grid;gap:10px">${t.status === 'todo' ? `<button class="pri lg" data-a="start" data-id="${t.id}">${ic('play')}İşe başla</button>` : ''}${t.status === 'doing' ? `<button class="ok lg" data-a="m" data-id="finish:${t.id}">${ic('camera')}Bitirdim</button>` : ''}<button class="lg" data-a="m" data-id="issue:${t.id}">${ic('alert')}Sorun / malzeme bildir</button></div>`);
  }
  if (k === 'issue') {
    const t = db.tasks.find(x => x.id === id);
    const ps = [...new Set(db.tasks.filter(x => x.workerId === u.id).map(x => x.projectId))].map(proj).filter(Boolean);
    return sheet('Mimara bildir', `<form class="form" data-f="issue" data-id="${esc(id)}">
${t ? `<p class="mute">${esc(t.title)} · ${esc(proj(t.projectId)?.name)}</p>` : `<label for="ip">Hangi proje?<select id="ip" name="projectId">${ps.map(p => opt(p.id, p.name)).join('')}</select></label>`}
<fieldset style="border:0;margin:0;padding:0;display:grid;gap:8px"><legend class="small" style="font-weight:600;margin-bottom:8px">Ne bildirmek istiyorsun?</legend><div class="two">${[['Malzeme', 'Malzeme lazım', 'box'], ['Sorun', 'Sorun var', 'alert'], ['Soru', 'Sorum var', 'chat']].map(([v, l, i], j) => `<label class="check"><input type="radio" name="kind" value="${v}" ${j ? '' : 'checked'}> ${ic(i)} ${l}</label>`).join('')}</div></fieldset>
<label for="it">Açıklama<textarea id="it" name="text" required placeholder="Örn. 4 m² daha duvar seramiği gerekiyor, aynı seri."></textarea></label><button class="pri lg">${ic('send')}Mimara gönder</button></form>`);
  }
  if (k === 'install') {
    const ios = `<section class="card form" style="box-shadow:none"><h3>iPhone / iPad</h3><ol class="howto"><li><span class="ico">${ic('share')}</span><span><b>Safari</b> ile açın ve alttaki <b>Paylaş</b> simgesine dokunun.</span></li><li><span class="ico">${ic('plus')}</span><span>Listeyi kaydırıp <b>Ana Ekrana Ekle</b>'ye dokunun.</span></li><li><span class="ico">${ic('check')}</span><span>Sağ üstte <b>Ekle</b>'ye dokunun. YLCN simgesi ana ekranda.</span></li></ol></section>`;
    const and = `<section class="card form" style="box-shadow:none"><h3>Android</h3><ol class="howto"><li><span class="ico">${ic('more')}</span><span><b>Chrome</b> ile açın ve sağ üstteki <b>⋮</b> menüsüne dokunun.</span></li><li><span class="ico">${ic('phone')}</span><span><b>Uygulamayı yükle</b> ya da <b>Ana ekrana ekle</b>'yi seçin.</span></li><li><span class="ico">${ic('check')}</span><span><b>Yükle</b>'ye dokunun. YLCN uygulama listenizde.</span></li></ol></section>`;
    return sheet('Telefona kur', `<p class="mute">Kurulunca YLCN simgesiyle ana ekrandan açılır, tam ekran çalışır, internet zayıfken bile açılır.</p>${isIOS ? ios + and : and + ios}`);
  }
  if (k === 'pay') return sheet('Ödeme ekle', `<form class="form" data-f="pay"><label for="yt">Başlık<input id="yt" name="title" required placeholder="Örn. İnce işler hakedişi"></label><div class="two"><label for="ya">Tutar (TL)<input id="ya" name="amount" type="number" min="0" inputmode="numeric" required></label><label for="yd">Vade<input id="yd" type="date" name="due" value="${plus(30)}" required></label></div><button class="pri lg">${ic('check')}Kaydet</button></form>`);
  if (k === 'change') return sheet('Ek iş teklifi', `<form class="form" data-f="change"><label for="ct">Ek iş<input id="ct" name="title" required placeholder="Örn. Balkona deck kaplama"></label><label for="cd">Açıklama<textarea id="cd" name="desc"></textarea></label><div class="two"><label for="cc">Ek maliyet (TL)<input id="cc" name="cost" type="number" min="0" inputmode="numeric" required></label><label for="cy">Süreye etkisi (gün)<input id="cy" name="days" type="number" min="0" inputmode="numeric" value="0"></label></div><p class="small mute">Müşteriye bildirim gider. Onaylarsa tutar hesaba eklenir.</p><button class="pri lg">${ic('send')}Müşteriye gönder</button></form>`);
  if (k === 'person') return sheet('Kişi ekle', `<form class="form" data-f="person"><label for="un">Ad soyad<input id="un" name="name" required></label><fieldset style="border:0;margin:0;padding:0"><legend class="small" style="font-weight:600;margin-bottom:8px">Rolü</legend><div class="two">${[['worker', 'Usta', 'tool'], ['client', 'Müşteri', 'home'], ['admin', 'Ofis', 'building']].map(([v, l, i], j) => `<label class="check"><input type="radio" name="role" value="${v}" ${j ? '' : 'checked'}> ${ic(i)} ${l}</label>`).join('')}</div></fieldset><div class="two"><label for="utr">Uzmanlık (usta için)<input id="utr" name="trade" placeholder="Örn. Elektrik"></label><label for="up">Telefon<input id="up" name="phone" type="tel" inputmode="tel"></label></div><p class="small mute">${CODE_LEN} haneli giriş kodu otomatik verilir. Sonra WhatsApp ile davet gönderebilirsiniz.</p><button class="pri lg">${ic('plus')}Ekle</button></form>`);
  if (k === 'newcode') return sheet('Yeni giriş kodu', `${person(user(id))}<p>Bu kişiye yeni bir giriş kodu verilsin mi? Eski kod çalışmaz olur${LIVE ? ' ve eski kodla açık olan telefonlardaki oturum kapanır' : ''}. Telefon kaybolduğunda ya da kod başkasının eline geçtiğinde kullanın.</p><div class="row"><button class="pri" data-a="newcode" data-id="${esc(id)}">Yeni kod ver</button><button data-a="close">Vazgeç</button></div>`);
  if (k === 'deluser') return sheet('Kişiyi kaldır', `${person(user(id))}<p>Bu kişi uygulamadan kaldırılsın mı? Geçmiş kayıtlar silinmez.</p><div class="row"><button class="pri" data-a="deluser" data-id="${esc(id)}">${ic('trash')}Kaldır</button><button data-a="close">Vazgeç</button></div>`);
  if (k === 'reset') return sheet('Örnek verilere dön', `<p>Yaptığınız tüm değişiklikler silinip örnek veriler yüklenecek.</p><div class="row"><button class="pri" data-a="reset">${ic('undo')}Sıfırla</button><button data-a="close">Vazgeç</button></div>`);
  return '';
}
const draftHtml = () => ui.draft.map((s, i) => `<div><img src="${esc(s)}" alt="Eklenen fotoğraf ${i + 1}"><button type="button" class="rm" data-a="rmdraft" data-id="${i}" aria-label="Fotoğrafı çıkar">${ic('x')}</button></div>`).join('');

/* ---------- yönlendirme ---------- */
function route(u) {
  if (u.role === 'client') {
    const mine = db.projects.filter(p => p.clientId === u.id);
    if (!mine.some(p => p.id === ui.pid)) ui.pid = mine[0]?.id;
    if (!ui.pid) return `<div class="wrap sec"><h1>Hoş geldiniz</h1><div class="card" style="margin-top:16px">${empty('home', 'Size atanmış bir proje henüz yok.')}</div></div>`;
    return vProject(u);
  }
  if (u.role === 'worker') return vWorker(u);
  if (!ui.view) ui.view = 'panel';
  return ({ panel: vPanel, projeler: vProjects, proje: vProject, onaylar: vApprovals, kisiler: vPeople, ayarlar: vSettings }[ui.view] || vPanel)(u);
}
function render() {
  const u = me(), app = $('#app');
  if (!u) { app.innerHTML = vLogin() + (ui.modal === 'install' ? vModal({}) : ''); return; }
  app.innerHTML = vTop(u) + `<main>${route(u)}</main>` + vModal(u);
  const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight;
}
const go = () => { ui.modal = null; render(); scrollTo(0, 0); };


/* ---------- veri işlemleri: deneme modu (cihazda) ---------- */
const T = id => db.tasks.find(x => x.id === id);
function tplPhases(start, end) {
  const n = TEMPLATE.length, len = Math.max(n, daysTo(end) - daysTo(start));
  return TEMPLATE.map(([name, weight], i) => { const s = parse(start), a = new Date(s), b = new Date(s); a.setDate(s.getDate() + Math.round(len * i / n)); b.setDate(s.getDate() + Math.round(len * (i + 1) / n)); return { name, weight, start: ymd(a), end: ymd(b), position: i }; });
}
function approveLocal(t, by) {
  t.status = 'done'; t.approvedAt = Date.now(); t.reject = '';
  const p = proj(t.projectId);
  log(p.id, `${t.title} tamamlandı.`);
  if (t.workerId !== by) notify(t.workerId, `"${t.title}" işin onaylandı. Eline sağlık!`);
  notify(p.clientId, `${p.name}: "${t.title}" tamamlandı. Proje %${pct(projProg(p.id))} oldu.`);
}
const demoApi = {
  async login(code) { const u = db.users.find(x => x.id === ui.pick); return u && u.pin === code ? u.id : null; },
  async logout() { },
  async load() { },
  async approve(id) { approveLocal(T(id), session); },
  async reopen(id) { const t = T(id); t.status = 'review'; t.approvedAt = null; },
  async start(id) { const t = T(id); t.status = 'doing'; log(t.projectId, `${t.title} başladı.`); },
  async check(id, i) { const t = T(id); t.checklist[i].d = !t.checklist[i].d; },
  async resolve(id) { const i = db.issues.find(x => x.id === id); i.done = true; notify(i.userId, `Talebin halledildi: ${i.text}`); },
  async paid(id) { const x = db.payments.find(y => y.id === id); x.paid = !x.paid; if (x.paid) { log(x.projectId, `${x.title} ödemesi alındı.`); notify(proj(x.projectId).clientId, `${x.title} ödemeniz alındı, teşekkür ederiz.`); } },
  async decide(id, st) { const c = db.changes.find(x => x.id === id); c.status = st; const p = proj(c.projectId); log(p.id, `Ek iş ${st === 'approved' ? 'onaylandı' : 'istenmedi'}: ${c.title}.`); notify(admins(), `${user(p.clientId).name} ek işi ${st === 'approved' ? 'onayladı' : 'istemedi'}: ${c.title}`); },
  async setApproval(v) { db.settings.approval = v; },
  async delUser(id) { db.users = db.users.filter(u => u.id !== id); },
  async delTask(id) { db.tasks = db.tasks.filter(t => t.id !== id); },
  async delPhase(id) { db.phases = db.phases.filter(f => f.id !== id); db.tasks = db.tasks.filter(t => t.phaseId !== id); },
  async delProject(id) { for (const k of ['phases', 'tasks', 'payments', 'changes', 'messages', 'issues', 'logs']) db[k] = db[k].filter(x => x.projectId !== id); db.projects = db.projects.filter(p => p.id !== id); },
  async readNotes() { db.notes.forEach(n => { if (n.userId === session) n.read = true; }); },
  async message(pid, text) { db.messages.push({ id: uid(), projectId: pid, userId: session, text, at: Date.now() }); notify(me().role === 'client' ? admins() : proj(pid).clientId, `${me().name}: ${text.slice(0, 80)}`); },
  async saveProject(id, v, tpl) {
    if (id) { Object.assign(proj(id), v); return id; }
    const p = { id: uid(), note: '', ...v }; db.projects.push(p);
    if (tpl) tplPhases(v.start, v.end).forEach(f => db.phases.push({ id: uid(), projectId: p.id, ...f }));
    log(p.id, 'Proje oluşturuldu.'); notify(p.clientId, `${p.name} projeniz açıldı. İlerlemeyi buradan takip edebilirsiniz.`);
    return p.id;
  },
  async savePhase(id, v) { if (id) Object.assign(db.phases.find(x => x.id === id), v); else db.phases.push({ id: uid(), projectId: ui.pid, ...v }); },
  async saveTask(id, v) {
    const old = T(id);
    if (old) { if (old.workerId !== v.workerId) notify(v.workerId, `Yeni görev: ${v.title} (${proj(old.projectId).name})`); Object.assign(old, v); }
    else { db.tasks.push({ id: uid(), projectId: ui.pid, status: 'todo', photos: [], note: '', reject: '', doneAt: null, approvedAt: null, ...v }); notify(v.workerId, `Yeni görev: ${v.title} (${proj(ui.pid).name}), termin ${fds(v.due)}.`); }
  },
  async reject(id, reason) { const t = T(id); t.status = 'doing'; t.reject = reason; notify(t.workerId, `"${t.title}" için düzeltme istendi: ${reason}`); },
  async finish(id, photos, note) {
    const t = T(id); t.photos = t.photos.concat(photos); t.note = note; t.doneAt = Date.now();
    if (db.settings.approval) { t.status = 'review'; notify(admins(), `${me().name} "${t.title}" işini bitirdi, onayınızı bekliyor.`); log(t.projectId, `${t.title} bitirildi, kontrol ediliyor.`); }
    else approveLocal(t, session);
  },
  async issue(pid, kind, text) { db.issues.push({ id: uid(), projectId: pid, userId: session, kind, text, at: Date.now(), done: false }); notify(admins(), `${me().name} ${kind.toLocaleLowerCase('tr-TR')} bildirdi: ${text.slice(0, 80)}`); },
  async pay(v) { db.payments.push({ id: uid(), projectId: ui.pid, paid: false, ...v }); },
  async change(v) { const p = proj(ui.pid); db.changes.push({ id: uid(), projectId: p.id, status: 'pending', at: Date.now(), ...v }); notify(p.clientId, `Yeni ek iş teklifi: ${v.title}. Kararınızı bekliyor.`); },
  async person(v) { const pin = String(1000 + Math.floor(Math.random() * 9000)); db.users.push({ id: uid(), pin, ...v }); return pin; },
  async newCode(id) { const u = db.users.find(x => x.id === id); u.pin = String(1000 + Math.floor(Math.random() * 9000)); return u.pin; },
  async reset() { db = seed(); }
};

/* ---------- veri işlemleri: sunucu modu (Supabase) ---------- */
const ok = r => { if (r.error) throw new Error(r.error.message || 'Sunucu hatası'); return r.data; };
const ms = s => s ? Date.parse(s) : null;
const upd = (t, id, v) => sb.from(t).update(v).eq('id', id);
async function loadAll() {
  const q = t => sb.from(t).select('*');
  const r = await Promise.all([sb.rpc('people'), q('projects').order('created_at'), q('phases').order('position').order('start_date'), q('tasks').order('created_at'), q('payments').order('due'), q('changes'), q('messages').order('created_at'), q('logs').order('created_at', { ascending: false }).limit(200), q('issues'), q('notes').order('created_at', { ascending: false }).limit(60), q('settings')]);
  const [pe, pr, ph, ta, pa, ch, me_, lo, is, no, se] = r.map(ok);
  db = {
    v: 1, settings: { approval: se[0]?.approval ?? true },
    users: pe.map(u => ({ id: u.id, name: u.name, role: u.role, trade: u.trade || '', phone: u.phone || '', pin: u.code || '' })),
    projects: pr.map(p => ({ id: p.id, name: p.name, clientId: p.client_id, address: p.address, start: p.start_date, end: p.end_date, budget: +p.budget, note: p.note })),
    phases: ph.map(f => ({ id: f.id, projectId: f.project_id, name: f.name, weight: f.weight, start: f.start_date, end: f.end_date, position: f.position })),
    tasks: ta.map(t => ({ id: t.id, projectId: t.project_id, phaseId: t.phase_id, title: t.title, workerId: t.worker_id, due: t.due, status: t.status, size: t.size, desc: t.descr, checklist: Array.isArray(t.checklist) ? t.checklist : [], photos: t.photos || [], note: t.note, reject: t.reject, doneAt: ms(t.done_at), approvedAt: ms(t.approved_at) })),
    payments: pa.map(x => ({ id: x.id, projectId: x.project_id, title: x.title, amount: +x.amount, due: x.due, paid: x.paid })),
    changes: ch.map(x => ({ id: x.id, projectId: x.project_id, title: x.title, desc: x.descr, cost: +x.cost, days: x.days, status: x.status, at: ms(x.created_at) })),
    messages: me_.map(m => ({ id: m.id, projectId: m.project_id, userId: m.user_id, text: m.text, at: ms(m.created_at) })),
    logs: lo.map(l => ({ id: l.id, projectId: l.project_id, text: l.text, at: ms(l.created_at) })),
    issues: is.map(i => ({ id: i.id, projectId: i.project_id, userId: i.user_id, kind: i.kind, text: i.text, done: i.done, at: ms(i.created_at) })),
    notes: no.map(n => ({ id: n.id, userId: n.user_id, text: n.text, read: n.read, at: ms(n.created_at) }))
  };
}
async function uploadPhoto(taskId, dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${taskId}/${(crypto.randomUUID && crypto.randomUUID()) || uid() + uid()}.jpg`;
  ok(await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
  return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
}
const liveApi = {
  async login(code) {
    const s = (await sb.auth.getSession()).data.session;
    if (!s) ok(await sb.auth.signInAnonymously());
    return ok(await sb.rpc('claim', { p_code: code }));
  },
  async logout() { try { await sb.rpc('leave'); } catch (e) { } try { sb.removeAllChannels(); } catch (e) { } await sb.auth.signOut(); },
  load: loadAll,
  async approve(id) { ok(await upd('tasks', id, { status: 'done', reject: '' })); },
  async reopen(id) { ok(await upd('tasks', id, { status: 'review', approved_at: null })); },
  async start(id) { ok(await upd('tasks', id, { status: 'doing' })); },
  async check(id, i) { const t = T(id); t.checklist = t.checklist.map((c, j) => ({ t: c.t, d: j === i ? !c.d : c.d })); ok(await upd('tasks', id, { checklist: t.checklist })); },
  async resolve(id) { ok(await upd('issues', id, { done: true })); },
  async paid(id) { const x = db.payments.find(y => y.id === id); ok(await upd('payments', id, { paid: !x.paid })); },
  async decide(id, st) { ok(await upd('changes', id, { status: st })); },
  async setApproval(v) { ok(await sb.from('settings').update({ approval: v }).eq('id', 1)); },
  async delUser(id) { ok(await sb.from('profiles').delete().eq('id', id)); },
  async delTask(id) { ok(await sb.from('tasks').delete().eq('id', id)); },
  async delPhase(id) { ok(await sb.from('phases').delete().eq('id', id)); },
  async delProject(id) { ok(await sb.from('projects').delete().eq('id', id)); },
  async readNotes() { ok(await sb.from('notes').update({ read: true }).eq('user_id', session).eq('read', false)); },
  async message(pid, text) { ok(await sb.from('messages').insert({ project_id: pid, user_id: session, text })); },
  async saveProject(id, v, tpl) {
    const row = { name: v.name, client_id: v.clientId || null, address: v.address || '', start_date: v.start, end_date: v.end, budget: v.budget || 0 };
    if (id) { ok(await upd('projects', id, row)); return id; }
    const p = ok(await sb.from('projects').insert(row).select('id').single());
    if (tpl) ok(await sb.from('phases').insert(tplPhases(v.start, v.end).map(f => ({ project_id: p.id, name: f.name, weight: f.weight, start_date: f.start, end_date: f.end, position: f.position }))));
    return p.id;
  },
  async savePhase(id, v) {
    const row = { name: v.name, weight: v.weight, start_date: v.start || null, end_date: v.end || null };
    if (id) ok(await upd('phases', id, row)); else ok(await sb.from('phases').insert({ ...row, project_id: ui.pid, position: phasesOf(ui.pid).length }));
  },
  async saveTask(id, v) {
    const row = { title: v.title, phase_id: v.phaseId, worker_id: v.workerId || null, due: v.due, size: v.size, descr: v.desc || '', checklist: v.checklist };
    if (id) ok(await upd('tasks', id, row)); else ok(await sb.from('tasks').insert({ ...row, project_id: ui.pid }));
  },
  async reject(id, reason) { ok(await upd('tasks', id, { status: 'doing', reject: reason })); },
  async finish(id, photos, note) {
    const urls = [];
    for (const p of photos) urls.push(await uploadPhoto(id, p));
    const t = T(id);
    ok(await upd('tasks', id, { status: db.settings.approval ? 'review' : 'done', photos: t.photos.concat(urls), note }));
  },
  async issue(pid, kind, text) { ok(await sb.from('issues').insert({ project_id: pid, user_id: session, kind, text })); },
  async pay(v) { ok(await sb.from('payments').insert({ project_id: ui.pid, title: v.title, amount: v.amount, due: v.due })); },
  async change(v) { ok(await sb.from('changes').insert({ project_id: ui.pid, title: v.title, descr: v.desc || '', cost: v.cost, days: v.days })); },
  async person(v) { return ok(await sb.rpc('add_person', { p_name: v.name, p_role: v.role, p_trade: v.trade || '', p_phone: v.phone || '' })); },
  async newCode(id) { return ok(await sb.rpc('new_login_code', { p_id: id })); },
  async reset() { }
};
const api = LIVE ? liveApi : demoApi;

/* ---------- eylemler ---------- */
let busy = false, dirty = false;
function errText(e) {
  const m = String(e?.message || e || '');
  if (/fetch|network|Failed|NetworkError|load failed/i.test(m)) return 'Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.';
  if (/JWT|token|session/i.test(m)) return 'Oturumunuz sona erdi. Lütfen tekrar giriş yapın.';
  return m || 'Bir hata oluştu.';
}
async function run(fn, msg) {
  if (busy) return; busy = true; document.body.style.cursor = 'progress';
  try { const r = await fn(); if (LIVE) await api.load(); else save(); render(); if (msg) toast(typeof msg === 'function' ? msg(r) : msg); }
  catch (e) { console.error(e); toast(errText(e), 1); if (LIVE) { try { await api.load(); } catch (x) { } } render(); }
  finally { busy = false; document.body.style.cursor = ''; }
}
async function tryLogin() {
  if (busy) return; busy = true;
  try {
    const pid = await api.login(ui.pin);
    if (pid) {
      session = pid; if (!LIVE) try { localStorage.setItem(SKEY, pid); } catch (e) { }
      if (LIVE) { await api.load(); live(); }
      ui.view = ''; ui.pid = null; ui.tab = 'genel'; ui.filter = 'aktif'; ui.pin = ''; busy = false; go(); return;
    }
    ui.pin = ''; render(); const d = $('#dots'); if (d) d.classList.add('err'); toast('Kod hatalı, tekrar deneyin.', 1);
  } catch (e) { ui.pin = ''; render(); toast(errText(e), 1); }
  busy = false;
}
const A = {
  install: async () => { if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { } installEvt = null; } else { ui.modal = 'install'; render(); } },
  lrole: id => { ui.lr = id; ui.pick = null; render(); },
  pick: id => { ui.pick = id; ui.pin = ''; render(); },
  lback: () => { if (ui.pick) ui.pick = null; else ui.lr = null; ui.pin = ''; render(); },
  key: id => { if (busy) return; if (id === 'del') ui.pin = ui.pin.slice(0, -1); else if (ui.pin.length < CODE_LEN) ui.pin += id; if (ui.pin.length === CODE_LEN) { render(); return tryLogin(); } render(); },
  home: () => { const u = me(); if (u.role === 'admin') ui.view = 'panel'; else if (u.role === 'client') ui.tab = 'genel'; else ui.filter = 'aktif'; go(); },
  nav: id => {
    const u = me();
    if (u.role === 'admin') ui.view = id;
    else if (u.role === 'client') ui.tab = id;
    else if (id === 'talep') { ui.modal = 'issue'; return render(); }
    else ui.filter = id;
    go();
  },
  open: id => { ui.view = 'proje'; ui.pid = id; ui.tab = 'genel'; go(); },
  tab: id => { ui.tab = id; ui.modal = null; render(); },
  logout: async () => { try { await api.logout(); } catch (e) { } session = null; ui.view = ''; ui.pick = null; ui.lr = null; ui.pin = ''; ui.modal = null; if (LIVE) db = blank(); else try { localStorage.removeItem(SKEY); } catch (e) { } render(); scrollTo(0, 0); },
  notes: async () => { ui.modal = 'notes'; render(); if (db.notes.some(n => n.userId === session && !n.read)) { db.notes.forEach(n => { if (n.userId === session) n.read = true; }); try { await api.readNotes(); save(); } catch (e) { } } },
  m: id => { ui.modal = id; ui.draft = []; render(); },
  close: () => { ui.modal = null; dirty = false; render(); },
  photo: id => { ui.modal = 'photo:' + id; render(); },
  approve: id => { ui.modal = null; run(() => api.approve(id), 'Onaylandı. Müşteri bilgilendirildi.'); },
  reopen: id => run(() => api.reopen(id)),
  start: id => { ui.modal = null; run(() => api.start(id), 'Kolay gelsin!'); },
  cl: async id => { const [tid, i] = id.split(':'); try { await api.check(tid, +i); save(); } catch (e) { toast(errText(e), 1); } },
  rmdraft: id => { ui.draft.splice(+id, 1); const d = $('#draft'); if (d) d.innerHTML = draftHtml(); },
  resolve: id => run(() => api.resolve(id), 'Ustaya bildirildi.'),
  paid: id => run(() => api.paid(id)),
  chg: id => { const [cid, st] = id.split(':'); run(() => api.decide(cid, st), st === 'approved' ? 'Onayınız mimara iletildi.' : 'Kararınız mimara iletildi.'); },
  appr: async (id, el) => { const v = el ? el.checked : !db.settings.approval; try { await api.setApproval(v); db.settings.approval = v; save(); toast('Ayar kaydedildi.'); } catch (e) { toast(errText(e), 1); if (el) el.checked = !v; } },
  copy: async () => { try { await navigator.clipboard.writeText(JSON.stringify(db)); toast('Veriler panoya kopyalandı.'); } catch (e) { toast('Kopyalama bu ortamda izinli değil.', 1); } },
  reset: () => { ui.view = ''; ui.modal = null; run(() => api.reset(), 'Örnek veriler yüklendi.'); },
  deluser: id => { ui.modal = null; run(() => api.delUser(id), 'Kişi kaldırıldı.'); },
  newcode: id => { ui.modal = null; const n = user(id).name; run(() => api.newCode(id), c => `${n} için yeni kod: ${c}`); },
  deltask: id => { ui.modal = null; run(() => api.delTask(id), 'Görev silindi.'); },
  delphase: id => { ui.modal = null; run(() => api.delPhase(id), 'Aşama silindi.'); },
  delproj: id => { ui.modal = null; ui.view = 'projeler'; run(() => api.delProject(id), 'Proje silindi.'); }
};
const F = {
  msg: d => {
    const text = d.text.trim(); if (!text) return;
    run(() => api.message(ui.pid, text)).then(() => $('#msgtext')?.focus());
  },
  project: (d, f) => {
    const id = f.dataset.id;
    const v = { name: d.name.trim(), clientId: d.clientId, address: d.address, start: d.start, end: d.end, budget: +d.budget || 0 };
    ui.modal = null;
    run(async () => { const pid = await api.saveProject(id, v, !!d.tpl); if (!id) { ui.view = 'proje'; ui.pid = pid; ui.tab = 'gorevler'; } }, 'Proje kaydedildi.');
  },
  phase: (d, f) => { ui.modal = null; run(() => api.savePhase(f.dataset.id, { name: d.name.trim(), weight: +d.weight || 1, start: d.start, end: d.end }), 'Aşama kaydedildi.'); },
  task: (d, f) => {
    const id = f.dataset.id, old = T(id);
    const prev = old ? Object.fromEntries(old.checklist.map(c => [c.t, c.d])) : {};
    const v = { title: d.title.trim(), phaseId: d.phaseId, workerId: d.workerId, due: d.due, size: +d.size, desc: d.desc, checklist: d.checklist.split('\n').map(s => s.trim()).filter(Boolean).map(t => ({ t, d: !!prev[t] })) };
    ui.modal = null; run(() => api.saveTask(id, v), old ? 'Görev güncellendi.' : 'Görev ustaya gönderildi.');
  },
  reject: (d, f) => { ui.modal = null; run(() => api.reject(f.dataset.id, d.reason.trim()), 'Ustaya iletildi.'); },
  finish: (d, f) => {
    const photos = ui.draft.slice(), id = f.dataset.id; ui.draft = [];
    const btn = f.querySelector('button.ok'); if (btn) { btn.disabled = true; btn.textContent = photos.length ? 'Fotoğraflar yükleniyor…' : 'Gönderiliyor…'; }
    run(async () => { await api.finish(id, photos, d.note.trim()); ui.modal = null; }, db.settings.approval ? 'Gönderildi. Mimar kontrol edecek.' : 'İş tamamlandı.')
      .then(() => { if (ui.modal) { ui.draft = photos; render(); } });
  },
  issue: (d, f) => {
    const t = T(f.dataset.id), pid = t ? t.projectId : d.projectId;
    if (!pid) return toast('Sana atanmış proje yok.', 1);
    ui.modal = null; run(() => api.issue(pid, d.kind || 'Sorun', (t ? t.title + ': ' : '') + d.text.trim()), 'Mimara iletildi.');
  },
  pay: d => { ui.modal = null; run(() => api.pay({ title: d.title.trim(), amount: +d.amount, due: d.due }), 'Ödeme eklendi.'); },
  change: d => { ui.modal = null; run(() => api.change({ title: d.title.trim(), desc: d.desc, cost: +d.cost, days: +d.days || 0 }), 'Teklif müşteriye gönderildi.'); },
  person: d => {
    const v = { name: d.name.trim(), role: d.role, trade: d.role === 'worker' ? d.trade.trim() : '', phone: d.phone };
    ui.modal = null; ui.view = 'kisiler'; run(() => api.person(v), c => `${v.name} eklendi. Giriş kodu: ${c}`);
  }
};

/* ---------- canlı güncelleme (sunucu modu) ---------- */
let rt = 0;
function live() {
  try { sb.removeAllChannels(); } catch (e) { }
  sb.channel('ylcn').on('postgres_changes', { event: '*', schema: 'public' }, () => { clearTimeout(rt); rt = setTimeout(refresh, 400); }).subscribe();
}
async function refresh() {
  if (!session) return;
  if (busy) { clearTimeout(rt); rt = setTimeout(refresh, 800); return; }
  try { await api.load(); } catch (e) { return; }
  if (!db.users.some(u => u.id === session)) return A.logout();
  if (ui.modal && !/^(notes|photo)/.test(ui.modal)) { dirty = true; return; }
  const a = document.activeElement, keep = a && a.id === 'msgtext' ? a.value : null;
  render();
  if (keep !== null) { const m = $('#msgtext'); if (m) { m.value = keep; m.focus(); } }
}
document.addEventListener('visibilitychange', () => { if (LIVE && session && document.visibilityState === 'visible') refresh(); });

function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, 1280 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', LIVE ? 0.8 : 0.7)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a;
  if (el.tagName === 'INPUT' || el.tagName === 'SELECT') { if (a === 'cl' || a === 'appr') A[a](el.dataset.id, el, e); return; }
  if (a === 'bg') { if (e.target === el) A.close(); return; }
  if (A[a]) { e.preventDefault(); A[a](el.dataset.id, el, e); }
});
document.addEventListener('change', async e => {
  const a = e.target.dataset?.a;
  if (a === 'psel') { ui.pid = e.target.value; ui.tab = 'genel'; return go(); }
  if (a !== 'files') return;
  for (const f of e.target.files) { try { ui.draft.push(await shrink(f)); } catch (err) { toast('Bu fotoğraf okunamadı.', 1); } }
  const d = $('#draft'); if (d) d.innerHTML = draftHtml();
  e.target.value = '';
});
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (busy) return; const d = Object.fromEntries(new FormData(f)); F[f.dataset.f]?.(d, f); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.modal) return A.close();
  if (!me() && (LIVE || ui.pick) && !e.target.closest('input,textarea')) {
    if (/^[0-9]$/.test(e.key)) A.key(e.key); else if (e.key === 'Backspace') A.key('del');
  }
});

/* ---------- açılış ---------- */
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Kütüphane yüklenemedi: ' + src)); document.head.appendChild(s); }); }
async function boot() {
  if (!LIVE) return render();
  try {
    if (!window.supabase) await loadScript('vendor/supabase.js');
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
    const s = (await sb.auth.getSession()).data.session;
    if (s) { const pid = ok(await sb.rpc('whoami')); if (pid) { session = pid; await api.load(); live(); } }
  } catch (e) { console.error(e); session = null; setTimeout(() => toast(errText(e), 1), 50); }
  render();
}
boot();
try { if ('serviceWorker' in navigator && window.top === window.self && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
}
