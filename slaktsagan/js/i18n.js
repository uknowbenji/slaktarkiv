// All interface wording, in Swedish and Icelandic.
// Keys marked "source" are copied word for word from the original family tree page.

export const UI = {
  sv: {
    lang_name: 'Svenska',
    title: 'Jakob & Arnþórs släktsaga',
    brand: 'Släktsagan',
    greeting: 'God jul',
    dedication: 'Till familjen, julen 2026',
    from: 'från Benjamin',
    intro: 'Här är vår släkt samlad på ett ställe: [1 312 personer] i [41 generationer], från en hövding i Sogn omkring år 765 fram till [julen 2026].',
    art_title: 'Målningar & fotografier',
    art_note: 'Fria verk ur öppna museisamlingar, hämtade från Wikimedia Commons.',

    tab_start: 'Start', tab_stories: 'Berättelser', tab_timeline: 'Tidslinje',
    tab_people: 'Släkten', tab_tree: 'Trädet',
    tab_cards: 'Kort',
    hero_kicker: 'En julgåva till släkten',
    hero_sub: '41 generationer, från Sogn omkring år 765 till julen 2026',
    cards_title: 'Dra ett kort',
    cards_intro: 'Blanda leken och dra en släkting ur din egen röda tråd.',
    cards_need_me: 'Välj ditt namn först, så blir korten dina egna förfäder.',
    cards_draw: 'Blanda och dra', cards_again: 'Dra ett nytt kort',
    cards_route: 'Vägen dit', cards_you: 'Du', cards_count: 'Kort i din lek: {n}',
    nav_label: 'Avdelningar', search: 'Sök', close: 'Stäng', back: 'Tillbaka',

    me_title: 'Din röda tråd',
    me_prompt: 'Välj ditt namn, så ser du hur du hör ihop med resten av släkten.',
    me_button: 'Välj ditt namn',
    me_active: 'Din utgångspunkt',            // source
    me_change: 'Byt',                         // source
    me_ancestors: 'Förfäder i trädet',
    me_descendants: 'Ättlingar i trädet',
    me_farthest: 'Längst bak',
    me_generations_back: 'Generationer bakåt',
    me_famous: 'Höjdpunkter bland dina förfäder',
    me_none: 'Öppna någon i släkten för att se hur ni hör ihop.',
    show_all: 'Visa alla {n}', show_fewer: 'Visa färre',

    pick_title: 'Vem är du?',
    pick_hint: 'Sök ditt namn eller välj i listan.',
    pick_placeholder: 'Skriv ett namn…',
    pick_clear: 'Ta bort utgångspunkten',

    fact_title: 'Visste du?', fact_next: 'Nästa', read_more: 'Läs mer',

    yule_title: 'Julbarn i släkten',
    yule_intro: 'Födda på julafton, juldagen eller annandag jul.',
    yule_days: { 24: 'julafton', 25: 'juldagen', 26: 'annandag jul' },

    stories_title: 'Berättelser ur släkten', stories_all: 'Alla berättelser',
    story_people: 'Personer i berättelsen',
    scenes_title: 'Bilder ur släktens historia',

    timeline_title: 'Genom tiderna',
    timeline_intro: 'Släktens höjdpunkter i tidsordning, från 700-talet till i dag.',
    century: c => `${c}00-talet`,

    numbers_title: 'Släkten i siffror',
    n_generations: 'generationer', n_people: 'personer',
    n_countries: 'länder', n_countries_list: 'Island, Sverige, Frankrike och Norge',
    n_years: 'år', n_years_span: 'från ca 765 till 2026',
    chart_title: 'Personer per generation',
    chart_note: 'Tryck på en stapel för att öppna generationen.',
    chart_first: 'ca 765', chart_last: 'i dag',
    names_title: 'Vanligaste förnamnen',
    gen_label: n => `Generation ${n}`,
    gen_around: y => `omkring ${y}`,
    persons: n => `${num(n, 'sv')} ${n === 1 ? 'person' : 'personer'}`,
    matches: n => `${num(n, 'sv')} ${n === 1 ? 'träff' : 'träffar'}`,

    people_title: 'Släkten',
    search_placeholder: 'Sök namn, plats, årtal eller berättelse...',   // source
    filter_all: 'Alla', filter_hl: 'Höjdpunkter',                       // source
    search_empty: 'Ingen släkting eller berättelse matchade sökningen.', // source

    lbl_parents: 'Föräldrar', lbl_spouses: 'Partner', lbl_children: 'Barn', // source
    lbl_siblings: 'Syskon',
    set_me: 'Sätt som utgångspunkt',          // source
    thread_title: 'Tråden mellan er',
    thread_expand: 'Visa alla {n} led',
    lines: 'blodsband',                       // source
    show_in_tree: 'Visa i trädet',

    tree_hint: 'Dra för att flytta, nyp för att zooma. Tryck på ett namn för att läsa mer.',
    tree_fit: 'Hela trädet', tree_me: 'Utgångspunkt', tree_clear: 'Rensa',
    zoom_in: 'Zooma in', zoom_out: 'Zooma ut',

    sources_title: 'Arkiv & källor', open_source: 'Öppna arkiv',          // source
    footer: 'Sammanställt ur kyrkböcker, folkräkningar, tidningar och sagor.',
    loading: 'Läser in släkten…',
    error: 'Det gick inte att läsa in släkten. Kontrollera uppkopplingen och ladda om sidan.',

    // kinship wording, source
    rel_self: 'Utgångspunkt', rel_parent: 'Förälder', rel_child: 'Barn', rel_spouse: 'Partner',
    rel_sibling: 'Syskon', rel_gp: 'Far- eller morförälder', rel_gc: 'Barnbarn',
    rel_aunt_uncle: 'Faster, farbror, moster eller morbror', rel_niece_nephew: 'Syskonbarn',
    rel_cousin: 'Kusin', rel_cousin_child: 'Kusinbarn', rel_second_cousin: 'Syssling',
    rel_third_cousin: 'Brylling', rel_anc_fmt: '{n} generationers förfader',
    rel_desc_fmt: '{n} generationers ättling', rel_steps_fmt: '{n} släktled bort',
  },

  is: {
    lang_name: 'Íslenska',
    title: 'Ættarsaga Jakobs og Arnþórs',
    brand: 'Ættarsagan',
    greeting: 'Gleðileg jól',
    dedication: 'Til fjölskyldunnar, jólin 2026',
    from: 'frá Benjamin',
    intro: 'Hér er ættin okkar á einum stað: [1.312 manns] í [41 kynslóð], frá hersi í Sogn um árið 765 fram til [jóla 2026].',
    art_title: 'Málverk & ljósmyndir',
    art_note: 'Verk í almenningseigu úr opnum safnkostum, sótt á Wikimedia Commons.',

    tab_start: 'Forsíða', tab_stories: 'Sögur', tab_timeline: 'Tímalína',
    tab_people: 'Ættin', tab_tree: 'Tréð',
    tab_cards: 'Spil',
    hero_kicker: 'Jólagjöf til ættarinnar',
    hero_sub: '41 kynslóð, frá Sogn um árið 765 til jóla 2026',
    cards_title: 'Dragðu spil',
    cards_intro: 'Stokkaðu spilin og dragðu ættingja úr þínum eigin ættarþræði.',
    cards_need_me: 'Veldu nafnið þitt fyrst, þá verða spilin þínir eigin forfeður.',
    cards_draw: 'Stokka og draga', cards_again: 'Draga nýtt spil',
    cards_route: 'Leiðin þangað', cards_you: 'Þú', cards_count: 'Spil í stokknum: {n}',
    nav_label: 'Kaflar', search: 'Leita', close: 'Loka', back: 'Til baka',

    me_title: 'Rauði þráðurinn þinn',
    me_prompt: 'Veldu nafnið þitt og sjáðu hvernig þú tengist öðrum í ættinni.',
    me_button: 'Veldu nafnið þitt',
    me_active: 'Þinn upphafspunktur',         // source
    me_change: 'Breyta',                      // source
    me_ancestors: 'Forfeður í trénu',
    me_descendants: 'Afkomendur í trénu',
    me_farthest: 'Lengst aftur',
    me_generations_back: 'Ættliðir aftur í tímann',
    me_famous: 'Hápunktar meðal forfeðra þinna',
    me_none: 'Opnaðu einhvern í ættinni til að sjá hvernig þið tengist.',
    show_all: 'Sýna alla {n}', show_fewer: 'Sýna færri',

    pick_title: 'Hver ert þú?',
    pick_hint: 'Leitaðu að nafninu þínu eða veldu af listanum.',
    pick_placeholder: 'Sláðu inn nafn…',
    pick_clear: 'Fjarlægja upphafspunkt',

    fact_title: 'Vissir þú?', fact_next: 'Næsta', read_more: 'Lesa meira',

    yule_title: 'Jólabörn í ættinni',
    yule_intro: 'Fædd á aðfangadag, jóladag eða annan í jólum.',
    yule_days: { 24: 'aðfangadagur', 25: 'jóladagur', 26: 'annar í jólum' },

    stories_title: 'Sögur úr ættinni', stories_all: 'Allar sögur',
    story_people: 'Fólkið í sögunni',
    scenes_title: 'Myndir úr sögu ættarinnar',

    timeline_title: 'Í gegnum aldirnar',
    timeline_intro: 'Hápunktar ættarinnar í tímaröð, frá 8. öld til dagsins í dag.',
    century: c => `${c + 1}. öld`,

    numbers_title: 'Ættin í tölum',
    n_generations: 'kynslóð', n_people: 'einstaklingar',
    n_countries: 'lönd', n_countries_list: 'Ísland, Svíþjóð, Frakkland og Noregur',
    n_years: 'ár', n_years_span: 'frá um 765 til 2026',
    chart_title: 'Einstaklingar í hverri kynslóð',
    chart_note: 'Ýttu á súlu til að opna kynslóðina.',
    chart_first: 'um 765', chart_last: 'í dag',
    names_title: 'Algengustu nöfnin',
    gen_label: n => `${n}. kynslóð`,
    gen_around: y => `um ${y}`,
    persons: n => `${num(n, 'is')} ${one(n) ? 'einstaklingur' : 'einstaklingar'}`,
    matches: n => `${num(n, 'is')} ${one(n) ? 'niðurstaða' : 'niðurstöður'}`,

    people_title: 'Ættin',
    search_placeholder: 'Leita að nafni, stað, ártali eða sögu...',     // source
    filter_all: 'Allir', filter_hl: 'Hápunktar',                        // source
    search_empty: 'Enginn ættingi eða saga fannst við leitina.',        // source

    lbl_parents: 'Foreldrar', lbl_spouses: 'Maki', lbl_children: 'Börn',  // source
    lbl_siblings: 'Systkini',
    set_me: 'Setja sem upphafspunkt',         // source
    thread_title: 'Þráðurinn á milli ykkar',
    thread_expand: 'Sýna alla {n} ættliði',
    lines: 'ættarþræðir',                     // source
    show_in_tree: 'Sýna í trénu',

    tree_hint: 'Dragðu til að færa og klíptu til að stækka. Ýttu á nafn til að lesa meira.',
    tree_fit: 'Allt tréð', tree_me: 'Upphafspunktur', tree_clear: 'Hreinsa',
    zoom_in: 'Stækka', zoom_out: 'Minnka',

    sources_title: 'Heimildir & skjalasöfn', open_source: 'Opna skjalasafn', // source
    footer: 'Tekið saman úr kirkjubókum, manntölum, blöðum og sögum.',
    loading: 'Sæki ættina…',
    error: 'Ekki tókst að sækja ættina. Athugaðu nettenginguna og endurhlaðu síðuna.',

    // kinship wording, source
    rel_self: 'Upphafspunktur', rel_parent: 'Foreldri', rel_child: 'Barn', rel_spouse: 'Maki',
    rel_sibling: 'Systkini', rel_gp: 'Afi eða amma', rel_gc: 'Barnabarn',
    rel_aunt_uncle: 'Föður- eða móðursystkini', rel_niece_nephew: 'Systkinabarn',
    rel_cousin: 'Systkinabarn', rel_cousin_child: 'Barn systkinabarns', rel_second_cousin: 'Þremenningur',
    rel_third_cousin: 'Fjórmenningur', rel_anc_fmt: 'Forfaðir í {n}. lið',
    rel_desc_fmt: 'Afkomandi í {n}. lið', rel_steps_fmt: '{n} ættliðir á milli',
  },
};

/** Icelandic uses the singular after numbers ending in 1 (but not 11). */
function one(n) { return n % 10 === 1 && n % 100 !== 11; }

/** 1312 -> "1 312" in Swedish, "1.312" in Icelandic. */
export function num(n, lang) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'is' ? '.' : '\u00a0');
}

/** Lower-case, accent-free form used for searching (same folding as the original tree). */
export function fold(str) {
  return (str || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/þ/g, 'th').replace(/ð/g, 'd').replace(/æ/g, 'ae').replace(/ø/g, 'o');
}
