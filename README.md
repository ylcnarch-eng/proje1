# YLCN Architecture

YLCN Architecture'ın kendi müşterileri ve ustaları için hazırlanan proje takip uygulaması.

- **Müşteri** projesinin ilerleyişini, fotoğraflarını, ödeme planını ve ek iş tekliflerini görür.
- **Usta** kendisine atanan görevleri görür. İşi bitirince fotoğraf ve notla bildirir.
- **Mimar (yönetici)** usta bildirimini kontrol eder. Onaylarsa ilerleme müşteriye yansır, onaylamazsa düzeltme ister.

> `config.js` boşken uygulama **deneme modunda** çalışır: veriler yalnızca o cihazda saklanır. Ortak kullanım için Supabase'e bağlayın: [supabase/REHBER.md](supabase/REHBER.md).

## Nasıl açılır

Kurulum gerekmez. Herhangi bir statik sunucuyla açılır:

```bash
python3 -m http.server 8000
# tarayıcıda http://localhost:8000
```

Örnek hesaplar (müşteri ve usta şifreleri giriş ekranındaki "Deneme hesapları" bölümünde de yazar; yönetici şifresi yazmaz):

| Rol | Kişi | PIN |
|---|---|---|
| Yönetici (sahip, tek kişi) | YLCN Mimarlık | sahibine özel |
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
- **Teklifler (şantiye öncesi):** iş kalemleri, gidecek malzeme, metraj (m², m, adet…) ve malzemeyi kimin alacağı yazılır, ustalar davet edilir. Gelen fiyatlar kalem kalem yan yana karşılaştırılır, en düşükler yeşil gösterilir. Seçilen teklif kabul edilir, istenirse tek dokunuşla projeye görev olarak eklenir.

### Giriş: telefon numarası + şifre
- Önce **Müşteriyim / Ustayım / Mimarım** seçilir, sonra **cep telefonu numarası** ve mimarın verdiği **şifre** yazılır. Giriş ekranında kimsenin adı listelenmez; seçilen rol hesabın rolüyle eşleşmezse giriş reddedilir.
- Sunucu modunda müşteriler birbirini hiç göremez: müşteri yalnızca kendini, ofisi ve projesinde çalışan ustaları; usta yalnızca kendini, ofisi ve iş yaptığı projelerin müşterilerini görür (veritabanı kuralı).
- Kurulumdaki ilk mimar hesabının telefonu boştur; ilk girişte yazılan numara hesaba bağlanır.

### Yönetici ve mimarlar
- **Yönetici (sahip) tek kişidir.** Müşteri, usta ve mimar ekleyip çıkarabilen, şifre belirleyebilen tek hesap budur. Yönetici hesabı silinemez, yetkisi değiştirilemez.
- **Mimarları yalnızca yönetici ekler** (Kişiler → Mimar ekle). Mimarlar projeleri yönetir, görev verir, işleri onaylar ve teklif ister; kişi ekleyemez, çıkaramaz, şifreleri göremez.
- Sunucu modunda bu kurallar veritabanında uygulanır (`is_owner()`, `profiles_guard_owner`).

### Kişi ekleme ve davet
- Panelde ve Kişiler sayfasında büyük **Müşteri ekle** / **Usta ekle** düğmeleri; usta için uzmanlık tek dokunuşla seçilir.
- WhatsApp davetinde **uygulamanın bağlantısı ve iPhone/Android'e kurma adımları** gider. Sunucu modunda adres kendiliğinden bulunur; deneme modunda Ayarlar → **Uygulama adresi**'ne Netlify adresi yazılır. Bağlantıyla giren kişiye kurulum penceresi kendiliğinden açılır.
- Kaydedince **davet ekranı** açılır: büyük giriş kodu, kişinin numarasına hazır mesajla **WhatsApp**, SMS, kopyala, paylaş.
- Sunucu modunda mesajdaki bağlantı (`…#k=KOD`) kişiyi **kendiliğinden giriş yaptırır**; yanınızdaysa **QR kodu** telefon kamerasıyla okutması yeter.
- Yeni proje açarken listede olmayan müşteri aynı formdan eklenir.
- **Şifreyi mimar belirler:** kişi eklerken şifre alanı önerilen bir şifreyle dolu gelir; mimar dilediği şifreyi yazar ya da "Rastgele" der. Aynı şifre iki kişide olamaz.
- Kişi kartından düzenleme, **şifreyi değiştirme** (eski şifre ve o şifreyle açık oturumlar kapanır), daveti yeniden gönderme ve **kişiyi çıkarma** (şifresi hemen çalışmaz olur, geçmiş kayıtlar kalır).

### Teklifler kimde görünür
- **Mimar:** bütün talepleri ve bütün fiyatları görür.
- **Usta:** yalnızca davet edildiği talepleri ve **yalnızca kendi fiyatını** görür. Son günden sonra ya da talep kapanınca fiyatını değiştiremez.
- **Müşteri:** teklif bölümünü hiç görmez.
Sunucu modunda bu kurallar veritabanında uygulanır (RLS); toplam tutar da sunucuda hesaplanır.

### Genel
- Türkçe arayüz, telefon öncelikli tasarım, açık ve koyu tema
- Telefonda alt menü, her yerde simgeler, büyük dokunma alanları
- Telefon numarası ve şifreyle giriş; kimsenin adı giriş ekranında görünmez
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

## Sunucu modu (Supabase)

Uygulama üç modda çalışır:

| Mod | Ne zaman | Veriler |
|---|---|---|
| **Deneme** | `config.js` boşken | Her cihazın kendi içinde, örnek verilerle |
| **Claude bulutu** | Claude'daki önizleme sayfasında açılınca | Claude hesabında; aynı hesapla açılan bilgisayar ve telefon aynı veriyi görür. Deneme ve ofis içi kullanım için |
| **Sunucu** | `config.js` içine Supabase bilgileri girilince | Ortak sunucuda; herkes aynı veriyi görür, değişiklikler anında diğer telefonlara düşer |

Adım adım kurulum: **[supabase/REHBER.md](supabase/REHBER.md)**. Kurulum yaklaşık 15 dakika sürer ve kod yazmak gerekmez.

Sunucu modunda:
- **Giriş:** mimarın her kişiye verdiği 8 haneli kod. E-posta ya da SMS gerekmez, telefon bir kez girildikten sonra hatırlanır. Kod Supabase'in anonim oturumuna bağlanır.
- **Erişim kuralları (RLS):** müşteri yalnızca kendi projesini, usta yalnızca kendine atanan görevleri görür. Usta görevin başlığını, terminini ya da onay durumunu değiştiremez. Müşteri ek iş kararını yalnızca bir kez verir. Giriş kodlarını ve telefonları yalnızca mimar görür.
- **Bildirimler ve proje günlüğü** veritabanı tarafından kendiliğinden oluşturulur. Örneğin bir iş onaylanınca müşteriye "Proje %X oldu" gider.
- **Fotoğraflar** Supabase Storage'a yüklenir.
- **Canlı güncelleme:** Supabase Realtime ile ekranlar kendiliğinden yenilenir.
- **Güvenlik:** üst üste 5 hatalı kod denemesinde giriş 15 dakika kilitlenir. Mimar "Yeni kod" ile bir kişinin eski kodunu ve oturumlarını iptal edebilir.

`supabase/kurulum.sql` yerel bir PostgreSQL üzerinde test edildi: roller, erişim kuralları, bildirimler ve kaba kuvvet koruması denendi. Uygulamanın sunucu modu da aynı veritabanına karşı uçtan uca denendi: kişi ekleme, proje kurma, iş bitirme ve fotoğraf, onay, müşteri kararı, mesaj, yeni kod.

## Dosyalar

| Dosya | İçerik |
|---|---|
| `index.html` | Sayfa iskeleti |
| `css/app.css` | Tasarım (açık/koyu tema, mobil uyum) |
| `js/app.js` | Uygulamanın tamamı: veri modeli, roller, ekranlar, iş akışı |
| `manifest.webmanifest`, `icon.svg`, `icons/` | Telefona kurulum: uygulama adı, simgeler (iPhone ve Android) |
| `sw.js` | Çevrimdışı önbellek |
| `supabase/teklifler.sql` | Daha önce kurulmuş sunucuya Teklifler bölümünü ekler |
| `config.js` | Sunucu bağlantı ayarı (boşsa deneme modu) |
| `vendor/supabase.js` | Supabase tarayıcı kütüphanesi (@supabase/supabase-js 2.119.2) |
| `supabase/kurulum.sql` | Veritabanı kurulumu: tablolar, erişim kuralları, bildirimler, fotoğraf deposu |
| `supabase/REHBER.md` | Adım adım sunucu kurulum rehberi |
