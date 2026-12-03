#  Sistem Informasi Pengelolaan Laundry Kiloan & Satuan (CLI)

Aplikasi berbasis **CLI (Command Line Interface) / Terminal** yang dikembangkan menggunakan **TypeScript** dan **Node.js** untuk membantu digitalisasi operasional harian UMKM usaha laundry. Proyek ini disusun sebagai tugas **UAS Project Based Learning** mata kuliah **Dasar Pemrograman**.

---

##  Identitas Kelompok

**Kelompok 4 — Kelas T1I**  
Program Studi D3 Teknologi Informasi, Fakultas Vokasi  
Universitas Brawijaya, Malang (2026)

| No | NIM | Nama Lengkap | Username GitHub |
| :-: | :--- | :--- | :--- |
| 1 | `263140700111026` | Mahendra Saka | [@mhndrsaka] |
| 2 | `263140707111128` | Nabila Azka Zhufaira | [@woognib] |
| 3 | `263140707111134` | Sophia Adelia Nabila | [@sofiejjang] |

---

##  Profil Singkat Mitra

* **Nama Mitra:** Razya Laundry & Dry Cleaning Service
* **Alamat:** Jl. Ters. Wijaya Kusuma No.46, Lowokwaru, Kec. Lowokwaru, Kota Malang, Jawa Timur 65141
* **Bidang Usaha:** Jasa pencucian pakaian kiloan (*Cuci Kering, Cuci Setrika, Setrika Saja*) dan pencucian satuan (*bed cover, selimut, sepatu, jas, kebaya, kemeja*, dll.).

---

##  Permasalahan yang Diselesaikan

Berdasarkan hasil survei langsung (*onsite visit*) dan wawancara dengan pemilik mitra, pencatatan manual berbasis kertas menimbulkan empat kendala operasional utama:

1. **Risiko Pakaian Tertukar & Kesulitan Identifikasi Pesanan**  
   Pencatatan yang hanya mengandalkan nama pelanggan rawan menimbulkan data ganda atau cucian tertukar saat pengambilan.
2. **Kesalahan Perhitungan Biaya (*Human Error*)**  
   Perhitungan tarif manual berdasarkan jenis layanan, berat cucian, pilihan paket kecepatan, serta variasi barang satuan rentan keliru.
3. **Lambatnya Pencarian & Pembaruan Status Cucian**  
   Staf kesulitan melacak progres pengerjaan cucian (antri, dicuci, disetrika, siap diambil) secara cepat saat pelanggan bertanya.
4. **Sulitnya Rekapitulasi Keuangan Secara *Real-Time***  
   Pemilik usaha harus merekap nota fisik satu per satu untuk mengetahui total omzet, volume cucian, maupun rincian pendapatan per jenis paket.

---

##  Solusi & Fitur Utama

Sistem CLI ini dirancang khusus untuk staf kasir dan pemilik usaha dengan menu interaktif sebagai berikut:

1. **Tambah Pesanan Baru**
   * Mendukung kategori **Laundry Kiloan** (paket *Reguler, Fast, Express, Kilat*) dan **Laundry Satuan** (13 varian barang dengan paket *Reguler* dan *Kilat*).
   * Menghasilkan **No. Pesanan unik otomatis** berformat `DDMMYY-XX` (tanggal, bulan, tahun, dan nomor urut harian).
   * Menghitung estimasi waktu pengambilan dan total biaya secara otomatis, lalu mencetak **Nota Transaksi Digital**.
2. **Update Status & Pengambilan Cucian**
   * Memperbarui tahapan status secara terstruktur: `Antri` → `Dicuci` → `Disetrika` → `Siap Diambil` → `Selesai (Diambil)`.
   * Dilengkapi **validasi kecocokan Nama Pelanggan** saat status diubah menjadi `Selesai (Diambil)` untuk mencegah cucian tertukar.
3. **Lihat Daftar Pesanan**
   * Menampilkan tabel pesanan dengan 3 opsi filter: **Pesanan Aktif Saja**, **Filter Berdasarkan Status Tertentu**, atau **Semua Riwayat Pesanan**.
4. **Cari Pesanan**
   * Pencarian cepat berbasis No. Pesanan (`DDMMYY-XX`) untuk menampilkan rincian nota lengkap dan status terkini cucian.
5. **Laporan Keuangan (Dashboard Pemilik)**
   * Rekapitulasi *real-time* yang menampilkan total transaksi (aktif & selesai), jumlah pelanggan unik, total volume kiloan (`kg`) dan satuan (`pcs`), rincian omzet per paket (*Reguler, Fast, Express, Kilat*), serta total pendapatan keseluruhan.

---

##  Ringkasan Tarif & Estimasi Layanan

### A. Laundry Kiloan
| Paket | Estimasi Selesai | Cuci Kering (/kg) | Cuci Setrika (/kg) | Setrika Saja (/kg) |
| :--- | :--- | :--- | :--- | :--- |
| **Reguler** | +3 Hari (72 jam) | Rp 5.000 | Rp 6.000 | 60% dari Cuci Setrika (Rp 3.600) |
| **Fast** | +2 Hari (48 jam) | Rp 6.000 | Rp 7.000 | 60% dari Cuci Setrika (Rp 4.200) |
| **Express** | +1 Hari (24 jam) | Rp 7.000 | Rp 8.000 | 60% dari Cuci Setrika (Rp 4.800) |
| **Kilat** | +6 Jam | Rp 10.000 (2x Reguler) | Rp 12.000 (2x Reguler) | 60% dari Cuci Setrika (Rp 7.200) |

### B. Laundry Satuan
Tersedia 13 varian item (Selimut Kecil/Sedang/Besar, Bed Cover Kecil/Sedang/Besar, Sepatu, Kemeja, Celana, Kebaya, Jas, Setelan Jas, dan Baju Kaos) dengan pilihan paket **Reguler (+3 Hari)** atau **Kilat (+6 Jam, tarif 2x Reguler)**.

1.	Selimut :  
kecil : 10rb (reguler) sedang : 15rb (reguler) besar : 20rb (reguler) 
(Kilat : 2 kali harga Reguler) 
2.	Bed cover kecil : 15rb (reguler) sedang : 20rb (reguler) besar 25rb (reguler) 
(Kilat : 2 kali harga Reguler) 
3.	Sepatu  
25rb (reguler) 
(Kilat : 2 kali harga Reguler) 
4.	Kemeja 
13rb (reguler) 
(Kilat : 2 kali harga Reguler) 
5.	Celana  
12rb (reguler) 
(Kilat : 2 kali harga Reguler) 
6.	Kebaya 
17rb (reguler) 
(Kilat : 2 kali harga Reguler) 
7.	Jas 
20rb (reguler) 
(Kilat : 2 kali harga Reguler) 
8.	Setelan jas 
25rb (reguler) 
(Kilat : 2 kali harga Reguler)  
9.	Baju kaos 
10rb (Reguler) 
(Kilat : 2 kali harga Reguler) 

---

##  Penerapan Konsep Dasar Pemrograman (TypeScript)

* **Tipe Data & Struktur Data:** Menggunakan tipe primitif (`string`, `number`, `boolean`), *Union Types*, *Custom Types* (`Pesanan`, `DetailItemPesanan`, `MenuItemSatuan`), serta *Object* bersarang.
* **Collection:**
  * `Array` (`daftarPesanan`, `KATALOG_SATUAN`, `ALUR_STATUS`) untuk menyimpan daftar berurutan.
  * `Map` (`mapPesanan`) untuk pencarian dan pembaruan transaksi cepat berdasarkan kunci No. Pesanan.
  * `Set` (`setNoPesanan`, `setPelangganUnik`) untuk menjaga keunikan kode transaksi dan menghitung pelanggan unik.
* **Seleksi Kondisi:** `if`, `if...else if...else`, `switch...case`, dan operator *ternary* (`? :`).
* **Perulangan:** `do...while` (menu utama & tambah multi-item), `while` (validasi input & pengecekan nomor unik), `for` & `for...of` (iterasi data), serta `continue` (filter pesanan aktif).
* **Modularisasi Function:** Pemisahan logika ke dalam fungsi-fungsi spesifik berparameter dan memiliki nilai balik (`return`), seperti `generateNoPesanan()`, `hitungEstimasiPengambilan()`, `hitungTarifKiloan()`, `hitungTarifSatuan()`, dan `cetakNotaTransaksi()`.

---

##  Struktur Folder Proyek

```text
UAS_ProjekPemdas/
├── src/
│   └── index.ts          # Source code utama aplikasi CLI
├── package.json          # Daftar dependensi dan konfigurasi proyek
├── package-lock.json     # Lockfile versi dependensi
├── tsconfig.json         # Konfigurasi TypeScript Compiler
└── README.md             # Dokumentasi proyek
```

---

##  Cara Menjalankan Program

### Prasyarat
* **Node.js** versi 18 atau lebih baru (untuk mendukung modul `readline/promises`).
* **Visual Studio Code** (atau terminal lainnya).

### Langkah-langkah

1. **Clone repository** ini atau buka folder proyek di Visual Studio Code:
   ```bash
   git clone <url-repository-github-kelompok-anda>
   cd UAS_ProjekPemdas
   ```

2. **Instal seluruh dependensi** (`typescript`, `tsx`, dan `@types/node`):
   ```bash
   npm install
   ```

3. **Jalankan aplikasi** melalui Terminal VS Code:
   ```bash
   npx tsx src/index.ts
   ```

4. *(Opsional)* **Periksa tipe data TypeScript** tanpa menghasilkan file JavaScript:
   ```bash
   npx tsc --noEmit
   ```

---

