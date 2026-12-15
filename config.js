// YLCN Architecture — sunucu bağlantı ayarı
// Boş bırakılırsa uygulama DENEME modunda çalışır (veriler yalnızca o telefonda kalır).
// Supabase bilgilerini girince SUNUCU moduna geçer: herkes aynı veriyi görür.
window.YLCN_CONFIG = {
  supabaseUrl: '',  // Örn. 'https://abcdefghijkl.supabase.co'  (Project Settings → API → Project URL)
  supabaseKey: ''   // Project Settings → API → "anon public" anahtarı
};
