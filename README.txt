WEBSITE MENU UMKM - VERSI AWAL

Isi: index.html, style.css, app.js, Assets/qris-placeholder.svg

Cara pakai
1. Buka app.js, bagian CONFIG di paling atas: ganti nama toko, tagline, nomor WhatsApp (format 62812xxxx).
2. Ganti isi daftar MENU (nama, deskripsi, harga, emoji). Tambah "habis:true" untuk menu yang kosong.
   Kalau punya foto, ganti emoji dengan img:"Assets/nama-foto.webp".
3. Simpan gambar QRIS tokomu sebagai Assets/qris.png (kalau belum ada, tampil kotak petunjuk).
4. Unggah semua file ke GitHub Pages seperti biasa.

Untuk Supabase nanti
- loadMenu() : ganti dengan select dari tabel menu.
- submitOrder(order) : ganti dengan insert ke tabel pesanan.
- Struktur order: {code, who, note, total, lines:[{id,name,qty,price}]}
