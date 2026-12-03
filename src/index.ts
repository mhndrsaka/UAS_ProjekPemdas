import * as readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

// 1. DEFINISI TIPE DATA (CUSTOM TYPES & UNION TYPES)

type JenisPaket = "Reguler" | "Fast" | "Express" | "Kilat";
type KategoriLayanan = "Kiloan" | "Satuan";
type StatusPesanan =
  | "Antri"
  | "Dicuci"
  | "Disetrika"
  | "Siap Diambil"
  | "Selesai (Diambil)";

type MenuItemSatuan = {
  kode: number;
  namaItem: string;
  hargaReguler: number;
};

type DetailItemPesanan = {
  namaLayanan: string;
  kuantitas: number; // berat (kg) untuk Kiloan, jumlah (pcs) untuk Satuan
  satuan: "kg" | "pcs";
  hargaDasar: number; // tarif per kg atau per pcs sesuai paket
  subtotal: number;
  keterangan?: string;
};

type Pesanan = {
  noPesanan: string; // Format unik: DDMMYY-XX
  namaPelanggan: string;
  tanggalPemesanan: string;
  estimasiPengambilan: string;
  kategori: KategoriLayanan;
  jenisPaket: JenisPaket;
  daftarItem: DetailItemPesanan[];
  totalKuantitas: number;
  totalBayar: number;
  status: StatusPesanan;
};

// 2. DATA MASTER HARGA & COLLECTION PENYIMPANAN DATA

// Daftar Varian Item Laundry Satuan (Hanya tersedia paket Reguler atau Kilat)
const KATALOG_SATUAN: MenuItemSatuan[] = [
  { kode: 1, namaItem: "Selimut (Kecil)", hargaReguler: 10000 },
  { kode: 2, namaItem: "Selimut (Sedang)", hargaReguler: 15000 },
  { kode: 3, namaItem: "Selimut (Besar)", hargaReguler: 20000 },
  { kode: 4, namaItem: "Bed Cover (Kecil)", hargaReguler: 15000 },
  { kode: 5, namaItem: "Bed Cover (Sedang)", hargaReguler: 20000 },
  { kode: 6, namaItem: "Bed Cover (Besar)", hargaReguler: 25000 },
  { kode: 7, namaItem: "Sepatu", hargaReguler: 25000 },
  { kode: 8, namaItem: "Kemeja", hargaReguler: 13000 },
  { kode: 9, namaItem: "Celana", hargaReguler: 12000 },
  { kode: 10, namaItem: "Kebaya", hargaReguler: 17000 },
  { kode: 11, namaItem: "Jas", hargaReguler: 20000 },
  { kode: 12, namaItem: "Setelan Jas", hargaReguler: 25000 },
  { kode: 13, namaItem: "Baju Kaos", hargaReguler: 10000 },
];

// Urutan tahapan pengerjaan cucian
const ALUR_STATUS: StatusPesanan[] = [
  "Antri",
  "Dicuci",
  "Disetrika",
  "Siap Diambil",
  "Selesai (Diambil)",
];

// Collection 1: Array untuk menyimpan seluruh riwayat pesanan secara berurutan
const daftarPesanan: Pesanan[] = [];

// Collection 2: Map untuk pencarian cepat & pembaruan data berdasarkan No. Pesanan (key -> value)
const mapPesanan: Map<string, Pesanan> = new Map();

// Collection 3: Set untuk menjamin keunikan No. Pesanan (DDMMYY-XX) dan mencatat pelanggan unik
const setNoPesanan: Set<string> = new Set();
const setPelangganUnik: Set<string> = new Set();

// 3. FUNGSI-FUNGSI PEMBANTU & LOGIKA BISNIS (MODULAR DENGAN PARAMETER & RETURN)

/**
 * Memformat angka numerik menjadi format mata uang Rupiah (contoh: Rp 15.000)
 */
function formatRupiah(nominal: number): string {
  return "Rp " + Math.round(nominal).toLocaleString("id-ID");
}

/**
 * Memformat objek Date menjadi string tanggal & jam yang mudah dibaca
 */
function formatTanggalWaktu(tanggal: Date): string {
  const dd = String(tanggal.getDate()).padStart(2, "0");
  const mm = String(tanggal.getMonth() + 1).padStart(2, "0");
  const yyyy = tanggal.getFullYear();
  const jam = String(tanggal.getHours()).padStart(2, "0");
  const menit = String(tanggal.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${jam}:${menit}`;
}

/**
 * Menghasilkan No. Pesanan unik otomatis berformat DDMMYY-XX
 * Menggunakan Set untuk memastikan tidak ada nomor pesanan ganda.
 */
function generateNoPesanan(
  tanggal: Date,
  riwayat: Pesanan[],
  kodeTerdaftar: Set<string>
): string {
  const dd = String(tanggal.getDate()).padStart(2, "0");
  const mm = String(tanggal.getMonth() + 1).padStart(2, "0");
  const yy = String(tanggal.getFullYear()).slice(-2);
  const prefixTanggal = `${dd}${mm}${yy}`;

  // Hitung jumlah pesanan yang sudah masuk pada tanggal DDMMYY yang sama
  let urutanHarian = 1;
  for (const p of riwayat) {
    if (p.noPesanan.startsWith(prefixTanggal)) {
      urutanHarian++;
    }
  }

  let nomorBaru = `${prefixTanggal}-${String(urutanHarian).padStart(2, "0")}`;

  // Penjagaan ekstra dengan Set jika nomor sudah ada
  while (kodeTerdaftar.has(nomorBaru)) {
    urutanHarian++;
    nomorBaru = `${prefixTanggal}-${String(urutanHarian).padStart(2, "0")}`;
  }

  return nomorBaru;
}

/**
 * Menghitung estimasi waktu pengambilan cucian berdasarkan jenis paket:
 * - Reguler : +3 hari (72 jam)
 * - Fast    : +2 hari (48 jam)
 * - Express : +1 hari (24 jam)
 * - Kilat   : +6 jam (hari yang sama)
 */
function hitungEstimasiPengambilan(
  tanggalMasuk: Date,
  paket: JenisPaket
): string {
  const estimasi = new Date(tanggalMasuk.getTime());

  if (paket === "Reguler") {
    estimasi.setDate(estimasi.getDate() + 3);
  } else if (paket === "Fast") {
    estimasi.setDate(estimasi.getDate() + 2);
  } else if (paket === "Express") {
    estimasi.setDate(estimasi.getDate() + 1);
  } else {
    // Paket Kilat selesai dalam 6 jam
    estimasi.setHours(estimasi.getHours() + 6);
  }

  return formatTanggalWaktu(estimasi);
}

/**
 * Menghitung tarif dan subtotal untuk Layanan Laundry Satuan.
 * Ketentuan: Hanya mendukung paket Reguler dan Kilat (Kilat = 2x harga Reguler).
 */
function hitungTarifSatuan(
  item: MenuItemSatuan,
  paket: JenisPaket,
  jumlahPcs: number
): DetailItemPesanan {
  const pengaliKilat = paket === "Kilat" ? 2 : 1; // Operator ternary
  const hargaSatuan = item.hargaReguler * pengaliKilat;
  const subtotal = hargaSatuan * jumlahPcs;

  return {
    namaLayanan: item.namaItem,
    kuantitas: jumlahPcs,
    satuan: "pcs",
    hargaDasar: hargaSatuan,
    subtotal: subtotal,
    keterangan: paket === "Kilat" ? "Tarif Kilat (2x Reguler)" : "Tarif Reguler",
  };
}

/**
 * Menghitung tarif per kg dan subtotal untuk Layanan Laundry Kiloan:
 * 1. Cuci Kering  : Reguler 5rb | Fast 6rb | Express 7rb | Kilat 10rb (2x Reguler)
 * 2. Cuci Setrika : Reguler 6rb | Fast 7rb | Express 8rb | Kilat 12rb (2x Reguler)
 * 3. Setrika      : 60% dari total harga jenis kiloan (Cuci Setrika) pada paket terkait
 */
function hitungTarifKiloan(
  kodeJenisKiloan: number,
  paket: JenisPaket,
  beratKg: number
): DetailItemPesanan {
  // Tentukan tarif dasar Cuci Kering & Cuci Setrika berdasarkan paket
  let tarifCuciKering = 0;
  let tarifCuciSetrika = 0;

  switch (paket) {
    case "Reguler":
      tarifCuciKering = 5000;
      tarifCuciSetrika = 6000;
      break;
    case "Fast":
      tarifCuciKering = 6000;
      tarifCuciSetrika = 7000;
      break;
    case "Express":
      tarifCuciKering = 7000;
      tarifCuciSetrika = 8000;
      break;
    case "Kilat":
      // Ketentuan Kilat: 2 kali harga Reguler
      tarifCuciKering = 5000 * 2; // Rp 10.000/kg
      tarifCuciSetrika = 6000 * 2; // Rp 12.000/kg
      break;
  }

  let namaLayanan = "";
  let hargaPerKg = 0;
  let keterangan = "";

  if (kodeJenisKiloan === 1) {
    namaLayanan = "Kiloan - Cuci Kering";
    hargaPerKg = tarifCuciKering;
  } else if (kodeJenisKiloan === 2) {
    namaLayanan = "Kiloan - Cuci Setrika";
    hargaPerKg = tarifCuciSetrika;
  } else {
    // Kode 3: Setrika -> 60% dari harga Cuci Setrika paket tersebut
    namaLayanan = "Kiloan - Setrika Saja";
    hargaPerKg = Math.round(0.6 * tarifCuciSetrika);
    keterangan = `60% dari tarif Cuci Setrika (${formatRupiah(tarifCuciSetrika)}/kg)`;
  }

  const subtotal = Math.round(hargaPerKg * beratKg);

  return {
    namaLayanan,
    kuantitas: beratKg,
    satuan: "kg",
    hargaDasar: hargaPerKg,
    subtotal,
    keterangan,
  };
}

/**
 * Menyimpan objek Pesanan baru ke dalam Array, Map, dan Set secara sinkron.
 */
function simpanPesananKeSistem(pesanan: Pesanan): void {
  daftarPesanan.push(pesanan);
  mapPesanan.set(pesanan.noPesanan, pesanan);
  setNoPesanan.add(pesanan.noPesanan);
  setPelangganUnik.add(pesanan.namaPelanggan.trim().toLowerCase());
}

/**
 * Mencetak rincian Nota Transaksi Digital di Terminal.
 */
function cetakNotaTransaksi(pesanan: Pesanan): void {
  console.log("\n============================================================");
  console.log("          RAZI LAUNDRY & DRY CLEANING SERVICE               ");
  console.log("         Jl. Joyo Kusuma No. 46, Kota Malang                ");
  console.log("============================================================");
  console.log(`No. Pesanan     : ${pesanan.noPesanan}`);
  console.log(`Nama Pelanggan  : ${pesanan.namaPelanggan}`);
  console.log(`Tgl. Pemesanan  : ${pesanan.tanggalPemesanan}`);
  console.log(`Est. Pengambilan: ${pesanan.estimasiPengambilan}`);
  console.log(`Kategori / Paket: ${pesanan.kategori} - ${pesanan.jenisPaket}`);
  console.log(`Status Cucian   : ${pesanan.status}`);
  console.log("------------------------------------------------------------");
  console.log("Rincian Layanan:");

  for (let i = 0; i < pesanan.daftarItem.length; i++) {
    const item = pesanan.daftarItem[i];
    console.log(
      `${i + 1}. ${item.namaLayanan} (${item.kuantitas} ${item.satuan} x ${formatRupiah(
        item.hargaDasar
      )}) = ${formatRupiah(item.subtotal)}`
    );
    if (item.keterangan) {
      console.log(`   Catatan: ${item.keterangan}`);
    }
  }

  console.log("------------------------------------------------------------");
  const labelTotalQty =
    pesanan.kategori === "Kiloan"
      ? `${pesanan.totalKuantitas} kg`
      : `${pesanan.totalKuantitas} pcs`;
  console.log(`Total Berat/Item: ${labelTotalQty}`);
  console.log(`TOTAL BAYAR     : ${formatRupiah(pesanan.totalBayar)}`);
  console.log("============================================================\n");
}

// 4. FUNGSI VALIDASI INPUT TERMINAL (READLINE)

async function bacaTeksWajib(
  rl: readline.Interface,
  pertanyaan: string
): Promise<string> {
  let hasil = "";
  while (hasil.trim().length === 0) {
    hasil = await rl.question(pertanyaan);
    if (hasil.trim().length === 0) {
      console.log("[!] Input tidak boleh kosong. Silakan isi kembali.");
    }
  }
  return hasil.trim();
}

async function bacaPilihanAngka(
  rl: readline.Interface,
  pertanyaan: string,
  min: number,
  max: number
): Promise<number> {
  let angka = NaN;
  while (isNaN(angka) || !Number.isInteger(angka) || angka < min || angka > max) {
    const raw = await rl.question(pertanyaan);
    angka = Number(raw.trim());
    if (isNaN(angka) || !Number.isInteger(angka) || angka < min || angka > max) {
      console.log(`[!] Pilihan tidak valid. Masukkan angka ${min} sampai ${max}.`);
    }
  }
  return angka;
}

async function bacaAngkaPositif(
  rl: readline.Interface,
  pertanyaan: string,
  harusBilanganBulat: boolean
): Promise<number> {
  let nilai = NaN;
  while (
    isNaN(nilai) ||
    nilai <= 0 ||
    (harusBilanganBulat && !Number.isInteger(nilai))
  ) {
    const raw = await rl.question(pertanyaan);
    // Mendukung tanda koma maupun titik untuk input berat desimal (misal: 2,5 -> 2.5)
    nilai = Number(raw.trim().replace(",", "."));
    if (
      isNaN(nilai) ||
      nilai <= 0 ||
      (harusBilanganBulat && !Number.isInteger(nilai))
    ) {
      const pesanError = harusBilanganBulat
        ? "[!] Jumlah barang harus berupa bilangan bulat lebih dari 0."
        : "[!] Berat cucian (kg) harus berupa angka lebih dari 0.";
      console.log(pesanError);
    }
  }
  return nilai;
}

// 5. FITUR UTAMA APLIKASI (SESUAI STRUKTUR MENU LAPORAN UAS)

/**
 * FITUR 1: Tambah Pesanan Baru
 */
async function menuTambahPesanan(rl: readline.Interface): Promise<void> {
  console.log("\n--- [1] TAMBAH PESANAN BARU ---");
  const namaPelanggan = await bacaTeksWajib(rl, "Masukkan Nama Pelanggan: ");

  console.log("\nPilih Kategori Layanan:");
  console.log("1. Laundry Kiloan");
  console.log("2. Laundry Satuan");
  const pilihKategori = await bacaPilihanAngka(rl, "Pilihan (1-2): ", 1, 2);

  const kategori: KategoriLayanan = pilihKategori === 1 ? "Kiloan" : "Satuan";
  let jenisPaket: JenisPaket = "Reguler";

  // Pemilihan Jenis Paket sesuai aturan masing-masing kategori
  if (kategori === "Kiloan") {
    console.log("\nPilih Jenis Paket Laundry Kiloan:");
    console.log("1. Reguler (Estimasi 3 hari)");
    console.log("2. Fast    (Estimasi 2 hari)");
    console.log("3. Express (Estimasi 1 hari)");
    console.log("4. Kilat   (Estimasi 6 jam - Tarif 2x Reguler)");
    const pilihPaket = await bacaPilihanAngka(rl, "Pilihan Paket (1-4): ", 1, 4);

    switch (pilihPaket) {
      case 1:
        jenisPaket = "Reguler";
        break;
      case 2:
        jenisPaket = "Fast";
        break;
      case 3:
        jenisPaket = "Express";
        break;
      case 4:
        jenisPaket = "Kilat";
        break;
    }
  } else {
    // Aturan khusus Satuan: Hanya ada jenis Reguler atau Kilat
    console.log("\nPilih Jenis Paket Laundry Satuan (Hanya Reguler / Kilat):");
    console.log("1. Reguler (Estimasi 3 hari)");
    console.log("2. Kilat   (Estimasi 6 jam - Tarif 2x Reguler)");
    const pilihPaketSatuan = await bacaPilihanAngka(
      rl,
      "Pilihan Paket (1-2): ",
      1,
      2
    );
    jenisPaket = pilihPaketSatuan === 1 ? "Reguler" : "Kilat";
  }

  const daftarItem: DetailItemPesanan[] = [];
  let tambahLagi = "n";

  // Loop do...while agar pelanggan dapat memasukkan 1 atau beberapa layanan/item
  do {
    if (kategori === "Kiloan") {
      console.log(`\nPilih Jenis Kiloan (Paket ${jenisPaket}):`);
      console.log("1. Cuci Kering  (Reg: Rp 5.000 | Fast: Rp 6.000 | Exp: Rp 7.000 | Kilat: Rp 10.000 /kg)");
      console.log("2. Cuci Setrika (Reg: Rp 6.000 | Fast: Rp 7.000 | Exp: Rp 8.000 | Kilat: Rp 12.000 /kg)");
      console.log("3. Setrika Saja (60% dari tarif Cuci Setrika paket terpilih)");

      const kodeKiloan = await bacaPilihanAngka(rl, "Pilih Jenis (1-3): ", 1, 3);
      const beratKg = await bacaAngkaPositif(
        rl,
        "Masukkan Berat Cucian (kg): ",
        false
      );

      const detail = hitungTarifKiloan(kodeKiloan, jenisPaket, beratKg);
      daftarItem.push(detail);
      console.log(
        `[+] Ditambahkan: ${detail.namaLayanan} (${beratKg} kg) -> ${formatRupiah(
          detail.subtotal
        )}`
      );
    } else {
      console.log(`\nDaftar Varian Item Laundry Satuan (Paket ${jenisPaket}):`);
      for (const item of KATALOG_SATUAN) {
        const hargaTampil =
          jenisPaket === "Kilat" ? item.hargaReguler * 2 : item.hargaReguler;
        console.log(
          `${String(item.kode).padStart(2, " ")}. ${item.namaItem.padEnd(
            20,
            " "
          )} : ${formatRupiah(hargaTampil)} /pcs`
        );
      }

      const kodeItem = await bacaPilihanAngka(
        rl,
        "Pilih Nomor Barang (1-13): ",
        1,
        KATALOG_SATUAN.length
      );
      const itemTerpilih = KATALOG_SATUAN[kodeItem - 1];
      const jumlahPcs = await bacaAngkaPositif(
        rl,
        `Masukkan Jumlah ${itemTerpilih.namaItem} (pcs): `,
        true
      );

      const detail = hitungTarifSatuan(itemTerpilih, jenisPaket, jumlahPcs);
      daftarItem.push(detail);
      console.log(
        `[+] Ditambahkan: ${detail.namaLayanan} (${jumlahPcs} pcs) -> ${formatRupiah(
          detail.subtotal
        )}`
      );
    }

    tambahLagi = (
      await rl.question("\nTambah layanan/item lain dalam pesanan ini? (y/n): ")
    )
      .trim()
      .toLowerCase();
  } while (tambahLagi === "y");

  // Hitung total kuantitas dan total biaya keseluruhan
  let totalKuantitas = 0;
  let totalBayar = 0;
  for (const item of daftarItem) {
    totalKuantitas += item.kuantitas;
    totalBayar += item.subtotal;
  }

  const waktuSekarang = new Date();
  const noPesanan = generateNoPesanan(
    waktuSekarang,
    daftarPesanan,
    setNoPesanan
  );
  const tanggalPemesanan = formatTanggalWaktu(waktuSekarang);
  const estimasiPengambilan = hitungEstimasiPengambilan(
    waktuSekarang,
    jenisPaket
  );

  const pesananBaru: Pesanan = {
    noPesanan,
    namaPelanggan,
    tanggalPemesanan,
    estimasiPengambilan,
    kategori,
    jenisPaket,
    daftarItem,
    totalKuantitas: Number(totalKuantitas.toFixed(2)),
    totalBayar,
    status: "Antri",
  };

  simpanPesananKeSistem(pesananBaru);
  console.log("\n[SUKSES] Pesanan berhasil dicatat!");
  cetakNotaTransaksi(pesananBaru);
}

/**
 * FITUR 2: Update Status & Pengambilan Cucian
 * Alur Status: Antri -> Dicuci -> Disetrika -> Siap Diambil -> Selesai (Diambil)
 */
async function menuUpdateStatus(rl: readline.Interface): Promise<void> {
  console.log("\n--- [2] UPDATE STATUS & PENGAMBILAN CUCIAN ---");
  const kodeCari = (
    await bacaTeksWajib(rl, "Masukkan No. Pesanan (contoh: 231126-01): ")
  ).toUpperCase();

  // Pencarian cepat menggunakan Map
  const pesanan = mapPesanan.get(kodeCari);

  if (!pesanan) {
    console.log(`[!] Pesanan dengan nomor "${kodeCari}" tidak ditemukan.`);
    return;
  }

  console.log(`\nData Pesanan Ditemukan:`);
  console.log(`- No. Pesanan    : ${pesanan.noPesanan}`);
  console.log(`- Nama Pelanggan : ${pesanan.namaPelanggan}`);
  console.log(`- Layanan/Paket  : ${pesanan.kategori} (${pesanan.jenisPaket})`);
  console.log(`- Status Saat Ini: ${pesanan.status}`);

  if (pesanan.status === "Selesai (Diambil)") {
    console.log(
      "[INFO] Cucian ini sudah berstatus 'Selesai (Diambil)' dan tidak dapat diubah lagi."
    );
    return;
  }

  const indeksSekarang = ALUR_STATUS.indexOf(pesanan.status);
  const statusBerikutnya = ALUR_STATUS[indeksSekarang + 1];

  console.log(`\nStatus berikutnya adalah: [ ${statusBerikutnya} ]`);
  console.log("Pilih opsi pembaruan:");
  console.log(`1. Lanjutkan ke tahap berikutnya (${statusBerikutnya})`);
  console.log("2. Pilih manual status pengerjaan tertentu");
  console.log("0. Batal");

  const opsi = await bacaPilihanAngka(rl, "Pilihan (0-2): ", 0, 2);
  if (opsi === 0) {
    console.log("Pembaruan status dibatalkan.");
    return;
  }

  let statusTujuan: StatusPesanan = statusBerikutnya;

  if (opsi === 2) {
    console.log("\nDaftar Status Pengerjaan:");
    for (let i = 0; i < ALUR_STATUS.length; i++) {
      console.log(`${i + 1}. ${ALUR_STATUS[i]}`);
    }
    const pilihStatus = await bacaPilihanAngka(
      rl,
      "Pilih Status Tujuan (1-5): ",
      1,
      ALUR_STATUS.length
    );
    statusTujuan = ALUR_STATUS[pilihStatus - 1];
  }

  // Konfirmasi kecocokan No. Pesanan & Nama Pelanggan saat pengambilan barang
  if (statusTujuan === "Selesai (Diambil)") {
    console.log("\n--- KONFIRMASI SERAH TERIMA / PENGAMBILAN CUCIAN ---");
    console.log(
      "Untuk mencegah pakaian tertukar, verifikasi identitas pengambil:"
    );
    const konfirmasiNama = await bacaTeksWajib(
      rl,
      "Ketik ulang Nama Pelanggan sesuai nota: "
    );

    if (
      konfirmasiNama.toLowerCase() !==
      pesanan.namaPelanggan.trim().toLowerCase()
    ) {
      console.log(
        `[GAGAL] Nama pelanggan tidak cocok! (Tercatat: "${pesanan.namaPelanggan}"). Serah terima dibatalkan.`
      );
      return;
    }
  }

  pesanan.status = statusTujuan;
  mapPesanan.set(pesanan.noPesanan, pesanan);

  console.log(
    `\n[SUKSES] Status pesanan ${pesanan.noPesanan} a.n. ${pesanan.namaPelanggan} berhasil diperbarui menjadi: ${pesanan.status}`
  );
}

/**
 * FITUR 3: Lihat Daftar Pesanan dengan Filter
 */
async function menuLihatDaftarPesanan(rl: readline.Interface): Promise<void> {
  console.log("\n--- [3] LIHAT DAFTAR PESANAN ---");
  if (daftarPesanan.length === 0) {
    console.log("[INFO] Belum ada data pesanan yang tersimpan.");
    return;
  }

  console.log("Pilih Tampilan Filter:");
  console.log("1. Pesanan Aktif Saja (Belum Diambil)");
  console.log("2. Filter Berdasarkan Status Tertentu");
  console.log("3. Semua Riwayat Pesanan");

  const pilihFilter = await bacaPilihanAngka(rl, "Pilihan Filter (1-3): ", 1, 3);
  let hasilFilter: Pesanan[] = [];

  if (pilihFilter === 1) {
    // Menggunakan perulangan & continue untuk melewati pesanan yang sudah selesai
    for (const p of daftarPesanan) {
      if (p.status === "Selesai (Diambil)") {
        continue;
      }
      hasilFilter.push(p);
    }
  } else if (pilihFilter === 2) {
    console.log("\nPilih Status yang Dicari:");
    for (let i = 0; i < ALUR_STATUS.length; i++) {
      console.log(`${i + 1}. ${ALUR_STATUS[i]}`);
    }
    const idxStatus = await bacaPilihanAngka(rl, "Pilihan (1-5): ", 1, 5);
    const targetStatus = ALUR_STATUS[idxStatus - 1];
    hasilFilter = daftarPesanan.filter((p) => p.status === targetStatus);
  } else {
    hasilFilter = [...daftarPesanan];
  }

  if (hasilFilter.length === 0) {
    console.log("\n[INFO] Tidak ada pesanan yang sesuai dengan filter tersebut.");
    return;
  }

  console.log(
    "\n=========================================================================================================="
  );
  console.log(
    "No. Pesanan | Nama Pelanggan     | Jenis Paket       | Berat/Qty | Est. Pengambilan | Status"
  );
  console.log(
    "----------------------------------------------------------------------------------------------------------"
  );

  for (const p of hasilFilter) {
    const infoPaket = `${p.kategori} (${p.jenisPaket})`;
    const infoQty =
      p.kategori === "Kiloan"
        ? `${p.totalKuantitas} kg`
        : `${p.totalKuantitas} pcs`;

    console.log(
      `${p.noPesanan.padEnd(11, " ")} | ${p.namaPelanggan
        .slice(0, 18)
        .padEnd(18, " ")} | ${infoPaket.padEnd(17, " ")} | ${infoQty.padEnd(
        9,
        " "
      )} | ${p.estimasiPengambilan.padEnd(16, " ")} | ${p.status}`
    );
  }
  console.log(
    "=========================================================================================================="
  );
  console.log(`Menampilkan ${hasilFilter.length} pesanan.\n`);
}

/**
 * FITUR 4: Cari Pesanan berdasarkan No. Pesanan (DDMMYY-XX)
 */
async function menuCariPesanan(rl: readline.Interface): Promise<void> {
  console.log("\n--- [4] CARI PESANAN ---");
  const kataKunci = (
    await bacaTeksWajib(rl, "Masukkan No. Pesanan (misal: 231126-01): ")
  ).toUpperCase();

  const ditemukan = mapPesanan.get(kataKunci);

  if (!ditemukan) {
    console.log(
      `[!] Pesanan dengan No. Pesanan "${kataKunci}" tidak ditemukan di sistem.`
    );
    return;
  }

  console.log("\n[DITEMUKAN] Berikut detail lengkap nota dan status terakhir:");
  cetakNotaTransaksi(ditemukan);
}

/**
 * FITUR 5: Laporan Keuangan (Dashboard Pemilik Usaha)
 */
function menuLaporanKeuangan(): void {
  console.log("\n============================================================");
  console.log("         DASHBOARD LAPORAN KEUANGAN (PEMILIK USAHA)         ");
  console.log("============================================================");

  let totalTransaksi = daftarPesanan.length;
  let totalBeratKiloan = 0;
  let totalItemSatuan = 0;
  let totalPendapatan = 0;

  // Rincian pendapatan per jenis paket
  let pendapatanReguler = 0;
  let pendapatanFast = 0;
  let pendapatanExpress = 0;
  let pendapatanKilat = 0;

  // Hitung pesanan aktif vs selesai
  let jumlahAktif = 0;
  let jumlahSelesai = 0;

  for (const p of daftarPesanan) {
    totalPendapatan += p.totalBayar;

    if (p.kategori === "Kiloan") {
      totalBeratKiloan += p.totalKuantitas;
    } else {
      totalItemSatuan += p.totalKuantitas;
    }

    if (p.jenisPaket === "Reguler") {
      pendapatanReguler += p.totalBayar;
    } else if (p.jenisPaket === "Fast") {
      pendapatanFast += p.totalBayar;
    } else if (p.jenisPaket === "Express") {
      pendapatanExpress += p.totalBayar;
    } else if (p.jenisPaket === "Kilat") {
      pendapatanKilat += p.totalBayar;
    }

    if (p.status === "Selesai (Diambil)") {
      jumlahSelesai++;
    } else {
      jumlahAktif++;
    }
  }

  console.log(`Total Transaksi Masuk     : ${totalTransaksi} transaksi`);
  console.log(`  - Pesanan Aktif         : ${jumlahAktif} pesanan`);
  console.log(`  - Selesai (Diambil)     : ${jumlahSelesai} pesanan`);
  console.log(`Total Pelanggan Unik      : ${setPelangganUnik.size} pelanggan`);
  console.log(`Total Volume Kiloan       : ${totalBeratKiloan.toFixed(2)} kg`);
  console.log(`Total Volume Satuan       : ${totalItemSatuan} pcs`);
  console.log("------------------------------------------------------------");
  console.log("Rincian Pendapatan Berdasarkan Jenis Paket:");
  console.log(`  1. Paket Reguler        : ${formatRupiah(pendapatanReguler)}`);
  console.log(`  2. Paket Fast           : ${formatRupiah(pendapatanFast)}`);
  console.log(`  3. Paket Express        : ${formatRupiah(pendapatanExpress)}`);
  console.log(`  4. Paket Kilat          : ${formatRupiah(pendapatanKilat)}`);
  console.log("------------------------------------------------------------");
  console.log(`TOTAL PENDAPATAN (OMZET)  : ${formatRupiah(totalPendapatan)}`);
  console.log("============================================================\n");
}

// 6. INISIALISASI DATA CONTOH & PROGRAM UTAMA (MAIN LOOP)  

/**
 * Mengisi 2 data contoh awal agar fitur Lihat Daftar, Cari Pesanan,
 * Update Status, dan Laporan Keuangan dapat langsung diuji saat demo UAS.
 */
function muatDataAwal(): void {
  const sekarang = new Date();

  const item1 = hitungTarifKiloan(2, "Reguler", 3); // Cuci Setrika Reguler 3 kg = Rp 18.000
  const kode1 = generateNoPesanan(sekarang, daftarPesanan, setNoPesanan);
  simpanPesananKeSistem({
    noPesanan: kode1,
    namaPelanggan: "Budi Santoso",
    tanggalPemesanan: formatTanggalWaktu(sekarang),
    estimasiPengambilan: hitungEstimasiPengambilan(sekarang, "Reguler"),
    kategori: "Kiloan",
    jenisPaket: "Reguler",
    daftarItem: [item1],
    totalKuantitas: 3,
    totalBayar: item1.subtotal,
    status: "Siap Diambil",
  });

  const item2 = hitungTarifSatuan(KATALOG_SATUAN[5], "Kilat", 1); // Bed Cover Besar Kilat = Rp 50.000
  const kode2 = generateNoPesanan(sekarang, daftarPesanan, setNoPesanan);
  simpanPesananKeSistem({
    noPesanan: kode2,
    namaPelanggan: "Siti Aminah",
    tanggalPemesanan: formatTanggalWaktu(sekarang),
    estimasiPengambilan: hitungEstimasiPengambilan(sekarang, "Kilat"),
    kategori: "Satuan",
    jenisPaket: "Kilat",
    daftarItem: [item2],
    totalKuantitas: 1,
    totalBayar: item2.subtotal,
    status: "Dicuci",
  });
}

async function main(): Promise<void> {
  const rl = readline.createInterface({ input, output });

  let pilihanMenu = -1;

  // Menggunakan perulangan do...while agar menu tampil minimal sekali hingga user memilih 0 belajar commit
  do {
    console.log("============================================================");
    console.log("   SISTEM INFORMASI MANAJEMEN LAUNDRY KILOAN & SATUAN (CLI) ");
    console.log("              Razi Laundry & Dry Cleaning Service           ");
    console.log("============================================================");
    console.log("1. Tambah Pesanan Baru");
    console.log("2. Update Status & Pengambilan Cucian");
    console.log("3. Lihat Daftar Pesanan");
    console.log("4. Cari Pesanan (No. Pesanan)");
    console.log("5. Laporan Keuangan (Dashboard Pemilik)");
    console.log("0. Keluar");
    console.log("------------------------------------------------------------");

    pilihanMenu = await bacaPilihanAngka(rl, "Pilih Menu (0-5): ", 0, 5);

    switch (pilihanMenu) {
      case 1:
        await menuTambahPesanan(rl);
        break;
      case 2:
        await menuUpdateStatus(rl);
        break;
      case 3:
        await menuLihatDaftarPesanan(rl);
        break;
      case 4:
        await menuCariPesanan(rl);
        break;
      case 5:
        menuLaporanKeuangan();
        break;
      case 0:
        console.log("\nTerima kasih telah menggunakan Sistem Razi Laundry. Sampai jumpa!");
        break;
    }
  } while (pilihanMenu !== 0);

  rl.close();
}

main();