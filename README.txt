WEBSITE MENU UMKM - VERSI 0.2

Isi: index.html, style.css, app.js, admin.html, admin.css, admin.js, Assets/qris-placeholder.svg

1. Unggah semua file ke GitHub Pages (root repo). Halaman pembeli: index.html. Halaman admin: admin.html.
2. Database (proyek Supabase "MTV") sudah dibuat: menu_items, orders, order_items, shop_settings.
   Pembeli tidak perlu login. Pesanan dikirim lewat fungsi place_order; harga dihitung ulang di server.
3. HARGA di menu masih CONTOH. Ubah lewat admin.html > Menu, atau Table Editor di Supabase.
4. Buat akun admin (sekali saja):
   a. Supabase > Authentication > Users > Add user (email + kata sandi, centang auto confirm).
   b. Supabase > SQL Editor, jalankan (ganti emailnya):
      update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb where email = 'EMAILMU';
   c. Authentication > Sign In / Providers: matikan "Allow new users to sign up" supaya orang lain tidak bisa mendaftar.
   d. Buka admin.html, masuk dengan email dan kata sandi tadi.
5. QRIS: simpan gambar sebagai Assets/qris.png, atau isi di admin.html > Toko.
6. Kalau Supabase tidak bisa dijangkau, halaman pembeli memakai menu cadangan di app.js (mode contoh, pesanan tidak tersimpan).
