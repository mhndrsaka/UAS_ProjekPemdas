import * as readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

// struktur tipe data pesanan laundry
type JenisPaket = "Reguler" | "Fast" | "Express" | "Kilat";
type KategoriLayanan = "Kiloan" | "Satuan";
type StatusPesanan =
  | "Antri"
  | "Proses"
  | "Selesai"
  | "Diambil";

type MenuItemSatuan = {
  kode: number;
  namaItem: string;
  hargaReguler: number;
};

type DetailItemPesanan = {
  namaLayanan: string;
  kuantitas: number;
  satuan: "kg" | "pcs";
  hargaDasar: number;
  subtotal: number;
  keterangan?: string;
};

type Pesanan = {
  noPesanan: string;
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

// katalog harga satuan (patokan harga reguler, paket kilat dikali 2)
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

// urutan tahapan status cucian
const ALUR_STATUS: StatusPesanan[] = [
  "Antri",
  "Proses",
  "Selesai",
  "Diambil",
];

// penyimpanan data transaksi selama aplikasi berjalan
const daftarPesanan: Pesanan[] = [];
const mapPesanan: Map<string, Pesanan> = new Map();
const setNoPesanan: Set<string> = new Set();
const setPelangganUnik: Set<string> = new Set();

// helper format rupiah dan tanggal
function formatRupiah(nominal: number): string {
  return "Rp " + Math.round(nominal).toLocaleString("id-ID");
}

function formatTanggalWaktu(tanggal: Date): string {
  const dd = String(tanggal.getDate()).padStart(2, "0");
  const mm = String(tanggal.getMonth() + 1).padStart(2, "0");
  const yyyy = tanggal.getFullYear();
  const jam = String(tanggal.getHours()).padStart(2, "0");
  const menit = String(tanggal.getMinutes()).padStart(2, "0");
  return ${dd}/${mm}/${yyyy} ${jam}:${menit};
}

// buat nomor pesanan unik otomatis format DDMMYY-XX (contoh: 241126-01)
function generateNoPesanan(
  tanggal: Date,
  riwayat: Pesanan[],
  kodeTerdaftar: Set<string>
): string {
  const dd = String(tanggal.getDate()).padStart(2, "0");
  const mm = String(tanggal.getMonth() + 1).padStart(2, "0");
  const yy = String(tanggal.getFullYear()).slice(-2);
  const prefixTanggal = ${dd}${mm}${yy};

  let urutanHarian = 1;
  for (const p of riwayat) {
    if (p.noPesanan.startsWith(prefixTanggal)) {
      urutanHarian++;
    }
  }

  let nomorBaru = ${prefixTanggal}-${String(urutanHarian).padStart(2, "0")};

  // pastikan nomor belum terpakai
  while (kodeTerdaftar.has(nomorBaru)) {
    urutanHarian++;
    nomorBaru = ${prefixTanggal}-${String(urutanHarian).padStart(2, "0")};
  }

  return nomorBaru;
}

// hitung jadwal selesai: reguler +3 hari, fast +2 hari, express +1 hari, kilat +6 jam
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
    estimasi.setHours(estimasi.getHours() + 6);
  }

  return formatTanggalWaktu(estimasi);
}

// hitung tarif satuan (paket kilat = 2x harga reguler)
function hitungTarifSatuan(
  item: MenuItemSatuan,
  paket: JenisPaket,
  jumlahPcs: number
): DetailItemPesanan {
  const pengaliKilat = paket === "Kilat" ? 2 : 1;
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

