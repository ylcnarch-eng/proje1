/* YLCN Architecture — proje takip uygulaması (prototip)
   Veriler bu sürümde tarayıcıda (localStorage) tutulur. Sunucu sürümü için README'ye bakın. */
{
const KEY = 'ylcn-arch-v1', SKEY = 'ylcn-arch-user', PKEY = 'ylcn-phone';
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
const tl2 = n => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 2 }).format(+n || 0);
const normPhone = v => String(v || '').replace(/\D/g, '').slice(-10);
const phoneErr = v => normPhone(v).length < 10 ? 'Cep telefonunu 10 haneli yazın. Örn. 0532 111 22 33' : '';
const TRADES = ['Seramik', 'Elektrik', 'Sıhhi tesisat', 'Boya ve alçı', 'Marangoz', 'Doğrama', 'Yıkım', 'Demir', 'Mantolama', 'Peyzaj'];
const UNITS = ['m²', 'm', 'm³', 'adet', 'takım', 'kg', 'gün', 'götürü'];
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
    { id: 'u1', name: 'YLCN Mimarlık', role: 'admin', owner: true, pin: '1447', phone: '0553 754 59 29' },
    { id: 'u2', name: 'Ayşe Demir', role: 'client', pin: '2468', phone: '0555 000 11 22' },
    { id: 'u3', name: 'Mehmet Kaya', role: 'client', pin: '1357', phone: '0555 000 33 44' },
    { id: 'u4', name: 'Hasan Yıldız', role: 'worker', trade: 'Elektrik', pin: '1111', phone: '0555 000 55 66' },
    { id: 'u5', name: 'Ali Çelik', role: 'worker', trade: 'Seramik', pin: '2222', phone: '0555 000 77 88' },
    { id: 'u6', name: 'Murat Şahin', role: 'worker', trade: 'Boya ve alçı', pin: '3333', phone: '0555 000 99 00' },
    { id: 'u7', name: 'Kemal Aydın', role: 'worker', trade: 'Sıhhi tesisat', pin: '4444', phone: '0555 000 12 34' },
    { id: 'u8', name: 'Emre Koç', role: 'worker', trade: 'Seramik', pin: '5555', phone: '0555 000 56 78' }];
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
  const { tenders, bids } = seedTenders(now, H);
  notes.push({ id: uid(), userId: 'u6', text: 'Yeni teklif talebi: Moda Daire komple iç boya. Son gün ' + fds(plus(5)) + '.', at: now - 3 * H, read: false });
  notes.push({ id: uid(), userId: 'u1', text: 'Emre Koç "Ofis katı zemin ve duvar seramiği" için teklif verdi: ' + tl(146760) + '.', at: now - 8 * H, read: false });
  return { v: 1, settings: { approval: true }, users, projects, phases, tasks, payments, changes, messages, issues, logs, notes, tenders, bids };
}
function seedTenders(now = Date.now(), H = 36e5) {
  const it = (name, material, qty, unit, supply) => ({ id: uid(), name, material, qty, unit, supply });
  const pr = (t, arr) => Object.fromEntries(t.items.map((x, i) => [x.id, arr[i]]));
  const t1 = { id: uid(), title: 'Ofis katı zemin ve duvar seramiği', projectId: null, site: 'Bodrum merkez · ticari ofis, 2. kat', trade: 'Seramik', desc: 'Mevcut zemin sökülmüş ve şap atılmış olacak. İşin 12 iş gününde bitmesi bekleniyor.', deadline: plus(3), status: 'open', awardedBid: null, at: now - 30 * H, invited: ['u5', 'u8'],
    items: [it('Zemin seramiği döşeme', 'Porselen seramik 60×120, mat antrasit', 140, 'm²', 'ylcn'), it('Islak hacim duvar seramiği', 'Seramik 30×60, beyaz parlak', 48, 'm²', 'ylcn'), it('Süpürgelik', 'Seramik süpürgelik 8 cm', 95, 'm', 'ylcn'), it('Yapıştırıcı ve derz', 'C2TE yapıştırıcı, epoksi derz', 188, 'm²', 'usta')] };
  const t2 = { id: uid(), title: 'Moda Daire komple iç boya', projectId: 'p2', site: '', trade: 'Boya ve alçı', desc: 'Tavan ve duvarlar. Mobilyalar odaların ortasında örtülü olacak.', deadline: plus(5), status: 'open', awardedBid: null, at: now - 3 * H, invited: ['u6'],
    items: [it('Tavan boyası', 'Silikonlu tavan boyası, beyaz', 85, 'm²', 'ylcn'), it('Duvar boyası (2 kat)', 'Silikonlu iç cephe boyası, 2 renk', 240, 'm²', 'ylcn'), it('Saten alçı ve astar', 'Saten alçı, astar', 240, 'm²', 'usta')] };
  const t3 = { id: uid(), title: 'Yalıkavak Villa elektrik tesisatı', projectId: 'p1', site: '', trade: 'Elektrik', desc: '', deadline: plus(-70), status: 'awarded', awardedBid: null, at: now - 75 * 24 * H, invited: ['u4'],
    items: [it('Priz ve anahtar hatları', 'NYA 2,5 mm² kablo, buat', 46, 'adet', 'usta'), it('Aydınlatma hatları', 'NYA 1,5 mm² kablo', 38, 'adet', 'usta'), it('Sigorta panosu montajı', 'Pano ve sigortalar', 1, 'takım', 'ylcn')] };
  const bids = [
    { id: uid(), tenderId: t1.id, workerId: 'u5', prices: pr(t1, [650, 520, 180, 95]), days: 12, note: 'Derz rengi numuneyle seçilsin. İskele gerekmez.', status: 'submitted', at: now - 20 * H },
    { id: uid(), tenderId: t1.id, workerId: 'u8', prices: pr(t1, [600, 560, 160, 110]), days: 14, note: 'Fiyata köşe profilleri dahil.', status: 'submitted', at: now - 8 * H },
    { id: uid(), tenderId: t3.id, workerId: 'u4', prices: pr(t3, [850, 700, 9500]), days: 20, note: '', status: 'won', at: now - 72 * 24 * H }];
  t3.awardedBid = bids[2].id;
  return { tenders: [t1, t2, t3], bids };
}

/* ---------- depolama ---------- */
const CFG = window.YLCN_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseKey);   // Supabase bilgileri girildiyse sunucu modu
const CODE_LEN = LIVE ? 8 : 4;
let CLOUD = false;   // Claude bulutu: aynı Claude hesabıyla açılan cihazlar aynı veriyi görür
const blank = () => ({ v: 1, settings: { approval: true }, users: [], projects: [], phases: [], tasks: [], payments: [], changes: [], messages: [], issues: [], logs: [], notes: [], tenders: [], bids: [] });
let sb = null, db;
if (LIVE) db = blank();
else { try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; } if (!db || db.v !== 1) db = seed(); fixAdmin(); }
if (!LIVE && !db.tenders) { // eski cihaz verisine teklif örneklerini ekle
  if (!db.users.some(x => x.id === 'u8')) db.users.push({ id: 'u8', name: 'Emre Koç', role: 'worker', trade: 'Seramik', pin: '5555', phone: '0555 000 56 78' });
  const has = ['u4', 'u5', 'u6'].every(id => db.users.some(x => x.id === id)) && ['p1', 'p2'].every(id => db.projects.some(x => x.id === id));
  Object.assign(db, has ? seedTenders() : { tenders: [], bids: [] });
}
function save() {
  if (LIVE) return;
  if (CLOUD) return cloudPush();
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { setTimeout(() => toast('Kayıt alanı doldu: eski fotoğrafları silin ya da sunucu sürümüne geçin.')); }
}
save();
let session = null;
const skey = () => CLOUD ? SKEY + '-bulut' : SKEY;
if (!LIVE) try { session = localStorage.getItem(SKEY); } catch (e) { }
const ui = { view: '', pid: null, tid: null, tab: 'genel', modal: null, pick: null, filter: 'aktif', draft: [] };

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
  del: '<path d="M21 6H9l-6 6 6 6h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1zM17 10l-4 4M13 10l4 4"/>',
  tag: '<path d="M3 12V4.5A1.5 1.5 0 0 1 4.5 3H12l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  cloud: '<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.4 9.3 4.6 4.6 0 0 0 7 18.5z"/>',
  userplus: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M19 7.5v6M16 10.5h6"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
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
function fixAdmin() { const a = db.users.find(u => u.id === 'u1' && u.role === 'admin' && u.pin === '1234' && normPhone(u.phone) === '5550000001'); if (a) { a.pin = '1447'; a.phone = '0553 754 59 29'; }
  const o = db.users.find(u => u.id === 'u1' && u.role === 'admin' && !u.owner && normPhone(u.phone) === '5537545929'); if (o) o.owner = true;
  if (a || o) try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { } }
const isOwner = u => !!(u && u.role === 'admin' && u.owner);
const OWN = () => isOwner(me());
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
const tender = id => db.tenders.find(x => x.id === id);
const bidsOf = tid => db.bids.filter(b => b.tenderId === tid);
const myBid = tid => db.bids.find(b => b.tenderId === tid && b.workerId === session);
const lineTotal = (it, b) => (+it.qty || 0) * (+(b.prices || {})[it.id] || 0);
const bidTotal = (t, b) => t.items.reduce((a, it) => a + lineTotal(it, b), 0);
const nf = n => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(+n || 0);
const qtyTxt = it => `${nf(it.qty)} ${it.unit}`;
const sumQty = t => { const m = {}; t.items.forEach(it => { m[it.unit] = (m[it.unit] || 0) + (+it.qty || 0); }); return Object.entries(m).map(([u, q]) => `${nf(q)} ${u}`).join(' · '); };
const tSite = t => t.projectId && proj(t.projectId) ? proj(t.projectId).name + (t.site ? ' · ' + t.site : '') : (t.site || 'Şantiye öncesi');
const tenderOpen = t => t.status === 'open' && !(t.deadline && daysTo(t.deadline) < 0);
const TST = { open: ['doing', 'Teklif toplanıyor'], closed: ['review', 'Teklif alımı kapandı'], awarded: ['done', 'Usta seçildi'], cancelled: ['late', 'İptal'] };
const lockNote = (t, x = '') => `<p class="lock"${x}>${ic('lock')}<span>${t}</span></p>`;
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
function vLogin() {
  const inst = !standalone() ? `<button class="install" data-a="install">${ic('phone')}<span><b>Telefona uygulama olarak kur</b><small>iPhone ve Android · ana ekranda simgesiyle açılır</small></span>${ic('next')}</button>` : '';
  const sync = CLOUD ? `<p class="sync">${ic('cloud')}Claude bulutu · bilgisayar ve telefon aynı veriyi görür</p>` : '';
  if (!ui.lr) {
    const right = `<div><h2>Hoş geldiniz</h2><p class="mute" style="margin-top:6px">Başlamak için kim olduğunuzu seçin.</p></div>
<div class="roles">${ROLES.map(([r, t, d, i]) => `<button class="role" data-a="lrole" data-id="${r}"><span class="ico">${ic(i)}</span><span><b>${t}</b><small>${d}</small></span>${ic('next')}</button>`).join('')}</div>${sync}`;
    return `<div class="login">${hero()}<section class="lform">${right}${inst}</section></div>`;
  }
  const R = ROLES.find(r => r[0] === ui.lr);
  let lp = ''; try { lp = localStorage.getItem(PKEY) || ''; } catch (e) { }
  const demo = !LIVE && (!CLOUD || db.settings.sample) ? db.users.filter(u => u.phone && u.role === ui.lr && u.role !== 'admin') : [];
  const right = `<button class="ghost back" data-a="lback">${ic('back')}Geri</button>
<div class="lrole"><span class="ico">${ic(R[3])}</span><div><h2>${esc(R[1])}</h2><p class="mute">Telefon numaranızı ve size verilen şifreyi yazın.</p></div></div>
<form class="form" data-f="login" autocomplete="on">
<label for="lp">Cep telefonunuz<input id="lp" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" placeholder="05xx xxx xx xx" value="${esc(lp)}"></label>
<label for="lc">Şifreniz<input id="lc" name="code" type="password" class="pinin" inputmode="numeric" autocomplete="current-password" required pattern="[0-9]{${CODE_LEN}}" minlength="${CODE_LEN}" maxlength="${CODE_LEN}" placeholder="${'•'.repeat(CODE_LEN)}"></label>
<button class="pri lg">${ic('next')}Giriş yap</button></form>
<p class="sample">Şifrenizi bilmiyorsanız ${ui.lr === 'admin' ? 'kurulumdaki şifreye bakın' : 'mimarınızdan isteyin'}. Bir kez girmeniz yeterli, telefon sizi hatırlar.</p>
${demo.length ? `<details class="demo"><summary>Deneme hesapları</summary><table><thead><tr><th>${ui.lr === 'worker' ? 'Uzmanlık' : 'Rol'}</th><th>Telefon</th><th>Şifre</th></tr></thead><tbody>${demo.map(u => `<tr><td>${esc(u.trade || roleName(u.role))}</td><td>${esc(u.phone)}</td><td>${esc(u.pin)}</td></tr>`).join('')}</tbody></table></details>` : ''}`;
  return `<div class="login step">${hero()}<section class="lform">${right}</section></div>`;
}

/* ---------- gezinme ---------- */
function navFor(u) {
  if (u.role === 'admin') {
    const r = db.tasks.filter(t => t.status === 'review').length;
    const tb = db.tenders.filter(t => t.status === 'open' && bidsOf(t.id).some(b => b.status === 'submitted')).length;
    return [['panel', 'Panel', 'home', 0], ['projeler', 'Projeler', 'folder', 0], ['teklifler', 'Teklifler', 'tag', tb], ['onaylar', 'Onaylar', 'checkc', r], ['kisiler', 'Kişiler', 'users', 0], ['ayarlar', 'Ayarlar', 'sliders', 0]].map(x => [...x, ui.view === x[0] || (x[0] === 'projeler' && ui.view === 'proje') || (x[0] === 'teklifler' && ui.view === 'teklif')]);
  }
  if (u.role === 'client') {
    const pend = db.changes.filter(c => c.projectId === ui.pid && c.status === 'pending').length;
    return [['genel', 'Genel', 'home', 0], ['foto', 'Fotoğraflar', 'image', 0], ['odeme', 'Ödemeler', 'wallet', 0], ['ekis', 'Ek işler', 'file', pend], ['mesaj', 'Mesajlar', 'chat', 0]].map(x => [...x, ui.tab === x[0]]);
  }
  const mine = db.tasks.filter(t => t.workerId === u.id);
  const tw = db.tenders.filter(t => t.invited.includes(u.id) && tenderOpen(t) && !myBid(t.id)).length;
  return [['aktif', 'Yapılacak', 'tool', mine.filter(t => t.status === 'todo' || t.status === 'doing').length], ['onay', 'Onayda', 'clock', 0], ['bitti', 'Biten', 'checkc', 0], ['teklif', 'Teklifler', 'tag', tw], ['talep', 'Bildir', 'alert', 0]].map(x => [...x, ui.filter === x[0]]);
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
<div class="wrap"><div class="quick"><button data-a="m" data-id="project">${ic('folder')}Yeni proje</button>${OWN() ? `<button data-a="m" data-id="person:client">${ic('home')}Müşteri ekle</button><button data-a="m" data-id="person:worker">${ic('tool')}Usta ekle</button>` : ''}<button data-a="m" data-id="tender">${ic('tag')}Teklif iste</button></div></div>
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
${vPanelTenders()}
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
  const tab = ui.ptab || 'worker';
  const RT = { worker: ['Ustalar', 'tool', 'usta'], client: ['Müşteriler', 'home', 'müşteri'], admin: ['Mimarlar', 'building', 'mimar'] };
  const list = db.users.filter(u => u.role === tab).sort((x, y) => x.name.localeCompare(y.name, 'tr'));
  const sub = u => u.role === 'worker' ? (u.trade ? u.trade + ' · ' : '') + db.tasks.filter(t => t.workerId === u.id && t.status !== 'done').length + ' açık görev' : u.role === 'client' ? db.projects.filter(p => p.clientId === u.id).map(p => p.name).join(', ') || 'Henüz proje yok' : 'Ofis';
  return `<div class="wrap sec"><h1>Kişiler</h1><p class="mute" style="margin-top:6px">Müşteri ya da usta ekleyin, giriş kodunu WhatsApp ile tek dokunuşla gönderin.</p></div>
<div class="wrap">${OWN() ? `<div class="addbig"><button data-a="m" data-id="person:client"><span class="ico">${ic('home')}</span><span><b>Müşteri ekle</b><small>Projesini telefonundan takip etsin</small></span>${ic('plus')}</button><button data-a="m" data-id="person:worker"><span class="ico amber">${ic('tool')}</span><span><b>Usta ekle</b><small>Görevlerini ve teklif taleplerini görsün</small></span>${ic('plus')}</button><button data-a="m" data-id="person:admin"><span class="ico">${ic('building')}</span><span><b>Mimar ekle</b><small>Projeleri yönetsin, işleri onaylasın</small></span>${ic('plus')}</button></div>` : `<p class="small mute" style="margin:0 0 12px">Kişi ekleme, çıkarma ve şifre belirleme yalnızca yönetici hesabıyla yapılır.</p>`}
<div class="seg" role="tablist">${['worker', 'client', 'admin'].map(r => `<button role="tab" aria-selected="${r === tab}" class="${r === tab ? 'on' : ''}" data-a="ptab" data-id="${r}">${RT[r][0]}<span class="n">${db.users.filter(u => u.role === r).length}</span></button>`).join('')}</div>
<section class="card plist">${list.map(u => `<div class="prow"><button class="ghost pmain" data-a="m" data-id="pinfo:${u.id}" aria-label="${esc(u.name)} ayrıntıları">${person(u, sub(u))}</button>${OWN() ? `<button class="sm" data-a="m" data-id="invite:${u.id}">${ic('send')}Davet</button>` : ''}${OWN() && u.id !== session && !u.owner ? `<button class="sm ghost iconbtn danger" data-a="m" data-id="deluser:${u.id}" aria-label="${esc(u.name)} kişisini çıkar">${ic('trash')}</button>` : ''}</div>`).join('') || empty(RT[tab][1], `Henüz ${RT[tab][2]} yok.`, !OWN() ? '' : `<button class="pri" data-a="m" data-id="person:${tab}">${ic('plus')}${tab === 'admin' ? 'Ofis çalışanı' : RT[tab][0].slice(0, -3)} ekle</button>`)}</section>
${tab === 'admin' && OWN() ? `<p class="small mute" style="margin-top:12px">Mimarlar projeleri yönetir ve işleri onaylar. Kişi ekleme, çıkarma ve şifre belirleme yalnızca sizin hesabınızla yapılır.</p>` : ''}</div>`;
}
function vSettings() {
  return `<div class="wrap sec"><h1>Ayarlar</h1></div><div class="wrap grid">
<section class="card form"><h2>Onay akışı</h2><label class="switch" for="appr"><span>Usta işi bitirince önce mimar onaylasın</span><input type="checkbox" id="appr" data-a="appr" ${db.settings.approval ? 'checked' : ''}></label><p class="small mute">Kapatırsanız usta “Bitirdim” dediği anda iş tamamlanmış sayılır ve müşteri hemen görür.</p></section>
<section class="card form" id="appurl"><h2>Uygulama adresi</h2>${LIVE ? `<p class="small mute">Davet mesajlarında bu adres gider. Müşteri ve ustalar bağlantıya dokununca giriş yapar ve telefonlarına kurabilir.</p><p class="ilink">${ic('phone')}<span><b>${esc(appUrl())}</b></span></p>` : `<p class="small mute">Uygulamanın yayındaki adresi (Netlify'ın verdiği, <b>https://</b> ile başlayan adres). WhatsApp davetlerinde bu bağlantı ve telefona kurma adımları gider.</p><form class="row" data-f="appurl" style="flex-wrap:nowrap"><input id="au" name="url" type="url" inputmode="url" autocomplete="off" placeholder="https://ylcn.netlify.app" value="${esc(db.settings.appUrl || '')}" style="flex:1"><button class="pri">Kaydet</button></form>`}</section>
<section class="card form"><h2>Telefona kurulum</h2><p class="small mute">Müşteri ve ustalarınız uygulamayı telefonlarına kurup ana ekrandan açabilir. Uygulama mağazası gerekmez.</p><div><button data-a="install">${ic('phone')}Nasıl kurulur?</button></div></section>
${CLOUD ? `<section class="card form"><h2>Veriler</h2><p class="sync">${ic('cloud')}Claude bulutu · cihazlar arasında eşitleniyor</p><p class="small mute">Veriler Claude hesabınızda saklanır. Bu sayfayı bilgisayarınızda ve telefonunuzda aynı Claude hesabıyla açın: birinde mimar, diğerinde usta ya da müşteri olarak girin. Yapılan her işlem birkaç saniye içinde diğer cihaza düşer.</p><p class="small mute">Bu mod deneme ve ofis içi kullanım içindir. Müşteri ve ustalarınızın kendi telefonlarından girebilmesi için uygulamanın yayında olması gerekir (Netlify ve Supabase).</p><div class="row"><button data-a="copy">${ic('copy')}Verileri kopyala</button><button class="danger" data-a="m" data-id="wipe">${ic('trash')}Tüm verileri sil</button></div></section></div>` : LIVE ? `<section class="card form"><h2>Sunucu</h2><p class="small mute">Uygulama ortak sunucuya bağlı. Herkes aynı veriyi görür, değişiklikler diğer telefonlara anında düşer.</p><div class="row"><button data-a="copy">${ic('copy')}Verileri kopyala</button></div></section></div>` : `<section class="card form"><h2>Veriler</h2><p class="small mute">Bu deneme sürümünde veriler yalnızca bu cihazda saklanır.</p><div class="row"><button data-a="copy">${ic('copy')}Verileri kopyala</button><button class="danger" data-a="m" data-id="reset">${ic('undo')}Örnek verilere dön</button></div></section></div>`}`;
}

/* ---------- davet ---------- */
const waNum = ph => { let d = String(ph || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '90' + d.slice(1); else if (d.length === 10 && d[0] === '5') d = '90' + d; return d.length >= 11 ? d : ''; };
const appUrl = () => location.origin + location.pathname;
const roleWord = r => r === 'client' ? 'Müşteriyim' : r === 'worker' ? 'Ustayım' : 'Mimarım';
const roleName = r => ({ client: 'Müşteri', worker: 'Usta', admin: 'Mimar' }[r] || '');
const cleanUrl = v => { const t = String(v || '').trim().replace(/#.*$/, ''); return /^https:\/\/[^\s"'<>]+$/i.test(t) ? t : ''; };
const isClaudeUrl = u => /\bclaude\.(ai|site)\b/i.test(u || '');
const shareUrl = () => { const u = LIVE ? appUrl() : cleanUrl(db.settings.appUrl); return isClaudeUrl(u) ? '' : u; };
const inviteLink = u => LIVE ? `${appUrl()}#k=${u.pin}&t=${normPhone(u.phone)}` : shareUrl();
const INSTALL_TXT = `Telefonunuza uygulama olarak kurmak için:\n• iPhone: bağlantıyı Safari'de açın → alttaki Paylaş simgesi → "Ana Ekrana Ekle"\n• Android: bağlantıyı Chrome'da açın → sağ üstteki ⋮ → "Uygulamayı yükle"`;
const inviteText = u => {
  const link = inviteLink(u), hi = `Merhaba ${u.name}, YLCN Architecture uygulamanız hazır.`;
  if (LIVE) return `${hi}\n\n1) Bu bağlantıya dokunun, kendiliğinden giriş yapar:\n${link}\n\n2) ${INSTALL_TXT}\n\nGiriş bilgileriniz: telefon ${u.phone}, şifre ${u.pin}\n(Ana ekrandaki simgeden ilk açışta bunları bir kez yazmanız gerekebilir.)`;
  if (link) return `${hi}\n\n1) Uygulamayı açın:\n${link}\n\n2) ${INSTALL_TXT}\n\n3) Giriş için telefon numaranızı (${u.phone}) ve şifrenizi yazın: ${u.pin}`;
  return `${hi} Giriş için telefon numaranızı (${u.phone}) ve şifrenizi yazın: ${u.pin}`;
};
const randPin = () => { let c; do c = Array.from({ length: CODE_LEN }, () => Math.floor(Math.random() * 10)).join(''); while (/^(\d)\1+$/.test(c) || db.users.some(x => String(x.pin) === c)); return c; };
const pinField = (val, isNew) => `<div class="pinbox"><label for="upin"><span>${isNew ? 'Giriş şifresi' : 'Yeni giriş şifresi'} <span class="mute" style="font-weight:400">· ${CODE_LEN} rakam, siz belirleyin</span></span><input id="upin" name="pin" class="pinin" required inputmode="numeric" pattern="[0-9]{${CODE_LEN}}" minlength="${CODE_LEN}" maxlength="${CODE_LEN}" autocomplete="off" value="${esc(val)}" placeholder="${'0'.repeat(CODE_LEN)}"></label><button type="button" class="ghost" data-a="rndpin">${ic('dice')}Rastgele</button></div>`;
const pinErr = (pin, id) => !new RegExp(`^\\d{${CODE_LEN}}$`).test(pin) ? `Şifre ${CODE_LEN} rakam olmalı.` : db.users.some(x => String(x.pin) === pin && x.id !== id) ? 'Bu şifre başka bir kişide kullanılıyor. Başka bir şifre seçin.' : '';
let qrLib = null;
async function drawQR(el, u) {
  try {
    if (!qrLib) { if (!window.qrcode) await loadScript('vendor/qrcode.js'); qrLib = window.qrcode; }
    const q = qrLib(0, 'M'); q.addData(`${appUrl()}#k=${u.pin}`); q.make();
    el.innerHTML = q.createSvgTag(4, 2);
  } catch (e) { el.remove(); }
}

/* ---------- teklifler (yalnızca mimar ve davet edilen ustalar görür) ---------- */
function vPanelTenders() {
  const ot = db.tenders.filter(t => t.status === 'open');
  return `<section class="card"><div class="head"><h2>Teklifler</h2><button class="sm pri" data-a="m" data-id="tender">${ic('plus')}Yeni</button></div>${ot.length ? `<div class="list">${ot.map(t => { const n = bidsOf(t.id).filter(b => b.status === 'submitted').length; return `<button class="ghost lrow" data-a="tender" data-id="${t.id}"><span><b>${esc(t.title)}</b><span class="small mute">${n}/${t.invited.length} teklif geldi${t.deadline ? ' · son gün ' + fds(t.deadline) : ''}</span></span>${ic('next')}</button>`; }).join('')}</div>` : '<p class="mute small">Açık teklif talebi yok. Şantiye öncesi ustalardan fiyat toplamak için yeni talep açın.</p>'}</section>`;
}
function vTenders() {
  const ts = db.tenders.slice().sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1) || b.at - a.at);
  return `<div class="wrap sec"><div class="head"><div><h1>Teklifler</h1><p class="mute" style="margin-top:8px;max-width:62ch">Şantiye öncesi ustalardan fiyat toplayın: işi, gidecek malzemeyi ve metrajı yazın, ustaları davet edin, gelen teklifleri yan yana karşılaştırın.</p></div><button class="pri" data-a="m" data-id="tender">${ic('plus')}Yeni teklif talebi</button></div>
${lockNote('Bu bölümü yalnızca siz ve davet ettiğiniz ustalar görür. Müşteriler görmez, ustalar birbirinin fiyatını göremez.', ' style="margin-top:16px;max-width:760px"')}</div>
<div class="wrap grid">${ts.map(tCardAdmin).join('') || `<div class="card">${empty('tag', 'Henüz teklif talebi yok.', `<button class="pri" data-a="m" data-id="tender">${ic('plus')}İlk talebi oluştur</button>`)}</div>`}</div>`;
}
function tCardAdmin(t) {
  const sub = bidsOf(t.id).filter(b => b.status !== 'declined'), low = sub.length ? Math.min(...sub.map(b => bidTotal(t, b))) : 0;
  const win = t.status === 'awarded' ? db.bids.find(b => b.id === t.awardedBid) : null;
  return `<button class="card pcard" data-a="tender" data-id="${t.id}">
<span class="row between"><span class="chip ${TST[t.status][0]}">${TST[t.status][1]}</span>${t.deadline && t.status === 'open' ? `<span class="due${daysTo(t.deadline) < 0 ? ' late' : ''}">${ic('cal')}Son gün ${fds(t.deadline)}</span>` : ''}</span>
<span><h2 style="font-size:20px">${esc(t.title)}</h2><span class="small mute">${esc(tSite(t))}${t.trade ? ' · ' + esc(t.trade) : ''}</span></span>
<span class="small mute">${t.items.length} kalem · ${esc(sumQty(t))}</span>
<span class="tstats"><span><b>${sub.length}/${t.invited.length}</b><small>teklif geldi</small></span><span><b>${win ? tl(bidTotal(t, win)) : sub.length ? tl(low) : '—'}</b><small>${win ? 'kabul edilen' : 'en düşük teklif'}</small></span></span>
${win ? person(user(win.workerId), 'Seçilen usta') : ''}</button>`;
}
function vTender() {
  const t = tender(ui.tid); if (!t) { ui.view = 'teklifler'; return vTenders(); }
  const bs = bidsOf(t.id), sub = bs.filter(b => b.status !== 'declined').sort((a, b) => (b.status === 'won') - (a.status === 'won') || bidTotal(t, a) - bidTotal(t, b));
  const low = sub.length ? Math.min(...sub.map(b => bidTotal(t, b))) : 0, many = sub.length > 1;
  const minOf = it => { const v = sub.map(b => +(b.prices || {})[it.id]).filter(x => x > 0); return v.length ? Math.min(...v) : null; };
  const stOf = w => { const b = bs.find(x => x.workerId === w.id); return !b ? ['', 'Bekleniyor'] : b.status === 'declined' ? ['late', 'Teklif vermiyor'] : b.status === 'won' ? ['done', 'Kazandı'] : ['doing', tl(bidTotal(t, b))]; };
  return `<div class="wrap sec">
<button class="sm ghost" style="margin:-6px 0 8px -10px" data-a="nav" data-id="teklifler">${ic('back')}Teklifler</button>
<div class="head" style="align-items:flex-start"><div><span class="chip ${TST[t.status][0]}">${TST[t.status][1]}</span><h1 style="margin-top:12px">${esc(t.title)}</h1><p class="mute" style="margin-top:8px">${esc(tSite(t))}${t.trade ? ' · ' + esc(t.trade) : ''}${t.deadline ? ' · Son teklif günü ' + fd(t.deadline) : ''}</p></div>
<div class="row">${t.status === 'open' ? `<button data-a="tstatus" data-id="${t.id}:closed">${ic('lock')}Teklif almayı kapat</button>` : ''}${t.status === 'closed' ? `<button data-a="tstatus" data-id="${t.id}:open">${ic('undo')}Yeniden aç</button>` : ''}${t.status === 'awarded' ? `<button data-a="tstatus" data-id="${t.id}:open">${ic('undo')}Kararı geri al</button>` : ''}<button data-a="m" data-id="tender:${t.id}">${ic('edit')}Düzenle</button></div></div>
${t.desc ? `<p style="margin-top:14px;max-width:70ch">${esc(t.desc)}</p>` : ''}</div>
<div class="wrap cols">
<section class="card"><div class="head"><h2>İş kalemleri</h2><span class="small mute">${esc(sumQty(t))}</span></div>
<div class="list">${t.items.map(it => `<div class="item"><div><b>${esc(it.name)}</b><span class="small mute">${ic('box')}${esc(it.material || 'Malzeme belirtilmedi')}</span></div><div class="q"><b>${esc(qtyTxt(it))}</b><span class="chip ${it.supply === 'ylcn' ? 'doing' : 'review'}">${it.supply === 'ylcn' ? 'Malzeme YLCN' : 'Malzeme ustadan'}</span></div></div>`).join('')}</div></section>
<section class="card"><div class="head"><h2>Davet edilen ustalar</h2></div><div class="list">${t.invited.map(user).map(w => { const s = stOf(w); return `<div class="row between">${person(w, w.trade)}<span class="chip ${s[0]}">${esc(s[1])}</span></div>`; }).join('') || '<p class="mute">Usta davet edilmemiş.</p>'}</div>
${lockNote('Ustalar yalnızca kendi teklifini görür. Müşteriler bu talebi görmez.', ' style="margin-top:16px"')}</section>
</div>
<div class="wrap sec"><div class="head"><h2>Gelen teklifler</h2>${many ? '<span class="small mute">Ucuzdan pahalıya</span>' : ''}</div>
${sub.length ? `<div class="grid">${sub.map(b => bidCard(t, b, low, many)).join('')}</div>
<section class="card" style="margin-top:18px"><div class="head"><h2>Kalem kalem karşılaştırma</h2><span class="small mute">Birim fiyat ve tutar${many ? ' · en düşük yeşil' : ''}</span></div><div class="tbl"><table><thead><tr><th scope="col">Kalem</th><th scope="col">Miktar</th>${sub.map(b => `<th scope="col">${esc(user(b.workerId).name)}</th>`).join('')}</tr></thead><tbody>${t.items.map(it => { const mn = minOf(it); return `<tr><th scope="row">${esc(it.name)}<small>${esc(it.material || '')}</small></th><td>${esc(qtyTxt(it))}</td>${sub.map(b => { const v = +(b.prices || {})[it.id] || 0; return `<td class="${many && v && v === mn ? 'best' : ''}">${v ? `${tl2(v)}<small>${tl(v * (+it.qty || 0))}</small>` : '—'}</td>`; }).join('')}</tr>`; }).join('')}</tbody><tfoot><tr><th scope="row">Toplam</th><td></td>${sub.map(b => `<td class="${many && bidTotal(t, b) === low ? 'best' : ''}">${tl(bidTotal(t, b))}</td>`).join('')}</tr><tr><th scope="row">İş süresi</th><td></td>${sub.map(b => `<td>${b.days ? b.days + ' gün' : '—'}</td>`).join('')}</tr></tfoot></table></div></section>`
  : `<div class="card">${empty('clock', 'Henüz teklif gelmedi. Ustalar teklif verdikçe burada sıralanır.')}</div>`}</div>`;
}
function bidCard(t, b, low, many) {
  const tot = bidTotal(t, b), w = user(b.workerId), won = b.status === 'won', miss = t.items.filter(it => !(+(b.prices || {})[it.id] > 0)).length;
  const badge = won ? '<span class="chip done">Kabul edildi</span>' : !many ? '' : tot === low ? '<span class="chip done">En uygun fiyat</span>' : `<span class="chip">+%${Math.round((tot / (low || 1) - 1) * 100)}</span>`;
  return `<article class="card bid${won ? ' won' : many && tot === low && t.status !== 'awarded' ? ' low' : ''}">
<div class="row between" style="align-items:flex-start">${person(w, (w.trade ? w.trade + ' · ' : '') + ft(b.at))}${badge}</div>
<div class="paysum" style="grid-template-columns:1fr 1fr;margin:0"><div><b>${tl(tot)}</b><span>Toplam teklif</span></div><div><b>${b.days ? b.days + ' gün' : '—'}</b><span>İş süresi</span></div></div>
<div class="list mini">${t.items.map(it => { const v = +(b.prices || {})[it.id] || 0; return `<div class="row between"><span>${esc(it.name)}</span><span class="mute">${v ? tl2(v) + ' / ' + esc(it.unit) : 'fiyat yok'}</span></div>`; }).join('')}</div>
${miss ? `<p class="note">${ic('alert')}<span>${miss} kaleme fiyat yazmamış.</span></p>` : ''}
${b.note ? `<p class="note soft">${ic('chat')}<span>${esc(b.note)}</span></p>` : ''}
${t.status !== 'awarded' ? `<button class="ok lg" data-a="m" data-id="award:${b.id}">${ic('check')}Bu teklifi kabul et</button>` : won && t.projectId && proj(t.projectId) ? `<button class="lg" data-a="m" data-id="tendertask:${t.id}">${ic('tool')}Projeye görev olarak ekle</button>` : ''}
</article>`;
}
function wTenderState(t) {
  const b = myBid(t.id);
  if (t.status === 'awarded') return b && b.status === 'won' ? ['done', 'Teklifin kabul edildi'] : ['', 'Başka teklif seçildi'];
  if (b && b.status === 'declined') return ['', 'Teklif vermedin'];
  if (b) return ['doing', 'Teklifin gönderildi · ' + tl(bidTotal(t, b))];
  if (!tenderOpen(t)) return ['', 'Teklif süresi doldu'];
  return ['review', 'Teklifini bekliyor'];
}
function vWorkerTenders(u) {
  const ts = db.tenders.filter(t => t.invited.includes(u.id) && t.status !== 'cancelled').sort((a, b) => (tenderOpen(b) - tenderOpen(a)) || b.at - a.at);
  return `<div class="wrap sec"><h1>Teklifler</h1><p class="mute" style="margin-top:8px">Mimarın senden fiyat istediği işler. Her kaleme birim fiyatını yaz, toplam kendiliğinden hesaplanır.</p>${lockNote('Fiyatını yalnızca mimar görür. Diğer ustalar ve müşteriler göremez.', ' style="margin-top:14px;max-width:640px"')}</div>
<div class="wrap grid">${ts.map(tCardWorker).join('') || `<div class="card">${empty('tag', 'Şu an senden teklif istenen iş yok.')}</div>`}</div>`;
}
function tCardWorker(t) {
  const s = wTenderState(t), b = myBid(t.id), can = tenderOpen(t), has = b && b.status !== 'declined';
  return `<article class="card tcard"><div class="top2"><span>${esc(tSite(t))}</span>${t.deadline && can ? `<span class="due${daysTo(t.deadline) <= 1 ? ' soon' : ''}">${ic('cal')}Son gün ${fds(t.deadline)}</span>` : ''}</div>
<h3>${esc(t.title)}</h3><div><span class="chip ${s[0]}">${esc(s[1])}</span></div>
<div class="list mini">${t.items.map(it => `<div class="row between"><span>${esc(it.name)}</span><b>${esc(qtyTxt(it))}</b></div>`).join('')}</div>
${can ? `<button class="${has ? '' : 'pri '}lg" data-a="m" data-id="bid:${t.id}">${ic(has ? 'edit' : 'tag')}${has ? 'Teklifi güncelle' : 'Teklif ver'}</button>` : `<button class="lg" data-a="m" data-id="bid:${t.id}">Detay</button>`}</article>`;
}
const newItem = () => ({ id: uid(), name: '', material: '', qty: '', unit: 'm²', supply: 'ylcn' });
const itemRow = it => `<div class="itrow"><input type="hidden" name="it_id" value="${esc(it.id)}">
<div class="two"><label>İş kalemi<input name="it_name" required maxlength="200" value="${esc(it.name)}" placeholder="Örn. Zemin seramiği döşeme"></label><label>Gidecek malzeme<input name="it_mat" maxlength="300" value="${esc(it.material)}" placeholder="Örn. 60×120 porselen, mat gri"></label></div>
<div class="irow"><label>Miktar<input name="it_qty" type="text" inputmode="decimal" autocomplete="off" pattern="[0-9]*[.,]?[0-9]{0,2}" title="Örn. 140 ya da 12,5" required value="${esc(String(it.qty).replace('.', ','))}" placeholder="0"></label><label>Birim<select name="it_unit">${UNITS.map(x => opt(x, x, it.unit)).join('')}</select></label><label>Malzemeyi kim alır<select name="it_sup">${opt('ylcn', 'YLCN alır', it.supply)}${opt('usta', 'Usta (fiyata dahil)', it.supply)}</select></label><button type="button" class="ghost iconbtn" data-a="rmrow" aria-label="Kalemi sil">${ic('trash')}</button></div></div>`;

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
    return sheet('Bildirimler', ns.length ? `<div class="list">${ns.map(n => `<div class="feed${n.read ? '' : ' unread'}"><span class="ico ${/onaylandı|tamamlandı|alındı/.test(n.text) ? 'green' : /düzeltme|bildirdi/.test(n.text) ? 'amber' : ''}">${ic(/onaylandı|tamamlandı/.test(n.text) ? 'check' : /ödeme/.test(n.text) ? 'wallet' : /ek iş/i.test(n.text) ? 'file' : /teklif/i.test(n.text) ? 'tag' : /görev/i.test(n.text) ? 'tool' : 'bell')}</span><div><p>${esc(n.text)}</p><span class="small mute">${ft(n.at)}</span></div></div>`).join('')}</div>` : empty('bell', 'Bildirim yok.'));
  }
  if (k === 'photo') {
    const j = id.lastIndexOf(':'), t = db.tasks.find(x => x.id === id.slice(0, j)), n = +id.slice(j + 1);
    if (!t) return '';
    const nav = t.photos.length > 1 ? `<div class="row between"><button data-a="photo" data-id="${t.id}:${(n - 1 + t.photos.length) % t.photos.length}">${ic('back')}Önceki</button><span class="mute small">${n + 1} / ${t.photos.length}</span><button data-a="photo" data-id="${t.id}:${(n + 1) % t.photos.length}">Sonraki${ic('next')}</button></div>` : '';
    return sheet(t.title, `<div class="lightbox"><img src="${esc(t.photos[n])}" alt="${esc(t.title)}"></div>${nav}${person(user(t.workerId), t.doneAt ? ft(t.doneAt) : '')}${t.note ? `<p class="note">${ic('chat')}<span>${esc(t.note)}</span></p>` : ''}${u.role === 'admin' && t.status === 'review' ? `<div class="acts" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="ok lg" data-a="approve" data-id="${t.id}">${ic('check')}Onayla</button><button class="lg" data-a="m" data-id="reject:${t.id}">${ic('undo')}Düzelttir</button></div>` : ''}`, true);
  }
  if (k === 'project') {
    const p = proj(id) || { name: '', clientId: ui.preClient || clients[0]?.id || (OWN() ? '__new' : ''), address: '', start: today(), end: plus(90), budget: '', note: '' };
    return sheet(id ? 'Projeyi düzenle' : 'Yeni proje', `<form class="form" data-f="project" data-id="${esc(id)}">
<label for="pn">Proje adı<input id="pn" name="name" required value="${esc(p.name)}" placeholder="Örn. Bebek Daire Yenileme"></label>
<div class="two"><label for="pc">Müşteri<select id="pc" name="clientId" data-newc>${clients.map(c => opt(c.id, c.name, p.clientId)).join('')}${id || !OWN() ? '' : opt('__new', '＋ Yeni müşteri ekle', p.clientId)}</select></label><label for="pa">Adres<input id="pa" name="address" value="${esc(p.address)}"></label></div>
${id || !OWN() ? '' : `<div class="newc"${p.clientId === '__new' ? '' : ' hidden'}><div class="two"><label for="ncn">Yeni müşterinin adı<input id="ncn" name="ncName" maxlength="80" autocomplete="off" placeholder="Örn. Ayşe Demir"${p.clientId === '__new' ? ' required' : ''}></label><label for="ncp">Cep telefonu<input id="ncp" name="ncPhone" type="tel" inputmode="tel" autocomplete="off" placeholder="05xx xxx xx xx"${p.clientId === '__new' ? ' required' : ''}></label></div><p class="small mute">Müşteri de kaydedilir. Proje açılınca giriş kodunu WhatsApp ile gönderebilirsiniz.</p></div>`}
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
    return taskForm(tid, t, workers);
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
    const me0 = me(), remind = me0 && ui.justLinked ? `<p class="note soft">${ic('lock')}<span>Ana ekrandaki simgeden ilk açışta telefon numaranızı ve şifrenizi bir kez daha yazmanız gerekebilir. Şifreniz: <b>${esc(ui.justLinked)}</b></span></p>` : '';
    return sheet('Telefona kur', `<p class="mute">Kurulunca YLCN simgesiyle ana ekrandan açılır, tam ekran çalışır, internet zayıfken bile açılır.</p>${remind}${isIOS ? ios + and : and + ios}<button class="ghost" data-a="close">Şimdi değil</button>`);
  }
  if (k === 'tender') {
    const t = tender(id) || { title: '', projectId: '', site: '', trade: '', desc: '', deadline: plus(5), items: [newItem()], invited: [] };
    const hasBids = id && bidsOf(id).some(b => b.status === 'submitted');
    return sheet(id ? 'Teklif talebini düzenle' : 'Yeni teklif talebi', `<form class="form" data-f="tender" data-id="${esc(id)}">
<label for="tn">İşin adı<input id="tn" name="title" required maxlength="200" value="${esc(t.title)}" placeholder="Örn. Ofis katı zemin ve duvar seramiği"></label>
<div class="two"><label for="tp">Proje<select id="tp" name="projectId"><option value="">Henüz proje yok (şantiye öncesi)</option>${db.projects.map(p => opt(p.id, p.name, t.projectId || '')).join('')}</select></label><label for="ts">Yer / adres<input id="ts" name="site" maxlength="300" value="${esc(t.site)}" placeholder="Örn. Bodrum merkez, ticari ofis"></label></div>
<div class="two"><label for="tr">Uzmanlık<input id="tr" name="trade" maxlength="100" value="${esc(t.trade)}" list="trades" placeholder="Örn. Seramik"><datalist id="trades">${[...new Set(workers.map(w => w.trade).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist></label><label for="tdl">Son teklif günü<input id="tdl" type="date" name="deadline" value="${esc(t.deadline || '')}"></label></div>
<label for="tdx">Açıklama (isteğe bağlı)<textarea id="tdx" name="desc" maxlength="4000" placeholder="Örn. Mevcut zemin sökülmüş olacak. İşin 12 iş gününde bitmesi bekleniyor.">${esc(t.desc)}</textarea></label>
<fieldset class="items"><legend>İş kalemleri</legend><p class="small mute">Her kalem için yapılacak işi, gidecek malzemeyi ve metrajı yazın. Ustalar her kaleme birim fiyat verir.</p><div id="items" class="items">${t.items.map(itemRow).join('')}</div><div><button type="button" class="sm" data-a="addrow">${ic('plus')}Kalem ekle</button></div>${hasBids ? `<p class="note">${ic('alert')}<span>Bu talebe teklif gelmiş. Kalem eklerseniz ustaların yeni kalemlere de fiyat yazması gerekir.</span></p>` : ''}</fieldset>
<fieldset class="items"><legend>Teklif istenecek ustalar</legend><div class="two">${workers.map(w => `<label class="check"><input type="checkbox" name="inv" value="${w.id}" ${t.invited.includes(w.id) ? 'checked' : ''}> <span>${esc(w.name)}${w.trade ? `<br><span class="small mute">${esc(w.trade)}</span>` : ''}</span></label>`).join('') || '<p class="mute small">Önce Kişiler bölümünden usta ekleyin.</p>'}</div></fieldset>
${lockNote('Müşteriler bu talebi görmez. Her usta yalnızca kendi teklifini görür.')}
<button class="pri lg">${ic('send')}${id ? 'Kaydet' : 'Ustalara gönder'}</button>${id ? `<button type="button" class="danger ghost" data-a="deltender" data-id="${esc(id)}">${ic('trash')}Talebi sil</button>` : ''}</form>`, true);
  }
  if (k === 'bid') {
    const t = tender(id); if (!t) return '';
    const mb = myBid(t.id), b = mb || { prices: {}, days: '', note: '' }, can = tenderOpen(t), has = mb && mb.status !== 'declined';
    return sheet(t.title, `<form class="form" data-f="bid" data-id="${t.id}">
<p class="mute">${esc(tSite(t))}${t.deadline ? ' · Son teklif günü ' + fd(t.deadline) : ''}</p>${t.desc ? `<p>${esc(t.desc)}</p>` : ''}
<div class="bidlist">${t.items.map(it => `<div class="bitem"><div><b>${esc(it.name)}</b><span class="small mute">${esc(it.material || '')}</span><span class="row" style="gap:6px;margin-top:6px"><span class="chip">${esc(qtyTxt(it))}</span><span class="chip ${it.supply === 'ylcn' ? 'doing' : 'review'}">${it.supply === 'ylcn' ? 'Malzemeyi YLCN alır' : 'Malzeme senden, fiyata dahil'}</span></span></div>
<label>Birim fiyat (₺ / ${esc(it.unit)})<input name="p_${esc(it.id)}" data-bp="${esc(it.qty)}" type="text" inputmode="decimal" autocomplete="off" pattern="[0-9]*[.,]?[0-9]{0,2}" title="Örn. 145,50" value="${b.prices[it.id] != null ? esc(String(b.prices[it.id]).replace('.', ',')) : ''}" placeholder="0"${can ? '' : ' disabled'}></label><span class="lt" data-lt>${tl(lineTotal(it, b))}</span></div>`).join('')}</div>
<div class="btotal"><span>Toplam teklifin</span><b id="bidtotal">${tl(bidTotal(t, b))}</b></div>
<label for="bd">İş süresi (gün)<input id="bd" name="days" type="number" min="0" max="3650" inputmode="numeric" value="${esc(b.days || '')}" placeholder="Örn. 12"${can ? '' : ' disabled'}></label>
<label for="bn">Not (isteğe bağlı)<textarea id="bn" name="note" maxlength="2000" placeholder="Örn. Fiyata yapıştırıcı ve derz dahil, iskele hariç."${can ? '' : ' disabled'}>${esc(b.note || '')}</textarea></label>
${lockNote('Fiyatını yalnızca mimar görür.')}
${can ? `<button class="pri lg">${ic('send')}${has ? 'Teklifi güncelle' : 'Teklifi gönder'}</button>${mb && mb.status === 'declined' ? '' : `<button type="button" class="ghost" data-a="declinebid" data-id="${t.id}">Bu işe teklif vermeyeceğim</button>`}` : `<p class="note">${ic('clock')}<span>Bu iş için teklif alımı kapandı.</span></p>`}</form>`, true);
  }
  if (k === 'award') {
    const b = db.bids.find(x => x.id === id); if (!b) return '';
    const t = tender(b.tenderId), others = bidsOf(t.id).filter(x => x.status === 'submitted' && x.id !== b.id).length;
    return sheet('Teklifi kabul et', `${person(user(b.workerId), user(b.workerId).trade)}<div class="paysum" style="grid-template-columns:1fr 1fr;margin:0"><div><b>${tl(bidTotal(t, b))}</b><span>Toplam teklif</span></div><div><b>${b.days ? b.days + ' gün' : '—'}</b><span>İş süresi</span></div></div><p>“${esc(t.title)}” işi için bu teklif kabul edilsin mi? Ustaya bildirim gider.${others ? ` Diğer ${others} ustaya “başka teklif seçildi” bildirimi gider; fiyatlar kimseyle paylaşılmaz.` : ''}</p><div class="row"><button class="ok" data-a="award" data-id="${b.id}">${ic('check')}Kabul et</button><button data-a="close">Vazgeç</button></div>`);
  }
  if (k === 'tendertask') {
    const t = tender(id), b = t && db.bids.find(x => x.id === t.awardedBid); if (!t || !b || !proj(t.projectId)) return '';
    ui.pid = t.projectId;
    return taskForm('', { title: t.title, phaseId: curPhase(t.projectId)?.id || phasesOf(t.projectId)[0]?.id, workerId: b.workerId, due: plus(Math.max(7, b.days || 7)), size: 3, desc: [t.desc, `Kabul edilen teklif: ${tl(bidTotal(t, b))}${b.days ? ', ' + b.days + ' gün' : ''}.`].filter(Boolean).join('\n'), checklist: t.items.map(it => ({ t: `${it.name} (${qtyTxt(it)})`, d: false })) }, workers);
  }
  if (k === 'pay') return sheet('Ödeme ekle', `<form class="form" data-f="pay"><label for="yt">Başlık<input id="yt" name="title" required placeholder="Örn. İnce işler hakedişi"></label><div class="two"><label for="ya">Tutar (TL)<input id="ya" name="amount" type="number" min="0" inputmode="numeric" required></label><label for="yd">Vade<input id="yd" type="date" name="due" value="${plus(30)}" required></label></div><button class="pri lg">${ic('check')}Kaydet</button></form>`);
  if (k === 'change') return sheet('Ek iş teklifi', `<form class="form" data-f="change"><label for="ct">Ek iş<input id="ct" name="title" required placeholder="Örn. Balkona deck kaplama"></label><label for="cd">Açıklama<textarea id="cd" name="desc"></textarea></label><div class="two"><label for="cc">Ek maliyet (TL)<input id="cc" name="cost" type="number" min="0" inputmode="numeric" required></label><label for="cy">Süreye etkisi (gün)<input id="cy" name="days" type="number" min="0" inputmode="numeric" value="0"></label></div><p class="small mute">Müşteriye bildirim gider. Onaylarsa tutar hesaba eklenir.</p><button class="pri lg">${ic('send')}Müşteriye gönder</button></form>`);
  if (k === 'person' || k === 'pedit') {
    const e = k === 'pedit' ? db.users.find(x => x.id === id) : null, role = e ? e.role : (['client', 'worker', 'admin'].includes(id) ? id : 'worker');
    const v = e || { name: '', phone: '', trade: '' };
    const title = e ? 'Kişiyi düzenle' : role === 'client' ? 'Müşteri ekle' : role === 'worker' ? 'Usta ekle' : 'Mimar ekle';
    return sheet(title, `<form class="form" data-f="person" data-id="${e ? e.id : ''}">
${e ? person(e, roleName(e.role)) : `<div class="rolepick" role="radiogroup" aria-label="Kim">${[['client', 'Müşteri', 'home'], ['worker', 'Usta', 'tool'], ['admin', 'Mimar', 'building']].map(([r, l, i]) => `<label><input type="radio" name="role" value="${r}" ${r === role ? 'checked' : ''}><span>${ic(i)}${l}</span></label>`).join('')}</div>`}
<label for="un">Ad soyad<input id="un" name="name" required maxlength="80" autocomplete="off" value="${esc(v.name)}" placeholder="${role === 'client' ? 'Örn. Ayşe Demir' : 'Örn. Ali Çelik'}"></label>
<label for="up"><span>Cep telefonu <span class="mute" style="font-weight:400">· giriş ve WhatsApp daveti için</span></span><input id="up" name="phone" type="tel" inputmode="tel" autocomplete="off" required maxlength="20" value="${esc(v.phone || '')}" placeholder="05xx xxx xx xx"></label>
<div class="tradebox"${role === 'worker' ? '' : ' hidden'}><span class="lbl">Uzmanlığı</span><div class="pills">${TRADES.map(t => `<label><input type="radio" name="tradeSel" value="${esc(t)}" ${v.trade === t ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div><label for="utr">Listede yoksa yazın<input id="utr" name="trade" maxlength="60" value="${esc(TRADES.includes(v.trade) ? '' : (v.trade || ''))}" placeholder="Örn. Mermer"></label></div>
${e ? `<p class="small mute">Şifre: <b>${esc(e.pin)}</b> · <button type="button" class="linkbtn" data-a="m" data-id="newcode:${e.id}">Şifreyi değiştir</button></p>` : `${pinField(randPin(), true)}<p class="small mute">Telefon numarası ve bu şifreyle giriş yapacak; diğer kişilerin adlarını görmez. Kaydedince WhatsApp ile tek dokunuşla gönderirsiniz.</p>`}
<button class="pri lg">${e ? ic('check') + 'Kaydet' : ic('userplus') + 'Kaydet ve davet et'}</button></form>`);
  }
  if (k === 'invite') {
    const p = db.users.find(x => x.id === id); if (!p) return '';
    const fresh = ui.fresh === id, enc = encodeURIComponent(inviteText(p)), wn = waNum(p.phone), tel = String(p.phone || '').replace(/[^\d+]/g, '');
    const steps = LIVE ? [['send', 'WhatsApp mesajındaki bağlantıya dokunur.'], ['checkc', 'Uygulama açılır ve kendiliğinden giriş yapar.'], ['phone', 'İsterse ana ekrana uygulama olarak kurar.']]
      : inviteLink(p) ? [['send', 'Mesajdaki bağlantıya dokunup uygulamayı açar.'], ['phone', 'Telefonuna uygulama olarak kurar (Ana Ekrana Ekle).'], ['lock', 'Telefon numarasını ve bu şifreyi yazıp girer.']]
      : [['phone', 'Uygulamayı açar.'], ['lock', 'Telefon numarasını ve bu şifreyi yazıp girer.']];
    return sheet(fresh ? 'Kişi eklendi' : 'Davet gönder', `<div class="invite">
${fresh ? `<p class="okline">${ic('checkc')}<span><b>${esc(p.name)}</b> eklendi. Şimdi uygulamayı ve şifresini gönderin.</span></p>` : person(p, roleName(p.role) + (p.phone ? ' · ' + p.phone : ''))}
<div><div class="code" aria-label="Giriş kodu ${esc(p.pin)}">${[...String(p.pin)].map(c => `<b>${esc(c)}</b>`).join('')}</div><p class="small mute center">Giriş şifresi</p></div>
${LIVE ? `<div class="qr" id="qr" data-id="${p.id}"></div><p class="small mute center" style="margin-top:-6px">Yanınızdaysa telefon kamerasıyla okutsun, doğrudan giriş yapar.</p>` : ''}
<ol class="isteps">${steps.map(([i, t]) => `<li><span class="ico">${ic(i)}</span><span>${t}</span></li>`).join('')}</ol>
<a class="btn wa lg" href="https://wa.me/${wn}?text=${enc}" target="_blank" rel="noopener">${ic('wa')}WhatsApp ile gönder</a>
<div class="ibtns">${tel ? `<a class="btn" href="sms:${esc(tel)}?&body=${enc}">${ic('chat')}SMS</a>` : ''}<button data-a="icopy" data-id="${p.id}">${ic('copy')}Kopyala</button>${navigator.share ? `<button data-a="ishare" data-id="${p.id}">${ic('share')}Paylaş</button>` : ''}</div>
${inviteLink(p) ? `<p class="ilink">${ic('phone')}<span><b>Mesajda uygulama bağlantısı ve telefona kurma adımları var.</b><span class="mute">${esc(inviteLink(p))}</span></span></p>` : `<p class="note">${ic('alert')}<span><b>Mesajda uygulama bağlantısı yok.</b> Müşterinin uygulamayı açıp telefonuna kurabilmesi için önce uygulamanın internet adresini girin. <button class="linkbtn" data-a="seturl">Uygulama adresini ekle</button></span></p>`}
${!wn ? `<p class="small mute">Telefon numarası yok: WhatsApp açılınca kişiyi kendiniz seçin. <button class="linkbtn" data-a="m" data-id="pedit:${p.id}">Numara ekle</button></p>` : ''}
${!LIVE ? `<p class="note soft small">${CLOUD ? 'Deneme modu: bu kod şimdilik yalnızca bu sayfayı açtığınız cihazlarda çalışır. Müşteri ve ustaların kendi telefonlarından girmesi için uygulamanın yayında olması gerekir.' : 'Deneme modu: veriler yalnızca bu cihazda. Davet, uygulama yayına alınınca işe yarar.'}</p>` : ''}
${fresh && p.role === 'client' ? `<button class="pri lg" data-a="newproj" data-id="${p.id}">${ic('folder')}Bu müşteri için proje aç</button>` : ''}
<button class="ghost" data-a="close">Kapat</button></div>`);
  }
  if (k === 'pinfo') {
    const p = db.users.find(x => x.id === id); if (!p) return '';
    const ps = p.role === 'client' ? db.projects.filter(x => x.clientId === p.id) : [];
    const ts = p.role === 'worker' ? db.tasks.filter(t => t.workerId === p.id && t.status !== 'done') : [];
    const tel = String(p.phone || '').replace(/[^\d+]/g, '');
    return sheet(p.name, `<div class="pinfo">${av(p, 'l')}<div><b>${esc(p.name)}</b><span class="mute">${esc(roleName(p.role))}${p.trade ? ' · ' + esc(p.trade) : ''}</span>${tel ? `<a href="tel:${esc(tel)}">${ic('phone')}${esc(p.phone)}</a>` : ''}${OWN() ? `<span class="chip">${ic('lock')}Şifre ${esc(p.pin)}</span>` : ''}</div></div>
${ps.length ? `<div><h3 class="small mute">Projeleri</h3><div class="list">${ps.map(x => `<button class="ghost lrow" data-a="open" data-id="${x.id}"><span><b>${esc(x.name)}</b><span class="small mute">%${pct(projProg(x.id))} · teslim ${fds(x.end)}</span></span>${ic('next')}</button>`).join('')}</div></div>` : ''}
${ts.length ? `<div><h3 class="small mute">Açık görevleri</h3><div class="list">${ts.slice(0, 6).map(t => `<div class="row between"><span>${esc(t.title)}<br><span class="small mute">${esc(proj(t.projectId)?.name || '')}</span></span>${chip(t)}</div>`).join('')}</div></div>` : ''}
${OWN() ? `<button class="pri lg" data-a="m" data-id="invite:${p.id}">${ic('send')}Daveti gönder</button>
<div class="ibtns"><button data-a="m" data-id="pedit:${p.id}">${ic('edit')}Düzenle</button><button data-a="m" data-id="newcode:${p.id}">${ic('lock')}Şifreyi değiştir</button>${p.id !== session && !p.owner ? `<button class="danger" data-a="m" data-id="deluser:${p.id}">${ic('trash')}Kişiyi çıkar</button>` : ''}</div>` : ''}`);
  }
  if (k === 'wipe') return sheet('Tüm veriler silinsin mi?', `<p>Projeler, kişiler, görevler, fotoğraf kayıtları ve teklifler bu sayfayı açan bütün cihazlardan silinir. Bu işlem geri alınamaz.</p><div class="row"><button class="pri danger" data-a="wipe">${ic('trash')}Hepsini sil</button><button data-a="close">Vazgeç</button></div>`);
  if (k === 'newcode') { const p = db.users.find(x => x.id === id); if (!p) return ''; return sheet('Şifreyi değiştir', `<form class="form" data-f="code" data-id="${esc(id)}">${person(p, 'Şu anki şifre: ' + p.pin)}${pinField('', false)}<p class="small mute">Eski şifre çalışmaz olur${LIVE ? ' ve eski şifreyle açık olan telefonlardaki oturum kapanır' : ''}. Telefon kaybolduğunda ya da şifre başkasının eline geçtiğinde kullanın.</p><button class="pri lg">${ic('lock')}Şifreyi kaydet</button></form>`); }
  if (k === 'deluser') { const p = db.users.find(x => x.id === id); if (!p) return ''; const open = p.role === 'worker' ? db.tasks.filter(t => t.workerId === id && t.status !== 'done').length : p.role === 'client' ? db.projects.filter(x => x.clientId === id).length : 0; return sheet('Kişiyi çıkar', `${person(p, roleName(p.role))}<p><b>${esc(p.name)}</b> uygulamadan çıkarılsın mı? Şifresi hemen çalışmaz olur${LIVE ? ', açık oturumu kapanır' : ''}. Geçmiş kayıtlar, fotoğraflar ve mesajlar silinmez.</p>${open ? `<p class="note">${ic('alert')}<span>${p.role === 'worker' ? `${open} açık görevi var. Çıkardıktan sonra bu görevleri başka bir ustaya atayın.` : `${open} projesi var. Proje kalır, ama müşteri artık ilerlemeyi göremez.`}</span></p>` : ''}<div class="row"><button class="pri danger" data-a="deluser" data-id="${esc(id)}">${ic('trash')}Evet, çıkar</button><button data-a="close">Vazgeç</button></div>`); }
  if (k === 'reset') return sheet('Örnek verilere dön', `<p>Yaptığınız tüm değişiklikler silinip örnek veriler yüklenecek.</p><div class="row"><button class="pri" data-a="reset">${ic('undo')}Sıfırla</button><button data-a="close">Vazgeç</button></div>`);
  return '';
}
function taskForm(tid, t, workers) {
  const p = proj(ui.pid), fs = phasesOf(ui.pid);
  return sheet(tid ? 'Görevi düzenle' : 'Yeni görev', `<form class="form" data-f="task" data-id="${esc(tid || '')}"><p class="mute small">${esc(p.name)}</p>
<label for="tt">Yapılacak iş<input id="tt" name="title" required value="${esc(t.title)}" placeholder="Örn. Mutfak tezgâh arası seramik"></label>
<div class="two"><label for="tw">Usta<select id="tw" name="workerId">${workers.map(w => opt(w.id, w.name + (w.trade ? ' · ' + w.trade : ''), t.workerId)).join('')}</select></label><label for="td">Termin<input id="td" type="date" name="due" value="${esc(t.due)}" required></label></div>
<div class="two"><label for="tf">Aşama<select id="tf" name="phaseId">${fs.map(f => opt(f.id, f.name, t.phaseId)).join('')}</select></label><label for="tz">İşin büyüklüğü<select id="tz" name="size">${[[1, 'Küçük'], [2, 'Orta'], [3, 'Büyük']].map(([v, l]) => opt(String(v), l, String(t.size))).join('')}</select></label></div>
<label for="tx">Açıklama (isteğe bağlı)<textarea id="tx" name="desc" placeholder="Ustanın bilmesi gerekenler">${esc(t.desc)}</textarea></label>
<label for="tc">Adımlar (her satıra bir adım)<textarea id="tc" name="checklist" placeholder="Temiz su hattı&#10;Atık su hattı&#10;Basınç testi">${esc(t.checklist.map(x => x.t).join('\n'))}</textarea></label>
<button class="pri lg">${ic('check')}${tid ? 'Kaydet' : 'Ustaya gönder'}</button>${tid ? `<button type="button" class="danger ghost" data-a="deltask" data-id="${esc(tid)}">${ic('trash')}Görevi sil</button>` : ''}</form>`);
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
  if (u.role === 'worker') return ui.filter === 'teklif' ? vWorkerTenders(u) : vWorker(u);
  if (!ui.view) ui.view = 'panel';
  return ({ panel: vPanel, projeler: vProjects, proje: vProject, teklifler: vTenders, teklif: vTender, onaylar: vApprovals, kisiler: vPeople, ayarlar: vSettings }[ui.view] || vPanel)(u);
}
function render() {
  const u = me(), app = $('#app');
  if (ui.boot) { app.innerHTML = vBoot(); return; }
  if (CLOUD && !db.users.length) { app.innerHTML = vSetup(); return; }
  if (!u) { app.innerHTML = vLogin() + (ui.modal === 'install' ? vModal({}) : ''); return; }
  app.innerHTML = vTop(u) + `<main>${route(u)}</main>` + vModal(u);
  const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight;
  const q = $('#qr'); if (q) drawQR(q, user(q.dataset.id));
}
const hero = () => `<section class="lhero"><div class="brand">${logo}<span>YLCN <b>Architecture</b></span></div>
${bldg(0.62)}
<div><h1>Projeniz, adım adım gözünüzün önünde.</h1>
<ul class="how"><li><span class="ico">${ic('camera')}</span>Usta işi bitirir, fotoğrafını çeker.</li><li><span class="ico">${ic('checkc')}</span>Mimar kontrol eder ve onaylar.</li><li><span class="ico">${ic('home')}</span>Müşteri ilerlemeyi anında görür.</li></ul></div></section>`;
const vBoot = () => `<div class="login">${hero()}<section class="lform"><div class="bootc"><span class="spin" aria-hidden="true"></span><h2>${ui.boot === 'wait' ? 'Bağlanıyor…' : 'Veriler yükleniyor…'}</h2><p class="mute">Bir kaç saniye sürebilir.</p></div></section></div>`;
function vSetup() {
  return `<div class="login">${hero()}<section class="lform">
<div><h2>Uygulamayı kuralım</h2><p class="mute" style="margin-top:6px">Veriler Claude hesabınızda saklanır. Bu sayfayı açtığınız her cihaz aynı verileri görür: bilgisayarda mimar, telefonda usta olarak girip deneyebilirsiniz.</p></div>
<button class="role" data-a="setup" data-id="sample"><span class="ico">${ic('play')}</span><span><b>Örnek verilerle dene</b><small>Hazır projeler, ustalar, müşteriler ve tekliflerle hemen deneyin</small></span>${ic('next')}</button>
<form class="form card" data-f="setup" style="padding:18px"><h3 style="margin:0">Kendi verilerimle başla</h3>
<label for="sn">Adınız ya da ofisinizin adı<input id="sn" name="name" required maxlength="80" placeholder="Örn. YLCN Mimarlık"></label>
<label for="sph">Cep telefonunuz (girişte kullanılır)<input id="sph" name="phone" type="tel" inputmode="tel" required maxlength="20" placeholder="05xx xxx xx xx"></label>
<label for="sp">Kendinize 4 haneli şifre belirleyin<input id="sp" name="pin" required inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" placeholder="Örn. 1907"></label>
<button class="pri lg">${ic('check')}Başla</button></form>
${ui.slow ? `<p class="note soft small">Bulut yavaş yanıt veriyor. Daha önce veri girdiyseniz sayfayı birazdan yeniden açın.</p>` : ''}
<p class="sync">${ic('cloud')}Claude bulutu</p></section></div>`;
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
  async login(code, phone, role) {
    const n = normPhone(phone); if (n.length < 10) return null;
    let u = db.users.find(x => String(x.pin) === code && normPhone(x.phone) === n);
    if (!u) { u = db.users.find(x => String(x.pin) === code && x.role === 'admin' && !normPhone(x.phone) && (!role || role === 'admin')); if (u) u.phone = String(phone).trim(); }
    return u && (!role || u.role === role) ? u.id : null;
  },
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
  async delProject(id) { for (const k of ['phases', 'tasks', 'payments', 'changes', 'messages', 'issues', 'logs']) db[k] = db[k].filter(x => x.projectId !== id); db.projects = db.projects.filter(p => p.id !== id); db.tenders.forEach(t => { if (t.projectId === id) t.projectId = null; }); },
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
  async person(v) { const pin = v.pin || randPin(); const e = pinErr(pin); if (e) throw new Error(e); db.users.push({ id: uid(), ...v, pin }); return pin; },
  async editPerson(id, v) { Object.assign(db.users.find(x => x.id === id), v); },
  async newCode(id, pin) { const u = db.users.find(x => x.id === id); pin = pin || randPin(); const e = pinErr(pin, id); if (e) throw new Error(e); u.pin = pin; return pin; },
  async saveTender(id, v) {
    let t = tender(id); const was = t ? t.invited.slice() : [];
    if (t) Object.assign(t, v); else { t = { id: uid(), status: 'open', awardedBid: null, at: Date.now(), ...v }; db.tenders.push(t); }
    notify(v.invited.filter(w => !was.includes(w)), `Yeni teklif talebi: ${t.title}.${t.deadline ? ' Son gün ' + fds(t.deadline) + '.' : ''}`);
    return t.id;
  },
  async tenderStatus(id, st) {
    const t = tender(id); t.status = st; t.awardedBid = null;
    bidsOf(id).forEach(b => { if (b.status === 'won' || b.status === 'lost') b.status = 'submitted'; });
  },
  async award(bidId) {
    const b = db.bids.find(x => x.id === bidId), t = tender(b.tenderId); t.status = 'awarded'; t.awardedBid = bidId;
    bidsOf(t.id).filter(x => x.status !== 'declined').forEach(x => { x.status = x.id === bidId ? 'won' : 'lost'; notify(x.workerId, x.id === bidId ? `Teklifin kabul edildi: ${t.title}. Eline sağlık!` : `${t.title} için başka bir teklif seçildi. Teklifin için teşekkürler.`); });
  },
  async delTender(id) { db.tenders = db.tenders.filter(t => t.id !== id); db.bids = db.bids.filter(b => b.tenderId !== id); },
  async bid(tid, v) {
    const t = tender(tid); if (!tenderOpen(t)) throw new Error('Bu iş için teklif alımı kapandı.');
    let b = myBid(tid);
    if (!b) { b = { id: uid(), tenderId: tid, workerId: session, prices: {}, days: 0, note: '', status: 'submitted', at: Date.now() }; db.bids.push(b); }
    if (v.decline) b.status = 'declined'; else Object.assign(b, { prices: v.prices, days: v.days, note: v.note, status: 'submitted', at: Date.now() });
    notify(admins(), v.decline ? `${me().name} "${t.title}" için teklif vermeyeceğini bildirdi.` : `${me().name} "${t.title}" için teklif verdi: ${tl(bidTotal(t, b))}.`);
  },
  async reset() { db = seed(); }
};

/* ---------- veri işlemleri: sunucu modu (Supabase) ---------- */
const ok = r => { if (r.error) throw new Error(r.error.message || 'Sunucu hatası'); return r.data; };
const ms = s => s ? Date.parse(s) : null;
const upd = (t, id, v) => sb.from(t).update(v).eq('id', id);
async function loadAll() {
  const q = t => sb.from(t).select('*');
  const r = await Promise.all([sb.rpc('people'), q('projects').order('created_at'), q('phases').order('position').order('start_date'), q('tasks').order('created_at'), q('payments').order('due'), q('changes'), q('messages').order('created_at'), q('logs').order('created_at', { ascending: false }).limit(200), q('issues'), q('notes').order('created_at', { ascending: false }).limit(60), q('settings'), q('tenders').order('created_at', { ascending: false }), q('tender_invites'), q('bids')]);
  const [pe, pr, ph, ta, pa, ch, me_, lo, is, no, se, te, iv, bi] = r.map(ok);
  db = {
    v: 1, settings: { approval: se[0]?.approval ?? true },
    users: pe.map(u => ({ id: u.id, name: u.name, role: u.role, owner: !!u.owner, trade: u.trade || '', phone: u.phone || '', pin: u.code || '' })),
    projects: pr.map(p => ({ id: p.id, name: p.name, clientId: p.client_id, address: p.address, start: p.start_date, end: p.end_date, budget: +p.budget, note: p.note })),
    phases: ph.map(f => ({ id: f.id, projectId: f.project_id, name: f.name, weight: f.weight, start: f.start_date, end: f.end_date, position: f.position })),
    tasks: ta.map(t => ({ id: t.id, projectId: t.project_id, phaseId: t.phase_id, title: t.title, workerId: t.worker_id, due: t.due, status: t.status, size: t.size, desc: t.descr, checklist: Array.isArray(t.checklist) ? t.checklist : [], photos: t.photos || [], note: t.note, reject: t.reject, doneAt: ms(t.done_at), approvedAt: ms(t.approved_at) })),
    payments: pa.map(x => ({ id: x.id, projectId: x.project_id, title: x.title, amount: +x.amount, due: x.due, paid: x.paid })),
    changes: ch.map(x => ({ id: x.id, projectId: x.project_id, title: x.title, desc: x.descr, cost: +x.cost, days: x.days, status: x.status, at: ms(x.created_at) })),
    messages: me_.map(m => ({ id: m.id, projectId: m.project_id, userId: m.user_id, text: m.text, at: ms(m.created_at) })),
    logs: lo.map(l => ({ id: l.id, projectId: l.project_id, text: l.text, at: ms(l.created_at) })),
    issues: is.map(i => ({ id: i.id, projectId: i.project_id, userId: i.user_id, kind: i.kind, text: i.text, done: i.done, at: ms(i.created_at) })),
    notes: no.map(n => ({ id: n.id, userId: n.user_id, text: n.text, read: n.read, at: ms(n.created_at) })),
    tenders: te.map(t => ({ id: t.id, title: t.title, projectId: t.project_id, site: t.site, trade: t.trade, desc: t.descr, items: Array.isArray(t.items) ? t.items : [], deadline: t.deadline, status: t.status, awardedBid: t.awarded_bid, at: ms(t.created_at), invited: iv.filter(x => x.tender_id === t.id).map(x => x.worker_id) })),
    bids: bi.map(b => ({ id: b.id, tenderId: b.tender_id, workerId: b.worker_id, prices: b.prices || {}, days: b.days, note: b.note, status: b.status, at: ms(b.updated_at || b.created_at) }))
  };
}
async function uploadPhoto(taskId, dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${taskId}/${(crypto.randomUUID && crypto.randomUUID()) || uid() + uid()}.jpg`;
  ok(await sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
  return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
}
const liveApi = {
  async login(code, phone, role) {
    const s = (await sb.auth.getSession()).data.session;
    if (!s) ok(await sb.auth.signInAnonymously());
    return ok(await sb.rpc('claim_phone', { p_phone: String(phone || ''), p_code: code, p_role: role || null }));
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
  async editPerson(id, v) { ok(await upd('profiles', id, { name: v.name, phone: v.phone || '', trade: v.trade || '' })); },
  async person(v) { return ok(await sb.rpc('add_person', v.pin ? { p_name: v.name, p_role: v.role, p_trade: v.trade || '', p_phone: v.phone || '', p_code: v.pin } : { p_name: v.name, p_role: v.role, p_trade: v.trade || '', p_phone: v.phone || '' })); },
  async newCode(id, pin) { return pin ? ok(await sb.rpc('set_login_code', { p_id: id, p_code: pin })) : ok(await sb.rpc('new_login_code', { p_id: id })); },
  async saveTender(id, v) {
    const row = { title: v.title, project_id: v.projectId, site: v.site, trade: v.trade, descr: v.desc, deadline: v.deadline, items: v.items };
    const was = id ? tender(id).invited : [];
    const tid = id ? (ok(await upd('tenders', id, row)), id) : ok(await sb.from('tenders').insert(row).select('id').single()).id;
    const add = v.invited.filter(w => !was.includes(w)), rem = was.filter(w => !v.invited.includes(w));
    if (rem.length) ok(await sb.from('tender_invites').delete().eq('tender_id', tid).in('worker_id', rem));
    if (add.length) ok(await sb.from('tender_invites').insert(add.map(w => ({ tender_id: tid, worker_id: w }))));
    return tid;
  },
  async tenderStatus(id, st) { ok(await upd('tenders', id, { status: st, awarded_bid: null })); },
  async award(bidId) { const b = db.bids.find(x => x.id === bidId); ok(await upd('tenders', b.tenderId, { status: 'awarded', awarded_bid: bidId })); },
  async delTender(id) { ok(await sb.from('tenders').delete().eq('id', id)); },
  async bid(tid, v) {
    const row = v.decline ? { tender_id: tid, worker_id: session, status: 'declined' } : { tender_id: tid, worker_id: session, prices: v.prices, days: v.days, note: v.note, status: 'submitted' };
    ok(await sb.from('bids').upsert(row, { onConflict: 'tender_id,worker_id' }));
  },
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
    const pid = await api.login(ui.pin, ui.lphone, ui.lr || null);
    if (pid) {
      session = pid; if (!LIVE) { save(); try { localStorage.setItem(skey(), pid); } catch (e) { } }
      try { localStorage.setItem(PKEY, ui.lphone); } catch (e) { }
      if (LIVE) { await api.load(); live(); }
      ui.view = ''; ui.pid = null; ui.tab = 'genel'; ui.filter = 'aktif'; ui.pin = ''; busy = false; go();
      if (ui.afterLogin) { ui.modal = ui.afterLogin; ui.afterLogin = null; render(); }
      return;
    }
    ui.pin = ''; render(); const f = $('#lp'); if (f) f.value = ui.lphone || ''; $('#lc')?.focus(); toast('Telefon numarası ya da şifre hatalı.', 1);
  } catch (e) { ui.pin = ''; render(); const f = $('#lp'); if (f) f.value = ui.lphone || ''; toast(errText(e), 1); }
  busy = false;
}
const A = {
  install: async () => { if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { } installEvt = null; } else { ui.modal = 'install'; render(); } },
  lrole: id => { ui.lr = id; ui.pick = null; render(); const ph = $('#lp'); (ph && !ph.value ? ph : $('#lc'))?.focus(); },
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
  logout: async () => { try { await api.logout(); } catch (e) { } session = null; ui.view = ''; ui.pick = null; ui.lr = null; ui.pin = ''; ui.modal = null; if (LIVE) db = blank(); else try { localStorage.removeItem(skey()); } catch (e) { } render(); scrollTo(0, 0); },
  notes: async () => { ui.modal = 'notes'; render(); if (db.notes.some(n => n.userId === session && !n.read)) { db.notes.forEach(n => { if (n.userId === session) n.read = true; }); try { await api.readNotes(); save(); } catch (e) { } } },
  m: id => { if (/^invite:/.test(id)) ui.fresh = null; ui.modal = id; ui.draft = []; render(); },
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
  deluser: id => { if (!OWN() || user(id)?.owner) return toast('Bu kişi çıkarılamaz.', 1); ui.modal = null; const n = user(id).name; run(() => api.delUser(id), `${n} çıkarıldı. Şifresi artık çalışmaz.`); },
  newcode: id => { ui.modal = null; const n = user(id).name; run(() => api.newCode(id), c => `${n} için yeni kod: ${c}`).then(() => { if (db.users.some(x => x.id === id) && !ui.modal) { ui.fresh = null; ui.modal = 'invite:' + id; render(); } }); },
  ptab: id => { ui.ptab = id; render(); },
  seturl: () => { ui.modal = null; ui.view = 'ayarlar'; render(); const el = $('#au'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } },
  rndpin: (id, el) => { const i = el.closest('form')?.querySelector('#upin'); if (i) { i.value = randPin(); i.focus(); } },
  icopy: async id => { try { await navigator.clipboard.writeText(inviteText(user(id))); toast('Davet mesajı kopyalandı.'); } catch (e) { toast('Kopyalama bu ortamda izinli değil.', 1); } },
  ishare: async id => { try { await navigator.share({ title: 'YLCN Architecture', text: inviteText(user(id)) }); } catch (e) { } },
  newproj: id => { ui.preClient = id; ui.view = 'projeler'; ui.modal = 'project'; render(); },
  setup: () => run(async () => { const s0 = seed(); s0.settings.sample = true; Object.keys(s0).forEach(k => { db[k] = s0[k]; }); ui.lr = null; ui.pick = null; }, 'Örnek veriler yüklendi. Deneme hesapları giriş ekranının altında.'),
  wipe: () => { ui.modal = null; session = null; try { localStorage.removeItem(skey()); } catch (e) { } run(async () => { const b0 = blank(); Object.keys(b0).forEach(k => { db[k] = b0[k]; }); ui.view = ''; ui.lr = null; ui.pick = null; }, 'Tüm veriler silindi.'); },
  deltask: id => { ui.modal = null; run(() => api.delTask(id), 'Görev silindi.'); },
  delphase: id => { ui.modal = null; run(() => api.delPhase(id), 'Aşama silindi.'); },
  delproj: id => { ui.modal = null; ui.view = 'projeler'; run(() => api.delProject(id), 'Proje silindi.'); },
  tender: id => { ui.view = 'teklif'; ui.tid = id; go(); },
  addrow: () => { const box = $('#items'); if (!box) return; box.insertAdjacentHTML('beforeend', itemRow(newItem())); box.lastElementChild.querySelector('input[name=it_name]').focus(); },
  rmrow: (id, el) => { const box = $('#items'); if (box.children.length < 2) return toast('En az bir kalem olmalı.', 1); el.closest('.itrow').remove(); },
  tstatus: id => { const [tid, st] = id.split(':'); run(() => api.tenderStatus(tid, st), st === 'closed' ? 'Teklif alımı kapatıldı.' : 'Talep yeniden açıldı.'); },
  award: id => { ui.modal = null; run(() => api.award(id), 'Teklif kabul edildi. Ustalara bildirildi.'); },
  deltender: id => { ui.modal = null; ui.view = 'teklifler'; run(() => api.delTender(id), 'Talep silindi.'); },
  declinebid: id => { ui.modal = null; run(() => api.bid(id, { decline: true }), 'Mimara bildirildi.'); }
};
const F = {
  msg: d => {
    const text = d.text.trim(); if (!text) return;
    run(() => api.message(ui.pid, text)).then(() => $('#msgtext')?.focus());
  },
  project: (d, f) => {
    const id = f.dataset.id;
    const v = { name: d.name.trim(), clientId: d.clientId, address: d.address, start: d.start, end: d.end, budget: +d.budget || 0 };
    const nc = !id && d.clientId === '__new' ? { name: (d.ncName || '').trim(), phone: (d.ncPhone || '').trim(), trade: '', role: 'client' } : null;
    if (nc && !nc.name) return toast('Yeni müşterinin adını yazın.', 1);
    if (nc && phoneErr(nc.phone)) return toast(phoneErr(nc.phone), 1);
    ui.modal = null; ui.preClient = null; let newc = null;
    run(async () => {
      if (nc) { const code = String(await api.person(nc)); if (LIVE) await api.load(); newc = db.users.find(x => String(x.pin) === code); if (!newc) throw new Error('Müşteri eklenemedi.'); v.clientId = newc.id; }
      const pid = await api.saveProject(id, v, !!d.tpl); if (!id) { ui.view = 'proje'; ui.pid = pid; ui.tab = 'gorevler'; }
    }, nc ? 'Proje ve müşteri kaydedildi.' : 'Proje kaydedildi.').then(() => { if (newc && db.users.some(x => x.id === newc.id)) { ui.fresh = newc.id; ui.modal = 'invite:' + newc.id; render(); } });
  },
  code: (d, f) => { if (!OWN()) return toast('Şifre belirleme yalnızca yönetici hesabıyla yapılır.', 1);
    const id = f.dataset.id, pin = String(d.pin || '').replace(/\D/g, ''), pe = pinErr(pin, id);
    if (pe) { toast(pe, 1); return $('#upin')?.focus(); }
    const n = user(id).name; ui.modal = null;
    run(() => api.newCode(id, pin), `${n} için yeni şifre kaydedildi.`).then(() => { if (db.users.some(x => x.id === id && String(x.pin) === pin) && !ui.modal) { ui.fresh = null; ui.modal = 'invite:' + id; render(); } });
  },
  appurl: d => {
    const raw = String(d.url || '').trim(), u = cleanUrl(raw);
    if (raw && !u) return toast('Adres https:// ile başlamalı. Örn. https://ylcn.netlify.app', 1);
    if (isClaudeUrl(u)) return toast('Claude bağlantısı yalnızca sizin hesabınızla açılır, müşteriler açamaz. Netlify adresini yazın (…netlify.app).', 1);
    run(async () => { db.settings.appUrl = u; await api.setApproval(db.settings.approval); }, u ? 'Uygulama adresi kaydedildi. Davetlerde bu bağlantı gidecek.' : 'Uygulama adresi kaldırıldı.');
  },
  login: d => {
    const ph = String(d.phone || '').trim(), code = String(d.code || '').replace(/\D/g, '');
    if (phoneErr(ph)) { toast(phoneErr(ph), 1); return $('#lp')?.focus(); }
    if (code.length !== CODE_LEN) { toast(`Şifre ${CODE_LEN} rakam olmalı.`, 1); return $('#lc')?.focus(); }
    ui.lphone = ph; ui.pin = code; tryLogin();
  },
  setup: d => {
    const name = d.name.trim(), pin = String(d.pin || '').trim();
    if (!name) return toast('Adınızı yazın.', 1);
    if (phoneErr(d.phone)) return toast(phoneErr(d.phone), 1);
    if (!/^\d{4}$/.test(pin)) return toast('Şifre 4 rakam olmalı.', 1);
    const id = uid();
    run(async () => { db.users.push({ id, name, role: 'admin', owner: true, pin, phone: String(d.phone).trim() }); db.settings.sample = false; session = id; try { localStorage.setItem(skey(), id); } catch (e) { } ui.view = 'panel'; }, 'Hoş geldiniz. Şimdi müşteri ve usta ekleyebilirsiniz.');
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
  tender: (d, f) => {
    const x = new FormData(f), g = n => x.getAll(n), nm = g('it_name'), mt = g('it_mat'), q = g('it_qty'), un = g('it_unit'), sp = g('it_sup');
    const items = g('it_id').map((id, i) => ({ id, name: nm[i].trim(), material: mt[i].trim(), qty: +String(q[i]).replace(',', '.') || 0, unit: un[i], supply: sp[i] === 'usta' ? 'usta' : 'ylcn' })).filter(it => it.name);
    if (!items.length) return toast('En az bir iş kalemi yazın.', 1);
    const invited = g('inv'); if (!invited.length) return toast('Teklif istenecek en az bir usta seçin.', 1);
    const id = f.dataset.id, v = { title: d.title.trim(), projectId: d.projectId || null, site: d.site.trim(), trade: d.trade.trim(), desc: d.desc.trim(), deadline: d.deadline || null, items, invited };
    ui.modal = null; run(async () => { const tid = await api.saveTender(id, v); ui.view = 'teklif'; ui.tid = tid; }, id ? 'Talep güncellendi.' : 'Talep ustalara gönderildi.');
  },
  bid: (d, f) => {
    const t = tender(f.dataset.id), prices = {};
    t.items.forEach(it => { const v = parseFloat(String(d['p_' + it.id] ?? '').replace(',', '.')); if (v > 0) prices[it.id] = Math.round(v * 100) / 100; });
    if (!Object.keys(prices).length) return toast('En az bir kaleme birim fiyat yazın.', 1);
    ui.modal = null; run(() => api.bid(t.id, { prices, days: Math.max(0, Math.min(3650, parseInt(d.days, 10) || 0)), note: (d.note || '').trim() }), 'Teklifin mimara gönderildi.');
  },
  person: (d, f) => {
    if (!OWN()) return toast('Kişi ekleme yalnızca yönetici hesabıyla yapılır.', 1);
    const id = f.dataset.id, role = id ? user(id).role : (['client', 'admin'].includes(d.role) ? d.role : 'worker');
    const name = (d.name || '').trim(); if (!name) return toast('Ad soyad yazın.', 1);
    if (phoneErr(d.phone)) { toast(phoneErr(d.phone), 1); return $('#up')?.focus(); }
    const v = { name, phone: (d.phone || '').trim(), trade: role === 'worker' ? ((d.trade || '').trim() || d.tradeSel || '') : '' };
    if (id) { ui.modal = 'pinfo:' + id; return run(() => api.editPerson(id, v), 'Kaydedildi.'); }
    const pin = String(d.pin || '').replace(/\D/g, ''), pe = pinErr(pin); if (pe) { toast(pe, 1); return $('#upin')?.focus(); }
    ui.modal = null; let code = '';
    run(async () => { code = String(await api.person({ ...v, role, pin })); }, `${name} eklendi.`).then(() => {
      const u = db.users.find(x => String(x.pin) === code && x.name === name); if (!u) return;
      if (me()?.role === 'admin' && (ui.view === 'kisiler' || ui.view === 'panel' || !ui.view)) { ui.view = 'kisiler'; ui.ptab = role; }
      ui.fresh = u.id; ui.modal = 'invite:' + u.id; render();
    });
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
  if (e.target.name === 'role' && e.target.form?.dataset.f === 'person') { const box = e.target.form.querySelector('.tradebox'); if (box) box.hidden = e.target.value !== 'worker'; const n = e.target.form.querySelector('#un'); if (n) n.placeholder = e.target.value === 'client' ? 'Örn. Ayşe Demir' : 'Örn. Ali Çelik'; const h = e.target.closest('.sheet')?.querySelector('header h2'); if (h) h.textContent = e.target.value === 'client' ? 'Müşteri ekle' : e.target.value === 'worker' ? 'Usta ekle' : 'Ofis çalışanı ekle'; return; }
  if (e.target.name === 'tradeSel') { const t = e.target.form.querySelector('#utr'); if (t) t.value = ''; return; }
  if (e.target.matches('select[data-newc]')) { const box = e.target.form.querySelector('.newc'); if (box) { box.hidden = e.target.value !== '__new'; box.querySelector('#ncn').required = !box.hidden; box.querySelector('#ncp').required = !box.hidden; if (!box.hidden) box.querySelector('#ncn').focus(); } return; }
  if (a === 'psel') { ui.pid = e.target.value; ui.tab = 'genel'; return go(); }
  if (a !== 'files') return;
  for (const f of e.target.files) { try { ui.draft.push(await shrink(f)); } catch (err) { toast('Bu fotoğraf okunamadı.', 1); } }
  const d = $('#draft'); if (d) d.innerHTML = draftHtml();
  e.target.value = '';
});
document.addEventListener('input', e => {
  if (e.target.dataset?.bp === undefined) return;
  const f = e.target.form; let sum = 0;
  f.querySelectorAll('[data-bp]').forEach(i => { const v = (+i.dataset.bp || 0) * (parseFloat(String(i.value).replace(',', '.')) || 0); sum += v; const lt = i.closest('.bitem')?.querySelector('[data-lt]'); if (lt) lt.textContent = tl(v); });
  const tot = $('#bidtotal'); if (tot) tot.textContent = tl(sum);
});
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (busy) return; const d = Object.fromEntries(new FormData(f)); F[f.dataset.f]?.(d, f); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.modal) return A.close();
});

/* ---------- Claude bulutu: aynı Claude hesabıyla açılan cihazlar aynı veriyi görür ---------- */
const COLS = ['users', 'projects', 'phases', 'tasks', 'payments', 'changes', 'messages', 'issues', 'logs', 'notes', 'tenders', 'bids'];
let cloud = null, cloudAssets = null, oseq = 0, ctimer = 0;
const sent = {}, wq = {};
const stable = v => Array.isArray(v) ? '[' + v.map(x => x === undefined ? 'null' : stable(x)).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter(k => v[k] !== undefined && typeof v[k] !== 'function').map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v ?? null);
const ordNo = () => Date.now() * 1000 + (oseq++ % 1000);
const plain = o => JSON.parse(JSON.stringify(o));
function cloudErr(e) {
  console.error(e); const c = e && e.code;
  const m = c === 'quota_exceeded' ? 'Bulut kayıt alanı doldu. Eski projeleri ya da fotoğrafları silin.' : c === 'invalid_argument' ? 'Bu kayıt buluta sığmadı (fotoğraf çok büyük olabilir).' : c === 'revoked' || c === 'not_granted' ? 'Bulut bağlantısı kesildi. Sayfayı yeniden açın.' : 'Kaydedilemedi. İnternet bağlantınızı kontrol edin.';
  setTimeout(() => toast(m, 1), 30);
}
function cw(path, body) {
  const once = () => body ? cloud.doc(path).set(body) : cloud.doc(path).delete();
  const go1 = () => once().catch(e => { if (e && e.code === 'unavailable') return new Promise(r => setTimeout(r, 400 + Math.random() * 800)).then(once); throw e; }).catch(cloudErr);
  const p = wq[path] = wq[path] ? wq[path].then(go1) : go1();
  p.then(() => { if (wq[path] === p) delete wq[path]; });
}
function cloudPush() {
  if (!cloud) return;
  COLS.forEach(col => {
    const seen = new Set();
    (db[col] || []).forEach(x => {
      if (!x.id) x.id = uid(); if (!x._o) x._o = ordNo(); seen.add(x.id);
      const j = stable(x); if (sent[col].get(x.id) !== j) { sent[col].set(x.id, j); cw(col + '/' + x.id, JSON.parse(j)); }
    });
    [...sent[col].keys()].forEach(id => { if (!seen.has(id)) { sent[col].delete(id); cw(col + '/' + id, null); } });
  });
  const js = stable(db.settings); if (sent.settings !== js) { sent.settings = js; cw('meta/settings', JSON.parse(js)); }
}
function cloudSchedule() { clearTimeout(ctimer); ctimer = setTimeout(cloudRender, 150); }
function cloudRender() {
  if (ui.boot) return;
  if (busy) return cloudSchedule();
  if (session && !db.users.some(u => u.id === session) && db.users.length) { session = null; try { localStorage.removeItem(skey()); } catch (e) { } ui.modal = null; }
  if (ui.modal && !/^(notes|photo|invite|pinfo)/.test(ui.modal)) { dirty = true; return; }
  const a = document.activeElement, keep = a && a.id === 'msgtext' ? a.value : null;
  if (a && a.closest && a.closest('form[data-f=setup],form[data-f=login]')) { clearTimeout(ctimer); ctimer = setTimeout(cloudRender, 1500); return; }
  render();
  if (keep !== null) { const m = $('#msgtext'); if (m) { m.value = keep; m.focus(); } }
}
function b64Blob(d) { const [h, b] = d.split(','), bin = atob(b), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Blob([u8], { type: (h.match(/data:([^;]+)/) || [])[1] || 'image/jpeg' }); }
async function cloudPhotos(list) {
  const out = [];
  for (const p of list) {
    if (cloudAssets && /^data:image\//.test(p)) { try { const r = await cloudAssets.upload(b64Blob(p)); out.push(r.url || '/_blob/' + r.id); continue; } catch (e) { console.error(e); } }
    out.push(p);
  }
  return out;
}
async function cloudInit() {
  let c = null;
  try { c = await Promise.race([window.claude.use('db'), new Promise(r => setTimeout(() => r(null), 15000))]); } catch (e) { c = null; }
  if (!c) return false;
  cloud = c; CLOUD = true; ui.boot = 'load'; render();
  const b0 = blank(); Object.keys(b0).forEach(k => { db[k] = b0[k]; });
  try { session = localStorage.getItem(skey()); } catch (e) { session = null; }
  const got = new Set(), need = COLS.length + 1;
  const ready = () => { if (ui.boot && got.size >= need) { clearTimeout(lt); ui.boot = ''; ui.view = ''; render(); } else if (!ui.boot) cloudSchedule(); };
  const lt = setTimeout(() => { if (ui.boot) { ui.boot = ''; ui.slow = true; render(); } }, 10000);
  COLS.forEach(col => {
    sent[col] = new Map();
    cloud.collection(col).onSnapshot(snap => {
      const arr = snap.docs.map(d => ({ ...plain(d.data()), id: d.id })).sort((x, y) => (x._o || 0) - (y._o || 0));
      db[col] = arr; sent[col] = new Map(arr.map(x => [x.id, stable(x)]));
      if (!snap.metadata.fromCache) got.add(col);
      ready();
    }, e => { cloudErr(e); got.add(col); ready(); });
  });
  sent.settings = stable(db.settings);
  cloud.doc('meta/settings').onSnapshot(sn => {
    if (sn.exists) db.settings = plain(sn.data()); sent.settings = stable(db.settings);
    if (!sn.metadata.fromCache) got.add('settings');
    ready();
  }, e => { cloudErr(e); got.add('settings'); ready(); });
  const fin = demoApi.finish; demoApi.finish = async (id, photos, note) => fin(id, await cloudPhotos(photos), note);
  demoApi.reset = async () => { };
  try { cloudAssets = await Promise.race([window.claude.use('assets'), new Promise(r => setTimeout(() => r(null), 8000))]); } catch (e) { cloudAssets = null; }
  return true;
}

/* ---------- açılış ---------- */
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Kütüphane yüklenemedi: ' + src)); document.head.appendChild(s); }); }
async function boot() {
  if (!LIVE) {
    const hasClaude = () => window.claude && typeof window.claude.use === 'function';
    if (!hasClaude()) { render(); for (let i = 0; i < 15 && !hasClaude(); i++) await new Promise(r => setTimeout(r, 100)); if (!hasClaude()) return; }
    ui.boot = 'wait'; render(); if (await cloudInit()) return; ui.boot = '';
    return render();
  }
  try {
    if (!window.supabase) await loadScript('vendor/supabase.js');
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
    const s = (await sb.auth.getSession()).data.session;
    if (s) { const pid = ok(await sb.rpc('whoami')); if (pid) { session = pid; await api.load(); live(); } }
  } catch (e) { console.error(e); session = null; setTimeout(() => toast(errText(e), 1), 50); }
  const hk = (location.hash.match(/k=(\d{8})/) || [])[1], ht = (location.hash.match(/t=(\d{10})/) || [])[1];
  if (hk) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { } if (!session && sb && ht) { ui.pin = hk; ui.lphone = '0' + ht; if (!standalone()) { ui.afterLogin = 'install'; ui.justLinked = hk; } render(); return tryLogin(); } }
  render();
}
boot();
try { if ('serviceWorker' in navigator && window.top === window.self && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
}
