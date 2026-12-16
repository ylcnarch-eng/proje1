# YLCN Architecture — Sunucu kurulum rehberi

Bu rehberin sonunda müşterileriniz, ustalarınız ve siz **aynı veriyi** görürsünüz. Usta bir işi bitirdiğinde fotoğraf sizin telefonunuza düşer, siz onaylayınca müşterinin telefonundaki yüzde anında değişir.

Toplam süre: yaklaşık **15 dakika**. Kod yazmanız gerekmez.

Hazırlamanız gerekenler:
- Bir e-posta adresi
- Bu klasördeki `kurulum.sql` dosyası
- Uygulama paketi `ylcn-app.zip`

---

## 1. Supabase hesabı ve proje (5 dakika)

1. **supabase.com** adresine gidin → **Start your project** → GitHub ya da e-posta ile ücretsiz hesap açın.
2. **New project** düğmesine basın ve şunları doldurun:
   - **Name:** `ylcn`
   - **Database Password:** güçlü bir şifre verin ve bir yere not edin. Uygulama için gerekmez ama kaybetmeyin.
   - **Region:** `Central EU (Frankfurt)`. Türkiye'ye en yakın bölge bu.
3. **Create new project** deyin. Proje 1–2 dakikada hazır olur.

## 2. Kodla girişi açın (1 dakika)

Uygulama e-posta ya da SMS istemez. Herkes kendi cep telefonu numarası ve sizin verdiğiniz 8 haneli şifreyle girer. Bunun için:

1. Soldaki menüden **Authentication** → **Sign In / Providers** sayfasını açın. Bazı sürümlerde adı **Providers** ya da **Settings** olabilir.
2. **Allow anonymous sign-ins** seçeneğini **açın** ve **Save** deyin.

> Bu ayar herkesin uygulamaya girebileceği anlamına gelmez. Giriş yapan biri, geçerli bir kod girmeden hiçbir veriyi göremez. Üst üste 5 hatalı denemede giriş 15 dakika kilitlenir.

## 3. Veritabanını kurun (2 dakika)

1. Soldaki menüden **SQL Editor** → **New query**.
2. `kurulum.sql` dosyasını Not Defteri ile açın, **tamamını** kopyalayın (Ctrl+A, Ctrl+C) ve SQL Editor'e yapıştırın.
3. Sağ alttaki **Run** düğmesine basın.
4. Altta çıkan tabloda **"Giriş şifreniz"** sütunundaki 8 haneli sayı sizin, yani mimarın şifrenizdir. **Not edin.**

> "Destructive operation" uyarısı çıkarsa **Run this query** deyin. Dosyayı yalnızca bir kez, yeni bir projede çalıştırın.

## 4. Bağlantı bilgilerini alın (1 dakika)

1. Soldaki menüden **Project Settings** (dişli simgesi) → **API** ya da **API Keys**.
2. İki bilgiyi kopyalayın:
   - **Project URL** — `https://xxxxxxxx.supabase.co` gibi
   - **anon public** anahtarı (uzun bir metin) ya da yeni panelde **Publishable key** (`sb_publishable_` ile başlar)

> Bu iki bilgi uygulamanın içine konmak için tasarlanmıştır, paylaşmanız güvenlidir.
> **`service_role` ya da `secret` anahtarını kimseyle paylaşmayın.** Uygulamaya da konmaz.

## 5. Uygulamaya bağlayın (2 dakika)

**Kolay yol:** Project URL'yi ve anahtarı Claude'a gönderin. `config.js` dosyasını doldurup yeni bir `ylcn-app.zip` hazırlar.

**Kendiniz yapmak isterseniz:**
1. `ylcn-app.zip` dosyasını açın.
2. İçindeki `config.js` dosyasını Not Defteri ile açın ve iki tırnağın arasını doldurun:
   ```js
   window.YLCN_CONFIG = {
     supabaseUrl: 'https://xxxxxxxx.supabase.co',
     supabaseKey: 'buraya-anahtar'
   };
   ```
3. Kaydedin.

## 6. Yayına koyun (2 dakika)

1. **app.netlify.com/drop** adresine gidin. Ücretsiz hesap açın ya da giriş yapın.
2. Zip'ten çıkan klasörü sayfaya sürükleyin.
3. Netlify size `https://….netlify.app` adresi verir. Uygulamanızın adresi budur.
4. İsterseniz **Site configuration → Change site name** ile adı `ylcn` gibi bir şeye çevirin.

> Daha sonra bir değişiklik yaparsanız, Netlify'da sitenizin **Deploys** sayfasına yeni klasörü sürüklemeniz yeterli.

## 7. Kullanmaya başlayın

1. Adresi telefonunuzda açın kendi cep telefonu numaranızı ve 3. adımdaki **8 haneli şifrenizi** girin. İlk girişte yazdığınız numara hesabınıza kaydedilir.
2. **Telefona uygulama olarak kur** düğmesiyle ana ekranınıza ekleyin.
3. **Kişiler → Kişi ekle** ile müşterilerinizi ve ustalarınızı ekleyin. Her birine otomatik bir kod verilir.
4. **Davet et** düğmesi WhatsApp'ta hazır bir mesaj açar. Mesajda uygulamanın adresi ve kişinin kodu bulunur.
5. **Projeler → Yeni proje** ile ilk projenizi açın, görevleri ustalara atayın.

Bir telefon kaybolursa ya da kod başkasının eline geçerse: **Kişiler → Yeni kod**. Eski kod çalışmaz olur, o koddaki oturumlar kapanır.

---

## Teklifler bölümünü sonradan ekleme

Sunucuyu **Teklifler bölümü gelmeden önce** kurduysanız bir kez şunu yapın: SQL Editor → New query → `teklifler.sql` dosyasının tamamını yapıştırın → **Run**. Mevcut verilere dokunmaz, iki kez çalıştırmak da zarar vermez. Yeni kurulumda gerek yok; `kurulum.sql` bunu zaten içerir.

## Bilmeniz gerekenler

- **Ücretsiz katman:** Supabase'in ücretsiz planı küçük bir ofis için yeterlidir. 500 MB veritabanı ve 1 GB fotoğraf alanı verir; bu, yaklaşık 4–5 bin şantiye fotoğrafı eder.
- **Duraklatma:** Ücretsiz projeler **7 gün hiç kullanılmazsa** duraklatılır. Supabase panelinden tek tıkla yeniden açılır ve veriler kaybolmaz. Her gün kullanılan bir uygulamada bu olmaz.
- **Yedek:** Ayarlar → **Verileri kopyala** tüm verileri metin olarak panoya kopyalar. Supabase'in ücretli planında otomatik günlük yedek vardır.
- **Fotoğraflar** küçültülerek, en fazla 1280 piksel olarak yüklenir. Fotoğraf adresleri tahmin edilemeyen rastgele isimler taşır, ama adresi bilen biri fotoğrafı açabilir.

## Sorun giderme

| Sorun | Çözüm |
|---|---|
| Kod girince "Bağlantı kurulamadı" | `config.js` içindeki adres ve anahtarı kontrol edin; adresin sonunda `/` olmasın. |
| "Anonymous sign-ins are disabled" | 2. adımdaki ayarı açmayı unutmuşsunuz. |
| Kod girince "Kod hatalı" | Kodu SQL sonucundan tekrar okuyun. Kaybettiyseniz SQL Editor'de şunu çalıştırın: `select name, code from profiles where role = 'admin';` |
| "Çok fazla hatalı deneme" | 15 dakika bekleyin. |
| SQL çalıştırırken "already exists" hatası | Dosya daha önce çalıştırılmış. Yeni bir proje açıp orada çalıştırın. |
