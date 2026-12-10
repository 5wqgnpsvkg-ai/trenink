// Statická data: vybavení, cviky, šablony tréninků, výchozí místa.
//
// Cvik:
//   id, name, p (pohybový vzor), req (potřebné vybavení – vše musí být k dispozici)
//   load: 'weight' (kg × opakování) | 'reps' (jen opakování) | 'time' (sekundy) | 'duration' (rozcvička/kardio s odpočtem)
//   reps: [min, max] opakování (u 'time' sekundy)
//   inc: krok přidávání váhy (kg)
//   machine: váhy se liší podle posilovny → historie se vede zvlášť pro každé místo
//   perHand: váha je na jednu jednoručku; perSide: opakování na každou stranu
//   rest: pauza mezi sériemi (s)
//   sh / bk: zátěž ramene / kříže  0 = šetrné, 1 = opatrně (jen bez bolesti), 2 = při omezení vyřadit
//   cues: body k technice; yt: hledání videa; img: [výchozí, konečná poloha] nebo null
//   quiet: tichá varianta bez skákání (tlačítko „Bez skákání“, např. když se cvičí v patře)

// Vybavení. Nová věc = přidat sem řádek + cviky, které ji mají v `req`.
//   g: skupina v Nastavení, short: krátký název do nápověd („jen spolu s: lavice“)
export const EQUIPMENT = [
  { id: 'db_light', g: 'Činky', name: 'Lehké jednoručky (do 5 kg)', short: 'lehké jednoručky' },
  { id: 'db', g: 'Činky', name: 'Jednoručky (sada nebo nastavitelné)', short: 'jednoručky' },
  { id: 'kettlebell', g: 'Činky', name: 'Kettlebell', short: 'kettlebell' },
  { id: 'barbell', g: 'Činky', name: 'Osa s kotouči', short: 'osa' },
  { id: 'band', g: 'Gumy a závěsy', name: 'Odporová guma', short: 'guma' },
  { id: 'mini_band', g: 'Gumy a závěsy', name: 'Minigumy (malé kruhové gumy na nohy)', short: 'minigumy' },
  { id: 'trx', g: 'Gumy a závěsy', name: 'Závěsný systém TRX (do dveří)', short: 'TRX' },
  { id: 'bench', g: 'Lavice a hrazda', name: 'Lavice', short: 'lavice' },
  { id: 'pullup_bar', g: 'Lavice a hrazda', name: 'Hrazda', short: 'hrazda' },
  { id: 'cable', g: 'Stroje v posilovně', name: 'Kladka (kabelový stroj)', short: 'kladka' },
  { id: 'machines', g: 'Stroje v posilovně', name: 'Posilovací stroje', short: 'stroje' },
  { id: 'treadmill', g: 'Kardio', name: 'Běžecký pás', short: 'pás' },
  { id: 'cardio_machine', g: 'Kardio', name: 'Kolo / orbitrek / veslo', short: 'kolo' },
  { id: 'jump_rope', g: 'Kardio', name: 'Švihadlo', short: 'švihadlo' },
];

export const PATTERNS = {
  warmup: 'Rozcvička',
  squat: 'Dřep',
  hinge: 'Hýždě a zadní stehna',
  lunge: 'Jednonož',
  push_h: 'Tlak na hrudník',
  pull_h: 'Přítah',
  pull_v: 'Přítah shora',
  rotator: 'Zdraví ramen',
  upper_back: 'Horní záda',
  biceps: 'Biceps',
  triceps: 'Triceps',
  core: 'Střed těla',
  cardio: 'Kardio',
};

const BREATH = 'Při námaze vydechuj, nezadržuj dech.';

// Kroky rozcvičky: t = text, img = obrázek z img/ (bez -0/-1), f = který snímek ukázat v náhledu, note = poznámka k obrázku.
const W_ARMS = { t: '10× kroužení pažemi (jen v bezbolestném rozsahu)', img: 'Arm_Circles', f: 1 };
const W_EXTROT = { t: '10× zevní rotace bez zátěže (loket u těla)', img: 'External_Rotation_with_Band', f: 1, note: 'Na obrázku s gumou, v rozcvičce ji nepotřebuješ.' };
const W_BRIDGE = { t: '10× hýžďový most', img: 'Butt_Lift_Bridge', f: 1 };
const W_SQUAT = { t: '10× dřep s vlastní vahou', img: 'Bodyweight_Squat', f: 1 };

export const EXERCISES = [
  // ---------- Rozcvička ----------
  { id: 'warmup_gym', name: 'Rozcvička', p: 'warmup', req: ['treadmill'], load: 'duration', duration: 360,
    steps: [{ t: '3 min chůze na pásu nebo kolo, lehké tempo', img: 'Walking_Treadmill', f: 0 }, W_ARMS, W_EXTROT, W_BRIDGE, W_SQUAT],
    cues: [], yt: '' },
  { id: 'warmup_rope', name: 'Rozcvička', p: 'warmup', req: ['jump_rope'], load: 'duration', duration: 240, quiet: 'warmup_bw',
    steps: [{ t: '2 min lehce švihadlo', img: 'Rope_Jumping', f: 1 }, W_ARMS, W_EXTROT, W_BRIDGE, W_SQUAT],
    cues: [], yt: '' },
  { id: 'warmup_bw', name: 'Rozcvička', p: 'warmup', req: [], load: 'duration', duration: 240,
    steps: [{ t: '2 min chůze na místě, postupně zvedej kolena', img: 'Fast_Skipping', f: 1, note: 'Na obrázku poskoky, ty jen choď na místě a zvedej kolena.' }, W_ARMS, W_EXTROT, W_BRIDGE, W_SQUAT],
    cues: [], yt: '' },

  // ---------- Dřep ----------
  { id: 'leg_press', name: 'Legpress', p: 'squat', req: ['machines'], load: 'weight', machine: true, inc: 5, reps: [10, 15], rest: 120, sh: 0, bk: 0,
    cues: ['Chodidla na šířku ramen, uprostřed plotny', 'Kolena míří ve směru špiček', 'Spouštěj jen tak hluboko, aby se bedra neodlepila od opěradla', 'Nahoře kolena úplně nepropínej'],
    yt: 'leg press proper form' },
  { id: 'goblet_squat', name: 'Goblet dřep s jednoručkou', p: 'squat', req: ['db'], load: 'weight', inc: 2, reps: [8, 12], rest: 120, sh: 0, bk: 0,
    cues: ['Jednoručku drž svisle u hrudníku', 'Hrudník nahoru, záda rovná', 'Kolena tlač ven nad špičky', 'Jdi do hloubky, kde udržíš rovná záda'],
    yt: 'goblet squat proper form' },
  { id: 'kb_goblet_squat', name: 'Goblet dřep s kettlebellem', p: 'squat', req: ['kettlebell'], load: 'weight', inc: 4, reps: [8, 12], rest: 120, sh: 0, bk: 0,
    cues: ['Kettlebell drž za rohy u hrudníku', 'Hrudník nahoru, záda rovná', 'Kolena tlač ven nad špičky', 'Jdi do hloubky, kde udržíš rovná záda'],
    yt: '' },
  { id: 'leg_extension', name: 'Předkopávání na stroji', p: 'squat', req: ['machines'], load: 'weight', machine: true, inc: 5, reps: [12, 15], rest: 75, sh: 0, bk: 0,
    cues: ['Osa kolene v ose stroje', 'Nahoře krátce podrž', 'Dolů pomalu, bez houpání'],
    yt: 'leg extension machine form' },
  { id: 'bw_squat', name: 'Dřep s vlastní vahou', p: 'squat', req: [], load: 'reps', reps: [15, 25], rest: 60, sh: 0, bk: 0,
    cues: ['Paže před sebe pro rovnováhu', 'Paty na zemi, váha na celém chodidle', 'Dolů pomalu (3 s), nahoru rázně'],
    yt: 'bodyweight squat proper form' },
  { id: 'band_squat', name: 'Dřep s gumou', p: 'squat', req: ['band'], load: 'reps', reps: [12, 20], rest: 60, sh: 0, bk: 0,
    cues: ['Stoupni si na gumu na šířku ramen, konce drž u ramen', 'Hrudník nahoru, kolena ven', 'Nahoře propni kyčle a zatni hýždě'],
    yt: 'resistance band squat' },

  // ---------- Hýždě a zadní stehna ----------
  { id: 'hip_thrust_machine', name: 'Hip thrust na stroji', p: 'hinge', req: ['machines'], load: 'weight', machine: true, inc: 5, reps: [10, 15], rest: 90, sh: 0, bk: 0,
    cues: ['Tlač přes paty', 'Nahoře 1–2 s zatni hýždě', 'Brada mírně k hrudníku, nepřehýbej bedra'],
    yt: 'hip thrust machine form' },
  { id: 'leg_curl', name: 'Zakopávání na stroji', p: 'hinge', req: ['machines'], load: 'weight', machine: true, inc: 5, reps: [10, 15], rest: 75, sh: 0, bk: 0,
    cues: ['Osa kolene v ose stroje', 'Pánev drž přitisknutou k sedáku', 'Zpět pomalu (2–3 s)'],
    yt: 'leg curl machine proper form' },
  { id: 'hip_thrust_bb', name: 'Hip thrust s osou', p: 'hinge', req: ['barbell', 'bench'], load: 'weight', inc: 5, reps: [8, 12], rest: 120, sh: 0, bk: 0,
    cues: ['Lopatkami se opři o hranu lavice', 'Osu podlož podložkou nebo ručníkem', 'Nahoře tělo rovně jako stůl, zatni hýždě', 'Brada k hrudníku, nepřehýbej bedra'],
    yt: 'barbell hip thrust proper form' },
  { id: 'db_hip_thrust', name: 'Hip thrust s jednoručkou (záda o lavici)', p: 'hinge', req: ['db', 'bench'], load: 'weight', inc: 2, reps: [10, 15], rest: 90, sh: 0, bk: 0,
    cues: ['Lopatkami se opři o hranu lavice', 'Jednoručku drž oběma rukama na bocích (podlož ručníkem)', 'Nahoře tělo rovně jako stůl, zatni hýždě', 'Brada k hrudníku, nepřehýbej bedra'],
    yt: '' },
  { id: 'db_glute_bridge', name: 'Hýžďový most s jednoručkou', p: 'hinge', req: ['db'], load: 'weight', inc: 2, reps: [10, 15], rest: 75, sh: 0, bk: 0,
    cues: ['Leh na zádech, chodidla blízko hýždí', 'Jednoručku polož napříč přes boky a přidržuj ji rukama', 'Tlač přes paty, nahoře 2 s zatni hýždě', 'Nepřehýbej bedra'],
    yt: '' },
  { id: 'mini_band_bridge', name: 'Hýžďový most s minigumou nad koleny', p: 'hinge', req: ['mini_band'], load: 'reps', reps: [12, 20], rest: 45, sh: 0, bk: 0,
    cues: ['Minigumu natáhni těsně nad kolena', 'Kolena celou dobu tlač ven proti gumě', 'Tlač přes paty, nahoře 2 s zatni hýždě'],
    yt: '' },
  { id: 'db_rdl', name: 'Rumunský mrtvý tah s jednoručkami', p: 'hinge', req: ['db'], load: 'weight', perHand: true, inc: 2, reps: [8, 12], rest: 90, sh: 0, bk: 1,
    cues: ['Kolena lehce pokrčená, pohyb jde z kyčlí (zadek dozadu)', 'Jednoručky kloužou těsně podél stehen', 'Záda celou dobu rovná', 'Jdi jen tam, kam udržíš rovná záda'],
    yt: 'dumbbell romanian deadlift form' },
  { id: 'kb_deadlift', name: 'Sumo mrtvý tah s kettlebellem', p: 'hinge', req: ['kettlebell'], load: 'weight', inc: 4, reps: [8, 12], rest: 90, sh: 0, bk: 1,
    cues: ['Široký postoj, špičky mírně ven, kettlebell mezi chodidly', 'Zadek dozadu, záda rovná, hrudník nahoru', 'Zvedej tlakem nohou do země, nahoře zatni hýždě', 'Nahoře se nezakláněj'],
    yt: '' },
  { id: 'kb_swing', name: 'Švih kettlebellem (swing)', p: 'hinge', req: ['kettlebell'], load: 'weight', inc: 4, reps: [12, 20], rest: 75, sh: 0, bk: 1,
    cues: ['Pohyb jde z kyčlí (zadek dozadu), není to dřep', 'Kettlebell vymrští hýždě, ruce ho jen vedou do výšky hrudníku', 'Záda celou dobu rovná', 'Nejdřív zvládni sumo mrtvý tah, teprve pak švih'],
    yt: '' },
  { id: 'back_ext', name: 'Hyperextenze (zádový stroj)', p: 'hinge', req: ['machines'], load: 'reps', reps: [10, 15], rest: 75, sh: 0, bk: 1,
    cues: ['Ohýbej se v kyčlích, ne v bedrech', 'Nahoru jen do roviny s nohama, nezakláněj se', 'Pomalu a pod kontrolou'],
    yt: '45 degree back extension glute form' },
  { id: 'glute_bridge', name: 'Hýžďový most', p: 'hinge', req: [], load: 'reps', reps: [15, 25], rest: 45, sh: 0, bk: 0,
    cues: ['Leh na zádech, chodidla blízko hýždí', 'Tlač přes paty, nahoře 2 s zatni hýždě', 'Nepřehýbej bedra'],
    yt: 'glute bridge proper form' },
  { id: 'single_glute_bridge', name: 'Hýžďový most na jedné noze', p: 'hinge', req: [], load: 'reps', perSide: true, reps: [8, 15], rest: 45, sh: 0, bk: 0,
    cues: ['Druhou nohu drž pokrčenou nahoře', 'Pánev nepadá do strany', 'Nahoře 1–2 s podrž'],
    yt: 'single leg glute bridge form' },
  { id: 'band_glute_bridge', name: 'Hýžďový most s gumou', p: 'hinge', req: ['band'], load: 'reps', reps: [12, 20], rest: 45, sh: 0, bk: 0,
    cues: ['Gumu přetáhni přes boky, konce drž rukama u země', 'Tlač přes paty proti gumě', 'Nahoře 2 s zatni hýždě'],
    yt: 'banded glute bridge' },
  { id: 'monster_walk', name: 'Chůze do stran s minigumou', p: 'hinge', req: ['mini_band'], load: 'reps', perSide: true, reps: [10, 15], rest: 45, sh: 0, bk: 0,
    cues: ['Minigumu natáhni nad kolena nebo ke kotníkům', 'Mírný podřep, záda rovná', 'Krokuj do strany, guma je pořád napnutá', 'Kolena nepadají dovnitř'],
    yt: '' },

  // ---------- Jednonož ----------
  { id: 'db_reverse_lunge', name: 'Výpady vzad s jednoručkami', p: 'lunge', req: ['db'], load: 'weight', perHand: true, perSide: true, inc: 2, reps: [8, 12], rest: 90, sh: 0, bk: 0,
    cues: ['Krok vzad, zadní koleno jemně ke zemi', 'Přední koleno nad chodidlem', 'Trup vzpřímený'],
    yt: 'dumbbell reverse lunge form' },
  { id: 'db_step_up', name: 'Výstupy na lavici s jednoručkami', p: 'lunge', req: ['db', 'bench'], load: 'weight', perHand: true, perSide: true, inc: 2, reps: [8, 12], rest: 90, sh: 0, bk: 0,
    cues: ['Celé chodidlo na lavici', 'Vytlač se přední nohou, zadní jen pomáhá', 'Dolů pomalu'],
    yt: 'dumbbell step up form' },
  { id: 'split_squat_bw', name: 'Bulharský dřep (zadní noha na židli)', p: 'lunge', req: [], load: 'reps', perSide: true, reps: [8, 15], rest: 60, sh: 0, bk: 0,
    cues: ['Zadní noha nártem na židli nebo lavici', 'Většina váhy na přední noze', 'Dolů svisle, trup v mírném předklonu'],
    yt: 'bulgarian split squat bodyweight form' },
  { id: 'reverse_lunge_bw', name: 'Výpady vzad s vlastní vahou', p: 'lunge', req: [], load: 'reps', perSide: true, reps: [10, 15], rest: 60, sh: 0, bk: 0,
    cues: ['Krok vzad, zadní koleno jemně ke zemi', 'Přední koleno nad chodidlem', 'Trup vzpřímený'],
    yt: 'reverse lunge bodyweight form' },

  // ---------- Tlak na hrudník ----------
  { id: 'chest_press_machine', name: 'Tlak na hrudník na stroji', p: 'push_h', req: ['machines'], load: 'weight', machine: true, inc: 5, reps: [8, 12], rest: 90, sh: 0, bk: 0,
    cues: ['Madla ve výšce středu hrudníku', 'Jde-li to, zvol neutrální úchop (dlaně k sobě)', 'Lopatky stažené k sobě a dolů', 'Lokty asi 45° od těla, ne do stran'],
    yt: 'chest press machine proper form' },
  { id: 'db_bench_neutral', name: 'Tlak s jednoručkami na lavici (dlaně k sobě)', p: 'push_h', req: ['db', 'bench'], load: 'weight', perHand: true, inc: 2, reps: [8, 12], rest: 90, sh: 0, bk: 0,
    cues: ['Dlaně k sobě, lokty podél těla', 'Lopatky stažené, chodidla pevně na zemi', 'Spouštěj pomalu, jen do bezbolestné hloubky'],
    yt: 'neutral grip dumbbell bench press' },
  { id: 'db_floor_press', name: 'Tlak s jednoručkami vleže na zemi (dlaně k sobě)', p: 'push_h', req: ['db'], load: 'weight', perHand: true, inc: 2, reps: [8, 12], rest: 90, sh: 0, bk: 0,
    cues: ['Leh na zádech, kolena pokrčená, chodidla na zemi', 'Dlaně k sobě, lokty asi 45° od těla', 'Spouštěj, dokud se lokty lehce nedotknou země. Podlaha hlídá rozsah a šetří rameno.', 'Nahoru plynule, dolů pomalu'],
    yt: '' },
  { id: 'bb_bench', name: 'Bench press s osou', p: 'push_h', req: ['barbell', 'bench'], load: 'weight', inc: 2.5, reps: [6, 10], rest: 120, sh: 1, bk: 0,
    cues: ['Úchop o něco širší než ramena', 'Lopatky stažené, chodidla na zemi', 'Osu spouštěj ke spodní části hrudníku', 'Lokty ne do stran'],
    yt: 'bench press proper form' },
  { id: 'band_press', name: 'Tlak s gumou ve stoje', p: 'push_h', req: ['band'], load: 'reps', reps: [12, 20], rest: 60, sh: 0, bk: 0,
    cues: ['Gumu veď kolem zad (nebo ukotvi ve dveřích za sebou)', 'Tlač před sebe ve výšce hrudníku', 'Břicho zpevněné, nezakláněj se'],
    yt: 'resistance band chest press standing' },
  { id: 'incline_pushup', name: 'Kliky o zvýšenou plochu (stůl, lavice)', p: 'push_h', req: [], load: 'reps', reps: [8, 15], rest: 60, sh: 1, bk: 0,
    cues: ['Ruce na pevném stole nebo lavici', 'Tělo v rovině, zatni hýždě', 'Lokty asi 45° od těla'],
    yt: 'incline push up proper form' },
  { id: 'pushup', name: 'Kliky', p: 'push_h', req: [], load: 'reps', reps: [6, 15], rest: 60, sh: 1, bk: 0,
    cues: ['Dlaně pod rameny, tělo v rovině', 'Lokty asi 45° od těla', 'Hrudník k zemi, jen v bezbolestném rozsahu'],
    yt: 'push up proper form' },

  // ---------- Přítah ----------
  { id: 'cable_row', name: 'Veslování na kladce vsedě (V-úchop)', p: 'pull_h', req: ['cable'], load: 'weight', machine: true, inc: 5, reps: [8, 12], rest: 90, sh: 0, bk: 0,
    cues: ['Záda rovná, bez houpání trupem', 'Madlo táhni k pupku', 'Nejdřív stáhni lopatky, pak ohni lokty', 'Zpět pomalu'],
    yt: 'seated cable row proper form' },
  { id: 'chest_supported_row', name: 'Přítah na stroji s oporou hrudníku', p: 'pull_h', req: ['machines'], load: 'weight', machine: true, inc: 5, reps: [8, 12], rest: 90, sh: 0, bk: 0,
    cues: ['Hrudník opřený o polštář', 'Táhni lokty podél těla dozadu', 'Nahoře stáhni lopatky k sobě'],
    yt: 'chest supported row machine form' },
  { id: 'db_row', name: 'Přítah jednoručky v opoře (lavice nebo židle)', p: 'pull_h', req: ['db'], load: 'weight', perSide: true, inc: 2, reps: [8, 12], rest: 75, sh: 0, bk: 0,
    cues: ['Ruka a koleno na lavici, záda rovná (doma se volnou rukou opři o židli)', 'Loket táhni podél těla k boku', 'Nahoře krátce podrž, dolů pomalu'],
    yt: 'one arm dumbbell row proper form' },
  { id: 'kb_row', name: 'Přítah kettlebellu v opoře', p: 'pull_h', req: ['kettlebell'], load: 'weight', perSide: true, inc: 4, reps: [8, 12], rest: 75, sh: 0, bk: 0,
    cues: ['Volnou rukou se opři o židli nebo lavici, záda rovná', 'Loket táhni podél těla k boku', 'Nahoře krátce podrž, dolů pomalu'],
    yt: '' },
  { id: 'trx_row', name: 'Přítahy v TRX', p: 'pull_h', req: ['trx'], load: 'reps', reps: [8, 15], rest: 60, sh: 0, bk: 0,
    cues: ['TRX ukotvi nahoře v zamčených dveřích, které se otvírají od tebe (tahem je tlačíš do zárubně)', 'Tělo v rovině jako prkno, zatni hýždě', 'Přitáhni hrudník k úchytům, lokty podél těla', 'Čím víc jdou nohy dopředu, tím je to těžší'],
    yt: '' },
  { id: 'band_row', name: 'Přítah gumy vsedě', p: 'pull_h', req: ['band'], load: 'reps', reps: [12, 20], rest: 60, sh: 0, bk: 0,
    cues: ['Sedni si, nohy natažené, guma kolem chodidel', 'Táhni k pupku, lopatky k sobě', 'Záda rovná'],
    yt: 'seated resistance band row' },
  { id: 'door_row', name: 'Přítahy za dveře s ručníkem', p: 'pull_h', req: [], load: 'reps', reps: [8, 15], rest: 60, sh: 0, bk: 0,
    cues: ['Ručník přes obě kliky pevně zavřených dveří', 'Dveře se musí otvírat od tebe (tahem je tlačíš do zárubně)', 'Paty u dveří, tělo v záklonu, přitáhni hrudník ke dveřím', 'Čím blíž jsou nohy dveřím, tím je to těžší'],
    yt: 'door row towel exercise' },

  // ---------- Přítah shora (při omezení ramene vyřazeno) ----------
  { id: 'lat_pulldown', name: 'Stahování kladky (neutrální úchop)', p: 'pull_v', req: ['cable'], load: 'weight', machine: true, inc: 5, reps: [8, 12], rest: 90, sh: 2, bk: 0,
    cues: ['Úzký neutrální úchop', 'Táhni k horní části hrudníku', 'Lokty dolů k bokům'],
    yt: 'neutral grip lat pulldown' },
  { id: 'chin_up_band', name: 'Shyby podhmatem s dopomocí gumy', p: 'pull_v', req: ['pullup_bar', 'band'], load: 'reps', reps: [4, 10], rest: 90, sh: 2, bk: 0,
    cues: ['Gumu uvaž na hrazdu a stoupni si do ní (koleno nebo chodidlo)', 'Úchop na šířku ramen, dlaně k sobě nebo k obličeji', 'Táhni lokty dolů k bokům, bradu nad hrazdu', 'Dolů pomalu, bez houpání'],
    yt: '' },
  { id: 'chin_up', name: 'Shyby podhmatem', p: 'pull_v', req: ['pullup_bar'], load: 'reps', reps: [3, 8], rest: 120, sh: 2, bk: 0,
    cues: ['Úchop na šířku ramen, dlaně k obličeji', 'Táhni lokty dolů k bokům, bradu nad hrazdu', 'Dolů pomalu až do skoro propnutých paží', 'Bez houpání'],
    yt: '' },
  { id: 'band_pulldown', name: 'Stahování gumy ukotvené nahoře', p: 'pull_v', req: ['band'], load: 'reps', reps: [12, 20], rest: 60, sh: 2, bk: 0,
    cues: ['Gumu ukotvi nahoře ve dveřích', 'Lokty táhni dolů k bokům'],
    yt: 'resistance band lat pulldown' },

  // ---------- Zdraví ramen ----------
  { id: 'cable_ext_rot', name: 'Zevní rotace na kladce', p: 'rotator', req: ['cable'], load: 'weight', machine: true, perSide: true, inc: 1.25, reps: [12, 20], rest: 45, sh: 0, bk: 0,
    cues: ['Kladka ve výšce lokte, loket přitisknutý k boku', 'Předloktí otáčej ven jako dveře na pantu', 'Malá váha, pomalu, jen bez bolesti'],
    yt: 'cable external rotation' },
  { id: 'band_ext_rot', name: 'Zevní rotace s gumou', p: 'rotator', req: ['band'], load: 'reps', perSide: true, reps: [12, 20], rest: 45, sh: 0, bk: 0,
    cues: ['Loket přitisknutý k boku (můžeš podložit ručníkem)', 'Předloktí otáčej ven jako dveře na pantu', 'Lehký odpor, pomalu, jen bez bolesti'],
    yt: 'band external rotation elbow at side' },
  { id: 'side_ext_rot', name: 'Zevní rotace vleže na boku', p: 'rotator', req: [], load: 'reps', perSide: true, reps: [12, 20], rest: 45, sh: 0, bk: 0,
    cues: ['Leh na boku, horní loket na boku těla', 'Předloktí zvedej ke stropu (bez zátěže nebo s lahví vody)', 'Pomalu, jen bez bolesti'],
    yt: 'side lying external rotation' },

  // ---------- Horní záda ----------
  { id: 'face_pull', name: 'Face pull na kladce', p: 'upper_back', req: ['cable'], load: 'weight', machine: true, inc: 2.5, reps: [12, 15], rest: 60, sh: 1, bk: 0,
    cues: ['Lano ve výšce obličeje', 'Táhni k obličeji, lokty do stran a mírně dolů', 'Lehká váha, pomalu'],
    yt: 'face pull proper form' },
  { id: 'reverse_fly_machine', name: 'Zadní ramena na stroji', p: 'upper_back', req: ['machines'], load: 'weight', machine: true, inc: 2.5, reps: [12, 15], rest: 60, sh: 1, bk: 0,
    cues: ['Madla ve výšce ramen', 'Rozpažuj s lehce pokrčenými lokty', 'Lopatky k sobě, bez švihu'],
    yt: 'reverse pec deck rear delt form' },
  { id: 'band_pull_apart', name: 'Rozpažování gumy', p: 'upper_back', req: ['band'], load: 'reps', reps: [15, 25], rest: 45, sh: 1, bk: 0,
    cues: ['Paže před sebou ve výšce hrudníku', 'Rozpažuj, lopatky k sobě', 'Pomalu zpět'],
    yt: 'band pull apart form' },
  { id: 'light_rear_fly', name: 'Zadní ramena s lehkými jednoručkami', p: 'upper_back', req: ['db_light'], load: 'reps', reps: [12, 20], rest: 45, sh: 1, bk: 0,
    cues: ['Vsedě v předklonu (hrudník na stehnech) – šetří záda', 'Rozpažuj s lehce pokrčenými lokty', 'Pomalu, bez švihu'],
    yt: 'seated bent over rear delt fly' },

  // ---------- Biceps ----------
  { id: 'db_hammer_curl', name: 'Kladivový zdvih s jednoručkami', p: 'biceps', req: ['db'], load: 'weight', perHand: true, inc: 2, reps: [10, 15], rest: 60, sh: 0, bk: 0,
    cues: ['Dlaně k sobě, lokty u těla', 'Bez švihu trupem', 'Dolů pomalu'],
    yt: 'hammer curl proper form' },
  { id: 'cable_curl', name: 'Bicepsový zdvih na kladce', p: 'biceps', req: ['cable'], load: 'weight', machine: true, inc: 2.5, reps: [10, 15], rest: 60, sh: 0, bk: 0,
    cues: ['Lokty u těla', 'Nahoře zatni biceps', 'Dolů pomalu'],
    yt: 'cable bicep curl form' },
  { id: 'band_curl', name: 'Bicepsový zdvih s gumou', p: 'biceps', req: ['band'], load: 'reps', reps: [12, 20], rest: 45, sh: 0, bk: 0,
    cues: ['Stoupni si na gumu', 'Lokty u těla', 'Dolů pomalu'],
    yt: 'resistance band bicep curl' },
  { id: 'light_hammer_curl', name: 'Kladivový zdvih s lehkými jednoručkami', p: 'biceps', req: ['db_light'], load: 'reps', reps: [15, 25], rest: 45, sh: 0, bk: 0,
    cues: ['Lehká váha → pomalé tempo: 1 s nahoru, 3 s dolů', 'Dlaně k sobě, lokty u těla', 'Bez švihu'],
    yt: 'hammer curl proper form' },

  // ---------- Triceps ----------
  { id: 'cable_pushdown', name: 'Stahování kladky na triceps', p: 'triceps', req: ['cable'], load: 'weight', machine: true, inc: 2.5, reps: [10, 15], rest: 60, sh: 0, bk: 0,
    cues: ['Lokty u těla, nehýbou se', 'Dole propni lokty', 'Nahoru pomalu'],
    yt: 'tricep pushdown proper form' },
  { id: 'band_pushdown', name: 'Triceps s gumou ukotvenou nahoře', p: 'triceps', req: ['band'], load: 'reps', reps: [12, 20], rest: 45, sh: 0, bk: 0,
    cues: ['Gumu ukotvi nahoře ve dveřích', 'Lokty u těla, nehýbou se', 'Dole propni lokty'],
    yt: 'resistance band tricep pushdown' },
  { id: 'light_kickback', name: 'Zapažování s lehkou jednoručkou', p: 'triceps', req: ['db_light'], load: 'reps', perSide: true, reps: [12, 20], rest: 45, sh: 0, bk: 0,
    cues: ['Volnou rukou se opři o židli, záda rovná', 'Paže u těla, pohybuje se jen předloktí', 'Nahoře propni loket a podrž'],
    yt: 'dumbbell tricep kickback form' },

  // ---------- Střed těla ----------
  { id: 'plank', name: 'Plank (vzpor na předloktích)', p: 'core', req: [], load: 'time', reps: [20, 60], rest: 45, sh: 0, bk: 0,
    cues: ['Lokty pod rameny, tělo v rovině', 'Zatni hýždě a břicho, neprohýbej bedra', 'Dýchej plynule'],
    yt: 'plank proper form' },
  { id: 'pallof_cable', name: 'Pallof press na kladce', p: 'core', req: ['cable'], load: 'weight', machine: true, perSide: true, inc: 2.5, reps: [10, 15], rest: 45, sh: 0, bk: 0,
    cues: ['Bokem ke kladce, madlo u hrudníku', 'Vytlač ruce před sebe a nenech se natočit', 'Pomalu zpět'],
    yt: 'pallof press cable' },
  { id: 'pallof_band', name: 'Pallof press s gumou', p: 'core', req: ['band'], load: 'reps', perSide: true, reps: [10, 15], rest: 45, sh: 0, bk: 0,
    cues: ['Gumu ukotvi bokem ve výšce hrudníku', 'Vytlač ruce před sebe a nenech se natočit', 'Pomalu zpět'],
    yt: 'pallof press resistance band' },
  { id: 'dead_bug', name: 'Dead bug (ruce ke stropu)', p: 'core', req: [], load: 'reps', perSide: true, reps: [8, 12], rest: 45, sh: 0, bk: 0,
    cues: ['Leh na zádech, bedra přitisknutá k zemi', 'Ruce míří ke stropu, střídavě natahuj nohy', 'Pomalu, bedra se nesmí odlepit'],
    yt: 'dead bug exercise legs only' },
  { id: 'bird_dog', name: 'Bird dog', p: 'core', req: [], load: 'reps', perSide: true, reps: [8, 12], rest: 45, sh: 1, bk: 0,
    cues: ['Vzpor na kolenou, záda rovná', 'Natáhni opačnou ruku a nohu, 2 s podrž', 'Když rameno bolí, natahuj jen nohu'],
    yt: 'bird dog exercise form' },
  { id: 'side_plank', name: 'Boční plank', p: 'core', req: [], load: 'time', perSide: true, reps: [15, 45], rest: 45, sh: 1, bk: 0,
    cues: ['Loket pod ramenem', 'Tělo v rovině, boky nahoru', 'Lehčí varianta: spodní koleno na zemi'],
    yt: 'side plank form' },
  { id: 'hanging_knee_raise', name: 'Přitahování kolen ve visu', p: 'core', req: ['pullup_bar'], load: 'reps', reps: [8, 15], rest: 60, sh: 2, bk: 0,
    cues: ['Vis na hrazdě, ramena aktivně dolů od uší', 'Pokrčená kolena přitáhni k hrudníku, pánev se podsadí', 'Dolů pomalu, bez houpání'],
    yt: '' },

  // ---------- Kardio na konec ----------
  { id: 'incline_walk', name: 'Chůze do kopce na pásu', p: 'cardio', req: ['treadmill'], load: 'duration', duration: 600,
    steps: ['Sklon 8–12 %, rychlost 4,5–5,5 km/h', 'Tempo, kdy se zadýcháš, ale ještě zvládneš mluvit', 'Nedrž se madel'],
    cues: [], yt: 'incline treadmill walk' },
  { id: 'bike_intervals', name: 'Kolo / orbitrek – intervaly', p: 'cardio', req: ['cardio_machine'], load: 'duration', duration: 600,
    steps: ['2 min rozjezd', '6× (30 s svižně + 60 s volně)', '2 min vyjetí'],
    cues: [], yt: '' },
  { id: 'rope_intervals', name: 'Švihadlo – intervaly', p: 'cardio', req: ['jump_rope'], load: 'duration', duration: 300, quiet: 'march_intervals',
    steps: ['8× (30 s skákání + 30 s pauza)', 'Skákej nízko a měkce na špičkách', 'Když bolí kolena nebo lýtka nebo nemůžeš skákat, klepni na „Bez skákání“'],
    cues: [], yt: '' },
  { id: 'march_intervals', name: 'Chůze na místě s vysokými koleny', p: 'cardio', req: [], load: 'duration', duration: 300,
    steps: ['8× (30 s rychle + 30 s volně)', 'Bez skákání, šetrné ke kloubům'],
    cues: [], yt: '' },
];

// Obrázky výchozí a konečné polohy: free-exercise-db (github.com/yuhonas/free-exercise-db), licence Unlicense.
// Soubory: img/<název>-0.jpg a img/<název>-1.jpg
const IMAGES = {
  leg_press: 'Leg_Press',
  goblet_squat: 'Goblet_Squat',
  leg_extension: 'Leg_Extensions',
  bw_squat: 'Bodyweight_Squat',
  band_squat: 'Squats_-_With_Bands',
  hip_thrust_machine: 'Barbell_Hip_Thrust',
  leg_curl: 'Lying_Leg_Curls',
  hip_thrust_bb: 'Barbell_Hip_Thrust',
  db_rdl: 'Stiff-Legged_Dumbbell_Deadlift',
  back_ext: 'Hyperextensions_Back_Extensions',
  glute_bridge: 'Butt_Lift_Bridge',
  single_glute_bridge: 'Single_Leg_Glute_Bridge',
  band_glute_bridge: 'Butt_Lift_Bridge',
  db_reverse_lunge: 'Dumbbell_Rear_Lunge',
  db_step_up: 'Dumbbell_Step_Ups',
  split_squat_bw: 'One_Leg_Barbell_Squat',
  reverse_lunge_bw: 'Dumbbell_Rear_Lunge',
  chest_press_machine: 'Leverage_Chest_Press',
  db_bench_neutral: 'Dumbbell_Bench_Press_with_Neutral_Grip',
  bb_bench: 'Barbell_Bench_Press_-_Medium_Grip',
  band_press: 'Standing_Cable_Chest_Press',
  incline_pushup: 'Incline_Push-Up',
  pushup: 'Pushups',
  cable_row: 'Seated_Cable_Rows',
  chest_supported_row: 'Leverage_Iso_Row',
  db_row: 'One-Arm_Dumbbell_Row',
  band_row: 'Seated_Cable_Rows',
  door_row: 'Inverted_Row_with_Straps',
  lat_pulldown: 'V-Bar_Pulldown',
  band_pulldown: 'V-Bar_Pulldown',
  cable_ext_rot: 'External_Rotation_with_Cable',
  band_ext_rot: 'External_Rotation_with_Band',
  side_ext_rot: 'External_Rotation',
  face_pull: 'Face_Pull',
  reverse_fly_machine: 'Reverse_Machine_Flyes',
  band_pull_apart: 'Band_Pull_Apart',
  light_rear_fly: 'Seated_Bent-Over_Rear_Delt_Raise',
  db_hammer_curl: 'Hammer_Curls',
  cable_curl: 'Standing_Biceps_Cable_Curl',
  band_curl: 'Dumbbell_Bicep_Curl',
  light_hammer_curl: 'Hammer_Curls',
  cable_pushdown: 'Triceps_Pushdown',
  band_pushdown: 'Triceps_Pushdown',
  light_kickback: 'Tricep_Dumbbell_Kickback',
  plank: 'Plank',
  pallof_cable: 'Pallof_Press',
  pallof_band: 'Pallof_Press',
  dead_bug: 'Dead_Bug',
  side_plank: 'Side_Bridge',
  kb_goblet_squat: 'Goblet_Squat',
  db_hip_thrust: 'Barbell_Hip_Thrust',
  db_glute_bridge: 'Butt_Lift_Bridge',
  mini_band_bridge: 'Butt_Lift_Bridge',
  db_floor_press: 'Dumbbell_Floor_Press',
  kb_row: 'One-Arm_Dumbbell_Row',
  trx_row: 'Inverted_Row_with_Straps',
  kb_deadlift: 'Sumo_Deadlift',
  kb_swing: 'One-Arm_Kettlebell_Swings',
  monster_walk: 'Monster_Walk',
  chin_up_band: 'Band_Assisted_Pull-Up',
  chin_up: 'Chin-Up',
  hanging_knee_raise: 'Hanging_Leg_Raise',
  // Bird_Dog-0 = free-exercise-db „Hip_Circles_prone“ (vzpor na kolenou);
  // Bird_Dog-1 = Pexels, foto 20860617, autor Funkcinės Terapijos Centras, licence Pexels (zdarma, úpravy povoleny), zmenšeno.
  bird_dog: 'Bird_Dog',
  incline_walk: 'Walking_Treadmill',
  bike_intervals: 'Bicycling_Stationary',
  rope_intervals: 'Rope_Jumping',
  march_intervals: 'Fast_Skipping',
};

// Kde obrázek ukazuje jiné vybavení než cvik v aplikaci.
const IMAGE_NOTES = {
  goblet_squat: 'Na obrázku s kettlebellem, s jednoručkou je to stejné.',
  hip_thrust_machine: 'Na obrázku s osou, na stroji je pohyb stejný.',
  band_glute_bridge: 'Na obrázku bez gumy, gumu si přetáhni přes boky.',
  split_squat_bw: 'Na obrázku s osou, ty cvičíš bez zátěže se zadní nohou na židli.',
  reverse_lunge_bw: 'Na obrázku s jednoručkami, bez nich je pohyb stejný.',
  band_press: 'Na obrázku s kladkou, s gumou je pohyb stejný.',
  band_row: 'Na obrázku s kladkou, s gumou kolem chodidel je pohyb stejný.',
  door_row: 'Na obrázku s popruhy, místo nich použij ručník přes kliky dveří.',
  band_pulldown: 'Na obrázku s kladkou, s gumou je pohyb stejný.',
  band_curl: 'Na obrázku s jednoručkami, s gumou pod chodidly je pohyb stejný.',
  band_pushdown: 'Na obrázku s kladkou, s gumou je pohyb stejný.',
  pallof_band: 'Na obrázku s kladkou, s gumou je pohyb stejný.',
  dead_bug: 'Na obrázku se natahuje i ruka, ty nech ruce mířit ke stropu.',
  db_hip_thrust: 'Na obrázku s osou, ty máš jednoručku na bocích.',
  db_glute_bridge: 'Na obrázku bez zátěže, jednoručku si polož přes boky.',
  mini_band_bridge: 'Na obrázku bez gumy, minigumu si dej nad kolena.',
  kb_row: 'Na obrázku s jednoručkou, s kettlebellem je pohyb stejný.',
  kb_deadlift: 'Na obrázku s osou, ty držíš kettlebell mezi chodidly.',
  kb_swing: 'Na obrázku jednoruč, ty drž kettlebell oběma rukama.',
  chin_up_band: 'Na obrázku nadhmatem, ty chytni podhmatem na šířku ramen.',
  incline_walk: 'Na obrázku po rovině, ty si nastav sklon 8–12 %.',
  bike_intervals: 'Stejně to platí pro orbitrek nebo veslo.',
  march_intervals: 'Na obrázku poskoky, ty jen rychle choď na místě a zvedej kolena.',
};

const pair = (f) => [`img/${f}-0.jpg`, `img/${f}-1.jpg`];
const STEP_IMAGES = EXERCISES.flatMap((e) => (e.steps || []).map((s) => s.img).filter(Boolean));
export const IMAGE_FILES = [...new Set([...Object.values(IMAGES), ...STEP_IMAGES])].flatMap(pair);

for (const e of EXERCISES) {
  const f = IMAGES[e.id];
  if (f) {
    e.img = pair(f);
    e.imgNote = IMAGE_NOTES[e.id] || '';
  }
  // Kroky (rozcvička, kardio): text nebo { t, img } → vždy objekt, obrázky jako cesty.
  if (e.steps) e.steps = e.steps.map((s) => (typeof s === 'string' ? { t: s } : { ...s, imgs: s.img ? pair(s.img) : null }));
}

export const EX = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

// Šablony: sloty s pohybovým vzorem.
//   v   = kolikátý cvik z pořadí vybrat (pro pestrost mezi A/B/C)
//   alt = náhradní vzor, když pro hlavní nic nezbude
//   pri = 1 vždy, 2 od 45 min, 3 od 60 min
export const TEMPLATES = {
  A: { name: 'Trénink A', focus: 'Dřep · tlak · přítah', slots: [
    { p: 'warmup', pri: 1 },
    { p: 'squat', v: 0, sets: 3, pri: 1 },
    { p: 'push_h', v: 0, sets: 3, pri: 1 },
    { p: 'pull_h', v: 0, sets: 3, pri: 1 },
    { p: 'hinge', v: 0, sets: 3, pri: 1 },
    { p: 'rotator', v: 0, sets: 2, pri: 2 },
    { p: 'core', v: 0, sets: 3, pri: 1 },
    { p: 'cardio', pri: 3 },
  ] },
  B: { name: 'Trénink B', focus: 'Nohy jednonož · záda · biceps', slots: [
    { p: 'warmup', pri: 1 },
    { p: 'lunge', v: 0, sets: 3, pri: 1 },
    { p: 'pull_v', v: 0, alt: 'pull_h', altV: 1, sets: 3, pri: 1 },
    { p: 'push_h', v: 1, sets: 3, pri: 1 },
    { p: 'hinge', v: 1, sets: 3, pri: 1 },
    { p: 'biceps', v: 0, sets: 2, pri: 2 },
    { p: 'core', v: 1, sets: 3, pri: 1 },
    { p: 'cardio', pri: 3 },
  ] },
  C: { name: 'Trénink C', focus: 'Dřep · hýždě · triceps · horní záda', slots: [
    { p: 'warmup', pri: 1 },
    { p: 'squat', v: 1, sets: 3, pri: 1 },
    { p: 'pull_h', v: 2, sets: 3, pri: 1 },
    { p: 'push_h', v: 0, sets: 3, pri: 1 },
    { p: 'hinge', v: 2, sets: 3, pri: 1 },
    { p: 'triceps', v: 0, sets: 2, pri: 2 },
    { p: 'upper_back', v: 0, sets: 2, pri: 2 },
    { p: 'core', v: 2, sets: 3, pri: 1 },
    { p: 'cardio', pri: 3 },
  ] },
};
export const ROTATION = ['A', 'B', 'C'];

const GYM = ['db_light', 'db', 'barbell', 'bench', 'pullup_bar', 'cable', 'machines', 'treadmill', 'cardio_machine'];

export const DEFAULT_LOCATIONS = [
  { id: 'home', name: 'Doma', minutes: 30, equipment: ['db_light', 'band', 'jump_rope'] },
  { id: 'gym_cz', name: 'Posilovna', minutes: 60, equipment: [...GYM] },
];
