import type { RegionPack } from "./regions";
import type { Need, Urgency, Vulnerable } from "@/lib/types";

export interface DatasetLabel {
  messageId: string;
  is_report: boolean;
  incident?: string;
  urgency?: Urgency;
  needs?: Need[];
  vulnerable?: Vulnerable[];
  people_count?: number;
  area?: string;
  district?: string;
}

export interface ChatSample {
  id: RegionPack["id"];
  label: string;
  language: string;
  context: string;
  packId: RegionPack["id"];
  timeZone: string;
  chat: string;
  labels: DatasetLabel[];
  /** Evaluation clock: a little after the last message in this chat. */
  now: string;
}

const TANGERANG_CHAT = `[31/12/26, 07.02] Bu Rina: Assalamualaikum semua, semoga pagi ini aman.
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

// Hand-labeled subset (~29 of 51 messages).
const TANGERANG_LABELS: DatasetLabel[] = [
  { messageId: "m1", is_report: false },
  { messageId: "m2", is_report: false },
  { messageId: "m4", is_report: true, incident: "inc-a", urgency: "immediate", needs: ["medical", "medicine"], vulnerable: ["elderly", "ill"], area: "Kelapa Dua", district: "Kelapa Dua" },
  { messageId: "m5", is_report: true, incident: "inc-a", urgency: "immediate", needs: ["medical", "medicine"], vulnerable: ["elderly", "ill"], area: "Kelapa Dua", district: "Kelapa Dua" },
  { messageId: "m6", is_report: true, incident: "inc-b", urgency: "immediate", needs: ["evacuation", "clean_water", "food"], vulnerable: ["infant_child"], people_count: 6, area: "Cikokol", district: "Tangerang" },
  { messageId: "m8", is_report: true, incident: "inc-b", urgency: "immediate", needs: ["evacuation", "shelter"], vulnerable: ["infant_child"], area: "Cikokol", district: "Tangerang" },
  { messageId: "m9", is_report: false },
  { messageId: "m11", is_report: true, incident: "inc-d", urgency: "immediate", needs: ["medical"], vulnerable: ["pregnant"], area: "Pondok Aren", district: "Pondok Aren" },
  { messageId: "m14", is_report: true, incident: "inc-e", urgency: "urgent", needs: ["evacuation"], vulnerable: ["elderly", "disability"], area: "Karawaci", district: "Karawaci" },
  { messageId: "m15", is_report: false },
  { messageId: "m16", is_report: true, incident: "inc-c", urgency: "urgent", needs: ["clean_water", "food"], vulnerable: ["elderly"], people_count: 4, area: "Ciledug", district: "Ciledug" },
  { messageId: "m17", is_report: true, incident: "inc-c", urgency: "urgent", needs: ["clean_water", "food"], vulnerable: ["elderly"], people_count: 4, area: "Ciledug", district: "Ciledug" },
  { messageId: "m18", is_report: true, incident: "inc-f", urgency: "urgent", needs: ["food", "clothing"], vulnerable: ["infant_child"], area: "Kelapa Dua", district: "Kelapa Dua" },
  { messageId: "m19", is_report: false },
  { messageId: "m20", is_report: false },
  { messageId: "m21", is_report: true, incident: "inc-g", urgency: "routine", needs: ["electricity", "communication"], vulnerable: ["infant_child"], area: "Cipondoh", district: "Cipondoh" },
  { messageId: "m22", is_report: false },
  { messageId: "m24", is_report: true, incident: "inc-h", urgency: "urgent", needs: ["shelter", "clean_water", "food"], vulnerable: ["elderly", "pregnant"], people_count: 8, area: "Serpong", district: "Serpong" },
  { messageId: "m25", is_report: false },
  { messageId: "m26", is_report: true, incident: "inc-i", urgency: "urgent", needs: ["medical", "medicine"], vulnerable: ["infant_child", "ill"], area: "Curug", district: "Curug" },
  { messageId: "m27", is_report: true, incident: "inc-j", urgency: "urgent", needs: ["food"], people_count: 3, area: "Teluknaga", district: "Teluknaga" },
  { messageId: "m29", is_report: true, incident: "inc-l", urgency: "urgent", needs: ["medical", "medicine"], vulnerable: ["ill"] },
  { messageId: "m32", is_report: true, incident: "inc-m", urgency: "urgent", needs: ["clean_water"], people_count: 5, area: "Cikokol", district: "Tangerang" },
  { messageId: "m34", is_report: false },
  { messageId: "m39", is_report: false },
  { messageId: "m42", is_report: true, incident: "inc-n", urgency: "urgent", needs: ["shelter", "clothing"], vulnerable: ["infant_child"], area: "Ciledug", district: "Ciledug" },
  { messageId: "m43", is_report: false },
  { messageId: "m45", is_report: true, incident: "inc-m", urgency: "urgent", needs: ["clean_water"], area: "Cikokol", district: "Tangerang" },
  { messageId: "m48", is_report: false },
];

// Mumbai housing-society group during the August 2025 monsoon.
const MUMBAI_CHAT = `[21/08/25, 07.02] Priya: Good morning everyone. IMD has issued a red alert for Mumbai today. Please stay indoors and avoid going out unless necessary.
[21/08/25, 07.05] Ramesh: Info: BMC has opened a relief camp at the school near Sion. Anyone who needs shelter can go there.
[21/08/25, 07.10] Ayesha: Our building in Kurla East is flooded. Water is rising on the ground floor. My elderly mother is 78 and can't walk. We need evacuation now.
[21/08/25, 07.13] Ayesha: Kurla East, our ground floor is flooded and water is rising. My elderly mother is 78 and cannot walk. We need evacuation now.
[21/08/25, 07.18] Farhan: Team is on the way to Kurla East. Please keep your phones charged.
[21/08/25, 07.20] Meera: Sion, our flat has no clean water since last night. We are running out of drinking water. Two children and my elderly father are here. Need water urgently.
[21/08/25, 07.24] Rohan: Sion East, no water in our building since last night. We are running out of drinking water for two children and my elderly father. Need water urgently.
[21/08/25, 07.28] Priya: Update: the relief camp at Sion school is open and volunteers are distributing food packets. Please collect from the gate.
[21/08/25, 07.31] Imran: Dharavi, our roof collapsed after the rain. We are trapped inside with two children. Please rescue us, water is rising.
[21/08/25, 07.34] Sunita: Our roof collapsed in Dharavi. We are trapped inside with two children and water is rising. Please rescue us.
[21/08/25, 07.38] Farhan: Rescue team has reached Dharavi. Please stay safe and do not go near the collapsed building.
[21/08/25, 07.42] Kavita: Bandra West, my 6-month-old baby has high fever and is vomiting since last night. We have no medicine and cannot reach a doctor. Please help.
[21/08/25, 07.47] Deepak: We got medicine from the camp yesterday. Thank you volunteers.
[21/08/25, 07.50] Kavita: Also we are out of baby formula and diapers. Can someone help with food and clothes for the baby?
[21/08/25, 07.55] Ramesh: Any update on water supply in Kurla? Our taps are still dry.
[21/08/25, 08.02] Ayesha: Update: our building in Kurla East has been evacuated. We are safe at the relief camp now. Thank you.
[21/08/25, 08.10] Meera: Sion, my husband is a diabetic and his insulin is finished. We need insulin from a pharmacy, please help.
[21/08/25, 08.15] Rohan: Sion East, my father is diabetic and his insulin is finished. We need insulin, please help.
[21/08/25, 08.20] Priya: Announcement: a tanker of drinking water will be at Sion school at 11 am. Please bring your own containers.
[21/08/25, 08.28] Sunita: Andheri East, our society power is out since morning and our phones are dead. My son has an online class tomorrow and needs a charger. Please help.
[21/08/25, 08.35] Deepak: Note: a small generator is available at the Andheri East society office for anyone who needs to charge a phone.
[21/08/25, 08.40] Imran: Dharavi, my mother has hypertension and her blood pressure tablets are finished. We have no medicine and the clinic is closed. Please help.
[21/08/25, 08.46] Farhan: Dharavi families have been moved to the relief camp. We still need blankets and clothes for children here.
[21/08/25, 08.52] Priya: Reminder: please do not walk through flooded roads near Sion station. Stay safe.
[21/08/25, 08.58] Kavita: Bandra West, water is rising on our ground floor and my elderly father uses a wheelchair. We cannot get out. Please help us evacuate now.
[21/08/25, 09.05] Farhan: Volunteers are on the way to Bandra West. Please keep the gate open.
[21/08/25, 09.12] Ramesh: Kurla, there is no electricity in our lane and our phone is dead. We need a generator or power bank.
[21/08/25, 09.18] Deepak: Does anyone know when the trains will start on the Central Line?
[21/08/25, 09.25] Meera: Thank you all for the food and water. We are safe now.
[21/08/25, 09.30] Rohan: Info: a mobile medical van is at Sion East at 12 pm for checkups.
[21/08/25, 09.42] Deepak: I heard the water tanker at Sion school is delayed. Any update?
[21/08/25, 09.48] Sunita: Our power is still out in Andheri East and our phones are dead. My son has an online class tomorrow and needs a charger. Please help.
[21/08/25, 09.55] Priya: Announcement: donations for the Sion relief camp can be dropped at the community hall until 5 pm.
[21/08/25, 10.02] Imran: Dharavi, there is no food in our house and we have not received any rations. We need food for 4 people.
[21/08/25, 10.10] Farhan: Food packets will be distributed at Dharavi camp at 1 pm. Please collect after 1 pm.
[21/08/25, 10.15] Priya: Thank you everyone. Please stay safe.`;

const MUMBAI_LABELS: DatasetLabel[] = [
  { messageId: "m1", is_report: false },
  { messageId: "m2", is_report: false },
  { messageId: "m3", is_report: true, incident: "inc-kurla-evac", urgency: "immediate", needs: ["evacuation"], vulnerable: ["elderly", "disability"], area: "Kurla", district: "Mumbai Suburban" },
  { messageId: "m4", is_report: true, incident: "inc-kurla-evac", urgency: "immediate", needs: ["evacuation"], vulnerable: ["elderly", "disability"], area: "Kurla", district: "Mumbai Suburban" },
  { messageId: "m5", is_report: false },
  { messageId: "m6", is_report: true, incident: "inc-sion-water", urgency: "urgent", needs: ["clean_water"], vulnerable: ["infant_child", "elderly"], area: "Sion", district: "Mumbai City" },
  { messageId: "m7", is_report: true, incident: "inc-sion-water", urgency: "urgent", needs: ["clean_water"], vulnerable: ["infant_child", "elderly"], area: "Sion", district: "Mumbai City" },
  { messageId: "m8", is_report: false },
  { messageId: "m9", is_report: true, incident: "inc-dharavi-roof", urgency: "immediate", needs: ["evacuation", "shelter"], vulnerable: ["infant_child"], area: "Dharavi", district: "Mumbai City" },
  { messageId: "m10", is_report: true, incident: "inc-dharavi-roof", urgency: "immediate", needs: ["evacuation", "shelter"], vulnerable: ["infant_child"], area: "Dharavi", district: "Mumbai City" },
  { messageId: "m11", is_report: false },
  { messageId: "m12", is_report: true, incident: "inc-bandra-baby", urgency: "urgent", needs: ["medical", "medicine"], vulnerable: ["infant_child", "ill"], area: "Bandra", district: "Mumbai Suburban" },
  { messageId: "m13", is_report: false },
  { messageId: "m14", is_report: true, incident: "inc-bandra-supplies", urgency: "urgent", needs: ["food", "clothing"], vulnerable: ["infant_child"] },
  { messageId: "m15", is_report: false },
  { messageId: "m16", is_report: false },
  { messageId: "m17", is_report: true, incident: "inc-sion-insulin", urgency: "urgent", needs: ["medicine"], vulnerable: ["ill"], area: "Sion", district: "Mumbai City" },
  { messageId: "m18", is_report: true, incident: "inc-sion-insulin", urgency: "urgent", needs: ["medicine"], vulnerable: ["ill"], area: "Sion", district: "Mumbai City" },
  { messageId: "m19", is_report: false },
  { messageId: "m20", is_report: true, incident: "inc-andheri-power", urgency: "routine", needs: ["electricity", "communication"], area: "Andheri", district: "Mumbai Suburban" },
  { messageId: "m21", is_report: false },
  { messageId: "m22", is_report: true, incident: "inc-dharavi-meds", urgency: "urgent", needs: ["medical", "medicine"], vulnerable: ["ill"], area: "Dharavi", district: "Mumbai City" },
  { messageId: "m23", is_report: true, incident: "inc-dharavi-blankets", urgency: "urgent", needs: ["clothing", "shelter"], vulnerable: ["infant_child"], area: "Dharavi", district: "Mumbai City" },
  { messageId: "m24", is_report: false },
  { messageId: "m25", is_report: true, incident: "inc-bandra-evac", urgency: "immediate", needs: ["evacuation"], vulnerable: ["elderly", "disability"], area: "Bandra", district: "Mumbai Suburban" },
  { messageId: "m26", is_report: false },
  { messageId: "m27", is_report: true, incident: "inc-kurla-power", urgency: "urgent", needs: ["electricity", "communication"], area: "Kurla", district: "Mumbai Suburban" },
  { messageId: "m28", is_report: false },
  { messageId: "m29", is_report: false },
  { messageId: "m30", is_report: false },
  { messageId: "m31", is_report: false },
  { messageId: "m32", is_report: true, incident: "inc-andheri-power", urgency: "routine", needs: ["electricity", "communication"], area: "Andheri", district: "Mumbai Suburban" },
  { messageId: "m33", is_report: false },
  { messageId: "m34", is_report: true, incident: "inc-dharavi-food", urgency: "urgent", needs: ["food"], people_count: 4, area: "Dharavi", district: "Mumbai City" },
  { messageId: "m35", is_report: false },
  { messageId: "m36", is_report: false },
];

// Valencia neighbours' group during the DANA floods (30 October 2024).
const VALENCIA_CHAT = `[30/10/24, 08.02] Lucía: Buenos días a todos. La AEMET mantiene el aviso rojo por lluvias. Por favor, no salgan de casa si no es necesario.
[30/10/24, 08.05] Andrés: Información: el ayuntamiento ha habilitado un punto de acopio en el pabellón de Paiporta para donaciones.
[30/10/24, 08.10] Carmen: En Paiporta el agua sube y estamos atrapados en el segundo piso con dos niños. Necesitamos evacuación ahora, el agua está subiendo. Por favor, auxilio.
[30/10/24, 08.14] José: Paiporta, estamos atrapados en el segundo piso con dos niños y el agua está subiendo. Necesitamos evacuación ahora.
[30/10/24, 08.18] Vecino: El equipo de rescate ya ha llegado a Paiporta. Por favor, manténganse en casa.
[30/10/24, 08.22] María: En Catarroja llevamos dos días sin agua potable. Somos cuatro personas y no tenemos agua para beber. Necesitamos agua limpia urgente.
[30/10/24, 08.27] Pedro: Catarroja, no tenemos agua potable desde ayer. Somos cuatro personas y necesitamos agua limpia.
[30/10/24, 08.32] Ana: En Alfafar mi abuela de 82 años está enferma y no tiene medicinas. Necesita insulina y no podemos salir. Por favor, ayuda.
[30/10/24, 08.37] Luis: Alfafar, mi abuela tiene 82 años, está enferma y necesita insulina. No tenemos medicinas, por favor, ayuda.
[30/10/24, 08.42] Voluntaria: Ya han llegado medicinas al centro de salud de Alfafar. Por favor, no vayan todos a la vez.
[30/10/24, 08.47] Rosa: En Sedaví necesitamos pañales y leche para un bebé de 4 meses. También ropa y mantas.
[30/10/24, 08.52] Jorge: Sedaví, un bebé de 4 meses necesita leche, pañales, ropa y mantas. Por favor, necesitamos ayuda.
[30/10/24, 08.57] Voluntaria: El punto de acopio de Sedaví tiene leche y pañales disponibles. Pueden pasar a recogerlos.
[30/10/24, 09.02] Carlos: En Benetússer mi padre es discapacitado y usa silla de ruedas. El agua entró en casa y no puede caminar. Necesitamos evacuar ahora mismo, por favor, socorro.
[30/10/24, 09.07] Lucía: Benetússer, mi padre usa silla de ruedas y no puede caminar. Necesitamos evacuar ahora mismo, socorro.
[30/10/24, 09.12] Andrés: En Mislata no hay luz en todo el barrio y los teléfonos están sin batería. Necesitamos un generador o una batería portátil para cargar el móvil.
[30/10/24, 09.17] Voluntaria: En Mislata hay un generador disponible en la plaza para cargar móviles.
[30/10/24, 09.22] Carmen: En Picanya el agua sube por la calle y estamos atrapados en el tejado con mi abuelo de 80 años. Necesitamos rescate urgente.
[30/10/24, 09.27] Pedro: Picanya, estamos atrapados en el tejado con mi abuelo de 80 años y el agua sube. Necesitamos rescate urgente.
[30/10/24, 09.32] María: El agua ha bajado en Picanya. Los bomberos ya han evacuado a varias familias. Gracias.
[30/10/24, 09.37] Rosa: En Torrent mi hijo tiene fiebre alta y está vomitando. No tenemos medicamentos y el médico no puede venir. Necesitamos ayuda.
[30/10/24, 09.42] Carlos: En Torrent mi hija tiene fiebre y está vomitando. No tenemos medicamentos. Necesitamos ayuda, por favor.
[30/10/24, 09.47] Andrés: En Alfafar necesitamos comida y agua para una familia con dos ancianos. No hay comida en casa.
[30/10/24, 09.52] Luis: En Alfafar se necesitan voluntarios para repartir comida.
[30/10/24, 09.57] Jorge: En Xirivella los ancianos del edificio llevan dos días sin luz y sin agua. Necesitamos ayuda.
[30/10/24, 10.02] Voluntaria: Ya hay un punto de agua potable en Xirivella. Pueden llenar garrafas.
[30/10/24, 10.07] Carmen: En Paiporta necesitamos comida y mantas para una familia con dos niños pequeños.
[30/10/24, 10.12] Lucía: Paiporta, somos una familia con dos niños pequeños y necesitamos comida y mantas.
[30/10/24, 10.17] Voluntaria: En Paiporta se repartirán mantas y comida esta tarde en el pabellón.
[30/10/24, 10.22] José: Información: la carretera de Paiporta a Torrent está cortada. No hay paso.
[30/10/24, 10.27] Pedro: ¿Alguien sabe si ya volvió la luz en Mislata?
[30/10/24, 10.32] María: Gracias a todos los voluntarios. Por favor, no se acerquen a los garajes inundados.`;

const VALENCIA_LABELS: DatasetLabel[] = [
  { messageId: "m1", is_report: false },
  { messageId: "m2", is_report: false },
  { messageId: "m3", is_report: true, incident: "inc-paiporta-roof", urgency: "immediate", needs: ["evacuation", "shelter"], vulnerable: ["infant_child"], area: "Paiporta", district: "Horta Sud" },
  { messageId: "m4", is_report: true, incident: "inc-paiporta-roof", urgency: "immediate", needs: ["evacuation", "shelter"], vulnerable: ["infant_child"], area: "Paiporta", district: "Horta Sud" },
  { messageId: "m5", is_report: false },
  { messageId: "m6", is_report: true, incident: "inc-catarroja-water", urgency: "urgent", needs: ["clean_water"], people_count: 4, area: "Catarroja", district: "Horta Sud" },
  { messageId: "m7", is_report: true, incident: "inc-catarroja-water", urgency: "urgent", needs: ["clean_water"], people_count: 4, area: "Catarroja", district: "Horta Sud" },
  { messageId: "m8", is_report: true, incident: "inc-alfafar-insulin", urgency: "urgent", needs: ["evacuation", "medical", "medicine"], vulnerable: ["elderly", "ill"], area: "Alfafar", district: "Horta Sud" },
  { messageId: "m9", is_report: true, incident: "inc-alfafar-insulin", urgency: "urgent", needs: ["medical", "medicine"], vulnerable: ["elderly", "ill"], area: "Alfafar", district: "Horta Sud" },
  { messageId: "m10", is_report: false },
  { messageId: "m11", is_report: true, incident: "inc-sedavi-baby", urgency: "urgent", needs: ["food", "clothing"], vulnerable: ["infant_child"], area: "Sedaví", district: "Horta Sud" },
  { messageId: "m12", is_report: true, incident: "inc-sedavi-baby", urgency: "urgent", needs: ["food", "clothing"], vulnerable: ["infant_child"], area: "Sedaví", district: "Horta Sud" },
  { messageId: "m13", is_report: false },
  { messageId: "m14", is_report: true, incident: "inc-benetusser-evac", urgency: "immediate", needs: ["evacuation"], vulnerable: ["disability"], area: "Benetússer", district: "Horta Sud" },
  { messageId: "m15", is_report: true, incident: "inc-benetusser-evac", urgency: "immediate", needs: ["evacuation"], vulnerable: ["disability"], area: "Benetússer", district: "Horta Sud" },
  { messageId: "m16", is_report: true, incident: "inc-mislata-power", urgency: "urgent", needs: ["electricity", "communication"], area: "Mislata", district: "Horta Sud" },
  { messageId: "m17", is_report: false },
  { messageId: "m18", is_report: true, incident: "inc-picanya-roof", urgency: "immediate", needs: ["evacuation", "shelter"], vulnerable: ["elderly"], area: "Picanya", district: "Horta Sud" },
  { messageId: "m19", is_report: true, incident: "inc-picanya-roof", urgency: "immediate", needs: ["evacuation", "shelter"], vulnerable: ["elderly"], area: "Picanya", district: "Horta Sud" },
  { messageId: "m20", is_report: false },
  { messageId: "m21", is_report: true, incident: "inc-torrent-fever", urgency: "urgent", needs: ["medical", "medicine"], vulnerable: ["infant_child", "ill"], area: "Torrent", district: "Horta Sud" },
  { messageId: "m22", is_report: true, incident: "inc-torrent-fever", urgency: "urgent", needs: ["medical", "medicine"], vulnerable: ["infant_child", "ill"], area: "Torrent", district: "Horta Sud" },
  { messageId: "m23", is_report: true, incident: "inc-alfafar-food", urgency: "urgent", needs: ["clean_water", "food"], vulnerable: ["elderly"], area: "Alfafar", district: "Horta Sud" },
  { messageId: "m24", is_report: false },
  { messageId: "m25", is_report: true, incident: "inc-xirivella-power", urgency: "urgent", needs: ["electricity", "clean_water"], vulnerable: ["elderly"], area: "Xirivella", district: "Horta Sud" },
  { messageId: "m26", is_report: false },
  { messageId: "m27", is_report: true, incident: "inc-paiporta-supplies", urgency: "urgent", needs: ["food", "clothing"], vulnerable: ["infant_child"], area: "Paiporta", district: "Horta Sud" },
  { messageId: "m28", is_report: true, incident: "inc-paiporta-supplies", urgency: "urgent", needs: ["food", "clothing"], vulnerable: ["infant_child"], area: "Paiporta", district: "Horta Sud" },
  { messageId: "m29", is_report: false },
  { messageId: "m30", is_report: false },
  { messageId: "m31", is_report: false },
  { messageId: "m32", is_report: false },
];

export const SAMPLE_CHATS: ChatSample[] = [
  {
    id: "tangerang",
    label: "Tangerang, Indonesia",
    language: "Indonesian",
    context: "Flooding in Tangerang Raya, December 2026 — 50 synthetic messages",
    packId: "tangerang",
    timeZone: "Asia/Jakarta",
    chat: TANGERANG_CHAT,
    labels: TANGERANG_LABELS,
    now: "2026-12-31T06:00:00.000Z",
  },
  {
    id: "mumbai",
    label: "Mumbai, India",
    language: "English",
    context: "August 2025 monsoon — 1,025 mm at Santa Cruz by 21 Aug; 35% of residents live within 250 m of a chronic flood hotspot",
    packId: "mumbai",
    timeZone: "Asia/Kolkata",
    chat: MUMBAI_CHAT,
    labels: MUMBAI_LABELS,
    now: "2025-08-21T05:30:00.000Z",
  },
  {
    id: "valencia",
    label: "Valencia, Spain",
    language: "Spanish",
    context: "DANA floods, 30 October 2024 — 36 synthetic messages from the Horta Sud towns",
    packId: "valencia",
    timeZone: "Europe/Madrid",
    chat: VALENCIA_CHAT,
    labels: VALENCIA_LABELS,
    now: "2024-10-30T11:00:00.000Z",
  },
];

/** First sample, kept for scripts that predate the sample picker. */
export const SAMPLE_CHAT = SAMPLE_CHATS[0].chat;
export const LABELS = SAMPLE_CHATS[0].labels;
