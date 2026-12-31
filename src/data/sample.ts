import type { Need, Urgency, Vulnerable } from "@/lib/types";

export const SAMPLE_CHAT = `[31/12/26, 07.02] Bu Rina: Assalamualaikum semua, semoga pagi ini aman.
[31/12/26, 07.05] Pak RW: Info BMKG: hujan lebat masih berpotensi sampai sore. Warga di bantaran sungai diminta waspada.
[31/12/26, 07.08] Relawan Fajar: Posko RW 05 sudah buka di balai warga. Yang butuh bantuan silakan datang langsung.
[31/12/26, 07.12] Yanti: Mohon bantu, nenek saya lansia umur 78 sakit sesak napas, obatnya habis. Kami di Kelapa Dua, Gading Serpong. Butuh obat segera. Hubungi 0812-3456-7890.
[31/12/26, 07.15] Sari: Nenek saya di Kelapa Dua juga sesak, obat habis. Butuh obat segera, lansia 78 tahun.
[31/12/26, 07.20] Budi: SEGERA! Air sudah naik ke atap, kami terjebak 6 orang di Cikokol. Ada bayi 8 bulan. Butuh evakuasi sekarang, air bersih dan makanan.
[31/12/26, 07.21] Dewi: Ya Allah semoga cepat ditolong
[31/12/26, 07.23] Kang Asep: Di Cikokol air makin tinggi, kami sekeluarga terjebak di lantai 2. Ada bayi. Tolong evakuasi segera.
[31/12/26, 07.28] Pak Dedi: Saya dengar relawan sudah bergerak ke Cikokol. Semoga aman.
[31/12/26, 07.35] Bu Tuti: Info: stok makanan di posko sudah cukup, donasi sudah kami terima. Terima kasih.
[31/12/26, 07.42] Yanti: Istri saya hamil 9 bulan, sudah mulas mau lahiran. Kami di Bintaro, butuh ambulance segera.
[31/12/26, 07.45] Sari: Kak, yang punya nomor ambulans share ya.
[31/12/26, 07.50] Relawan Fajar: Sudah kami hubungi puskesmas terdekat. Tim sedang menuju Bintaro.
[31/12/26, 08.05] Dewi: Pak RT, tetangga saya lansia lumpuh butuh kursi roda, rumahnya di Karawaci. Butuh bantuan evakuasi karena air masuk.
[31/12/26, 08.20] Bu Rina: Semoga hujan segera reda, kasihan warga Ciledug.
[31/12/26, 08.27] Kang Asep: Kami di Ciledug butuh air bersih dan makanan untuk 4 orang. Ada lansia di rumah, air PDAM mati sejak semalam. Ini NIK saya 3603012345678901 kalau perlu.
[31/12/26, 08.31] Pak Dedi: Ciledug, air bersih dan makanan untuk 4 orang, ada lansia. Air PDAM mati dari semalam, mohon bantuan.
[31/12/26, 08.40] Yanti: Di Kelapa Dua, bayi kami umur 5 bulan kehabisan susu dan popok. Mohon bantuan susu, popok, dan makanan. Rumah kami Blok C3 No. 12.
[31/12/26, 08.44] Bu Tuti: Stok susu bayi di posko masih ada, yang butuh silakan ambil.
[31/12/26, 08.50] Relawan Fajar: Untuk warga Kelapa Dua, pendaftaran relawan dibuka jam 10 di posko.
[31/12/26, 09.02] Budi: Listrik mati sejak 2 hari di Cipondoh, hp mati semua. Butuh genset atau power bank, anak saya belajar besok.
[31/12/26, 09.10] Sari: Hati-hati jalan depan Cipondoh banjir, mobil tidak bisa lewat.
[31/12/26, 09.18] Pak RW: Posko sudah siap menerima relawan tambahan. Yang butuh bantuan silakan datang.
[31/12/26, 09.25] Dewi: Kami mengungsi di Serpong, butuh air minum dan makanan untuk 8 orang. Ada 2 lansia dan 1 ibu hamil.
[31/12/26, 09.30] Bu Rina: Terima kasih relawan, sudah ada yang antar air minum ke Serpong.
[31/12/26, 09.36] Yanti: Anak saya demam tinggi dan muntah sejak semalam di Curug. Belum ada obat, mohon bantuannya.
[31/12/26, 09.42] Pak Dedi: Di Teluknaga stok makanan kami habis, butuh makanan untuk 3 orang.
[31/12/26, 09.50] Kang Asep: Open donasi untuk warga Cikokol, transfer ke rekening posko ya.
[31/12/26, 09.58] Bu Tuti: Mohon bantu, tetangga saya sakit keras dan butuh obat. Kami tidak tahu harus ke mana.
[31/12/26, 10.05] Relawan Fajar: Kak, alamat lengkapnya di mana? Nanti kami arahkan relawan.
[31/12/26, 10.12] Bu Tuti: Rumahnya di belakang masjid, tapi nama jalannya saya lupa.
[31/12/26, 10.18] Sari: Di Cikokol butuh air bersih untuk 5 orang, sumur kami keruh.
[31/12/26, 10.25] Budi: Info: jembatan Cikokol sudah bisa dilewati, air mulai surut.
[31/12/26, 10.33] Pak RW: Konsumsi relawan sudah tersedia di posko.
[31/12/26, 10.42] Dewi: Ada yang tahu apakah listrik di Cipondoh sudah nyala?
[31/12/26, 10.50] Yanti: Hati-hati, arus sungai di Curug deras sekali. Jangan mendekat.
[31/12/26, 11.02] Kang Asep: Mohon doa untuk warga kami. Semoga segera surut.
[31/12/26, 11.10] Bu Rina: Terima kasih info, semoga lekas membaik.
[31/12/26, 11.20] Sari: Yang butuh air bersih silakan hubungi posko kelurahan.
[31/12/26, 11.32] Budi: Update: korban banjir di Cikokol sudah dievakuasi semua ke balai warga.
[31/12/26, 11.45] Relawan Fajar: Rekap relawan shift siang sudah kami kirim di grup.
[31/12/26, 12.02] Pak Dedi: Di Ciledug ada 2 keluarga mengungsi di masjid, butuh selimut dan pakaian untuk anak-anak.
[31/12/26, 12.08] Bu Tuti: Posko Kelapa Dua butuh relawan untuk sortir donasi, mohon bantuannya.
[31/12/26, 12.15] Yanti: Untuk warga Curug yang butuh air bersih, sudah ada mobil tangki di lapangan.
[31/12/26, 12.22] Kang Asep: Kami di Cikokol butuh air bersih, sudah 2 hari tidak ada air.
[31/12/26, 12.30] Bu Rina: Terima kasih banyak untuk semua relawan yang sudah membantu.
[31/12/26, 12.38] Relawan Fajar: Donasi sudah disalurkan ke posko Cikokol dan Serpong.
[31/12/26, 12.45] Sari: Semoga besok sudah tidak hujan lagi.
[31/12/26, 12.52] Pak RW: Rapat koordinasi relawan malam ini jam 19.00 di posko.
[31/12/26, 13.02] Dewi: Mohon doa, semoga semua warga kita dilindungi.`;

export interface DatasetLabel {
  messageId: string;
  is_report: boolean;
  incident?: string;
  urgency?: Urgency;
  needs?: Need[];
  vulnerable?: Vulnerable[];
  people_count?: number;
  kelurahan?: string;
  kecamatan?: string;
}

// Hand-labeled subset (~29 of 51 messages) used by `npm run eval`.
export const LABELS: DatasetLabel[] = [
  { messageId: "m1", is_report: false },
  { messageId: "m2", is_report: false },
  { messageId: "m4", is_report: true, incident: "inc-a", urgency: "immediate", needs: ["medical", "medicine"], vulnerable: ["elderly", "ill"], kelurahan: "Kelapa Dua", kecamatan: "Kelapa Dua" },
  { messageId: "m5", is_report: true, incident: "inc-a", urgency: "immediate", needs: ["medical", "medicine"], vulnerable: ["elderly", "ill"], kelurahan: "Kelapa Dua", kecamatan: "Kelapa Dua" },
  { messageId: "m6", is_report: true, incident: "inc-b", urgency: "immediate", needs: ["evacuation", "clean_water", "food"], vulnerable: ["infant_child"], people_count: 6, kelurahan: "Cikokol", kecamatan: "Tangerang" },
  { messageId: "m8", is_report: true, incident: "inc-b", urgency: "immediate", needs: ["evacuation", "shelter"], vulnerable: ["infant_child"], kelurahan: "Cikokol", kecamatan: "Tangerang" },
  { messageId: "m9", is_report: false },
  { messageId: "m11", is_report: true, incident: "inc-d", urgency: "immediate", needs: ["medical"], vulnerable: ["pregnant"], kelurahan: "Pondok Aren", kecamatan: "Pondok Aren" },
  { messageId: "m14", is_report: true, incident: "inc-e", urgency: "urgent", needs: ["evacuation"], vulnerable: ["elderly", "disability"], kelurahan: "Karawaci", kecamatan: "Karawaci" },
  { messageId: "m15", is_report: false },
  { messageId: "m16", is_report: true, incident: "inc-c", urgency: "urgent", needs: ["clean_water", "food"], vulnerable: ["elderly"], people_count: 4, kelurahan: "Ciledug", kecamatan: "Ciledug" },
  { messageId: "m17", is_report: true, incident: "inc-c", urgency: "urgent", needs: ["clean_water", "food"], vulnerable: ["elderly"], people_count: 4, kelurahan: "Ciledug", kecamatan: "Ciledug" },
  { messageId: "m18", is_report: true, incident: "inc-f", urgency: "urgent", needs: ["food", "clothing"], vulnerable: ["infant_child"], kelurahan: "Kelapa Dua", kecamatan: "Kelapa Dua" },
  { messageId: "m19", is_report: false },
  { messageId: "m20", is_report: false },
  { messageId: "m21", is_report: true, incident: "inc-g", urgency: "routine", needs: ["electricity", "communication"], vulnerable: ["infant_child"], kelurahan: "Cipondoh", kecamatan: "Cipondoh" },
  { messageId: "m22", is_report: false },
  { messageId: "m24", is_report: true, incident: "inc-h", urgency: "urgent", needs: ["shelter", "clean_water", "food"], vulnerable: ["elderly", "pregnant"], people_count: 8, kelurahan: "Serpong", kecamatan: "Serpong" },
  { messageId: "m25", is_report: false },
  { messageId: "m26", is_report: true, incident: "inc-i", urgency: "urgent", needs: ["medical", "medicine"], vulnerable: ["infant_child", "ill"], kelurahan: "Curug", kecamatan: "Curug" },
  { messageId: "m27", is_report: true, incident: "inc-j", urgency: "routine", needs: ["food"], people_count: 3, kelurahan: "Teluknaga", kecamatan: "Teluknaga" },
  { messageId: "m29", is_report: true, incident: "inc-l", urgency: "urgent", needs: ["medical", "medicine"], vulnerable: ["ill"] },
  { messageId: "m32", is_report: true, incident: "inc-m", urgency: "urgent", needs: ["clean_water"], people_count: 5, kelurahan: "Cikokol", kecamatan: "Tangerang" },
  { messageId: "m34", is_report: false },
  { messageId: "m39", is_report: false },
  { messageId: "m42", is_report: true, incident: "inc-n", urgency: "urgent", needs: ["shelter", "clothing"], vulnerable: ["infant_child"], kelurahan: "Ciledug", kecamatan: "Ciledug" },
  { messageId: "m43", is_report: false },
  { messageId: "m45", is_report: true, incident: "inc-m", urgency: "urgent", needs: ["clean_water"], kelurahan: "Cikokol", kecamatan: "Tangerang" },
  { messageId: "m48", is_report: false },
];
