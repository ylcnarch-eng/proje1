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
const ROLE = { admin: 'Mimar / Yönetici', client: 'Müşteri', worker: 'Usta' };
const ST = { todo: 'Başlanmadı', doing: 'Devam ediyor', review: 'Onay bekliyor', done: 'Onaylandı' };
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
let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
if (!db || db.v !== 1) db = seed();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { toast('Kayıt alanı doldu: eski fotoğrafları silin ya da sunucu sürümüne geçin.'); }
}
save();
let session = null;
try { session = localStorage.getItem(SKEY); } catch (e) { }
const ui = { view: '', pid: null, tab: 'genel', modal: null, pick: null, filter: 'aktif', draft: [] };

/* ---------- yardımcılar ---------- */
const me = () => db.users.find(u => u.id === session);
const user = id => db.users.find(u => u.id === id) || { name: 'Silinmiş kişi' };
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
function curPhase(pid) { return phasesOf(pid).find(f => phaseProg(f) < 1); }
function notify(ids, text) { [].concat(ids).filter(Boolean).forEach(userId => db.notes.push({ id: uid(), userId, text, at: Date.now(), read: false })); }
function log(projectId, text) { db.logs.push({ id: uid(), projectId, text, at: Date.now() }); }
const admins = () => db.users.filter(u => u.role === 'admin').map(u => u.id);
let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
function chip(t) {
  if (late(t)) return `<span class="chip late">${daysTo(t.due) === -1 ? '1 gün' : -daysTo(t.due) + ' gün'} gecikti</span>`;
  return `<span class="chip ${t.status}">${ST[t.status]}</span>`;
}
const bar = (p, c = '') => `<div class="bar ${c}"><i style="width:${pct(p)}%"></i></div>`;
const opt = (v, l, sel) => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`;
const dueTxt = s => { const d = daysTo(s); return d === 0 ? 'Bugün' : d === 1 ? 'Yarın' : d === -1 ? 'Dün' : d > 0 ? `${d} gün sonra` : `${-d} gün önce`; };
const logo = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="7" fill="var(--blue)"/><path d="M8 24V12l8-5 8 5v12M8 24h16M13 24v-6h6v6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>`;

let bc = 0;
function bldg(p) {
  const id = 'cl' + (++bc), top = 40, base = 360, h = base - top, fy = base - h * p;
  let win = '', fl = '';
  for (let f = 0; f < 8; f++) for (let i = 0; i < 5; i++) { if (f === 7 && i === 2) continue; win += `<rect x="${62 + i * 42}" y="${top + f * 40 + 9}" width="28" height="22"/>`; }
  for (let f = 1; f < 8; f++) fl += `<line x1="40" x2="280" y1="${top + f * 40}" y2="${top + f * 40}"/>`;
  const show = p > 0.02 && p < 0.99;
  return `<svg class="bldg" viewBox="0 0 320 372" role="img" aria-label="Bina çizimi: proje yüzde ${pct(p)} tamamlandı">
<defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--glass2)"/><stop offset="1" style="stop-color:var(--glass1)"/></linearGradient>
<clipPath id="${id}"><rect x="0" y="${fy}" width="320" height="${base - fy}"/></clipPath></defs>
<g class="plan"><rect x="40" y="${top}" width="240" height="${h}"/>${fl}${win}<rect x="146" y="${base - 34}" width="28" height="34"/><line x1="28" x2="292" y1="${top - 10}" y2="${top - 10}"/></g>
<g clip-path="url(#${id})"><rect class="mass" x="40" y="${top}" width="240" height="${h}"/><rect class="shade" x="252" y="${top}" width="28" height="${h}"/><g fill="url(#g${id})">${win}</g><rect class="mass2" x="146" y="${base - 34}" width="28" height="34"/></g>
${show ? `<line class="lvl" x1="8" x2="312" y1="${fy}" y2="${fy}"/><text class="lvlt" x="312" y="${fy - 7}" text-anchor="end">%${pct(p)}</text>` : ''}
<path class="shadow" d="M280 ${base} H316 L300 ${base + 10} H280Z"/><line class="gnd" x1="0" x2="320" y1="${base}" y2="${base}"/></svg>`;
}

/* ---------- giriş ---------- */
function vLogin() {
  const groups = ['admin', 'client', 'worker'].map(r => `<h3>${ROLE[r]}</h3>` + db.users.filter(u => u.role === r).map(u =>
    `<button type="button" class="pick" data-a="pick" data-id="${u.id}" aria-pressed="${ui.pick === u.id}"><span>${esc(u.name)}${u.trade ? ` <small>· ${esc(u.trade)}</small>` : ''}</span><small>PIN ${esc(u.pin)}</small></button>`).join('')).join('');
  return `<div class="login">
<section class="lhero"><div class="brand">${logo}<span>YLCN <b>Architecture</b></span></div>
${bldg(0.62)}
<div><h1>Projeniz, her adımıyla.</h1><p>Müşteri ilerlemeyi izler, usta görevini görür ve bitirdiği işi bildirir, mimar onaylar.</p></div></section>
<section class="lform"><h2>Giriş yap</h2><p class="mute">Adınızı seçin, size verilen 4 haneli kodu girin.</p>
<form data-f="login" class="form"><div class="who-grid">${groups}</div>
<label for="pin">Giriş kodu (PIN)</label><div class="pinbox"><input id="pin" name="pin" inputmode="numeric" maxlength="4" autocomplete="one-time-code" required placeholder="••••"><button class="pri">Giriş</button></div></form>
<p class="sample">Bunlar örnek hesaplardır; PIN kodları deneme için yanlarında yazıyor.</p></section></div>`;
}

/* ---------- üst bar ---------- */
function navFor(u) {
  if (u.role === 'admin') return [['panel', 'Panel'], ['projeler', 'Projeler'], ['onaylar', 'Onaylar (' + db.tasks.filter(t => t.status === 'review').length + ')'], ['kisiler', 'Kişiler'], ['ayarlar', 'Ayarlar']];
  if (u.role === 'client') { const ps = db.projects.filter(p => p.clientId === u.id); return ps.length > 1 ? ps.map(p => ['proje:' + p.id, p.name]) : []; }
  return [['gorevler', 'Görevlerim'], ['talep', 'Sorun / malzeme bildir']];
}
function vTop(u) {
  const unread = db.notes.filter(n => n.userId === u.id && !n.read).length;
  const cur = ui.view === 'proje' && u.role === 'client' ? 'proje:' + ui.pid : ui.view;
  return `<header class="top"><div class="wrap">
<button class="brand" data-a="home" aria-label="Ana sayfa">${logo}<span>YLCN <b>Architecture</b></span></button>
<span class="who">${esc(u.name)} · ${ROLE[u.role]}</span>
<button class="bell" data-a="notes" aria-label="Bildirimler, ${unread} okunmamış"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4"/></svg>${unread ? `<i>${unread}</i>` : ''}</button>
<button class="sm" data-a="logout">Çıkış</button>
${navFor(u).length ? `<nav class="tabs" aria-label="Bölümler">${navFor(u).map(([k, l]) => `<button data-a="go" data-id="${k}" aria-current="${cur === k}">${esc(l)}</button>`).join('')}</nav>` : ''}
</div></header>`;
}

/* ---------- yönetici: panel ---------- */
function vPanel() {
  const rev = db.tasks.filter(t => t.status === 'review');
  const lateT = db.tasks.filter(late);
  const soon = db.payments.filter(p => !p.paid && daysTo(p.due) <= 14);
  const open = db.issues.filter(i => !i.done);
  return `<div class="wrap sec"><p class="mute">${new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>Bugün ${rev.length ? rev.length + ' iş onayınızı bekliyor' : 'onay bekleyen iş yok'}</h1></div>
<div class="wrap sec"><div class="kpis">
<div><b>${db.projects.length}</b><span>Aktif proje</span></div>
<div><b class="${rev.length ? 'hot' : ''}">${rev.length}</b><span>Onay bekleyen iş</span></div>
<div><b>${lateT.length}</b><span>Geciken görev</span></div>
<div><b>${tl(soon.reduce((a, p) => a + p.amount, 0))}</b><span>14 gün içinde tahsilat</span></div></div></div>
<div class="wrap sec grid">
<section class="card"><div class="row between"><h2>Onay kuyruğu</h2><button class="sm" data-a="go" data-id="onaylar">Tümü</button></div>${vQueue(rev.slice(0, 4))}</section>
<section class="card"><h2>Projeler</h2><div class="list">${db.projects.map(p => { const pr = projProg(p.id), c = curPhase(p.id); return `<button class="ghost plink" data-a="open" data-id="${p.id}"><span class="row between"><b>${esc(p.name)}</b><b>%${pct(pr)}</b></span>${bar(pr)}<span class="small mute">${esc(user(p.clientId).name)} · ${c ? 'Şu an: ' + esc(c.name) : 'Tamamlandı'} · Teslim ${fds(p.end)}</span></button>`; }).join('')}</div>
<button class="pri" data-a="m" data-id="project" style="margin-top:12px">Yeni proje</button></section>
</div>
<div class="wrap sec grid">
<section class="card"><h2>Geciken görevler</h2><div class="list">${lateT.length ? lateT.map(t => `<div class="task"><div class="row between"><b>${esc(t.title)}</b>${chip(t)}</div><span class="small mute">${esc(proj(t.projectId)?.name)} · ${esc(user(t.workerId).name)} · Termin ${fds(t.due)}</span></div>`).join('') : '<p class="mute">Geciken görev yok.</p>'}</div></section>
<section class="card"><h2>Sorun ve malzeme talepleri</h2>${vIssues(open)}</section>
</div>`;
}
function vQueue(list) {
  if (!list.length) return '<p class="empty">Onay bekleyen iş yok.</p>';
  return `<div class="list">${list.map(t => `<div class="task"><div class="row between"><h3>${esc(t.title)}</h3><span class="chip review">Onay bekliyor</span></div>
<div class="meta"><span>${esc(proj(t.projectId)?.name)}</span><span>${esc(user(t.workerId).name)}</span><span>Bitiş ${t.doneAt ? ft(t.doneAt) : ''}</span></div>
${t.note ? `<p class="small">“${esc(t.note)}”</p>` : ''}
${t.photos.length ? `<div class="thumbs">${t.photos.map((src, i) => `<button data-a="photo" data-id="${t.id}:${i}" aria-label="Fotoğrafı büyüt"><img src="${esc(src)}" alt=""></button>`).join('')}</div>` : '<p class="small mute">Fotoğraf eklenmemiş.</p>'}
<div class="row"><button class="pri sm" data-a="approve" data-id="${t.id}">Onayla</button><button class="sm" data-a="m" data-id="reject:${t.id}">Düzeltme iste</button></div></div>`).join('')}</div>`;
}
function vIssues(list) {
  if (!list.length) return '<p class="mute">Açık talep yok.</p>';
  return `<div class="list">${list.map(i => `<div class="task"><div class="row between"><b>${esc(i.kind)}</b><span class="small mute">${ft(i.at)}</span></div><p>${esc(i.text)}</p><span class="small mute">${esc(user(i.userId).name)} · ${esc(proj(i.projectId)?.name)}</span><div class="row"><button class="sm" data-a="resolve" data-id="${i.id}">Çözüldü olarak işaretle</button></div></div>`).join('')}</div>`;
}

function vProjects() {
  return `<div class="wrap sec row between"><h1>Projeler</h1><button class="pri" data-a="m" data-id="project">Yeni proje</button></div>
<div class="wrap grid">${db.projects.map(p => { const pr = projProg(p.id); return `<article class="card" style="display:grid;gap:10px"><div class="row between"><h2>${esc(p.name)}</h2><b style="font-size:28px">%${pct(pr)}</b></div>${bar(pr)}
<p class="mute small">${esc(p.address)} · ${esc(user(p.clientId).name)}<br>${fd(p.start)} – ${fd(p.end)} · Bütçe ${tl(p.budget)}</p><div class="row"><button class="pri sm" data-a="open" data-id="${p.id}">Aç</button><button class="sm" data-a="m" data-id="project:${p.id}">Düzenle</button></div></article>`; }).join('') || '<p class="empty">Henüz proje yok.</p>'}</div>`;
}

/* ---------- proje (yönetici + müşteri) ---------- */
function vProject(u) {
  const p = proj(ui.pid); if (!p) return '<div class="wrap sec"><p class="empty">Proje bulunamadı.</p></div>';
  const pr = projProg(p.id), c = curPhase(p.id), left = daysTo(p.end);
  const isA = u.role === 'admin';
  const tabs = [['genel', 'Genel'], ...(isA ? [['gorevler', 'Görevler']] : []), ['foto', 'Fotoğraflar'], ['odeme', 'Ödemeler'], ['ekis', 'Ek işler'], ['mesaj', 'Mesajlar']];
  if (!tabs.some(t => t[0] === ui.tab)) ui.tab = 'genel';
  const body = { genel: vGenel, gorevler: vTasksAdmin, foto: vPhotos, odeme: vPay, ekis: vChanges, mesaj: vChat }[ui.tab](p, u);
  return `<section class="hero"><div class="wrap"><div>
<p class="mute">${esc(p.address)}${isA ? ' · ' + esc(user(p.clientId).name) : ''}</p><h1>${esc(p.name)}</h1>
<p class="big" style="margin-top:18px">%${pct(pr)}<small> tamamlandı</small></p>
<div class="facts"><div><b>${c ? esc(c.name) : 'Bitti'}</b><span>Şu anki aşama</span></div><div><b>${fds(p.end)}</b><span>Planlanan teslim</span></div><div><b>${left >= 0 ? left + ' gün' : -left + ' gün geçti'}</b><span>Teslime kalan</span></div></div></div>
${bldg(pr)}</div></section>
<div class="wrap"><nav class="tabs" aria-label="Proje bölümleri" style="border-bottom:1px solid var(--line)">${tabs.map(([k, l]) => `<button data-a="tab" data-id="${k}" aria-current="${ui.tab === k}">${l}</button>`).join('')}</nav></div>
<div class="wrap sec">${body}</div>`;
}
function vGenel(p, u) {
  const fs = phasesOf(p.id), c = curPhase(p.id);
  const lg = db.logs.filter(l => l.projectId === p.id).sort((a, b) => b.at - a.at).slice(0, 8);
  const nextPay = db.payments.filter(x => x.projectId === p.id && !x.paid).sort((a, b) => a.due.localeCompare(b.due))[0];
  const pend = db.changes.filter(x => x.projectId === p.id && x.status === 'pending');
  return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr))">
<section class="card"><div class="row between"><h2>Aşamalar</h2>${u.role === 'admin' ? '<button class="sm" data-a="m" data-id="phase">Aşama ekle</button>' : ''}</div>
<div class="list" style="margin-top:8px">${fs.map(f => `<div class="phase${f === c ? ' cur' : ''}"><div><b>${esc(f.name)}</b><br><span class="small mute">${fds(f.start)} – ${fds(f.end)}</span></div>${bar(phaseProg(f))}<span class="pct">%${pct(phaseProg(f))}</span></div>`).join('') || '<p class="mute">Aşama eklenmemiş.</p>'}</div></section>
<div style="display:grid;gap:16px;align-content:start">
${pend.length && u.role === 'client' ? `<section class="card" style="border-color:var(--blue)"><h3>Onayınızı bekleyen ${pend.length} ek iş var</h3><p class="small mute" style="margin:6px 0 10px">Fiyat ve süre etkisini görüp kabul edebilirsiniz.</p><button class="pri sm" data-a="tab" data-id="ekis">İncele</button></section>` : ''}
${nextPay ? `<section class="card"><h3>Sıradaki ödeme</h3><p style="font-size:28px;font-weight:800;margin-top:6px">${tl(nextPay.amount)}</p><p class="small mute">${esc(nextPay.title)} · ${fd(nextPay.due)} (${dueTxt(nextPay.due)})</p></section>` : ''}
<section class="card"><h2>Son gelişmeler</h2><div class="list" style="margin-top:8px">${lg.map(l => `<div class="act"><div><p>${esc(l.text)}</p><span class="small mute">${ft(l.at)}</span></div></div>`).join('') || '<p class="mute">Henüz hareket yok.</p>'}</div></section>
</div></div>`;
}
function vTasksAdmin(p) {
  const fs = phasesOf(p.id);
  return `<div class="row between" style="margin-bottom:16px"><h2>Görevler</h2><div class="row"><button class="sm" data-a="m" data-id="phase">Aşama ekle</button><button class="pri sm" data-a="m" data-id="task">Görev ekle</button></div></div>
<div style="display:grid;gap:16px">${fs.map(f => { const ts = db.tasks.filter(t => t.phaseId === f.id); return `<section class="card"><div class="row between"><h3>${esc(f.name)} <span class="mute small">· ağırlık %${f.weight}</span></h3><div class="row"><b>%${pct(phaseProg(f))}</b><button class="sm ghost" data-a="m" data-id="phase:${f.id}">Düzenle</button></div></div>
<div class="list" style="margin-top:6px">${ts.map(t => `<div class="task"><div class="row between"><b>${esc(t.title)}</b>${chip(t)}</div><div class="meta"><span>${esc(user(t.workerId).name)}</span><span>Termin ${fds(t.due)}</span>${t.checklist.length ? `<span>${t.checklist.filter(x => x.d).length}/${t.checklist.length} adım</span>` : ''}${t.photos.length ? `<span>${t.photos.length} fotoğraf</span>` : ''}</div>
<div class="row">${t.status === 'review' ? `<button class="pri sm" data-a="approve" data-id="${t.id}">Onayla</button><button class="sm" data-a="m" data-id="reject:${t.id}">Düzeltme iste</button>` : ''}<button class="sm" data-a="m" data-id="task:${t.id}">Düzenle</button>${t.status === 'done' ? `<button class="sm ghost" data-a="reopen" data-id="${t.id}">Onayı geri al</button>` : ''}</div></div>`).join('') || '<p class="mute small">Bu aşamada görev yok.</p>'}</div></section>`; }).join('')}</div>`;
}
function vPhotos(p, u) {
  const ts = tasksOf(p.id).filter(t => t.photos.length && (u.role === 'admin' || t.status === 'done')).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  if (!ts.length) return '<p class="empty">Henüz fotoğraf yok. Ustalar işi bitirirken fotoğraf ekledikçe burada görünecek.</p>';
  return `<h2 style="margin-bottom:14px">Şantiye günlüğü</h2><div class="photos">${ts.flatMap(t => t.photos.map((src, i) => `<figure><button data-a="photo" data-id="${t.id}:${i}" aria-label="${esc(t.title)} fotoğrafını büyüt"><img src="${esc(src)}" alt="${esc(t.title)}" loading="lazy"></button><figcaption><b>${esc(t.title)}</b><br><span class="mute">${t.doneAt ? ft(t.doneAt) : ''}${t.status !== 'done' ? ' · onay bekliyor' : ''}</span></figcaption></figure>`)).join('')}</div>`;
}
function vPay(p, u) {
  const ps = db.payments.filter(x => x.projectId === p.id).sort((a, b) => a.due.localeCompare(b.due));
  const tot = ps.reduce((a, x) => a + x.amount, 0), paid = ps.filter(x => x.paid).reduce((a, x) => a + x.amount, 0);
  const extra = db.changes.filter(x => x.projectId === p.id && x.status === 'approved').reduce((a, x) => a + (+x.cost || 0), 0);
  return `<div class="kpis" style="margin-bottom:20px"><div><b>${tl(tot)}</b><span>Sözleşme ödeme planı</span></div><div><b class="hot">${tl(paid)}</b><span>Ödenen</span></div><div><b>${tl(tot - paid)}</b><span>Kalan</span></div><div><b>${tl(extra)}</b><span>Onaylı ek işler</span></div></div>
${bar(tot ? paid / tot : 0)}
<section class="card" style="margin-top:20px"><div class="row between"><h2>Ödeme planı</h2>${u.role === 'admin' ? '<button class="pri sm" data-a="m" data-id="pay">Ödeme ekle</button>' : ''}</div>
<div class="list" style="margin-top:8px">${ps.map(x => `<div class="money"><div><b>${esc(x.title)}</b><br><span class="small mute">${fd(x.due)}${x.paid ? '' : ' · ' + dueTxt(x.due)}</span></div><span class="amt">${tl(x.amount)}</span>
<div class="row">${x.paid ? '<span class="chip done">Ödendi</span>' : daysTo(x.due) < 0 ? '<span class="chip late">Vadesi geçti</span>' : '<span class="chip todo">Bekliyor</span>'}${u.role === 'admin' ? `<button class="sm" data-a="paid" data-id="${x.id}">${x.paid ? 'Geri al' : 'Ödendi'}</button>` : ''}</div></div>`).join('') || '<p class="mute">Ödeme planı girilmemiş.</p>'}</div></section>`;
}
function vChanges(p, u) {
  const cs = db.changes.filter(x => x.projectId === p.id).sort((a, b) => b.at - a.at);
  const lbl = { pending: ['review', 'Müşteri onayı bekliyor'], approved: ['done', 'Onaylandı'], declined: ['late', 'Reddedildi'] };
  return `<div class="row between" style="margin-bottom:14px"><div><h2>Ek işler ve değişiklikler</h2><p class="mute small">Sözleşme dışı her iş, fiyatı ve süreye etkisiyle yazılı olarak onaylanır.</p></div>${u.role === 'admin' ? '<button class="pri sm" data-a="m" data-id="change">Ek iş teklifi</button>' : ''}</div>
<div class="grid">${cs.map(x => `<article class="card task"><div class="row between"><h3>${esc(x.title)}</h3><span class="chip ${lbl[x.status][0]}">${lbl[x.status][1]}</span></div><p>${esc(x.desc)}</p>
<div class="row" style="gap:24px"><div><b style="font-size:22px">${tl(x.cost)}</b><br><span class="small mute">Ek maliyet</span></div><div><b style="font-size:22px">+${esc(x.days)} gün</b><br><span class="small mute">Süreye etkisi</span></div></div>
${x.status === 'pending' && u.role === 'client' ? `<div class="row"><button class="pri" data-a="chg" data-id="${x.id}:approved">Onaylıyorum</button><button data-a="chg" data-id="${x.id}:declined">İstemiyorum</button></div>` : ''}</article>`).join('') || '<p class="empty">Ek iş yok.</p>'}</div>`;
}
function vChat(p, u) {
  const ms = db.messages.filter(m => m.projectId === p.id).sort((a, b) => a.at - b.at);
  return `<section class="card" style="display:grid;gap:14px"><h2>Mesajlar</h2><p class="small mute">Müşteri ile mimarlık ofisi arasındaki yazışma. Kararlar burada kayıt altında kalır.</p>
<div class="chat" id="chat">${ms.map(m => `<div class="msg${m.userId === u.id ? ' mine' : ''}">${esc(m.text)}<small>${esc(user(m.userId).name)} · ${ft(m.at)}</small></div>`).join('') || '<p class="mute">Henüz mesaj yok.</p>'}</div>
<form data-f="msg" class="row" style="flex-wrap:nowrap"><label for="msgtext" style="position:absolute;left:-9999px">Mesaj</label><input id="msgtext" name="text" placeholder="Mesajınızı yazın" required autocomplete="off"><button class="pri">Gönder</button></form></section>`;
}

/* ---------- onaylar, kişiler, ayarlar ---------- */
function vApprovals() {
  const rev = db.tasks.filter(t => t.status === 'review').sort((a, b) => (a.doneAt || 0) - (b.doneAt || 0));
  return `<div class="wrap sec"><h1>Onay bekleyen işler</h1><p class="mute" style="margin-top:8px">Usta işi bitirdi diye bildirdi. Fotoğraf ve notu kontrol edin: onaylarsanız ilerleme müşteriye yansır, düzeltme isterseniz görev ustaya geri döner.</p></div>
<div class="wrap"><section class="card">${vQueue(rev)}</section></div>`;
}
function vPeople() {
  const grp = r => db.users.filter(u => u.role === r).map(u => {
    const n = r === 'worker' ? db.tasks.filter(t => t.workerId === u.id && t.status !== 'done').length : r === 'client' ? db.projects.filter(p => p.clientId === u.id).length : 0;
    const msg = encodeURIComponent(`Merhaba ${u.name}, YLCN Architecture uygulamasına adınızı seçip ${u.pin} kodu ile giriş yapabilirsiniz.`);
    return `<div class="row between"><div><b>${esc(u.name)}</b>${u.trade ? ` <span class="mute">· ${esc(u.trade)}</span>` : ''}<br><span class="small mute">${u.phone ? esc(u.phone) + ' · ' : ''}PIN ${esc(u.pin)}${r === 'worker' ? ' · ' + n + ' açık görev' : r === 'client' ? ' · ' + n + ' proje' : ''}</span></div>
<div class="row"><a class="btn sm" href="https://wa.me/?text=${msg}" target="_blank" rel="noopener">WhatsApp ile davet</a>${r !== 'admin' ? `<button class="sm ghost danger" data-a="m" data-id="deluser:${u.id}">Kaldır</button>` : ''}</div></div>`;
  }).join('') || '<p class="mute">Kimse yok.</p>';
  return `<div class="wrap sec row between"><h1>Kişiler</h1><button class="pri" data-a="m" data-id="person">Kişi ekle</button></div>
<div class="wrap grid"><section class="card"><h2>Müşteriler</h2><div class="list" style="margin-top:8px">${grp('client')}</div></section><section class="card"><h2>Ustalar</h2><div class="list" style="margin-top:8px">${grp('worker')}</div></section><section class="card"><h2>Ofis</h2><div class="list" style="margin-top:8px">${grp('admin')}</div></section></div>`;
}
function vSettings() {
  return `<div class="wrap sec"><h1>Ayarlar</h1></div><div class="wrap grid">
<section class="card form"><h2>Onay akışı</h2><label class="check"><input type="checkbox" id="appr" data-a="appr" ${db.settings.approval ? 'checked' : ''}> Ustanın bitirdiği iş, mimar onayından sonra ilerlemeye yansısın</label><p class="small mute">Kapalıysa usta “Bitirdim” dediği anda iş onaylanmış sayılır ve müşteri ilerlemeyi hemen görür.</p></section>
<section class="card form"><h2>Veriler</h2><p class="small mute">Bu deneme sürümünde veriler yalnızca bu tarayıcıda saklanır.</p><div class="row"><button data-a="copy">Verileri panoya kopyala</button><button class="danger" data-a="m" data-id="reset">Örnek verilere dön</button></div></section></div>`;
}

/* ---------- usta ---------- */
function vWorker(u) {
  const mine = db.tasks.filter(t => t.workerId === u.id);
  const f = ui.filter;
  const list = mine.filter(t => f === 'aktif' ? (t.status === 'todo' || t.status === 'doing') : f === 'onay' ? t.status === 'review' : t.status === 'done')
    .sort((a, b) => a.due.localeCompare(b.due));
  const act = mine.filter(t => t.status === 'todo' || t.status === 'doing');
  const groups = f === 'aktif' ? [['Geciken', list.filter(late)], ['Bugün ve yarın', list.filter(t => !late(t) && daysTo(t.due) <= 1)], ['Bu hafta', list.filter(t => daysTo(t.due) > 1 && daysTo(t.due) <= 7)], ['Daha sonra', list.filter(t => daysTo(t.due) > 7)]] : [['', list]];
  return `<div class="wrap sec"><p class="mute">${esc(u.trade || '')}</p><h1>Merhaba ${esc(u.name.split(' ')[0])}, ${act.length} açık işin var</h1>
<div class="kpis" style="margin-top:20px"><div><b class="${mine.filter(late).length ? '' : ''}">${mine.filter(late).length}</b><span>Geciken</span></div><div><b>${act.filter(t => daysTo(t.due) <= 7).length}</b><span>Bu hafta</span></div><div><b>${mine.filter(t => t.status === 'review').length}</b><span>Onay bekleyen</span></div><div><b class="hot">${mine.filter(t => t.status === 'done').length}</b><span>Onaylanan</span></div></div></div>
<div class="wrap"><nav class="tabs" style="border-bottom:1px solid var(--line);margin-bottom:18px">${[['aktif', 'Yapılacak'], ['onay', 'Onay bekleyen'], ['bitti', 'Onaylanan']].map(([k, l]) => `<button data-a="filter" data-id="${k}" aria-current="${f === k}">${l}</button>`).join('')}</nav>
${groups.filter(g => g[1].length).map(([h, ts]) => `${h ? `<h2 style="margin:18px 0 12px">${h}</h2>` : ''}<div class="grid">${ts.map(t => vTaskCard(t)).join('')}</div>`).join('') || '<p class="empty">Bu listede iş yok.</p>'}</div>`;
}
function vTaskCard(t) {
  const p = proj(t.projectId), f = db.phases.find(x => x.id === t.phaseId);
  const cl = t.checklist.length ? t.checklist.filter(x => x.d).length / t.checklist.length : null;
  return `<article class="card task"><div class="row between"><span class="small mute">${esc(p?.name)} · ${esc(f?.name)}</span>${chip(t)}</div><h3>${esc(t.title)}</h3>
<div class="meta"><span>Termin: ${fds(t.due)} (${dueTxt(t.due)})</span>${cl !== null ? `<span>${t.checklist.filter(x => x.d).length}/${t.checklist.length} adım</span>` : ''}</div>
${cl !== null ? bar(cl, 'thin') : ''}
${t.reject && t.status !== 'done' ? `<p class="note bad"><b>Düzeltme istendi:</b> ${esc(t.reject)}</p>` : ''}
<div class="row">${t.status === 'todo' ? `<button class="pri" data-a="start" data-id="${t.id}">İşe başladım</button>` : ''}${t.status === 'doing' ? `<button class="pri" data-a="m" data-id="finish:${t.id}">Bitirdim</button>` : ''}<button data-a="m" data-id="detail:${t.id}">Detay</button></div></article>`;
}

/* ---------- modallar ---------- */
function sheet(title, body, wide) { return `<div class="modal" data-a="bg"><div class="sheet${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button class="x ghost" data-a="close" aria-label="Kapat">✕</button></header>${body}</div></div>`; }
function vModal(u) {
  const m = ui.modal; if (!m) return '';
  const [k, id] = m.split(':');
  const workers = db.users.filter(x => x.role === 'worker'), clients = db.users.filter(x => x.role === 'client');
  if (k === 'notes') {
    const ns = db.notes.filter(n => n.userId === u.id).sort((a, b) => b.at - a.at).slice(0, 30);
    return sheet('Bildirimler', `<div class="list">${ns.map(n => `<div class="act"><div><p${n.read ? '' : ' style="font-weight:700"'}>${esc(n.text)}</p><span class="small mute">${ft(n.at)}</span></div></div>`).join('') || '<p class="mute">Bildirim yok.</p>'}</div>`);
  }
  if (k === 'photo') {
    const [tid, i] = id.split('|'); const t = db.tasks.find(x => x.id === tid);
    return t ? sheet(t.title, `<div class="lightbox"><img src="${esc(t.photos[+i])}" alt="${esc(t.title)}"></div><p class="mute small">${esc(user(t.workerId).name)} · ${t.doneAt ? ft(t.doneAt) : ''}</p>${t.note ? `<p>${esc(t.note)}</p>` : ''}`, true) : '';
  }
  if (k === 'project') {
    const p = proj(id) || { name: '', clientId: clients[0]?.id, address: '', start: today(), end: plus(90), budget: '', note: '' };
    return sheet(id ? 'Projeyi düzenle' : 'Yeni proje', `<form class="form" data-f="project" data-id="${id || ''}">
<label for="pn">Proje adı<input id="pn" name="name" required value="${esc(p.name)}"></label>
<div class="two"><label for="pc">Müşteri<select id="pc" name="clientId">${clients.map(c => opt(c.id, c.name, p.clientId)).join('')}</select></label><label for="pa">Adres<input id="pa" name="address" value="${esc(p.address)}"></label></div>
<div class="two"><label for="ps">Başlangıç<input id="ps" type="date" name="start" value="${esc(p.start)}" required></label><label for="pe">Planlanan teslim<input id="pe" type="date" name="end" value="${esc(p.end)}" required></label></div>
<label for="pb">Bütçe (TL)<input id="pb" name="budget" type="number" min="0" step="1000" value="${esc(p.budget)}"></label>
<label for="pd">Kısa açıklama<input id="pd" name="note" value="${esc(p.note)}"></label>
${id ? '' : '<label class="check"><input type="checkbox" name="tpl" checked> Standart aşamaları ekle (yıkım, tesisat, elektrik, sıva, seramik, boya, doğrama, teslim)</label>'}
<div class="row"><button class="pri">Kaydet</button>${id ? `<button type="button" class="danger ghost" data-a="delproj" data-id="${id}">Projeyi sil</button>` : ''}</div></form>`);
  }
  if (k === 'phase') {
    const f = db.phases.find(x => x.id === id) || { name: '', weight: 10, start: today(), end: plus(14) };
    return sheet(id ? 'Aşamayı düzenle' : 'Aşama ekle', `<form class="form" data-f="phase" data-id="${id || ''}">
<label for="fn">Aşama adı<input id="fn" name="name" required value="${esc(f.name)}"></label>
<label for="fw">Projedeki ağırlığı (%)<input id="fw" name="weight" type="number" min="1" max="100" value="${esc(f.weight)}"></label>
<div class="two"><label for="fs">Başlangıç<input id="fs" type="date" name="start" value="${esc(f.start)}"></label><label for="fe">Bitiş<input id="fe" type="date" name="end" value="${esc(f.end)}"></label></div>
<p class="small mute">Ağırlık, bu aşamanın toplam ilerlemedeki payıdır. Örneğin seramik %20 ise, tamamı bittiğinde proje %20 ilerler.</p>
<div class="row"><button class="pri">Kaydet</button>${id ? `<button type="button" class="danger ghost" data-a="delphase" data-id="${id}">Aşamayı sil</button>` : ''}</div></form>`);
  }
  if (k === 'task') {
    const p = proj(ui.pid), fs = phasesOf(ui.pid);
    const t = db.tasks.find(x => x.id === id) || { title: '', phaseId: curPhase(ui.pid)?.id || fs[0]?.id, workerId: workers[0]?.id, due: plus(7), size: 2, desc: '', checklist: [] };
    if (!fs.length) return sheet('Görev ekle', '<p>Önce bir aşama ekleyin.</p>');
    return sheet(id ? 'Görevi düzenle' : 'Görev ekle · ' + p.name, `<form class="form" data-f="task" data-id="${id || ''}">
<label for="tt">Yapılacak iş<input id="tt" name="title" required value="${esc(t.title)}" placeholder="Örn. Mutfak tezgâh arası seramik"></label>
<div class="two"><label for="tf">Aşama<select id="tf" name="phaseId">${fs.map(f => opt(f.id, f.name, t.phaseId)).join('')}</select></label><label for="tw">Usta<select id="tw" name="workerId">${workers.map(w => opt(w.id, w.name + (w.trade ? ' · ' + w.trade : ''), t.workerId)).join('')}</select></label></div>
<div class="two"><label for="td">Termin<input id="td" type="date" name="due" value="${esc(t.due)}" required></label><label for="tz">İşin büyüklüğü<select id="tz" name="size">${[[1, 'Küçük'], [2, 'Orta'], [3, 'Büyük']].map(([v, l]) => opt(String(v), l, String(t.size))).join('')}</select></label></div>
<label for="tx">Açıklama<textarea id="tx" name="desc">${esc(t.desc)}</textarea></label>
<label for="tc">Kontrol listesi (her satır bir adım)<textarea id="tc" name="checklist" placeholder="Temiz su hattı&#10;Atık su hattı&#10;Basınç testi">${esc(t.checklist.map(x => x.t).join('\n'))}</textarea></label>
<div class="row"><button class="pri">Kaydet</button>${id ? `<button type="button" class="danger ghost" data-a="deltask" data-id="${id}">Görevi sil</button>` : ''}</div></form>`);
  }
  if (k === 'reject') {
    const t = db.tasks.find(x => x.id === id);
    return sheet('Düzeltme iste', `<form class="form" data-f="reject" data-id="${id}"><p><b>${esc(t.title)}</b> · ${esc(user(t.workerId).name)}</p><label for="rr">Neyin düzeltilmesi gerekiyor?<textarea id="rr" name="reason" required placeholder="Örn. Duşakabin köşesindeki derzler eşit değil, yeniden çekilmeli."></textarea></label><button class="pri">Ustaya gönder</button></form>`);
  }
  if (k === 'finish') {
    const t = db.tasks.find(x => x.id === id);
    return sheet('İşi bitirdim', `<form class="form" data-f="finish" data-id="${id}"><p><b>${esc(t.title)}</b> · ${esc(proj(t.projectId)?.name)}</p>
${t.checklist.length ? `<fieldset style="border:0;padding:0;margin:0;display:grid;gap:8px"><legend class="small" style="font-weight:600;margin-bottom:6px">Adımlar</legend>${t.checklist.map((c, i) => `<label class="check"><input type="checkbox" data-a="cl" data-id="${t.id}:${i}" ${c.d ? 'checked' : ''}> ${esc(c.t)}</label>`).join('')}</fieldset>` : ''}
<label for="ph">Fotoğraf ekle (işin son hali)<input id="ph" type="file" accept="image/*" capture="environment" multiple data-a="files"></label>
<div class="thumbs" id="draft">${ui.draft.map(s => `<img src="${esc(s)}" alt="Eklenen fotoğraf">`).join('')}</div>
<label for="nt">Not<textarea id="nt" name="note" placeholder="Örn. Derz dolgusu kuruyunca silikon çekilecek.">${esc(t.note)}</textarea></label>
<p class="small mute">${db.settings.approval ? 'Gönderince mimar kontrol edip onaylayacak; onaydan sonra ilerleme müşteriye yansır.' : 'Gönderince iş tamamlanmış sayılır ve ilerleme müşteriye yansır.'}</p>
<button class="pri">Gönder</button></form>`);
  }
  if (k === 'detail') {
    const t = db.tasks.find(x => x.id === id), f = db.phases.find(x => x.id === t.phaseId);
    return sheet(t.title, `<p class="mute">${esc(proj(t.projectId)?.name)} · ${esc(f?.name)} · Termin ${fd(t.due)}</p><div>${chip(t)}</div>
${t.desc ? `<p>${esc(t.desc)}</p>` : ''}
${t.reject && t.status !== 'done' ? `<p class="note bad"><b>Düzeltme istendi:</b> ${esc(t.reject)}</p>` : ''}
${t.checklist.length ? `<div style="display:grid;gap:8px"><b>Adımlar</b>${t.checklist.map((c, i) => `<label class="check"><input type="checkbox" data-a="cl" data-id="${t.id}:${i}" ${c.d ? 'checked' : ''} ${t.status === 'done' || t.status === 'review' ? 'disabled' : ''}> ${esc(c.t)}</label>`).join('')}</div>` : ''}
${t.photos.length ? `<div class="thumbs">${t.photos.map((s, i) => `<button data-a="photo" data-id="${t.id}:${i}" aria-label="Fotoğrafı büyüt"><img src="${esc(s)}" alt=""></button>`).join('')}</div>` : ''}
${t.note ? `<p class="note">${esc(t.note)}</p>` : ''}
<div class="row">${t.status === 'todo' ? `<button class="pri" data-a="start" data-id="${t.id}">İşe başladım</button>` : ''}${t.status === 'doing' ? `<button class="pri" data-a="m" data-id="finish:${t.id}">Bitirdim</button>` : ''}<button data-a="m" data-id="issue:${t.id}">Sorun / malzeme bildir</button></div>`);
  }
  if (k === 'issue') {
    const t = db.tasks.find(x => x.id === id);
    const ps = [...new Set(db.tasks.filter(x => x.workerId === u.id).map(x => x.projectId))].map(proj).filter(Boolean);
    return sheet('Sorun / malzeme bildir', `<form class="form" data-f="issue" data-id="${id || ''}">
${t ? `<p><b>${esc(t.title)}</b> · ${esc(proj(t.projectId)?.name)}</p>` : `<label for="ip">Proje<select id="ip" name="projectId">${ps.map(p => opt(p.id, p.name)).join('')}</select></label>`}
<label for="ik">Tür<select id="ik" name="kind">${['Malzeme', 'Sorun', 'Soru'].map(x => opt(x, x)).join('')}</select></label>
<label for="it">Açıklama<textarea id="it" name="text" required placeholder="Örn. 4 m² daha duvar seramiği gerekiyor, aynı seri."></textarea></label><button class="pri">Mimara gönder</button></form>`);
  }
  if (k === 'pay') return sheet('Ödeme ekle', `<form class="form" data-f="pay"><label for="yt">Başlık<input id="yt" name="title" required placeholder="Örn. İnce işler hakedişi"></label><div class="two"><label for="ya">Tutar (TL)<input id="ya" name="amount" type="number" min="0" required></label><label for="yd">Vade<input id="yd" type="date" name="due" value="${plus(30)}" required></label></div><button class="pri">Kaydet</button></form>`);
  if (k === 'change') return sheet('Ek iş teklifi', `<form class="form" data-f="change"><label for="ct">Ek iş<input id="ct" name="title" required></label><label for="cd">Açıklama<textarea id="cd" name="desc"></textarea></label><div class="two"><label for="cc">Ek maliyet (TL)<input id="cc" name="cost" type="number" min="0" required></label><label for="cy">Süreye etkisi (gün)<input id="cy" name="days" type="number" min="0" value="0"></label></div><p class="small mute">Müşteriye bildirim gider; onaylarsa maliyet hesaba eklenir.</p><button class="pri">Müşteriye gönder</button></form>`);
  if (k === 'person') return sheet('Kişi ekle', `<form class="form" data-f="person"><label for="un">Ad soyad<input id="un" name="name" required></label><div class="two"><label for="ur">Rol<select id="ur" name="role">${opt('worker', 'Usta')}${opt('client', 'Müşteri')}${opt('admin', 'Ofis çalışanı')}</select></label><label for="utr">Uzmanlık (usta için)<input id="utr" name="trade" placeholder="Örn. Elektrik"></label></div><label for="up">Telefon<input id="up" name="phone" type="tel"></label><p class="small mute">Kişiye 4 haneli giriş kodu otomatik verilir; WhatsApp ile davet gönderebilirsiniz.</p><button class="pri">Ekle</button></form>`);
  if (k === 'deluser') return sheet('Kişiyi kaldır', `<p><b>${esc(user(id).name)}</b> uygulamadan kaldırılsın mı? Geçmiş kayıtlar kalır.</p><div class="row"><button class="pri" data-a="deluser" data-id="${id}">Kaldır</button><button data-a="close">Vazgeç</button></div>`);
  if (k === 'reset') return sheet('Örnek verilere dön', `<p>Tüm değişiklikler silinip örnek veriler yüklenecek.</p><div class="row"><button class="pri" data-a="reset">Sıfırla</button><button data-a="close">Vazgeç</button></div>`);
  return '';
}

/* ---------- yönlendirme ---------- */
function route(u) {
  if (!ui.view) ui.view = u.role === 'admin' ? 'panel' : u.role === 'client' ? 'proje' : 'gorevler';
  if (u.role === 'client') { ui.view = 'proje'; const mine = db.projects.filter(p => p.clientId === u.id); if (!mine.some(p => p.id === ui.pid)) ui.pid = mine[0]?.id; if (!ui.pid) return '<div class="wrap sec"><h1>Hoş geldiniz</h1><p class="empty" style="margin-top:16px">Size atanmış bir proje henüz yok.</p></div>'; return vProject(u); }
  if (u.role === 'worker') return vWorker(u);
  return { panel: vPanel, projeler: vProjects, proje: vProject, onaylar: vApprovals, kisiler: vPeople, ayarlar: vSettings }[ui.view]?.(u) || vPanel();
}
function render() {
  const u = me(), app = $('#app');
  if (!u) { app.innerHTML = vLogin(); return; }
  app.innerHTML = vTop(u) + `<main>${route(u)}</main>` + vModal(u);
  const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight;
}

/* ---------- eylemler ---------- */
function approve(t, by) {
  t.status = 'done'; t.approvedAt = Date.now(); t.reject = '';
  const p = proj(t.projectId);
  log(p.id, `${t.title} tamamlandı.`);
  notify(t.workerId !== by ? t.workerId : null, `"${t.title}" işiniz onaylandı.`);
  notify(p.clientId, `${p.name}: "${t.title}" tamamlandı. Proje %${pct(projProg(p.id))} oldu.`);
}
const A = {
  pick: id => { ui.pick = id; render(); setTimeout(() => $('#pin')?.focus(), 0); },
  home: () => { ui.view = ''; ui.modal = null; render(); scrollTo(0, 0); },
  go: id => { if (id.startsWith('proje:')) { ui.view = 'proje'; ui.pid = id.slice(6); ui.tab = 'genel'; } else if (id === 'talep') { ui.modal = 'issue:'; } else ui.view = id; render(); scrollTo(0, 0); },
  open: id => { ui.view = 'proje'; ui.pid = id; ui.tab = 'genel'; render(); scrollTo(0, 0); },
  tab: id => { ui.tab = id; ui.modal = null; render(); },
  filter: id => { ui.filter = id; render(); },
  logout: () => { session = null; ui.view = ''; ui.pick = null; try { localStorage.removeItem(SKEY); } catch (e) { } render(); },
  notes: () => { ui.modal = 'notes'; render(); db.notes.forEach(n => { if (n.userId === session) n.read = true; }); save(); },
  m: id => { ui.modal = id; ui.draft = []; render(); },
  close: () => { ui.modal = null; render(); },
  bg: (id, el, e) => { if (e.target === el) A.close(); },
  photo: id => { const i = id.lastIndexOf(':'); ui.modal = 'photo:' + id.slice(0, i) + '|' + id.slice(i + 1); render(); },
  approve: id => { const t = db.tasks.find(x => x.id === id); approve(t, session); save(); render(); toast('Onaylandı, müşteri bilgilendirildi.'); },
  reopen: id => { const t = db.tasks.find(x => x.id === id); t.status = 'review'; t.approvedAt = null; save(); render(); },
  start: id => { const t = db.tasks.find(x => x.id === id); t.status = 'doing'; log(t.projectId, `${t.title} başladı.`); ui.modal = null; save(); render(); toast('İyi çalışmalar!'); },
  cl: id => { const [tid, i] = id.split(':'); const t = db.tasks.find(x => x.id === tid); t.checklist[+i].d = !t.checklist[+i].d; save(); },
  resolve: id => { const i = db.issues.find(x => x.id === id); i.done = true; notify(i.userId, `Talebiniz çözüldü: ${i.text}`); save(); render(); },
  paid: id => { const x = db.payments.find(y => y.id === id); x.paid = !x.paid; if (x.paid) { log(x.projectId, `${x.title} ödemesi alındı.`); notify(proj(x.projectId).clientId, `${x.title} ödemeniz alındı, teşekkür ederiz.`); } save(); render(); },
  chg: id => { const [cid, st] = id.split(':'); const c = db.changes.find(x => x.id === cid); c.status = st; const p = proj(c.projectId); log(p.id, `Ek iş ${st === 'approved' ? 'onaylandı' : 'reddedildi'}: ${c.title}.`); notify(admins(), `${user(p.clientId).name} ek işi ${st === 'approved' ? 'onayladı' : 'reddetti'}: ${c.title}`); save(); render(); toast(st === 'approved' ? 'Onayınız kaydedildi.' : 'Kaydedildi.'); },
  appr: () => { db.settings.approval = !db.settings.approval; save(); toast('Ayar kaydedildi.'); },
  copy: async () => { try { await navigator.clipboard.writeText(JSON.stringify(db)); toast('Veriler panoya kopyalandı.'); } catch (e) { toast('Kopyalama bu ortamda izinli değil.'); } },
  reset: () => { db = seed(); save(); ui.modal = null; ui.view = ''; render(); toast('Örnek veriler yüklendi.'); },
  deluser: id => { db.users = db.users.filter(u => u.id !== id); ui.modal = null; save(); render(); },
  deltask: id => { db.tasks = db.tasks.filter(t => t.id !== id); ui.modal = null; save(); render(); },
  delphase: id => { db.phases = db.phases.filter(f => f.id !== id); db.tasks = db.tasks.filter(t => t.phaseId !== id); ui.modal = null; save(); render(); },
  delproj: id => { for (const k of ['phases', 'tasks', 'payments', 'changes', 'messages', 'issues', 'logs']) db[k] = db[k].filter(x => x.projectId !== id); db.projects = db.projects.filter(p => p.id !== id); ui.modal = null; ui.view = 'projeler'; save(); render(); }
};
const F = {
  login: d => {
    const u = db.users.find(x => x.id === ui.pick);
    if (!u) return toast('Önce adınızı seçin.');
    if (u.pin !== d.pin.trim()) return toast('Kod hatalı.');
    session = u.id; try { localStorage.setItem(SKEY, u.id); } catch (e) { }
    ui.view = ''; ui.pid = null; render(); scrollTo(0, 0);
  },
  msg: d => { db.messages.push({ id: uid(), projectId: ui.pid, userId: session, text: d.text.trim(), at: Date.now() }); const p = proj(ui.pid); notify(me().role === 'client' ? admins() : p.clientId, `${me().name}: ${d.text.trim().slice(0, 80)}`); save(); render(); $('#msgtext')?.focus(); },
  project: (d, f) => {
    const id = f.dataset.id;
    const v = { name: d.name.trim(), clientId: d.clientId, address: d.address, start: d.start, end: d.end, budget: +d.budget || 0, note: d.note };
    if (id) Object.assign(proj(id), v);
    else {
      const p = { id: uid(), ...v }; db.projects.push(p);
      if (d.tpl) { const n = TEMPLATE.length, len = Math.max(n, daysTo(d.end) - daysTo(d.start)); TEMPLATE.forEach(([name, weight], i) => { const s = parse(d.start); const a = new Date(s); a.setDate(s.getDate() + Math.round(len * i / n)); const b = new Date(s); b.setDate(s.getDate() + Math.round(len * (i + 1) / n)); db.phases.push({ id: uid(), projectId: p.id, name, weight, start: ymd(a), end: ymd(b) }); }); }
      log(p.id, 'Proje oluşturuldu.'); notify(p.clientId, `${p.name} projeniz uygulamada açıldı. İlerlemeyi buradan takip edebilirsiniz.`);
      ui.view = 'proje'; ui.pid = p.id; ui.tab = 'gorevler';
    }
    ui.modal = null; save(); render(); toast('Proje kaydedildi.');
  },
  phase: (d, f) => { const id = f.dataset.id; const v = { name: d.name.trim(), weight: +d.weight || 1, start: d.start, end: d.end }; if (id) Object.assign(db.phases.find(x => x.id === id), v); else db.phases.push({ id: uid(), projectId: ui.pid, ...v }); ui.modal = null; save(); render(); },
  task: (d, f) => {
    const id = f.dataset.id, old = db.tasks.find(x => x.id === id);
    const prev = old ? Object.fromEntries(old.checklist.map(c => [c.t, c.d])) : {};
    const v = { title: d.title.trim(), phaseId: d.phaseId, workerId: d.workerId, due: d.due, size: +d.size, desc: d.desc, checklist: d.checklist.split('\n').map(s => s.trim()).filter(Boolean).map(t => ({ t, d: !!prev[t] })) };
    if (old) { if (old.workerId !== v.workerId) notify(v.workerId, `Yeni görev: ${v.title} (${proj(old.projectId).name})`); Object.assign(old, v); }
    else { db.tasks.push({ id: uid(), projectId: ui.pid, status: 'todo', photos: [], note: '', reject: '', doneAt: null, approvedAt: null, ...v }); notify(v.workerId, `Yeni görev: ${v.title} (${proj(ui.pid).name}), termin ${fds(v.due)}.`); }
    ui.modal = null; save(); render(); toast(old ? 'Görev güncellendi.' : 'Görev ustaya iletildi.');
  },
  reject: (d, f) => { const t = db.tasks.find(x => x.id === f.dataset.id); t.status = 'doing'; t.reject = d.reason.trim(); notify(t.workerId, `"${t.title}" için düzeltme istendi: ${t.reject}`); ui.modal = null; save(); render(); toast('Ustaya iletildi.'); },
  finish: (d, f) => {
    const t = db.tasks.find(x => x.id === f.dataset.id);
    t.photos = t.photos.concat(ui.draft); t.note = d.note.trim(); t.doneAt = Date.now(); ui.draft = [];
    if (db.settings.approval) { t.status = 'review'; notify(admins(), `${me().name} "${t.title}" işini bitirdi, onayınızı bekliyor.`); log(t.projectId, `${t.title} bitirildi, kontrol ediliyor.`); }
    else approve(t, session);
    ui.modal = null; save(); render(); toast(db.settings.approval ? 'Gönderildi, mimar onayı bekleniyor.' : 'İş tamamlandı.');
  },
  issue: (d, f) => { const t = db.tasks.find(x => x.id === f.dataset.id); const pid = t ? t.projectId : d.projectId; if (!pid) return toast('Size atanmış proje yok.'); db.issues.push({ id: uid(), projectId: pid, userId: session, kind: d.kind, text: (t ? t.title + ': ' : '') + d.text.trim(), at: Date.now(), done: false }); notify(admins(), `${me().name} ${d.kind.toLowerCase()} bildirdi: ${d.text.trim().slice(0, 80)}`); ui.modal = null; save(); render(); toast('Mimara iletildi.'); },
  pay: d => { db.payments.push({ id: uid(), projectId: ui.pid, title: d.title.trim(), amount: +d.amount, due: d.due, paid: false }); ui.modal = null; save(); render(); },
  change: d => { const p = proj(ui.pid); db.changes.push({ id: uid(), projectId: p.id, title: d.title.trim(), desc: d.desc, cost: +d.cost, days: +d.days || 0, status: 'pending', at: Date.now() }); notify(p.clientId, `Yeni ek iş teklifi: ${d.title.trim()}. Onayınızı bekliyor.`); ui.modal = null; save(); render(); toast('Teklif müşteriye gönderildi.'); },
  person: d => { const pin = String(1000 + Math.floor(Math.random() * 9000)); db.users.push({ id: uid(), name: d.name.trim(), role: d.role, trade: d.role === 'worker' ? d.trade.trim() : '', phone: d.phone, pin }); ui.modal = null; save(); render(); toast(`${d.name.trim()} eklendi. Giriş kodu: ${pin}`); }
};

function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.7)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a;
  if (el.tagName === 'INPUT') { if (a === 'cl' || a === 'appr') A[a](el.dataset.id, el, e); return; }
  if (a === 'bg') { if (e.target === el) A.close(); return; }
  if (A[a]) { e.preventDefault(); A[a](el.dataset.id, el, e); }
});
document.addEventListener('change', async e => {
  if (e.target.dataset.a !== 'files') return;
  for (const f of e.target.files) { try { ui.draft.push(await shrink(f)); } catch (err) { toast('Bu fotoğraf okunamadı.'); } }
  const d = $('#draft'); if (d) d.innerHTML = ui.draft.map(s => `<img src="${esc(s)}" alt="Eklenen fotoğraf">`).join('');
  e.target.value = '';
});
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; const d = Object.fromEntries(new FormData(f)); F[f.dataset.f]?.(d, f); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.modal) A.close(); });

render();
try { if ('serviceWorker' in navigator && window.top === window.self && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
}
