import { findLocation } from "./gazetteer";
import type { Need, Report, Urgency, Vulnerable, WaMessage } from "./types";

export function cleanText(text: string): string {
  return text
    .replace(/\[(?:PHONE|EMAIL|ID_NUMBER|HOUSE_NO|NAME|MASKED)\]/g, " ")
    .replace(/\b(hubungi|kontak|call|wa|whatsapp|contact|llama|llamar)\s*(?=[.,;!?]|$)/gi, "")
    .replace(/\s+([.,;!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

// Rules cover Indonesian, English, and Spanish so the offline fallback still
// works for every bundled sample and for typical global chats.
const NEED_PATTERNS: Array<[Need, RegExp]> = [
  ["medical", /\b(sakit|demam|diare|muntah|sesak|pusing|luka|patah|infeksi|dokter|puskesmas|klinik|bidan|perawat|medis|kesehatan|dbd|tifus|kritis|koma|kejang|ambulans|ambulance|mulas|lahiran|melahirkan|persalinan|sick|ill|fever|diarrh(?:o)?ea|vomiting|breathless|breathing|can't breathe|cannot breathe|injured|injury|wound|fracture|broken (?:arm|leg)|infection|doctor|clinic|hospital|nurse|midwife|medical|critical|unconscious|seizure|contractions|in labour|in labor|giving birth|chest pain|heart attack|stroke|dengue|typhoid|dehydrated|bleeding|enfermo|enferma|fiebre|diarrea|v[oó]mitos|vomitando|herido|herida|infecci[oó]n|m[eé]dico|m[eé]dica|hospital|cl[ií]nica|ambulancia|parto|contracciones|dolor de pecho|infarto|derrame|dengue|deshidratad[oa]|sangrando|inconsciente)\b/i],
  ["evacuation", /\b(evakuasi|dievakuasi|diselamatkan|terjebak|terkurung|tidak bisa keluar|gak bisa keluar|ga bisa keluar|air naik|air sudah naik|air masuk|rumah tenggelam|tenggelam|hanyut|arus deras|darurat|harus keluar|bantu angkat|masih di atap|di lantai (?:2|dua|atas)|evacuat(?:e|ed|ing|ion)|rescue|rescued|trapped|stranded|stuck|can't get out|cannot get out|water is rising|water rising|water has risen|water entered|flooded|submerged|swept away|strong current|emergency|get out|on the roof|on our roof|second floor|top floor|atrapad[oa]s?|evacuar|evacuaci[oó]n|evacuad[oa]s?|rescate|el agua sube|el agua está subiendo|agua subiendo|inundad[oa]s?|emergencia|no podemos salir|no puede salir|en el tejado|en la azotea|segundo piso|último piso|ultimo piso|corriente fuerte)\b/i],
  ["clean_water", /\b(air bersih|air minum|air matang|kehabisan air|tidak ada air|gak ada air|ga ada air|belum ada air|air pdam|pdam mati|sumber air|butuh air|clean water|drinking water|safe water|no water|not have water|water supply|water cut|running out of water|out of water|water tanker|without water|need water|water is off|agua potable|agua limpia|sin agua|no hay agua|nos quedamos sin agua|falta agua|necesitamos agua|cortaron el agua|no tenemos agua|comida y agua|agua para)\b/i],
  ["food", /\b(makanan|makan|nasi|roti|mi instan|mie instan|indomie|lapar|kelaparan|sembako|beras|telur|susu|bubur|buah|galon|food|meals?|eat|eating|rice|bread|noodles|hungry|starvation|starving|groceries|rations?|milk|formula|baby food|biscuits|lentils|dal|flour|food packets?|comida|alimentos?|comer|arroz|pan|leche|f[oó]rmula|hambre|v[ií]veres)\b/i],
  ["medicine", /\b(obat|obatan|insulin|resep|apotek|p3k|antibiotik|paracetamol|panadol|salep|inhaler|vitamin|medicine|medicines|medication|meds|tablets|prescription|pharmacy|first aid|antibiotics|oxygen|blood pressure|medicinas?|medicamentos?|pastillas|insulina|receta|farmacia|botiqu[ií]n|antibi[oó]tico|ox[ií]geno)\b/i],
  ["clothing", /\b(pakaian|baju|selimut|popok|diapers|pampers|handuk|kain|sandal|sepatu|jaket|sprei|clothes|clothing|blankets?|napp(?:y|ies)|towel|sandals|shoes|jacket|bedsheets?|sheets|warm clothes|ropa|mantas?|pañales?|panales?|toalla|abrigo|zapatos|cobijas?|s[aá]banas?)\b/i],
  ["shelter", /\b(mengungsi|pengungsian|tempat tinggal|tempat tidur|tenda|atap bocor|atap rusak|rumah roboh|rumah ambruk|rumah rusak|tidak bisa pulang|belum bisa pulang|butuh tempat|tidur di|masih di atap|di lantai (?:2|dua|atas)|shelter|sheltered|homeless|place to stay|place to sleep|tents?|roof leaked|roof is damaged|roof collapsed|house collapsed|house damaged|can't go home|cannot go home|can't return home|relief camp|sleeping at|staying at|no roof|flooded home|refugio|albergue|sin casa|casa destruida|casa inundada|no podemos volver|lugar donde dormir|tienda de campaña|nos quedamos sin casa|evacuados en|segundo piso|tercer piso|último piso|ultimo piso|en el tejado|en la azotea)\b/i],
  ["electricity", /\b(listrik|pln|genset|lampu|senter|power bank|electricity|power (?:is )?(?:still )?out|power cut|power outage|no power|no electricity|blackout|generator|torch|flashlight|electricidad|sin luz|no hay luz|corte de luz|generador|linterna|bater[ií]a|cargador)\b/i],
  ["communication", /\b(sinyal|hp mati|ponsel mati|telepon|komunikasi|charger|cas hp|tidak bisa dihubungi|sulit dihubungi|signal|no network|phones? (?:is |are )?dead|mobile dead|no phone|can't call|cannot call|not reachable|unable to reach|can't reach|network down|señal|sin señal|sin tel[eé]fono|tel[eé]fonos?|móvil|no hay cobertura|sin cobertura|comunicaci[oó]n)\b/i],
];

const VULNERABLE_PATTERNS: Array<[Vulnerable, RegExp]> = [
  ["elderly", /\b(lansia|nenek|kakek|orang tua|ortu|sepuh|jompo|manula|usia lanjut|elderly|old (?:man|woman|person|people|lady)|senior citizens?|seniors?|grandpa|grandma|grandmother|grandfather|granny|aged \d+|[6-9]\d[- ]year[- ]old|in (?:his|her) (?:70s|80s|90s)|ancian[oa]s?|abuel[oa]s?|persona mayor|tercera edad|de avanzada edad)\b/i],
  ["infant_child", /\b(bayi|balita|anak|anak-anak|adik|batita|neonatus|bayiku|anakku|bab(?:y|ies)|infants?|toddlers?|child|children|kids?|newborn|\d{1,2}[- ]month[- ]old|months old|beb[eé]s?(?![\p{L}])|niño|niña|niños|niñas|hijos?|hijas?|lactante|reci[eé]n nacido)(?![\p{L}\p{N}])/iu],
  ["pregnant", /\b(hamil|bumil|mengandung|melahirkan|lahiran|pregnant|pregnancy|expectant|contractions|in labour|in labor|giving birth|about to give birth|embarazada|embarazo|de parto|contracciones|a punto de dar a luz)\b/i],
  ["disability", /\b(disabilitas|difabel|lumpuh|kursi roda|tuna|autis|buta|tuli|tidak bisa jalan|disabilit(?:y|ies)|disabled|wheelchair|bedridden|blind|deaf|autistic|can't walk|cannot walk|unable to walk|immobile|paralysed|paralyzed|special needs|discapacidad|discapacitad[oa]|silla de ruedas|paral[ií]tic[oa]|invidente|sord[oa]|autista|no puede caminar|movilidad reducida|encamad[oa])\b/i],
  ["ill", /\b(sakit|demam|diare|muntah|sesak|pusing|luka|infeksi|kritis|kejang|diabetes|hipertensi|asma|dbd|tifus|stroke|koma|ill|sick|fever|diarrh(?:o)?ea|vomiting|breathless|can't breathe|cannot breathe|breathing trouble|injured|wound|infection|critical|unconscious|seizure|diabetic|hypertension|asthma|coma|cancer|dialysis|chest pain|heart attack|enfermo|enferma|fiebre|diarrea|v[oó]mitos|vomitando|dificultad para respirar|no puede respirar|herido|herida|infecci[oó]n|cr[ií]tic[oa]|convulsiones|diab[eé]tic[oa]|asma|infarto|derrame|dolor de pecho|deshidratad[oa])\b/i],
];

const IMMEDIATE_RE =
  /\b(segera|darurat|sekarang|saat ini juga|terjebak|terkurung|air naik|air sudah naik|hanyut|tenggelam|kritis|sesak|kejang|melahirkan|lahiran|nyawa|tidak bisa keluar|gak bisa keluar|ga bisa keluar|masih di atap|di atap|butuh evakuasi|harus evakuasi|segera evakuasi|immediately|right now|now|emergenc(?:y|ies)|trapped|stranded|stuck|water is rising|water rising|drowning|swept away|can't breathe|cannot breathe|not breathing|critical|unconscious|contractions|in labour|in labor|giving birth|about to give birth|bleeding|chest pain|heart attack|on the roof|on our roof|evacuate now|urgentemente|ahora mismo|inmediat[oa]|inmediatamente|emergencia|atrapad[oa]s?|el agua sube|el agua está subiendo|agua subiendo|nos ahogamos|no podemos respirar|no puede respirar|cr[ií]tic[oa]|parto|contracciones|a punto de dar a luz|en el tejado|en la azotea|desmayad[oa]|inconsciente|sangrando|dolor en el pecho|rescate|socorro|auxilio|se ahoga)\b/i;

const ROUTINE_RE =
  /\b(besok|lusa|nanti sore|nanti malam|minggu depan|persiapan|rutin|stok habis|stok menipis|kehabisan stok|tomorrow|next week|later today|routine|stock running low|almost out|not urgent|when possible|in a few days|next month|pasado mañana|próxima semana|proxima semana|más tarde|mas tarde|rutina|no es urgente|cuando puedan)\b/i;

const NOT_ROUTINE_RE =
  /\b(segera|darurat|sakit|bayi|lansia|hamil|terjebak|evakuasi|air naik|kritis|obat|now|immediately|urgent|emergency|trapped|stranded|sick|baby|infant|elderly|pregnant|evacuat|rescue|critical|medicine|insulin|stuck|water rising|asap|hoy|urgente|ahora|enferm[oa]|beb[eé]|ancian[oa]|embarazada|atrapad|evacuar|rescate|medicina|insulina|el agua sube|contracciones|parto)\b/i;

const POSITIVE_RE =
  /\b(butuh|mohon|tolong|bantu|bantuan|kehabisan|habis|terjebak|terkurung|tidak ada|gak ada|ga ada|belum ada|belum dapat|belum menerima|sakit|demam|diare|sesak|luka|hamil|melahirkan|lansia|nenek|kakek|bayi|balita|evakuasi|diselamatkan|air naik|tenggelam|darurat|segera|kritis|mengungsi|pengungsian|kelaparan|lapar|haus|kehilangan|insulin|selimut|pakaian|charger|sinyal|listrik mati|atap bocor|rumah roboh|obat|tidak bisa keluar|gak bisa keluar|ga bisa keluar|masih di atap|air bersih|air minum|makanan|nasi|need|needs|needed|help|trapped|stranded|stuck|running out|ran out|short of|without|no water|no food|no power|no electricity|no medicine|no signal|no network|sick|ill|fever|injured|pregnant|contractions|elderly|baby|babies|infant|wheelchair|disabled|evacuat(?:e|ed|ing|ion)|rescue|flooded|emergenc(?:y|ies)|critical|unconscious|can't breathe|cannot breathe|bleeding|collapsed|hungry|starving|insulin|blankets?|clothes|phones? (?:is |are )?dead|power cut|power is out|power outage|not reachable|displaced|homeless|necesitamos|necesito|necesita|necesidad|ayuda|ayudar|atrapad[oa]s?|sin agua|sin luz|sin comida|sin medicinas|sin medicamentos|sin señal|sin teléfono|sin casa|nos quedamos sin|se está acabando|se acab[oó]|enferm[oa]|fiebre|herid[oa]|embarazada|contracciones|parto|ancian[oa]|abuel[oa]|beb[eé]s?|niñ[oa]s?|silla de ruedas|evacuaci[oó]n|evacuar|evacuad[oa]s?|inundad[oa]s?|el agua sube|agua subiendo|emergencia|no podemos respirar|no puede respirar|cr[ií]tic[oa]|inconsciente|sangrando|derrumbe|se derrumb[oó]|hambre|insulina|mantas?|ropa|no hay cobertura|nos falta|falta agua|falta comida|estamos sin|seguimos sin|no tenemos (?:agua|luz|comida|medicinas?|medicamentos?|señal|tel[eé]fono|electricidad))\b/i;

const STRONG_NON_REPORT_RE =
  /\b(sudah ada|sudah cukup|sudah terpenuhi|sudah disalurkan|sudah kami|sudah buka|sudah siap|sudah datang|sudah dapat|sudah menerima|sudah dievakuasi|sudah surut|tidak usah|tidak perlu|jangan|hati-hati|waspada|pengumuman|infonya|donasi|relawan sudah|posko sudah|stok masih|stok cukup|masih ada|sudah nyala|semoga|terima kasih|makasih|yang butuh bantuan silakan|hubungi|share|chat pribadi|forward|kirim ke|sebarkan|viral|berita|jam buka|pendaftaran|open donasi|lowongan|latihan|rapat|kerja bakti|gotong royong|already (?:received|got|delivered|distributed|evacuated|rescued|have|arrived|restored|collected|sorted|fixed)|already (?:been )?(?:evacuated|rescued|delivered|distributed)|we have enough|have enough|stock is available|stock available|(?:is|are) available at|is open|has been set up|have been set up|has been arranged|will be distributed|will be available|will be open|can collect|can come|anyone who needs|those who need|people who need|please come|please collect|please share|please contact|donation|donate|donations|volunteers are|volunteers have|team is on the way|team has|we are coming|we are on our way|help is on the way|relief camp|relief cent(?:re|er)|water has receded|water is receding|water has gone down|power is back|electricity is back|power has been restored|thank you|thanks|stay safe|stay indoors|avoid|do not go|don't go|please note|update:|announcement|notice|heads up|be careful|warning|registration|meeting|open donations|collecting donations|call for volunteers|looking for volunteers|need volunteers|needs volunteers|sharing for visibility|forwarded|ya recibimos|ya nos lleg[oó]|ya lleg[oó]|ya tenemos|tenemos suficiente|ya hay|ya est[aá]n?|ya fueron evacuados|ya evacuaron|ya se puede|el agua baj[oó]|baj[oó] el agua|ha bajado el agua|gracias|por favor compartan|compartan|no salgan|no salir|eviten|no vayan|no se acerquen|punto de acopio|centro de acopio|centro de donaciones|donaciones|donar|voluntarios|voluntarias|reuni[oó]n|convocatoria|informaci[oó]n|aviso|alerta|se busca|buscamos voluntarios|necesitamos voluntarios|se necesitan voluntarios|equipo de rescate|los bomberos|la polic[ií]a|protecci[oó]n civil|ya han llegado|est[aá]n repartiendo|se est[aá] repartiendo|se repartir[aá]|pueden pasar|pueden venir|pueden recoger|quien necesite|los que necesiten|para los afectados|est[aá] habilitado|est[aá] disponible|hay disponible|presten atenci[oó]n|tengan cuidado|mucho cuidado|mant[eé]nganse|qu[eé]dense|se ruega|por seguridad|est[aá] cortada|calles cortadas|no hay paso)\b/i;

const SOFT_NON_REPORT_RE = /\b(hati-hati|waspada|semoga|stok|akan ada|besok|nanti|info|pengumuman|jangan|tidak usah|tidak perlu|surut|stay safe|be safe|heads up|please note|will be|there will be|tomorrow|later|notice|announcement|update|warning|avoid|do not|meeting|más tarde|mas tarde|próxima semana|proxima semana|aviso|información|informacion|reunión|reunion|se ruega)\b/i;

const SATISFIED_RE = /\b(sudah ada|sudah cukup|sudah terpenuhi|sudah disalurkan|sudah dapat|sudah menerima|sudah dievakuasi|sudah surut|stok masih|stok cukup|stok aman|sudah nyala|tidak hujan|terima kasih|makasih|semoga|already (?:received|got|delivered|distributed|evacuated|rescued|have|arrived|restored|collected|sorted)|we have enough|have enough|water has receded|water is receding|water has gone down|power is back|electricity is back|power has been restored|has been restored|thank you|thanks|you're welcome|ya recibimos|ya nos lleg[oó]|ya lleg[oó]|ya tenemos|tenemos suficiente|ya hay|ya est[aá]n?|ya fueron evacuados|ya evacuaron|el agua baj[oó]|baj[oó] el agua|ha bajado el agua|gracias|se reparti[oó]|est[aá]n repartiendo|ya pas[oó])\b/i;

const UNMET_RE = /\b(butuh|mohon|tolong|kehabisan|habis|belum ada|belum dapat|sakit|terjebak|evakuasi|segera|makanan|air bersih|obat|selimut|pakaian|susu|popok|need|needs|needed|still|waiting|have not received|haven't received|did not receive|didn't receive|no water|no food|no power|no medicine|no signal|running out|ran out|not yet|without|trapped|stuck|sick|fever|injured|can't breathe|evacuat|rescue|emergency|medicine|insulin|water|food|blankets|clothes|baby|infant|elderly|pregnant|necesitamos|necesito|necesita|aún no|aun no|todavía no|todavia no|no hemos recibido|sin agua|sin luz|sin comida|sin medicinas|sin medicamentos|sin señal|sin teléfono|nos falta|se está acabando|se acab[oó]|atrapad|enferm[oa]|fiebre|herid[oa]|embarazada|evacuaci[oó]n|evacuar|medicina|insulina|agua|comida|mantas|ropa|beb[eé]|abuel[oa]|no hay|falta)\b/i;

const STILL_NEEDED_RE =
  /\b(still (?:need|needs|waiting|waiting for|no|without|stuck|trapped|not|haven't|have not)|but (?:we |they |i )?(?:still )?(?:need|needs|require)|yet to receive|not yet received|haven'?t received|have not received|masih (?:butuh|membutuhkan|menunggu|belum)|tapi (?:masih )?(?:butuh|membutuhkan|belum)|tetapi|namun|pero (?:aún |aun |todavía )?(?:necesitamos|necesito|necesita|falta|seguimos|no)|aún no|aun no|todavía no|todavia no|seguimos (?:sin|esperando|atrapados|atrapadas))\b/i;

const FIRST_PERSON_RE =
  /\b(saya|kami|keluarga|rumah kami|istri|suami|anak saya|anakku|orang tua saya|nenek saya|kakek saya|adik saya|bayi saya|tetangga saya|warga kami|di sini|disini|kampung kami|rt kami|we|our|us|my|i|i'm|family|neighbou?r|ourselves|here in|with me|mi|mis|nosotros|nosotras|nuestra|nuestro|nuestras|nuestros|estamos|somos|familia|vecin[oa]s?|aqu[ií]|ac[aá]|conmigo|abuel[oa]|madre|padre|hij[oa]|espos[oa]|herman[oa])\b/i;

const INFO_QUESTION_RE =
  /^(?:does anyone|did anyone|is anyone|are there|is there|has anyone|have anyone|where (?:can|do|to)|when (?:will|is)|can (?:someone|anyone)|anyone knows?|any update|what(?:'s| is) the (?:status|update)|apakah|di ?mana|kapan|alguien sabe|d[oó]nde|cu[aá]ndo|hay (?:alguien|alg[uú]n|un)|alguien (?:tiene|sabe))/i;

const GREETING_RE =
  /^(?:info\b|pengumuman|hati-hati|waspada|assalamualaikum|selamat|halo|hi\b|hello|good (?:morning|evening|afternoon)|dear|pagi|siang|malam|permisi|terima kasih|makasih|update|open donasi|announcement|notice|reminder|informaci[oó]n|aviso|hola|buenos d[ií]as|buenas tardes|buenas noches|gracias)/i;

const PERSISTENT_RE = /\b(sudah \d+ (?:hari|jam)|for \d+ (?:days?|hours?)|since (?:yesterday|last night)|sejak (?:semalam|kemarin))\b/i;

export function isLikelyReport(text: string): boolean {
  const t = cleanText(text);
  if (t.length < 8) return false;
  if (!POSITIVE_RE.test(t)) return false;
  const firstPerson = FIRST_PERSON_RE.test(t);
  const immediate = IMMEDIATE_RE.test(t);
  const stillNeeded = STILL_NEEDED_RE.test(t);
  const isQuestion = /\?\s*$/.test(t);
  if (isQuestion && (INFO_QUESTION_RE.test(t) || (!firstPerson && !immediate))) return false;
  if (GREETING_RE.test(t) && !firstPerson && !immediate) return false;

  if (SATISFIED_RE.test(t) && !stillNeeded) {
    // "Sudah 2 hari tidak ada air" is an ongoing problem, not a satisfied one.
    if (!(firstPerson && UNMET_RE.test(t) && PERSISTENT_RE.test(t))) return false;
  }
  if (STRONG_NON_REPORT_RE.test(t) && !stillNeeded) {
    if (!(firstPerson && UNMET_RE.test(t) && !SATISFIED_RE.test(t))) return false;
  }
  if (SOFT_NON_REPORT_RE.test(t) && !firstPerson && !immediate) return false;
  return true;
}

export function detectNeeds(text: string): Need[] {
  const t = cleanText(text);
  const out: Need[] = [];
  for (const [need, re] of NEED_PATTERNS) if (re.test(t)) out.push(need);
  if (out.length === 0) out.push("other");
  return out;
}

export function detectVulnerable(text: string): Vulnerable[] {
  const t = cleanText(text);
  return VULNERABLE_PATTERNS.filter(([, re]) => re.test(t)).map(([v]) => v);
}

export function detectUrgency(text: string): Urgency {
  const t = cleanText(text);
  if (IMMEDIATE_RE.test(t)) return "immediate";
  if (ROUTINE_RE.test(t) && !NOT_ROUTINE_RE.test(t)) return "routine";
  return "urgent";
}

const NUMBER_WORDS: Record<string, number> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
};

export function detectPeopleCount(text: string): number | undefined {
  const t = cleanText(text);
  const numeric =
    /\b(\d{1,3})\s*(?:orang|jiwa|warga|anggota|people|persons?|residents?|members?|of us|personas|vecin[oa]s?|residentes|miembros)\b/i.exec(t) ??
    /\b(?:somos|we(?:'re| are))\s+(\d{1,3})\b/i.exec(t);
  if (numeric) {
    const n = Number(numeric[1]);
    if (n >= 1 && n <= 500) return n;
  }
  const words: Array<[RegExp, number]> = [
    [/\bberdua\b/i, 2],
    [/\bbertiga\b/i, 3],
    [/\bberempat\b/i, 4],
    [/\bberlima\b/i, 5],
    [/\bberenam\b/i, 6],
    [/\bsaya sendiri\b/i, 1],
  ];
  for (const [re, n] of words) if (re.test(t)) return n;
  const spelled = /\b(two|three|four|five|six|seven|eight|nine|ten) of us\b|\bsomos (dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b/i.exec(t);
  if (spelled) return NUMBER_WORDS[(spelled[1] ?? spelled[2]).toLowerCase()];
  if (/\b(saya sendiri|sendirian|hidup sendiri|on my own|by myself|alone here)\b/i.test(t)) return 1;
  return undefined;
}

function guessLocationText(text: string): string {
  const cleaned = cleanText(text);
  const m =
    /\b(?:di|daerah|wilayah|kampung|kelurahan|kecamatan|in|at|near|behind|opposite|from|en|calle|avenida|plaza|cerca de)\s+((?:[A-ZÀ-Ý][\w'’-]*)(?:\s+[A-ZÀ-Ý][\w'’-]*){0,3})/.exec(
      cleaned,
    );
  return m ? m[1].trim() : "";
}

export function extractReport(msg: WaMessage, importedAt: string): Report | null {
  if (!isLikelyReport(msg.text)) return null;
  const cleaned = cleanText(msg.text);
  const loc = findLocation(cleaned);
  const needs = detectNeeds(cleaned);
  const vulnerable = detectVulnerable(cleaned);
  const urgency = detectUrgency(cleaned);
  const peopleCount = detectPeopleCount(cleaned);
  const locationText = loc?.alias ?? guessLocationText(msg.text);
  const needsClarification = !loc || urgency === "immediate";
  const reason = !loc
    ? "Location not found in the built-in region packs — search for the place or drop a pin on the map."
    : urgency === "immediate"
      ? "Urgent report — call the sender / verify before dispatch."
      : undefined;

  const summary = cleaned.length > 160 ? `${cleaned.slice(0, 157).trimEnd()}…` : cleaned;

  return {
    id: `r-${msg.id}`,
    messageId: msg.id,
    sourceTimestamp: msg.timestamp ?? importedAt,
    importedAt,
    sourceExcerptRedacted: msg.text.slice(0, 500),
    summary,
    needs,
    vulnerable,
    peopleCount,
    urgency,
    locationText,
    locationNormalized: loc?.location ?? null,
    locationConfidence: loc?.location.confidence ?? 0,
    confidence: Math.min(0.9, 0.5 + (loc ? 0.25 : 0) + (vulnerable.length ? 0.08 : 0) + (peopleCount ? 0.05 : 0)),
    needsClarification,
    clarificationReason: reason,
    extractionSource: "rules",
  };
}

export function extractReports(messages: WaMessage[], importedAt = new Date().toISOString()): Report[] {
  return messages.map((m) => extractReport(m, importedAt)).filter((r): r is Report => r !== null);
}
