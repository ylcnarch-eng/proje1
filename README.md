# YLCN Architecture

YLCN Architecture'ın kendi müşterileri ve ustaları için hazırlanan proje takip uygulaması.

- **Müşteri** projesinin ilerleyişini, fotoğraflarını, ödeme planını ve ek iş tekliflerini görür.
- **Usta** kendisine atanan görevleri görür. İşi bitirince fotoğraf ve notla bildirir.
- **Mimar (yönetici)** usta bildirimini kontrol eder. Onaylarsa ilerleme müşteriye yansır, onaylamazsa düzeltme ister.

> **Bu sürüm bir prototiptir.** Veriler yalnızca kullanılan tarayıcıda (localStorage) saklanır. Örneğin müşterinin telefonu ile ustanın telefonu veriyi paylaşmaz. Gerçek kullanım için aşağıdaki "Canlıya geçiş" bölümüne bakın.

## Nasıl açılır

Kurulum gerekmez. Herhangi bir statik sunucuyla açılır:

```bash
python3 -m http.server 8000
# tarayıcıda http://localhost:8000
```

Örnek hesaplar (PIN kodları giriş ekranında da yazar):

| Rol | Kişi | PIN |
|---|---|---|
| Mimar / Yönetici | YLCN Mimarlık | 1234 |
| Müşteri | Ayşe Demir (Yalıkavak Villa) | 2468 |
| Müşteri | Mehmet Kaya (Moda Daire) | 1357 |
| Usta | Hasan Yıldız (Elektrik) | 1111 |
| Usta | Ali Çelik (Seramik) | 2222 |
| Usta | Murat Şahin (Boya ve alçı) | 3333 |
| Usta | Kemal Aydın (Sıhhi tesisat) | 4444 |

## Temel iş akışı

```
Mimar görev atar ──► Usta "İşe başladım" ──► Usta "Bitirdim" (fotoğraf + not + kontrol listesi)
                                                     │
                                       Mimar kontrol eder (Onay kuyruğu)
                                         │                       │
                                     Onayla                Düzeltme iste
                                         │                       │
                     İlerleme güncellenir, müşteriye     Görev gerekçesiyle
                     ve ustaya bildirim gider           ustaya geri döner
```

Ayarlar'dan mimar onayı kapatılabilir. Kapalıyken ustanın "Bitirdim" demesi işi doğrudan tamamlanmış sayar.

### İlerleme nasıl hesaplanır

- Her **aşamanın** projede bir ağırlığı vardır. Örneğin seramik ve zemin %20.
- Her **görevin** bir büyüklüğü vardır: küçük 1, orta 2, büyük 3.
- Aşama ilerlemesi = onaylanan görevlerin büyüklüğü / aşamadaki toplam büyüklük.
- Proje ilerlemesi = aşama ilerlemelerinin ağırlıklı ortalaması.

Böylece "moloz tahliyesi" ile "komple kablo yenileme" ilerlemeye aynı oranda etki etmez.

## Özellikler

### Müşteri
- Büyük yüzde göstergesi ve ilerledikçe dolan bina çizimi
- Şu anki aşama, planlanan teslim tarihi, teslime kalan gün
- Aşama aşama ilerleme çubukları ve tarihler
- **Şantiye günlüğü:** yalnızca mimarın onayladığı işlerin fotoğrafları
- **Ödeme planı:** ödenen, kalan, sıradaki ödeme, vadesi geçen
- **Ek iş / değişiklik onayı:** fiyat ve süreye etkisini görüp onaylar ya da reddeder
- Mimarlık ofisiyle **mesajlaşma**. Kararlar kayıt altında kalır.
- Bildirimler: iş tamamlandı, yeni teklif, ödeme alındı

### Usta
- Görevlerin gecikenler, bugün-yarın, bu hafta ve daha sonra olarak gruplanması
- Termin hatırlatması ve gecikme uyarısı
- Kontrol listesi (adım adım işaretleme)
- "İşe başladım" ve "Bitirdim" düğmeleri; bitirirken telefon kamerasından **fotoğraf** ve not
- Mimar düzeltme isterse gerekçesi görev kartında görünür
- **Sorun / malzeme bildirimi** doğrudan mimara gider

### Mimar / Yönetici
- Panel: aktif proje, onay bekleyen iş, geciken görev, 14 gün içindeki tahsilat
- **Onay kuyruğu:** fotoğraf ve notla birlikte onayla ya da düzeltme iste
- Proje oluşturma; standart aşama şablonu tarihlere otomatik bölünür
- Aşama, görev, usta ataması, termin, kontrol listesi yönetimi
- Ödeme planı ve tahsilat işaretleme
- Ek iş teklifi gönderme
- Kişi ekleme: 4 haneli giriş kodu otomatik verilir, **WhatsApp ile davet** gönderilir
- Sorun ve malzeme taleplerini takip etme

### Genel
- Türkçe arayüz, telefon öncelikli tasarım, açık ve koyu tema
- Telefonda alt menü, her yerde simgeler, büyük dokunma alanları
- Rol seçerek giriş (Müşteriyim / Ustayım / Mimarım) ve telefon tuş takımı gibi PIN girişi
- Her görevde durum çizgisi: Başlanmadı → Yapılıyor → Onayda → Onaylandı
- Aşamalar dikey çizelge olarak gösterilir: bitenler yeşil tikli, şu anki aşama vurgulu
- Renkler her yerde aynı anlamı taşır: gri bekliyor, mavi yapılıyor, turuncu onayda, yeşil tamam, kırmızı gecikti
- Telefona uygulama gibi kurulabilir (PWA): ana ekrana ekle, internet yokken de açılır

## Araştırmadan çıkan geliştirmeler

Benzer şantiye yönetimi ürünlerinde (Buildertrend, Procore, Fieldwire, CoConstruct gibi) yaygın olan ve bu uygulamaya uyarlanan fikirler:

| Fikir | Neden önemli | Durum |
|---|---|---|
| Fotoğraflı tamamlama kanıtı | Uzaktaki müşteri işi görür, tartışma azalır | ✅ Var |
| Mimar kalite onayı (iki aşamalı onay) | Hatalı iş müşteriye "bitti" diye yansımaz | ✅ Var |
| Ağırlıklı ilerleme | Gerçekçi yüzde; küçük işler ilerlemeyi şişirmez | ✅ Var |
| Ek iş / değişiklik emri (change order) | Sözleşme dışı işler yazılı onaylanır, fatura anlaşmazlığı önlenir | ✅ Var |
| Hakediş / ödeme planı | Müşteri ne zaman ne ödeyeceğini bilir | ✅ Var |
| Kontrol listesi | Usta adımları atlamaz | ✅ Var |
| Sorun / malzeme talebi | Şantiyede beklemeyi azaltır | ✅ Var |
| Proje içi mesajlaşma | WhatsApp'ta kaybolan kararlar kayıt altında kalır | ✅ Var |
| Aşama şablonu | Yeni projeyi dakikalar içinde kurmak | ✅ Var |
| Eksik / kusur listesi (punch list) | Teslim öncesi müşteri eksikleri işaretler | 🔜 Sıradaki |
| Günlük şantiye raporu | Hava durumu, sahadaki ekip, yapılan iş | 🔜 Sıradaki |
| Belge arşivi | Proje çizimleri, sözleşme, ruhsat, garanti belgeleri | 🔜 Sıradaki |
| Malzeme ve renk seçimi onayı | Müşteri seramik, boya rengi gibi seçimleri uygulamadan onaylar | 🔜 Sıradaki |
| Gantt takvim görünümü | Aşamaların çakışmasını görmek | 🔜 Sıradaki |
| Usta puantajı ve hakedişi | Ustanın çalıştığı gün ve ödemeleri | 🔜 Sıradaki |
| Telefona anlık bildirim (push) ve SMS | Uygulama kapalıyken de haber verir | Canlı sürümde |
| Teslim tutanağı ve dijital imza | Resmi teslim kaydı | Canlı sürümde |

## Telefona uygulama olarak kurma (iPhone ve Android)

Uygulama bir **PWA**'dır: mağazaya gerek kalmadan telefonun ana ekranına kurulur, kendi simgesiyle tam ekran açılır ve internet zayıfken de çalışır.

Bunun için önce uygulamanın kendi web adresinde yayında olması gerekir. Önerilen yollar:

1. **Netlify Drop (en kolayı, 1 dakika):** `ylcn-app.zip` dosyasını açın. Çıkan klasörü [app.netlify.com/drop](https://app.netlify.com/drop) sayfasına sürükleyin. Size `https://...netlify.app` adresi verilir.
2. **Vercel veya Netlify + GitHub (otomatik güncellenir):** Siteyi bu depoya bağlayın, dal olarak `claude/ylcn-architecture-app` (ya da birleştirdikten sonra `main`) seçin. Her yeni gönderimde site kendiliğinden güncellenir.
3. **Kendi alan adınız:** Örneğin `uygulama.ylcnarchitecture.com`, iki seçenekte de ayarlardan bağlanır.

Adres hazır olunca:

- **iPhone:** Safari'de adresi açın → **Paylaş** → **Ana Ekrana Ekle** → **Ekle**.
- **Android:** Chrome'da adresi açın → **⋮** menüsü → **Uygulamayı yükle**. Chrome çoğu zaman kendisi de "Yükle" önerir.

Uygulamanın giriş ekranında ve Ayarlar'da **Telefona kur** düğmesi bu adımları gösterir.

### App Store ve Google Play

Mağazaya koymak isterseniz aynı kod **Capacitor** ile yerel uygulamaya sarılabilir. Bunun için gerekenler:

- Apple Developer hesabı (yıllık 99 USD) ve iOS sürümünü derlemek için bir **Mac** (Xcode)
- Google Play geliştirici hesabı (tek seferlik 25 USD)
- Gerçek sunucu (Supabase): yalnızca cihazda veri tutan bir uygulamayı mağazalar genelde kabul etmez

Önerilen sıra: önce PWA ile kullanmaya başlamak, sunucuya geçince mağaza sürümünü çıkarmak.

## Canlıya geçiş

Müşteri, usta ve mimarın aynı veriyi görmesi için ortak bir sunucu gerekir. Önerilen yol:

1. **Arka uç: [Supabase](https://supabase.com)**
   - Veritabanı (Postgres), giriş sistemi ve fotoğraf depolama tek yerde.
   - Ücretsiz katmanı başlangıç için yeterli.
   - Uygulamadaki veri modeli (`users`, `projects`, `phases`, `tasks`, `payments`, `changes`, `messages`, `issues`, `logs`, `notes`) doğrudan tablolara karşılık gelir.
   - **Satır düzeyinde güvenlik (RLS):** müşteri yalnızca kendi projesini, usta yalnızca kendi görevlerini görür.
2. **Giriş:** PIN yerine telefon numarasına SMS kodu.
3. **Yayın:** Vercel, Netlify ya da Cloudflare Pages üzerinde ücretsiz barındırma ve `uygulama.ylcnarchitecture.com` gibi bir alan adı.
4. **Bildirim:** Web Push ile telefona anlık bildirim, isteğe bağlı olarak WhatsApp Business API.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | Sayfa iskeleti |
| `css/app.css` | Tasarım (açık/koyu tema, mobil uyum) |
| `js/app.js` | Uygulamanın tamamı: veri modeli, roller, ekranlar, iş akışı |
| `manifest.webmanifest`, `icon.svg`, `icons/` | Telefona kurulum: uygulama adı, simgeler (iPhone ve Android) |
| `sw.js` | Çevrimdışı önbellek |
