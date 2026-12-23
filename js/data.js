// Statická data: vybavení, cviky, šablony tréninků, výchozí místa.
//
// Cvik:
//   id, name, p (pohybový vzor), req (potřebné vybavení – vše musí být k dispozici)
//   load: 'weight' (kg × opakování) | 'reps' (jen opakování) | 'time' (sekundy) | 'duration' (rozcvička/kardio s odpočtem)
//   reps: [min, max] opakování (u 'time' sekundy)
//   inc: krok přidávání váhy (kg)
//   machine: váhy se liší podle posilovny → historie se vede zvlášť pro každé místo
//   perHand: váha je na jednu jednoručku; perSide: opakování na každou stranu
//   side: u perSide co je „strana“ ('ruka' | 'noha' | 'strana'); alt: strany se střídají v rámci série
//   blocks: rozcvička po stanovištích (viz níže)
//   rest: pauza mezi sériemi (s); v tréninku se omezí na MAX_REST (engine.js, 60 s)
//   sh / bk: zátěž ramene / kříže  0 = šetrné, 1 = opatrně (jen bez bolesti), 2 = při omezení vyřadit
//   cues: body k technice; yt: hledání videa
//   anim: kreslená animace (klíč z ANIMS); když chybí, doplní se id cviku (animace v anim-cviky.js)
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

// ---------- Rozcvička ----------
// Jde po stanovištích, ať se zbytečně nepřechází: zahřátí (pás / švihadlo / chůze) → podložka → ve stoje.
// Na podložce v pořadí poloh: leh na zádech → na boku → na čtyřech → klek, pak se člověk zvedne do stoje.
// Bez podložky se místo bloku „Na podložce“ cvičí podobné pohyby ve stoje (blok s mat: false).
// Krok: id, t = co dělat, d = jak (ukáže se u aktuálního kroku), img = obrázek z img/ (bez -0/-1),
//   f = který snímek ukázat, note = poznámka k obrázku, anim = kreslená animace (místo fotky, i animace cviku),
//   sec = časovaný krok (časovač), est = odhad v sekundách, pri: 2 = jen v delším tréninku (od 45 min)
const S_TREAD = { id: 'tread', t: 'Chůze na pásu 5 min', d: 'První 2 minuty volně, pak svižněji. Sklon klidně 3–5 %. Zahřej se, ale nezadýchej.', anim: 'incline_walk', sec: 300 };
const S_ROPE = { id: 'rope', t: 'Švihadlo 2 min, lehce', d: 'Nízko a měkce na špičkách, klidně s krátkými pauzami.', anim: 'rope_intervals', sec: 120 };
const S_MARCH = { id: 'march', t: 'Chůze na místě 2 min', d: 'Postupně zvedej kolena výš a přidej paže.', anim: 'march', sec: 120 };

const W_MAT = [
  { id: 'pelvic_tilt', t: 'Houpání pánve vleže, 10×', d: 'Leh na zádech, kolena pokrčená. Pomalu přitlač bedra k podložce a zase povol. Malý pohyb, nic nesmí bolet.', anim: 'pelvic_tilt', est: 30, pri: 2 },
  { id: 'bridge', t: 'Hýžďový most, 10×', d: 'Leh na zádech, chodidla blízko hýždí. Tlač přes paty, nahoře 2 s zatni hýždě. Bedra neprohýbej.', anim: 'glute_bridge', est: 40 },
  { id: 'open_book', t: 'Otevírání knihy na boku, 6× na každou stranu', d: 'Leh na boku, kolena pokrčená před sebou, paže natažené před hrudníkem. Horní paži přenes obloukem na druhou stranu a sleduj ji pohledem. Kolena zůstávají u sebe. Paži veď jen tam, kam rameno pustí bez bolesti.', anim: 'open_book', est: 50 },
  { id: 'cat_cow', t: 'Kočka a kráva na čtyřech, 8×', d: 'Dlaně pod rameny, kolena pod kyčlemi. S výdechem vyhrb záda, s nádechem je jemně prohni. Plynule, bez bolesti v kříži.', anim: 'cat_cow', est: 30 },
  { id: 'rock_back', t: 'Na čtyřech zadek k patám a zpět, 8×', d: 'Dlaně zůstávají na místě. Pomalu posuň zadek k patám a vrať se. Záda drž rovná.', anim: 'rock_back', est: 30, pri: 2 },
  { id: 'bird_dog', t: 'Bird dog, 5× na každou stranu', d: 'Na čtyřech natáhni opačnou ruku a nohu, 2 s podrž, vyměň. Když rameno bolí, natahuj jen nohu.', anim: 'bird_dog', est: 50, pri: 2 },
  { id: 'hip_flexor', t: 'Protažení kyčle v kleku, 8× na každou stranu', d: 'Zadní koleno na podložce, přední chodidlo vpředu. Zatni hýždi zadní nohy a pomalu přenášej váhu dopředu a zpět. Bedra neprohýbej.', img: 'Kneeling_Hip_Flexor', f: 1, est: 50 },
];
const W_NOMAT = [
  { id: 'hinge', t: 'Předklon s rovnými zády, 10×', d: 'Ruce v bok, kolena lehce pokrčená. Posuň zadek dozadu, záda drž rovná, a zase se narovnej. Jen do mírného tahu v zadní straně stehen.', anim: 'hinge', est: 35 },
  { id: 'cat_cow_st', t: 'Kočka a kráva ve stoje, 8×', d: 'Mírný podřep, dlaně na stehnech nad koleny. S výdechem vyhrb záda, s nádechem je jemně prohni.', anim: 'cat_cow_st', est: 30 },
  { id: 'trunk_rot', t: 'Rotace trupu, 8× na každou stranu', d: 'Ruce v bok, pánev zůstává čelem dopředu, otáčí se jen trup. Pomalu, v pohodlném rozsahu.', img: 'Middle_Back_Stretch', f: 1, est: 40 },
  { id: 'knee_hug', t: 'Přitažení kolene k hrudníku ve stoje, 5× každá noha', d: 'Volnou rukou se klidně přidrž. Koleno přitáhni, 1–2 s podrž a vyměň nohy.', anim: 'knee_hug', est: 40, pri: 2 },
  { id: 'hip_flexor_st', t: 'Protažení kyčle ve výpadu, 8× na každou stranu', d: 'Velký krok vpřed, zadní pata nahoře. Zatni hýždi zadní nohy a pomalu přenášej váhu dopředu a zpět. Bedra neprohýbej.', img: 'Standing_Hip_Flexors', f: 1, est: 50 },
];
const W_STAND = [
  { id: 'arms', t: 'Kroužení pažemi, 10× vpřed a 10× vzad', d: 'Jen v rozsahu, kde rameno nebolí.', img: 'Arm_Circles', f: 1, est: 30 },
  { id: 'ext_rot', t: 'Zevní rotace bez zátěže, 10×', d: 'Loket přitisknutý k boku, předloktí otáčej ven jako dveře na pantu.', img: 'External_Rotation_with_Band', f: 1, note: 'Na obrázku s gumou, v rozcvičce ji nepotřebuješ.', est: 25 },
  { id: 'swing_fb', t: 'Švihy nohou vpřed a vzad, 10× každá noha', d: 'Přidrž se stojanu nebo zdi. Švihej uvolněně, rozsah postupně zvětšuj, trup drž rovně.', img: 'Front_Leg_Raises', f: 0, est: 40 },
  { id: 'swing_side', t: 'Švihy nohou do stran, 10× každá noha', d: 'Jednou rukou se přidrž. Noha švihá do strany a zpátky před druhou nohu, rozsah postupně zvětšuj.', img: 'Side_Leg_Raises', f: 1, est: 40, pri: 2 },
  { id: 'squat', t: 'Dřep s vlastní vahou, 10× pomalu', d: 'Paty na zemi, kolena ve směru špiček, jen do pohodlné hloubky.', anim: 'bw_squat', est: 35 },
  { id: 'lunge', t: 'Výpady vzad, 5× každá noha', d: 'Krok vzad, zadní koleno jemně ke zemi, trup vzpřímený.', anim: 'reverse_lunge_bw', est: 40, pri: 2 },
];
const warmBlocks = (st, first) => [
  { st, steps: [first] },
  { st: 'Na podložce', mat: true, steps: W_MAT },
  { st: 'Ve stoje místo podložky', mat: false, steps: W_NOMAT },
  { st: 'Ve stoje', steps: W_STAND },
];

export const EXERCISES = [
  // ---------- Rozcvička ----------
  { id: 'warmup_gym', name: 'Rozcvička', p: 'warmup', req: ['treadmill'], load: 'duration', blocks: warmBlocks('Pás', S_TREAD), cues: [], yt: '' },
  // Doma je první volba chůze na místě (22. 12.: ne švihadlo); švihadlo je pod „Vyměnit“.
  { id: 'warmup_bw', name: 'Rozcvička', p: 'warmup', req: [], load: 'duration', blocks: warmBlocks('Zahřátí', S_MARCH), cues: [], yt: '' },
  { id: 'warmup_rope', name: 'Rozcvička', p: 'warmup', req: ['jump_rope'], load: 'duration', quiet: 'warmup_bw', blocks: warmBlocks('Zahřátí', S_ROPE), cues: [], yt: '' },

  // ---------- Dřep ----------
  // bk: 1 od 22. 12. 2026: při legpressu bolela dolní záda → při omezení „Kříž“ až za goblet dřepem.
  { id: 'leg_press', name: 'Legpress', p: 'squat', req: ['machines'], load: 'weight', machine: true, inc: 5, reps: [10, 15], rest: 120, sh: 0, bk: 1,
    cues: ['Bedra i pánev celou dobu přitisknuté k opěradlu. Dole se pánev nesmí podsadit ani odlepit.', 'Spouštěj jen do hloubky, kde to platí. Raději menší rozsah.', 'Chodidla na šířku ramen, spíš výš na plotně', 'Kolena míří ve směru špiček, nahoře je úplně nepropínej', 'Když se ozve kříž, přestaň a dej „Bolí to“'],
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
    cues: ['Osa kolene v ose otáčení stroje', 'Válec nastav těsně nad paty (kolem Achillovky), ne na lýtka', 'Špičky přitáhni k holením a tak je drž, lýtka se pak zapojí méně', 'Pánev drž přitisknutou k lavici, nezvedej ji', 'Raději menší váha, zpět pomalu (2–3 s)'],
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
  // Od 22. 12. 2026: na stroji bolelo rameno → stroj sh: 1 a jako první volba tlak vleže na zemi (podlaha hlídá rozsah).
  { id: 'chest_press_machine', name: 'Tlak na hrudník na stroji', p: 'push_h', req: ['machines'], load: 'weight', machine: true, inc: 5, reps: [8, 12], rest: 90, sh: 1, bk: 0,
    cues: ['Sedák nastav tak, aby madla byla ve výšce spodní části hrudníku, ne u ramen', 'Výchozí poloha madel před hrudníkem: lokty nesmí jít za záda (má-li stroj nastavení rozsahu, zkrať ho)', 'Neutrální úchop (dlaně k sobě), lokty asi 45° od těla', 'Lopatky stažené k sobě a dolů', 'Malá váha a jen v rozsahu bez bolesti'],
    yt: 'chest press machine proper form' },
  { id: 'db_floor_press', name: 'Tlak s jednoručkami vleže na zemi (dlaně k sobě)', p: 'push_h', req: ['db'], load: 'weight', perHand: true, inc: 2, reps: [8, 12], rest: 90, sh: 0, bk: 0,
    cues: ['Leh na zádech, kolena pokrčená, chodidla na zemi', 'Dlaně k sobě, lokty asi 45° od těla', 'Spouštěj, dokud se lokty lehce nedotknou země. Podlaha hlídá rozsah a šetří rameno.', 'Nahoru plynule, dolů pomalu'],
    yt: '' },
  { id: 'db_bench_neutral', name: 'Tlak s jednoručkami na lavici (dlaně k sobě)', p: 'push_h', req: ['db', 'bench'], load: 'weight', perHand: true, inc: 2, reps: [8, 12], rest: 90, sh: 0, bk: 0,
    cues: ['Dlaně k sobě, lokty podél těla', 'Lopatky stažené, chodidla pevně na zemi', 'Spouštěj pomalu, jen do bezbolestné hloubky (lokty ne pod úroveň lavice)'],
    yt: 'neutral grip dumbbell bench press' },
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
  // Bez pásu a kola je první volba chůze na místě, švihadlo je pod „Vyměnit“ (stejně jako u rozcvičky).
  { id: 'march_intervals', name: 'Chůze na místě s vysokými koleny', p: 'cardio', req: [], load: 'duration', duration: 300, anim: 'march',
    steps: ['8× (30 s rychle + 30 s volně)', 'Bez skákání, šetrné ke kloubům'],
    cues: [], yt: '' },
  { id: 'rope_intervals', name: 'Švihadlo – intervaly', p: 'cardio', req: ['jump_rope'], load: 'duration', duration: 300, quiet: 'march_intervals',
    steps: ['8× (30 s skákání + 30 s pauza)', 'Skákej nízko a měkce na špičkách', 'Když bolí kolena nebo lýtka nebo nemůžeš skákat, klepni na „Bez skákání“'],
    cues: [], yt: '' },
];

// Cviky mají místo fotek kreslené animace (anim-cviky.js, klíč = id cviku, viz `e.anim` níže).
// Fotky zůstaly jen u některých kroků rozcvičky (pole `img` u kroku): free-exercise-db
// (github.com/yuhonas/free-exercise-db), licence Unlicense. Soubory: img/<název>-0.jpg a img/<název>-1.jpg

// Jednostranné cviky (perSide): co je „strana“. alt = strany se v sérii střídají (jinak nejdřív jedna, pak druhá).
const SIDES = {
  single_glute_bridge: 'noha', db_reverse_lunge: 'noha', db_step_up: 'noha', split_squat_bw: 'noha', reverse_lunge_bw: 'noha',
  monster_walk: 'strana',
  db_row: 'ruka', kb_row: 'ruka', cable_ext_rot: 'ruka', band_ext_rot: 'ruka', side_ext_rot: 'ruka', light_kickback: 'ruka',
  pallof_cable: 'strana', pallof_band: 'strana', dead_bug: 'strana', bird_dog: 'strana', side_plank: 'strana',
};
const ALT_SIDES = ['dead_bug', 'bird_dog'];

// „na každou ruku / nohu / stranu“
const SIDE_ACC = { ruka: 'ruku', noha: 'nohu', strana: 'stranu' };
export const sideAcc = (ex) => SIDE_ACC[ex.side] || 'stranu';
// Jak se jednostranný cvik cvičí, jednou větou.
export function sideHow(ex) {
  if (!ex.perSide) return '';
  const u = ex.load === 'time' ? 's' : 'opak.';
  const r = `${ex.reps[0]}–${ex.reps[1]} ${u}`;
  if (ex.alt) return `1 série = ${r} na každou stranu, střídavě. Pauza až po sérii.`;
  const one = { ruka: 'jednou rukou', noha: 'jednou nohou', strana: 'na jednu stranu' }[ex.side] || 'na jednu stranu';
  const two = { ruka: 'druhou', noha: 'druhou', strana: 'na druhou' }[ex.side] || 'na druhou';
  return `1 série = ${r} ${one}, hned potom ${r} ${two}. Pauza až po obou.`;
}

const pair = (f) => [`img/${f}-0.jpg`, `img/${f}-1.jpg`];
const allSteps = (e) => [...(e.steps || []), ...(e.blocks || []).flatMap((b) => b.steps)];
const STEP_IMAGES = EXERCISES.flatMap((e) => allSteps(e).map((s) => s.img).filter(Boolean));
export const IMAGE_FILES = [...new Set(STEP_IMAGES)].flatMap(pair);

// Krok rozcvičky / kardia: text nebo { t, img } → vždy objekt, obrázky jako cesty.
const normStep = (s) => (typeof s === 'string' ? { t: s } : { ...s, imgs: s.img ? pair(s.img) : null });

for (const e of EXERCISES) {
  // Kreslená animace: každý cvik kromě rozcviček (ty mají animace a fotky u kroků) má animaci se svým id.
  if (!e.anim && !e.blocks) e.anim = e.id;
  if (e.steps) e.steps = e.steps.map(normStep);
  if (e.blocks) e.blocks = e.blocks.map((b) => ({ ...b, steps: b.steps.map(normStep) }));
  if (e.perSide) {
    e.side = SIDES[e.id] || 'strana';
    e.alt = ALT_SIDES.includes(e.id);
  }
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
