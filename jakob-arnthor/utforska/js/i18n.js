// Alla korta texter: [svenska, isländska]. Engelskan ligger i ui-en.js; saknas en text visas den svenska.
import { EN } from './ui-en.js';
export const LANGS = ['sv', 'is', 'en'], NAMES = { sv: 'Svenska', is: 'Íslenska', en: 'English' };
const S = {
  tree: ['Trädet', 'Tréð'], map: ['Kartan', 'Kortið'], stories: ['Berättelser', 'Sögur'], find: ['Sök', 'Leita'], close: ['Stäng', 'Loka'], 
  heroP: ['Vår släkt genom 1 260 år', 'Ættin okkar í 1.260 ár'], pair: ['{a} och {b}', '{a} og {b}'], docs: ['Dokument', 'Skjöl'], docP: ['Handskrifter, kartor och bilder som hör till släkten. Tryck på ett dokument för att läsa mer.', 'Handrit, kort og myndir sem tengjast ættinni. Ýttu á skjal til að lesa meira.'], inTree: ['I trädet', 'Í trénu'], whoThen: ['Vilka i släkten levde {y}?', 'Hverjir í ættinni voru á lífi {y}?'], says: ['Så står det', 'Þar stendur'], line: ['Visa raden', 'Sýna línuna'], zin: ['Förstora', 'Stækka'], zout: ['Hela bilden', 'Öll myndin'], prevD: ['Föregående dokument', 'Fyrra skjal'], nextD: ['Nästa dokument', 'Næsta skjal'], listen: ['Lyssna hos Islands kyrka', 'Hlusta á vef kirkjunnar'], pic1: ['Bild', 'Mynd'], seeAll: ['Visa alla', 'Sjá allt'],
  allC: ['Alla 1 312 i samma bild, från oss till vikingatiden.', 'Allir 1.312 á einni mynd, frá okkur til víkingaaldar.'], tapT: ['Tryck på ett namn för att gå vidare', 'Ýttu á nafn til að halda áfram'], backTo: ['Tillbaka till {x}', 'Til baka: {x}'], backMap: ['Tillbaka till kartan', 'Til baka á kortið'], backSt: ['Tillbaka till berättelsen', 'Til baka í söguna'], mapP: ['Alla gårdar och byar där släkten har levt.', 'Allir bæir og staðir þar sem ættin hefur búið.'], seeFilm: ['Se filmen', 'Horfa á myndina'], playFilm: ['Spela filmen', 'Spila myndina'], film: ['Filmen om släkten', 'Myndin um ættina'], filmP: ['3 minuter och 23 sekunder, på isländska med engelsk text.', '3 mínútur og 23 sekúndur, á íslensku með enskum texta.'],
  storP: ['Fjorton händelser, från ett vikingaskepp till en juldag i Reykjavík.', 'Fjórtán atburðir, frá víkingaskipi til jóladags í Reykjavík.'], next: ['Nästa berättelse', 'Næsta saga'], inStory: ['I berättelsen', 'Í sögunni'],
  one: ['En person', 'Ein manneskja'], all: ['Hela släkten', 'Öll ættin'], walk: ['Följ släkten bakåt', 'Fylgja ættinni aftur'], stop: ['Stanna här', 'Stoppa hér'], gen: ['{n} generationer bakåt', '{n} kynslóðir aftur'], gen1: ['1 generation bakåt', '1 kynslóð aftur'],
  endH: ['Längre bak vet vi inte', 'Lengra vitum við ekki'], endP: ['{n} generationer och {y} år från {x}.', '{n} kynslóðir og {y} ár frá {x}.'], homeTo: ['Tillbaka till {x}', 'Aftur til {x}'], noPar: ['Här slutar spåret bakåt.', 'Hér endar slóðin.'],
  sibs: ['Syskon', 'Systkini'], half: ['halvsyskon', 'hálfsystkini'], way: ['Så hänger ni ihop med {x}', 'Tengingin við: {x}'], wayS: ['Vägen till {x}', 'Leiðin: {x}'], ways: ['{n} olika vägar leder hit.', '{n} leiðir liggja hingað.'], onMap: ['Visa på kartan', 'Sýna á korti'], read: ['Läs berättelsen', 'Lesa söguna'], unk: ['Årtal saknas', 'Ártal vantar'], turned: ['blev {n} år', 'varð {n} ára'], ownTree: ['Rims släkt har ett eget träd', 'Ætt Rim á sitt eigið tré'],
  allP: ['Tryck på ett namn för att öppna personen. Dra i reglaget för att gå längre bakåt.', 'Ýttu á nafn til að opna. Dragðu sleðann til að fara lengra aftur.'], about: ['Omkring {y}', 'Um {y}'], anc: ['{n} förfäder', '{n} forfeður'], near: ['Nära', 'Nálægt'], far: ['Ända till {y}', 'Allt til {y}'], ringsA: ['Hela släktträdet som ringar, med Jakob och Ragnheiður, Arnþór och María Helga i mitten', 'Allt ættartréð sem hringir, með Jakobi og Ragnheiði, Arnþóri og Maríu Helgu í miðju'],
  allT: ['Alla tider', 'Öll ár'], year: ['År {y}', 'Árið {y}'], ppl: ['{n} personer', '{n} manns'], ppl1: ['1 person', '1 maður'], play: ['Spela upp tiden', 'Spila tímann'], abroad: ['Utanför Island', 'Utan Íslands'], approx: ['Lägena är ungefärliga.', 'Staðsetningar eru áætlaðar.'], hintM: ['Tryck på en plats för att se vilka som bodde där', 'Ýttu á stað til að sjá hver bjó þar'], whole: ['Hela Island', 'Allt Ísland'], mapA: ['Karta över Island med platser där släkten har levt', 'Kort af Íslandi með stöðum ættarinnar'], noMap: ['Kartan gick inte att hämta. Här är platserna i stället.', 'Ekki tókst að sækja kortið. Hér eru staðirnir.'],
  sPh: ['Namn, plats eller årtal', 'Nafn, staður eða ártal'], hitP: ['Personer', 'Fólk'], hitL: ['Platser', 'Staðir'], hitS: ['Berättelser', 'Sögur'], hitY: ['Levde år {y}', 'Á lífi árið {y}'], hitB: ['Nämns i texten', 'Nefnt í texta'], none: ['Inget hittades. Prova ett förnamn, en gård eller ett årtal.', 'Ekkert fannst. Prófaðu nafn, bæ eða ártal.'], tryT: ['Prova till exempel', 'Prófaðu til dæmis'], start4: ['Börja här', 'Byrjaðu hér'],
  src: ['Källor', 'Heimildir'], pics: ['Bilder', 'Myndir'], poster: ['Hela stamtavlan som affisch', 'Allt ættartréð sem veggspjald'], load: ['Hämtar släkten …', 'Sæki ættina …'],
  title: ['Jakob och Arnþór', 'Jakob og Arnþór'], lang: ['Språk', 'Tungumál'], err: ['Släktdatan gick inte att hämta. Ladda om sidan.', 'Ekki tókst að sækja gögnin. Endurhladdu síðuna.'], land: ['Karta och landskap', 'Kort og landslag'], inOwn: ['På svenska', ''], nearer: ['Zooma in', 'Þysja inn'], farther: ['Zooma ut', 'Þysja út'],
};
let lang = 'sv';
const at = { sv: 0, is: 1 };
export const getLang = () => lang, setLang = l => { lang = LANGS.includes(l) ? l : 'sv'; document.documentElement.lang = lang; document.title = t('title'); };
export const t = (k, v = {}) => ((lang === 'en' ? EN[k] : S[k]?.[at[lang]]) ?? S[k]?.[0] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
// Välj rätt språk ur { sv, is, en }, eller ur en person där isländskan heter ni, ti … och engelskan ne, te …
export const pick = o => o[lang] ?? o.sv, field = (p, k) => (lang === 'sv' ? '' : p[k + (lang === 'is' ? 'i' : 'e')]) || p[k];
export const num = n => String(n).replace(/\B(?=(\d{3})+$)/g, pick({ sv: '\u00a0', is: '.', en: ',' }));

// ---------- år och datum ----------
const MONTH = {
  sv: { jan: 'januari', feb: 'februari', mar: 'mars', apr: 'april', maj: 'maj', jun: 'juni', jul: 'juli', aug: 'augusti', sep: 'september', okt: 'oktober', nov: 'november', dec: 'december' },
  is: { jan: 'janúar', feb: 'febrúar', mar: 'mars', apr: 'apríl', maí: 'maí', jún: 'júní', júl: 'júlí', ágú: 'ágúst', sep: 'september', okt: 'október', nóv: 'nóvember', des: 'desember' },
  en: { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' },
};
export const circa = () => pick({ sv: 'ca ', is: 'um ', en: 'c. ' }), born = () => pick({ sv: 'f. ', is: 'f. ', en: 'b. ' }), around = y => pick({ sv: `omkring ${y}`, is: `um ${y}`, en: `around ${y}` });
export const century = (y, part = '') => { // y = 1700 → 1700-tal, 18. öld, 1700s; andra årtal är ett årtionde
  const p = pick({ sv: { early: 'tidigt ', late: 'sent ' }, is: {}, en: { early: 'early ', late: 'late ' } })[part] || '';
  return p + pick({ sv: `${y}-tal`, is: y % 100 ? `um ${y}` : `${y / 100 + 1}. öld`, en: `${y}s` });
};
// "10 mar 1925 till 17 jun 2012" → "10 mars 1925 – 17 juni 2012"
export const span = s => (s || '').replace(/^b\. c\. /, 'b. around ').replace(/(\d{1,2}\.?) (\p{L}{3})\.?(?!\p{L})/gu, (m, d, w) => MONTH[lang][w] ? `${d} ${MONTH[lang][w]}` : m)
  .replace(/ (till|til|to) (?=\S)/g, ' – ').replace(/, d\. /, ' – ').replace(/^[fb]\. (?=.* – )/, '');
// ’x’ på svenska, „x“ på isländska, “x” på engelska
export const quote = x => pick({ sv: `”${x}”`, is: `„${x}“`, en: `“${x}”` });
// Ett ensamt födelseår: "f. 1855", "f. ca 1784". Säger källan bara "ca 1250" är det tiden hen levde, inte ett födelseår: "omkring 1250"
export const birth = p => !p.b || p.bq === 2 ? '' : /^(ca|um|c\.) /.test(field(p, 't') || '') ? around(p.b) : born() + (p.bq ? pick({ sv: 'ca ', is: 'um ', en: 'around ' }) : '') + p.b;
