/* Sætningsretteren – analyserer elevens egne sætninger (7.–8. kl.).
   analyser(tekst) → {saetninger:[{tekst, start, slut, dele, struktur, kommaFejl, spoergsmaal, andreFejl, niveau, stjerner, point, ros, pointOk, aabneSpoergsmaal, pointHvisRigtigt, stjernerHvisRigtigt}], point}
   Ren logik – ingen DOM. Virker i node (require) og i browseren (window.SAETNING), samme UMD-mønster som motor.js.
   Norm: DSN "Komma – basisreglerne" (sept. 2025) + spillets valg: STARTKOMMA KRÆVES altid (DESIGN_V3 §1–2).
   Princip: kun sikre fejl er "fejl" (sikker:true); alt andet er spørgsmål (sikker:false). Hellere spørge end dømme forkert.
   Metode: indledere + "grundled + udsagnsled"-tjek (DSN: en ledsætning har grundled og udsagnsled og kan ikke stå alene),
   ordstilling (helsætning efter forfelt: udsagnsled før grundled = inversion) til at finde, hvor hovedsætningen fortsætter.

   v3 PAKKE 2 – felter pr. sætning, som byens smed og holdkampens smedje skal bruge (REVIEW_V3 C1/C2):
     pointOk            true  = ingen sikre fejl OG ingen åbne spørgsmål → point/stjerner/krav må gives.
                        false = der er en sikker fejl, eller et spørgsmål står åbent. Så er point = 0 og stjerner = 0.
     aabneSpoergsmaal   [{pos, slut, slags, besked}] – de spørgsmål, der spærrer for point (kommaspørgsmål, komma mellem
                        grundled og udsagnsled, opremsning, bynavn med lille bogstav, mangler hovedsætning).
                        Det gule "punktum-mulighed" (komma mellem to helsætninger uden bindeord) spærrer IKKE (Kims regel: godkendt, gul).
     pointHvisRigtigt   de point, sætningen giver, hvis eleven har tjekket spørgsmålene og de viser sig at være i orden
     stjernerHvisRigtigt  ditto for stjerner (= niveau, når der ingen sikre fejl er).
   Brug: giv kun stjerner, mønter, smedje-point og "krav opfyldt", når S.pointOk er true. Byen: opnaaet = S.pointOk && k.ok(S).
   Holdkampen bruger S.point, som allerede er 0, når pointOk er false.
   En ledsætning tæller kun i belønningen, når den har et udsagnsled og indhold efter det (eller mindst 3 ord): "som er," tæller ikke. */
(function (root) {
"use strict";
const W = s => new Set(s.split(/\s+/).filter(Boolean));

/* ---------- ordlister ---------- */
const SUBJ = W("jeg du han hun vi de man den det der nogen ingen alle mange nogle begge");
const PRON_STAERK = W("jeg du han hun vi de man");          /* grundled der aldrig er genstandsled */
const DET = W("en et min mit mine din dit dine hans hendes dens dets vores jeres deres sin sit sine den det de denne dette disse alle mange nogle ingen hver hvert begge flere få nogen noget enhver vor vort hele");
const ADV = W("nogensinde ikke aldrig også altid gerne bare lige kun jo nok allerede endnu stadig faktisk virkelig næsten ofte tit snart sjældent heller egentlig vist måske selv straks pludselig hellere bestemt slet nu godt dog vel sikkert netop endelig engang igen");
const PRAEP = W("i på til fra med af om for ved under over efter før uden mod hos gennem langs omkring siden blandt bag inden indtil ad hen ud ind op ned hjem ude inde oppe nede hjemme rundt forbi mellem foran bagved");
const KONJ_SIDE = W("og men eller for så");
const FUNC = new Set([...SUBJ, ...DET, ...ADV, ...PRAEP, ...KONJ_SIDE, ...W("at som der her hvor hvad hvem hvis hvorfor hvordan hvornår hvilket hvilken hvilke når da fordi selvom mens hvis om end ligesom eftersom medmindre skønt idet mig dig ham hende os jer dem sig ja nej jo hej tak okay ok kære også meget mere mest mindre lidt så sådan")]);
const VERB = W(`er var har havde kan kunne skal skulle vil ville må måtte tør turde bør burde gør gjorde går gik kommer kom tager tog får fik bliver blev
 ser så ligger lå sidder sad står stod giver gav siger sagde ved vidste gider gad finder fandt løber løb drikker drak spiser spiste sover sov synger sang
 skriver skrev læser læste beder bad dør døde falder faldt flyver fløj griner grinede hedder hed hjælper hjalp holder holdt hænger hang kører kørte lader lod
 ler lo lyver løj nyder nød slår slog springer sprang stjæler stjal sælger solgte tæller trækker trak vinder vandt vælger valgte bringer bragte bærer bar
 fryser frøs græder græd lyder lød skyder skød smider smed stiger steg sætter satte tier tav binder bandt brænder brændte hører hørte laver lavede
 leger legede bor boede tror troede når nåede cykler cyklede spiller spillede træner trænede hopper hoppede elsker elskede hader hadede kender kendte
 køber købte bruger brugte venter ventede tænker tænkte synes syntes mener mente håber håbede regner regnede sner blæser blæste skinner skinnede
 bygger byggede taber tabte scorer scorede møder mødte lærer lærte viser viste rejser rejste flytter flyttede glemmer glemte husker huskede åbner åbnede
 lukker lukkede starter startede slutter sluttede begynder begyndte prøver prøvede arbejder arbejdede snakker snakkede taler talte råber råbte hvisker
 hviskede svarer svarede spørger spurgte fortæller fortalte forklarer forklarede lover lovede ringer ringede sender sendte henter hentede bager bagte
 koster kostede betaler betalte mangler manglede passer passede virker virkede handler handlede ligner lignede føler følte savner savnede kaster kastede
 griber greb fanger fangede sparker sparkede skubber skubbede gemmer gemte leder ledte vågner vågnede keder kedede glæder glædede hygger hyggede
 danser dansede svømmer svømmede tegner tegnede maler malede vasker vaskede plejer plejede skete sker hilser hilste besøger besøgte øver øvede kæmper
 kæmpede forstår forstod forsvinder forsvandt ankommer ankom findes fandtes lykkes lykkedes mødes mødtes slås skændes skændtes sidder kigger kiggede
 bliver døde vokser voksede ender endte ønsker ønskede opdager opdagede tabte vinker vinkede kalder kaldte smiler smilede stopper stoppede dropper
 ses sås høres hørtes skilles enes fylder fyldte ejer ejede droppede tjekker tjekkede klarer klarede sejler sejlede fisker fiskede rider red kravler kravlede ryster rystede bygger skynder skyndte står`);
const NONVERB = W("efter over under sommer vinter lærer søster fætter datter kilometer meter liter teater monster computer hamburger super nummer eller heller der her hver aldrig senere andre nogensinde omkring sammen sidder lektier blomster numre");
const SUPERL = W("bedste sidste næste første mindste største ældste yngste længste fleste eneste mest");
const ADJ_TE = W("sorte korte otte flotte lette rette våde trætte søde hvide store gode søde kolde varme");
const INF = W("være have gå komme se få spille vinde tage gøre lave spise sove løbe købe hjælpe lære læse skrive cykle svømme træne finde nå hente blive sige vide tro høre møde bo ses mødes snakke tale vente prøve starte stoppe besøge ringe sende tabe score sidde stå ligge ride danse synge drikke");
const SIGE = W("siger sagde tror troede synes syntes ved vidste håber håbede mener mente fortalte fortæller lovede lover tænkte tænker skrev skriver svarede svarer hørte hører");
const LSORD = W("at om når hvis fordi selvom mens da før inden eftersom medmindre skønt idet siden indtil ligesom end som der hvor hvad hvem hvorfor hvordan hvornår hvilket hvilken hvilke efter jo");
const STAERK = W("at om når hvis fordi selvom mens eftersom medmindre skønt inden før hvorfor hvordan hvornår hvad hvem hvilket hvilken hvilke hvor som der indtil");
const HV = W("hvad hvem hvor hvorfor hvordan hvornår hvilket hvilken hvilke");
const GRAD = W("mange meget langt stor store gammel længe tit ofte godt hurtigt sjovt svært tidligt sent dårligt");
const PRAEMOD = W("kun især netop lige bare også allerede selv længe kort straks endda specielt mest især");
const HILSEN = W("hej hey hi halløj kære godmorgen godaften tak ja nej jo okay ok øv av wow nå");
const ARTPOSS = W("en et min mit mine din dit dine hans hendes vores jeres deres sin sit sine denne dette disse hver hvert");
const IMPER = W("spørg kom gå se hør tag giv lad husk pas stop skynd vent hjælp prøv sig ring skriv læs find tænk kig luk åbn sæt hold spis drik løb ryd");
const KOMPAR = W("så samme lige ligeså såvel akkurat både");
const AUX = W("er var har havde kan kunne skal skulle vil ville må måtte bliver blev får fik gør gjorde");   /* kræver noget efter sig */
const TILTALE = W("lillebror lillesøster storebror storesøster bror søster mor far mormor morfar farmor farfar skat ven venner makker søs alle allesammen");
const DU_ORD = W("du dig din dit dine jer jeres");
/* byer og lande, der ikke også er almindelige ord (ikke fx skive, give, greve, rom, hals, vejen, odder) → spørgsmål ved lille bogstav */
const BYER = W(`danmark sverige norge tyskland england frankrig spanien italien grækenland tyrkiet polen holland belgien finland island grønland
 færøerne usa amerika kina japan indien rusland ukraine portugal schweiz østrig skotland irland irak iran syrien afghanistan somalia egypten
 canada mexico brasilien argentina australien afrika europa asien london paris berlin stockholm oslo hamborg madrid barcelona
 københavn kbh aarhus århus odense aalborg ålborg esbjerg randers kolding horsens vejle fredericia silkeborg herning roskilde næstved viborg
 holstebro køge slagelse hillerød svendborg hjørring haderslev sønderborg aabenraa åbenrå billund grindsted varde ringkøbing thisted
 kalundborg helsingør hørsholm lyngby glostrup ishøj skanderborg hedensted juelsminde børkop ikast tønder fanø rømø bornholm rønne
 samsø ærø skagen frederikshavn middelfart nyborg faaborg fåborg ribe struer lemvig skjern grenaa grenå ebeltoft hobro nakskov maribo
 holbæk ringsted sorø vordingborg frederikssund taastrup ballerup legoland`);

/* ---------- ordklasse-tjek ---------- */
const isCap = w => /^\p{Lu}/u.test(w);
const lc = w => w.toLowerCase();
function verbForm(w, mode) {   /* mode "exp": på udsagnsleddets plads. "strict": uden for den plads */
  const l = lc(w);
  if (VERB.has(l)) return true;
  if (FUNC.has(l) || NONVERB.has(l) || /\d/.test(l)) return false;
  if (/ede$/.test(l) && l.length >= 5) return true;
  if (/[^t]te$/.test(l) && l.length >= 4 && !/este$/.test(l) && !SUPERL.has(l) && !ADJ_TE.has(l)) return true;
  if (mode === "exp" && /er$/.test(l) && !/ere$/.test(l) && l.length >= 4) return true;
  return false;
}
function verbAt(ws, i, mode) {
  const p = i > 0 ? ws[i - 1] : null;
  const x = ws[i], n = ws[i + 1];
  if (p && !x.cb && ARTPOSS.has(p.l)) return false;                       /* vores lærer */
  if (p && !x.cb && p.l === "i" && /^(går|forgårs)$/.test(x.l)) return false;   /* i går */
  if (x.l === "ved" && n && !n.cb && !/^(ikke|godt|det|at|om|hvad|hvor|hvem|hvorfor|hvordan|hvornår|jeg|du|han|hun|vi|de|man|alt|noget|ingenting|nok|jo|vel|bare|heller|også|aldrig|altid)$/.test(n.l) && n.w !== "I") return false;   /* ved siden af */
  return verbForm(ws[i].w, mode);
}
const isDefNoun = w => !FUNC.has(lc(w)) && /(en|et|ne)$/.test(lc(w)) && w.length >= 4 && !verbForm(w, "strict");
const isNounish = w => !FUNC.has(lc(w)) && !VERB.has(lc(w)) && /\p{L}/u.test(w);

/* ---------- tekst → sætninger → ord ---------- */
const FORK = /(^|[^\p{L}])(kl|fx|bl\.a|osv|ca|nr|evt|mht|dvs|f\.eks|pga|o\.l|tlf|s|kr|min|sek|t|km|m|kg|g|l|stk|kbh|d|jf|etc|mv|inkl|ekskl|vha|ift|bl|sml|ml|cm|mm|ang|vedr|mvh|hhv|resp|bd|nb|ps|jan|feb|mar|apr|jun|jul|aug|sep|sept|okt|nov|dec|man|tir|ons|tor|fre|lør|søn)\.$/iu;
function splitSaetninger(t) {
  const out = []; let start = 0;
  const re = /[.?!]+["»«”“']?(?=\s|$)|\n/g; let m;
  while ((m = re.exec(t))) {
    const end = m.index + m[0].length;
    if (m[0] !== "\n") {
      const before = t.slice(0, m.index + 1), next = t.slice(end).match(/^\s*(\S)/);
      const nc = next ? next[1] : "";
      if (m[0][0] === "." && m[0].length === 1 && nc) {
        const fork = /\d\.$/.test(before) || FORK.test(before), initial = /(^|[\s.])\p{Lu}\.$/u.test(before);
        if (initial) continue;   /* forbogstav + punktum (H.C., A.P., Anna B.) deler aldrig sætningen */
        if (fork && !/\p{Lu}/u.test(nc)) continue;
      }
      const citat = /["»«”“']$/.test(m[0]);
      if (nc === ",") continue;
      if (nc && /\p{Ll}/u.test(nc) && (citat || m[0][0] !== ".")) continue;   /* "Kommer du?" spurgte hun. – anførende sætning hører med */
    }
    if (t.slice(start, end).trim()) out.push([start, end]);
    start = end;
  }
  if (t.slice(start).trim()) out.push([start, t.length]);
  return out.map(([s, e]) => { const raw = t.slice(s, e); const a = raw.search(/\S/), b = raw.replace(/\s+$/, "").length; return {s: s + a, e: s + b}; });
}
/* ord med flag: cb = komma lige foran, cbPos = kommaets plads, brk = anførselstegn/kolon/tankestreg foran (ny enhed) */
function ordliste(t, s, e) {
  const ws = []; let cb = -1, brk = false;
  const re = /[\p{L}\p{N}][\p{L}\p{N}'’\-]*|[^\s\p{L}\p{N}]/gu; let m;
  const sub = t.slice(s, e);
  while ((m = re.exec(sub))) {
    const x = m[0], p = s + m.index;
    if (/^[\p{L}\p{N}]/u.test(x)) { ws.push({w: x, l: lc(x), s: p, e: p + x.length, cb: cb >= 0, cbPos: cb, brk}); cb = -1; brk = false; }
    else if (x === ",") cb = p;
    else if (/[:;"»«”“()–—]/.test(x) || (x === "-" && /\s-\s/.test(t.slice(p - 1, p + 2)))) { brk = true; cb = -1; }
  }
  return ws;
}

/* ---------- byggesten: grundled og udsagnsled ---------- */
function finiteAt(ws, k, mode) {   /* spring op til 2 biord over */
  let n = 0;
  while (k < ws.length && ADV.has(ws[k].l) && n < 3) { k++; n++; }
  if (k < ws.length && !ws[k].cb && verbForm(ws[k].w, mode || "exp")) return k;
  return -1;
}
/* grundled ved j → {end, kind, verb} (verb = -1 hvis ikke fundet) eller null */
function subjectAt(ws, j, unitStart) {
  if (j >= ws.length || ws[j].cb && j > unitStart && false) return null;
  const x = ws[j]; if (!x) return null;
  const res = (end, kind) => {
    const verb = end < ws.length && !ws[end].cb ? finiteAt(ws, end) : -1;
    if (verb < 0 && end + 1 < ws.length && /^(og|eller)$/.test(ws[end].l) && !ws[end].cb && (PRON_STAERK.has(ws[end + 1].l) || (isCap(ws[end + 1].w) && !FUNC.has(ws[end + 1].l)))) {
      const s2 = subjectAt(ws, end + 1, unitStart); if (s2 && s2.verb >= 0) return {end: s2.end, kind, verb: s2.verb};
    }
    return {end, kind, verb};
  };
  if (x.w === "I" || (SUBJ.has(x.l) && !/^(den|det|de|alle|mange|nogle|ingen|begge)$/.test(x.l))) return res(j + 1, "pron");
  if (/^(den|det|de|alle|mange|nogle|ingen|begge)$/.test(x.l)) {
    const r = res(j + 1, "pron"); if (r.verb >= 0) return r;
  }
  if (DET.has(x.l) || /^\d+$/.test(x.w)) {
    let k = j + 1, c = 0;
    while (k < ws.length && c < 3 && !ws[k].cb && !FUNC.has(ws[k].l)) {
      if (c >= 1 && verbForm(ws[k].w, "exp")) return {end: k, kind: "np", verb: k};
      k++; c++;
    }
    if (c === 0) return null;
    const v = k < ws.length && !ws[k].cb ? finiteAt(ws, k) : -1;
    return {end: k, kind: "np", verb: v};
  }
  if (isCap(x.w) && j > unitStart && !FUNC.has(x.l)) {
    let k = j + 1; if (k < ws.length && isCap(ws[k].w) && !ws[k].cb && !FUNC.has(ws[k].l)) k++;
    return res(k, "navn");
  }
  if (isCap(x.w) && j === unitStart) return null;
  if (isNounish(x.w) && !verbForm(x.w, "strict")) {
    const r = res(j + 1, isDefNoun(x.w) ? "def" : "noun");
    if (r.verb >= 0 && (r.kind === "def" || VERB.has(ws[r.verb].l) || verbForm(ws[r.verb].w, "strict"))) return r;
  }
  return null;
}
const subjInv = (ws, k) => { if (k >= ws.length || ws[k].cb) return false; const x = ws[k]; return x.w === "I" || PRON_STAERK.has(x.l) || /^(det|der|de)$/.test(x.l) || (ARTPOSS.has(x.l) && !/^(en|et)$/.test(x.l)) || (isCap(x.w) && !FUNC.has(x.l)) || isDefNoun(x.w); };
const subjLike = (ws, k) => { if (k >= ws.length || ws[k].cb) return false; const x = ws[k]; return x.w === "I" || SUBJ.has(x.l) || DET.has(x.l) || (isCap(x.w) && !FUNC.has(x.l)) || isDefNoun(x.w) || /^(mor|far|min|mit)$/.test(x.l); };

/* ledsætning ved i → {n, intro, verb, sikker, sammenlign} eller null */
function lsStart(ws, i, u0) {
  const x = ws[i], l = x.l, nx = ws[i + 1] ? ws[i + 1].l : "";
  const prev = i > u0 ? ws[i - 1] : null, first = i === u0;
  let n = 1, intro = l;
  /* sammensatte indledere */
  if (l === "selv" && nx === "om") { n = 2; intro = "selv om"; }
  else if ((l === "efter" || l === "for" || l === "uden" || l === "så") && nx === "at" && !(ws[i + 1].cb)) { n = 2; intro = l + " at"; }
  else if (l === "som" && nx === "om") { n = 2; intro = "som om"; }
  else if (l === "så" && (nx === "snart" || nx === "længe")) { n = 2; intro = "så " + nx; }
  else if (!LSORD.has(l)) return null;
  if (n > 1 && ws[i + 1].cb) return null;
  const j = i + n, out = (verb, sikker, extra) => Object.assign({n, intro, verb, sikker}, extra || {});
  if (l === "jo" && n === 1) {   /* jo … jo (jo mere vi træner, jo bedre …) */
    if (!first || !ws.slice(i + 1).some(y => y.l === "jo")) return null;
    const s = subjectAt(ws, i + 2, u0); return s && s.verb >= 0 ? out(s.verb, true) : null;
  }
  if (HV.has(l) && first) {                            /* Hvor bor du? = spørgende helsætning – men "Hvad han sagde, var …" er ledsætning */
    const s = subjectAt(ws, j, u0), senere = ws.slice(j + 1).find(y => y.cb);
    if (!(s && s.verb >= 0 && senere && verbForm(senere.w, "exp"))) return null;
    return out(s.verb, false);
  }
  if ((l === "der" || l === "som") && first) return null;
  if (l === "at" && prev && /^(for|efter|uden|så)$/.test(prev.l) && !x.cb) return null;   /* sammensat, tjekket ved prev */
  if (l === "om" && prev && prev.l === "selv" && !x.cb) return null;
  if (l === "om" && prev && prev.l === "som" && !x.cb) return null;

  if (l === "der") {   /* henførende der: efter et navneord, lige før udsagnsled */
    if (!prev || prev.cb === undefined) return null;
    const pl = prev.l;
    const ok = (isNounish(prev.w) && !verbAt(ws, i - 1, "strict") && !PRAEP.has(pl) && !ADV.has(pl)) || /^(mange|alle|nogle|nogen|dem|den|det|de|noget|en|ingen)$/.test(pl);
    if (!ok && !(i - 2 >= u0 && ARTPOSS.has(ws[i - 2].l))) return null;
    if (verbAt(ws, i - 1, "strict") && !(ws[i - 1].l === "lærer")) return null;
    const v = finiteAt(ws, j); return v >= 0 ? out(v, true) : null;
  }
  if (l === "som" && n === 1) {
    const back = ws.slice(Math.max(u0, i - 3), i).map(y => y.l);
    const sammenlign = back.some(b => KOMPAR.has(b));
    if (prev && verbAt(ws, i - 1, "strict") && !sammenlign) return null;   /* "arbejder som lærer" */
    const v = finiteAt(ws, j); if (v >= 0) return out(v, !sammenlign, {sammenlign});
    const s = subjectAt(ws, j, u0); if (s && s.verb >= 0) return out(s.verb, !sammenlign, {sammenlign});
    return null;
  }
  if (HV.has(l)) {
    let k = j;
    if ((l === "hvor" || l === "hvordan") && k < ws.length && GRAD.has(ws[k].l)) k++;
    if (k < ws.length && ws[k].l === "der" && !ws[k].cb) { const v = finiteAt(ws, k + 1); if (v >= 0) return out(v, true); }
    if ((l === "hvem" || l === "hvad" || l === "hvilket" || l === "hvilke") && k === j) { const v = finiteAt(ws, j, "strict"); if (v >= 0 && !subjLike(ws, v + 1)) return out(v, true); }
    const s = subjectAt(ws, k, u0); if (s && s.verb >= 0) return out(s.verb, true);
    return null;
  }
  /* resten: indleder + grundled + udsagnsled */
  const s = subjectAt(ws, j, u0);
  if (!s) return null;
  if (s.verb < 0) {
    /* "at Sara, der går i 8.b, vinder": grundled efterfulgt af komma og indskud */
    if (intro === "om" && s.kind !== "pron") return null;
    if ((intro === "at" || intro === "om" || intro === "fordi" || intro === "hvis" || intro === "når" || intro === "selvom") && (s.kind === "pron" || s.kind === "navn" || s.kind === "np") && s.end < ws.length && ws[s.end].cb) return out(-1, false);
    if (intro === "at" && (s.kind === "np") && s.end < ws.length && /^(som|der)$/.test(ws[s.end].l)) return out(-1, false);
    return null;
  }
  /* ordstilling: navneord + udsagnsled + stedord = inversion → helsætning ("Om morgenen spiser vi") */
  if (s.kind !== "pron" && PRON_STAERK.has((ws[s.verb + 1] || {}).l || "")) return null;
  if (s.kind !== "pron" && s.kind !== "navn" && first && /^(efter|før|inden|siden|om|da|indtil)$/.test(intro) && subjLike(ws, s.verb + 1)) return null;
  let sikker = STAERK.has(intro) || /^(selv om|efter at|for at|uden at|så at|som om|så snart|så længe)$/.test(intro);
  if ((l === "da" || l === "siden") && (s.kind === "pron" || s.kind === "navn")) sikker = true;
  if (l === "end" || l === "ligesom" || l === "idet" || (l === "efter" && n === 1)) sikker = false;
  if (l === "at" && s.kind === "noun") sikker = false;
  return out(s.verb, sikker);
}
/* ny helsætning efter bindeord ved j → udsagnsleddets plads eller -1 */
function hsAfter(ws, j, u0) {
  if (j >= ws.length) return -1;
  if (LSORD.has(ws[j].l) && ws[j].l !== "der" && ws[j].l !== "da") return -1;
  const s = subjectAt(ws, j, u0); if (s && s.verb >= 0) return s.verb;
  if (ws[j].l !== "så" && verbForm(ws[j].w, "strict") && PRON_STAERK.has((ws[j + 1] || {}).l || "") && !(ws[j + 1] || {}).cb) return j;   /* eller vil du …? */
  for (let k = j + 1; k <= j + 3 && k < ws.length; k++) {   /* inversion: og så gik vi / men i dag skal vi */
    if (ws[k].cb) break;
    if (verbAt(ws, k, "strict")) { if (subjInv(ws, k + 1) && (ws[k - 1].l === "så" || !verbForm(ws[k - 1].w, "strict"))) return k; break; }
  }
  return -1;
}

/* ---------- beskeder (elevsprog) ---------- */
const NAVN = {"HS": "hovedsætning", "HS-sideordnet": "hovedsætning", "LS": "ledsætning", "LS-indskudt": "indskudt ledsætning"};
const FORKLARING = {
  "HS": "Hovedsætning: kan stå alene som en hel sætning.",
  "HS-sideordnet": "Endnu en hovedsætning, bundet på med og, men, eller, for eller så.",
  "LS": "Ledsætning: kan ikke stå alene. Den starter tit med et ord som at, fordi, når, hvis, som eller der.",
  "LS-indskudt": "Indskudt ledsætning: en ledsætning midt i hovedsætningen. Den har komma på begge sider."
};
const B = {
  "mangler-startkomma": (a) => `Sæt komma foran '${a}'. Her starter en ledsætning – og i spillet sætter vi altid startkomma.`,
  "mangler-startkomma?": (a) => `Starter der en ledsætning ved '${a}'? Så skal der komma foran.`,
  "mangler-slutkomma": (a, o) => `Ledsætningen '${a} …' står først. Sæt komma, hvor den slutter – foran '${o}'.`,
  "mangler-slutkomma?": (a, o) => `Slutter ledsætningen '${a} …' foran '${o}'? Så skal der komma.`,
  "mangler-komma-indskud": (a, o) => `Ledsætningen '${a} …' er skudt ind midt i sætningen. Den skal have komma på begge sider – sæt komma foran '${o}'.`,
  "mangler-komma-indskud?": (a, o) => `Er '${a} …' skudt ind midt i sætningen? Så skal der også komma foran '${o}'.`,
  "mangler-komma-bindeord": (a) => `Efter '${a}' kommer en ny hovedsætning med sit eget grundled og udsagnsled. Sæt komma foran '${a}'.`,
  "mangler-komma-bindeord?": (a) => `Kommer der en ny hovedsætning efter '${a}'? Så skal der komma foran '${a}'.`,
  "overfl-efter-indleder": (a) => `Der skal ikke være komma lige efter '${a}'. Kommaet står foran ledsætningen, ikke inde i den.`,
  "overfl-og": (a) => `Kommer der et nyt grundled efter '${a}'? Hvis ikke (fx en opremsning eller samme person, der gør to ting), skal der ikke komma foran '${a}'.`,
  "overfl-at": () => `Kommer der et grundled efter 'at'? Hvis ikke (fx 'at vinde'), er det ikke en ledsætning – så skal der ikke komma.`,
  "overfl-forfelt": () => `Står der en ledsætning før kommaet? Hvis ikke, skal der ikke komma her.`,
  "overfl-som": () => `Starter der en ledsætning ved 'som' (fx 'som jeg læste', 'som bor her')? Hvis ikke – fx 'lige så høj som', 'arbejder som lærer' – skal der ikke komma.`,
  "overfl-grundled": (a, o) => `Står kommaet mellem grundleddet '${a}' og udsagnsleddet '${o}'? Der skal ikke komma mellem grundled og udsagnsled.`,
  "navn": (a) => `Er '${a}' navnet på en by eller et land? Så skal det skrives med stort.`,
  "svarord": (a) => `Står '${a}' for sig selv som svar? Så skal der komma efter '${a}'.`,
  "tiltale": (a) => `Taler du til '${a}'? Så skal der komma efter navnet.`,
  "aabent": () => `Næsten! Læs spørgsmålet, ret kommaet, hvis det er forkert, og tryk igen.`,
  "overfl-for-at": () => `'for at' + navnemåde (fx 'for at se') er ikke en ny sætning. Skal kommaet væk?`,
  "overfl-genstand": (a) => `Står kommaet lige efter udsagnsleddet '${a}'? Mellem udsagnsled og genstandsled skal der ikke komma.`,
  "overfl-opremsning": () => `I en opremsning skal der ikke komma foran 'og'.`,
  "spm-tegn": () => `Er det et spørgsmål? Så skal det slutte med spørgsmålstegn.`,
  "uden-indleder-rel": (a) => `Starter der en ledsætning ved '${a}' (som om der stod 'som' foran)? Så skal der komma.`,
  "uden-indleder": (a) => `Starter der en ledsætning ved '${a}'? Skriv 'at' foran – eller sæt komma.`,
  "punktum-mulighed": () => `Her kan du sætte punktum eller bruge et bindeord (og, men, for, så) – det gør sætningen tydeligere.`,
  "mangler-hs": () => `Kan sætningen stå alene? Der er en ledsætning, men mangler der en hovedsætning?`,
  "opremsning": () => `Er det en opremsning? Så skal der komma mellem leddene (men ikke foran det sidste 'og').`,
  "stort-bogstav": () => `Sætningen skal starte med stort bogstav.`,
  "slut-tegn": () => `Sætningen skal slutte med punktum, spørgsmålstegn eller udråbstegn.`
};

/* "Læg dig ned, lillebror, og sluk lyset": kommaet foran og lukker en tiltale – ikke et overflødigt komma */
function tiltaleFoer(ws, i, u0) {
  const p = ws[i - 1]; if (!p || !p.cb || i - 1 <= u0) return false;
  if (!((isCap(p.w) && !FUNC.has(p.l)) || TILTALE.has(p.l))) return false;
  return IMPER.has(ws[u0].l) || ws.slice(u0, i - 1).some(y => DU_ORD.has(y.l) || y.w === "I");
}
/* ---------- analyse af én enhed (sætning, eller replik/anførende del) ---------- */
function analyserEnhed(ws, u0, u1, R) {
  const clauses = [], own = new Array(ws.length).fill(null);
  const mk = (type, extra) => { const c = Object.assign({type, hasVerb: false, verb: -1, words: 0, intro: null, introIdx: -1, parent: null, pending: false, id: clauses.length}, extra || {}); clauses.push(c); return c; };
  let stack = [mk("HS", {first: u0})];
  const top = () => stack[stack.length - 1];
  const fejl = (pos, ord, slags, sikker, besked) => R.kommaFejl.push({pos, ord, slags, sikker, besked});
  const spm = (pos, slut, slags, besked) => R.spoergsmaal.push({pos, slut, slags, besked});
  const skip = new Set();
  for (let i = u0; i < u1; i++) {
    const x = ws[i];
    let handled = false;
    /* 1) fortsætter hovedsætningen efter en ledsætning, der står først eller er skudt ind? */
    let pi = -1; for (let k = stack.length - 1; k >= 0; k--) if (stack[k].pending) { pi = k; break; }
    if (pi >= 0 && !skip.has(i)) {
      const P = stack[pi];
      if (P.hasVerb && i > P.verb) {
        const initial = P.type === "LS";
        let hit = false, at = i;
        if (P.intro === "jo") hit = x.l === "jo";
        else if (x.cb) hit = verbForm(x.w, "exp") || (x.l === "så" && finiteAt(ws, i + 1, "exp") >= 0) || (initial && (() => { const s = subjectAt(ws, i, u0); return s && s.verb >= 0; })());
        else if (x.l === "så" && initial && i + 1 < u1 && verbForm(ws[i + 1].w, "strict") && !ws[i + 1].cb) hit = true;
        else if ((verbAt(ws, i, "strict") || (initial && verbAt(ws, i, "exp") && subjLike(ws, i + 1)) || (!initial && verbAt(ws, i, "exp") && /er$/.test(x.l) && i > P.verb + 1 && !subjLike(ws, i + 1))) && !(() => { for (let k = i + 1; k < u1; k++) if (ws[k].cb) return verbForm(ws[k].w, "exp") || ws[k].l === "så"; return false; })()) {
          const pv = ws[i - 1].l;
          const ok = !/^(og|eller|men|at|for|til|ikke)$/.test(pv) && !(ws[i - 1] && VERB.has(pv) && /^(kan|kunne|skal|skulle|vil|ville|må|måtte|tør|bør|gider|har|havde|er|var)$/.test(pv) && /e$/.test(x.l));
          if (ok) hit = initial ? (subjLike(ws, i + 1) || (pi === 0 ? false : false)) : true;
          if (initial && ok && !hit && pv !== "så" && x.l !== "så") hit = false;
        }
        if (hit) {
          const parent = stack[pi - 1];
          stack = stack.slice(0, pi);
          parent.hasVerb = true; parent.verb = x.l === "så" ? i + 1 : i;
          const typ = P.type === "LS-indskudt" ? "mangler-komma-indskud" : "mangler-slutkomma";
          if (!x.cb) {
            const sik = P.type === "LS-indskudt" ? (VERB.has(x.l) || verbForm(x.w, "strict")) && P.sikker : P.sikker && (VERB.has(x.l) || verbForm(x.w, "strict") || x.l === "så" || x.cb);
            fejl(ws[i - 1].e, x.w, typ, !!sik, B[typ + (sik ? "" : "?")](P.intro || ws[P.introIdx].w, x.w));
          }
          P.pending = false; handled = true;
        }
      }
    }
    /* 2) ledsætning starter */
    if (!handled && !skip.has(i)) {
      const ls = lsStart(ws, i, u0);
      if (ls) {
        const T = top();
        let pending = !T.hasVerb, type = "LS", flyt = 0;
        if (pending && T.words > 0) {
          /* indskudt kun hvis det, der står foran, ligner et grundled (kort, uden udsagnsled) */
          const pre = ws.slice(T.firstIdx, i);
          if (pre.every(y => PRAEMOD.has(y.l)) && !x.cb) { type = "LS"; flyt = pre.length; }   /* "Lige da jeg kom ind, …" = ledsætning først */
          else if (pre.length <= 5 && !pre.some(y => verbForm(y.w, "exp") && !NONVERB.has(y.l))) type = "LS-indskudt"; else { pending = false; T.hasVerb = true; }
        }
        if (ls.intro === "jo") pending = true;
        const C = mk(type, {intro: ls.intro, introIdx: i, verb: ls.verb, parent: T, pending, sikker: ls.sikker});
        if (flyt) { for (let k = i - flyt; k < i; k++) own[k] = C; C.firstIdx = i - flyt; C.words = flyt; T.words = 0; }   /* "Lige" hører til ledsætningen */
        /* startkomma */
        if (i > u0 && !x.cb) {
          const pv = ws[i - 1];
          if (KONJ_SIDE.has(pv.l) || LSORD.has(pv.l) || (stack.length > 1 && /^(og|eller|men)$/.test(pv.l))) { /* og at / men hvis: intet krav */ }
          else if (PRAEMOD.has(pv.l) && (pv.cb || i - 1 === u0)) { /* især fordi */ }
          else if (PRAEMOD.has(pv.l)) fejl(ws[i - 2] ? ws[i - 2].e : pv.s, pv.w, "mangler-startkomma", false, B["mangler-startkomma?"](pv.w + " " + ls.intro));
          else fejl(pv.e, x.w, "mangler-startkomma", !!ls.sikker, B[ls.sikker ? "mangler-startkomma" : "mangler-startkomma?"](ls.intro));
        }
        for (let k = i; k < i + ls.n; k++) skip.add(k);
        if (ls.verb >= 0) skip.add(ls.verb);
        stack.push(C); handled = true;
        if (ls.verb >= 0) { C.hasVerb = true; }
      }
    }
    /* 3) sideordnende bindeord + ny helsætning */
    if (!handled && KONJ_SIDE.has(x.l) && i > u0) {
      const v = hsAfter(ws, i + 1, u0), T = top();
      const pendingLS = stack.some(c => c.pending);
      const venstreVerb = T.hasVerb && !(x.l === "så" && T.verb === i);
      const gradSaa = x.l === "så" && i + 1 < u1 && (GRAD.has(ws[i + 1].l) || ADV.has(ws[i + 1].l) || /^(mange|meget|lidt|få|glad|glade|sur|træt|trætte|sjovt|sjov|dejligt|godt)$/.test(ws[i + 1].l) || /(ig|igt|t)$/.test(ws[i + 1].l) && !SUBJ.has(ws[i + 1].l) && !DET.has(ws[i + 1].l));
      if (v >= 0 && venstreVerb && !gradSaa && i > T.verb && !(x.l === "for" && v !== i + 2 && !subjLike(ws, i + 1))) {
        if (pendingLS) {   /* når vi har spist og vi har vasket op, … = to sideordnede ledsætninger */
          const P = T; const C = mk("LS", {intro: x.l, introIdx: i, verb: v, parent: P.parent, pending: true, sikker: false, hasVerb: true});
          stack[stack.length - 1] = C; P.pending = false;
        } else {
          const efterLS = T.type !== "HS" && T.type !== "HS-sideordnet";
          const C = mk("HS-sideordnet", {intro: x.l, introIdx: i, verb: v, hasVerb: false});
          stack = [C];
          /* efter en at-ledsætning: "at det er svært men jeg øver mig" – komma foran men kræves, hvad enten men binder til hovedsætningen
             eller til ledsætningen (to sætninger med hvert sit grundled). Derfor sikker. ("og" holdes som spørgsmål.) */
          const nyS = ws[i + 1] && (PRON_STAERK.has(ws[i + 1].l) || ws[i + 1].w === "I" || (isCap(ws[i + 1].w) && !FUNC.has(ws[i + 1].l)));
          const sikkerEfterAt = efterLS && x.l === "men" && T.intro === "at" && T.hasVerb && nyS && v === i + 2;
          const sik = !efterLS || sikkerEfterAt;
          if (!x.cb) fejl(ws[i - 1].e, x.w, "mangler-komma-bindeord", sik, B[sik ? "mangler-komma-bindeord" : "mangler-komma-bindeord?"](x.w));
        }
        skip.add(v); handled = true;
      } else if (x.cb && /^(og|eller)$/.test(x.l) && v < 0 && !(i + 1 < u1 && LSORD.has(ws[i + 1].l)) && !tiltaleFoer(ws, i, u0)) {
        const vp = i + 1 < u1 && verbForm(ws[i + 1].w, "strict");
        fejl(x.cbPos, x.w, "overflødigt", false, vp ? B["overfl-og"](x.w) : B["overfl-opremsning"]());
      }
    }
    /* 4) komma + nyt grundled og udsagnsled uden bindeord */
    if (!handled && x.cb && i > u0 && !stack.some(c => c.pending) && !KONJ_SIDE.has(x.l) && !(top().introIdx >= 0 && i <= top().verb)) {
      const T = top(); const s = subjectAt(ws, i, u0);
      const inv = !s ? hsAfter(ws, i, u0) : -1;
      if (T.hasVerb && ((s && s.verb >= 0) || inv >= 0) && !LSORD.has(x.l)) {
        const pv = ws[i - 1];
        const relativ = s && PRON_STAERK.has(x.l) && (ws.slice(Math.max(u0, i - 3), i).some(y => SUPERL.has(y.l) || /este$/.test(y.l) || /^(alt|noget|eneste)$/.test(y.l))
          || (isNounish(pv.w) && !DET.has(pv.l) && ws.slice(Math.max(u0, i - 3), i - 1).some(y => /^(den|det|de)$/.test(y.l))));
        if ((SIGE.has(pv.l) || relativ) && s) {   /* Hun sagde, han ville komme = ledsætning uden indleder */
          const C = mk("LS", {intro: null, introIdx: i, verb: s.verb, parent: T, hasVerb: true}); stack.push(C); skip.add(s.verb);
        } else {
          const C = mk("HS-sideordnet", {intro: null, introIdx: i, verb: s ? s.verb : inv, splejs: true, hasVerb: true});
          stack = [C]; skip.add(s ? s.verb : inv);
          spm(x.cbPos, x.cbPos + 1, "punktum-mulighed", B["punktum-mulighed"]());
        }
        handled = true;
      }
    }
    /* 5) ledsætning uden indleder efter sige/tro-udsagnsord, uden komma */
    const relUden = !handled && !x.cb && i > u0 + 2 && PRON_STAERK.has(x.l) && top().hasVerb && top().verb < i - 2 && isNounish(ws[i - 1].w) && !verbForm(ws[i - 1].w, "strict")
      && ws.slice(Math.max(u0, i - 4), i - 1).some(y => SUPERL.has(y.l) || /este$/.test(y.l) || /^(den|det|de|alt|noget|eneste)$/.test(y.l)) && !ws.slice(Math.max(u0, i - 4), i).some(y => y.cb);
    if (relUden) {
      const s = subjectAt(ws, i, u0);
      if (s && s.verb >= 0) {
        const C = mk("LS", {intro: null, introIdx: i, verb: s.verb, parent: top(), hasVerb: true}); stack.push(C); skip.add(s.verb);
        fejl(ws[i - 1].e, x.w, "mangler-startkomma", false, B["uden-indleder-rel"](x.w)); handled = true;
      }
    }
    const inversion = () => { const f = ws[top().firstIdx]; return f && (/^(det|den|dette|her|der|nu|så|da|derfor|bagefter)$/.test(f.l) || PRAEP.has(f.l)); };   /* "Det ved jeg ikke" */
    if (!handled && !x.cb && i > u0 && SIGE.has(ws[i - 1].l) && top().hasVerb && top().verb === i - 1 && PRON_STAERK.has(x.l) && !inversion()) {
      const s = subjectAt(ws, i, u0);
      if (s && s.verb >= 0) {
        const C = mk("LS", {intro: null, introIdx: i, verb: s.verb, parent: top(), hasVerb: true}); stack.push(C); skip.add(s.verb);
        fejl(ws[i - 1].e, x.w, "mangler-startkomma", false, B["uden-indleder"](x.w));
      }
    }
    /* overflødige kommaer */
    if (x.cb && i > u0) {
      const pv = ws[i - 1];
      if (!handled && x.l === "som" && !lsStart(ws, i, u0)) fejl(x.cbPos, x.w, "overflødigt", false, B["overfl-som"]());
      if (!handled && x.l === "for" && i + 1 < u1 && ws[i + 1].l === "at" && !lsStart(ws, i, u0)) fejl(x.cbPos, x.w, "overflødigt", false, B["overfl-for-at"]());
      { const T0 = top(), nx = ws[i + 1];
        if (!handled && (T0.type === "HS" || T0.type === "HS-sideordnet") && T0.verb === i - 1 && !LSORD.has(x.l) && !KONJ_SIDE.has(x.l) && !HILSEN.has(x.l) && !PRON_STAERK.has(x.l)
            && !(isCap(x.w) && (!nx || nx.brk)) && !/^(her|der|nu|så|ja|nej)$/.test(x.l) && !SIGE.has(pv.l) && !IMPER.has(pv.l))
          fejl(x.cbPos, x.w, "overflødigt", false, B["overfl-genstand"](pv.w)); }
      if (/^(fordi|hvis|selvom|mens|når)$/.test(pv.l) && own[i - 1] && own[i - 1].introIdx === i - 1) fejl(x.cbPos, x.w, "overflødigt", true, B["overfl-efter-indleder"](pv.w));
      if (x.l === "at" && !handled && i + 1 < u1 && !subjLike(ws, i + 1) && (INF.has(ws[i + 1].l) || /e$/.test(ws[i + 1].l))) fejl(x.cbPos, x.w, "overflødigt", false, B["overfl-at"]());
      const T = top();
      if (!handled && T.type === "HS" && !T.hasVerb && T.words >= 2 && !stack.some(c => c.pending) && verbForm(x.w, "exp")
          && !ws.slice(T.firstIdx + 1, i).some(y => y.cb) && !HILSEN.has(ws[T.firstIdx].l) && clauses.length === 1) fejl(x.cbPos, x.w, "overflødigt", false, B["overfl-forfelt"]());
    }
    /* ordet tilhører øverste sætning */
    const T = top();
    if (T.words === 0) T.firstIdx = i;
    T.words++; own[i] = T;
    if (!T.hasVerb && !skip.has(i) && i > (T.introIdx >= 0 ? T.introIdx : -1)) {
      const firstWord = i === T.firstIdx;
      if (verbAt(ws, i, firstWord ? "strict" : "exp") || (firstWord && verbForm(x.w, "exp") && subjLike(ws, i + 1)) || (i === u0 && IMPER.has(x.l))) { T.hasVerb = true; T.verb = i; }
    }
    if (T.verb === i) T.hasVerb = true;
  }
  /* oprydning: ledsætning der aldrig blev afløst → ikke indskudt alligevel */
  for (const c of clauses) if (c.pending && c.type === "LS-indskudt") c.type = "LS";
  /* svarord og tiltale først uden komma: "Ja jeg kommer", "Sara kan du …?" → spørgsmål */
  if (u1 - u0 >= 3 && !ws[u0 + 1].cb) {
    const a0 = ws[u0], a1 = ws[u0 + 1];
    if (/^(ja|nej)$/.test(a0.l) && (PRON_STAERK.has(a1.l) || a1.w === "I" || /^(det|den|der)$/.test(a1.l)) && verbForm(ws[u0 + 2].w, "exp"))
      fejl(a0.e, a1.w, "mangler-komma-svarord", false, B["svarord"](a0.w));
    else if (isCap(a0.w) && !FUNC.has(a0.l) && !VERB.has(a0.l) && !IMPER.has(a0.l) && VERB.has(a1.l) && /^(du|i)$/.test(ws[u0 + 2].l) && /\?/.test(R.tekst))
      fejl(a0.e, a1.w, "mangler-komma-tiltale", false, B["tiltale"](a0.w));
  }
  /* C2: snyd med afbrudte ledsætninger og komma mellem grundled og udsagnsled */
  for (const c of clauses) {
    const v = c.verb;
    if (c.type.startsWith("LS")) {
      let efter = 0; for (let k = u0; k < u1; k++) if (own[k] === c && k > v) efter++;
      if (!c.hasVerb || v < 0) c.tom = true;                                   /* "da vi," – intet udsagnsled */
      else if (efter === 0 && AUX.has(ws[v].l) && (c.words < 3 || (/^(er|var|bliver|blev)$/.test(ws[v].l) && c.intro && !HV.has(c.intro) && !/^(som|der|end|ligesom|jo)$/.test(c.intro)))) {   /* "som er," / "at det er," – udsagnsled uden indhold */
        c.tom = true;
        spm(ws[c.introIdx].s, ws[v].e, "tom-ledsaetning", `Ledsætningen '${ws[c.introIdx].w} ${ws[v].w}' virker ufærdig. Mangler der noget efter '${ws[v].w}'?`);
      }
    }
    if (v > u0 && v < u1 && ws[v].cb) {
      const pI = v - 1, p = ws[pI];
      const erGrundled = own[pI] === c && (SUBJ.has(p.l) || p.w === "I" || (isCap(p.w) && !FUNC.has(p.l) && pI > u0)
        || (pI - 1 >= u0 && own[pI - 1] === c && DET.has(ws[pI - 1].l) && isNounish(p.w)));
      const intro = pI === c.introIdx && !/^(der|som)$/.test(p.l);
      let indskud = false; for (let k = pI; k > u0 && own[k] === c && k > c.introIdx; k--) if (ws[k].cb) { indskud = true; break; }   /* "Min ven, Emil, bor" */
      if (indskud) continue;
      if (erGrundled && !intro && !PRON_STAERK.has((ws[v + 1] || {}).l || "") && !R.kommaFejl.some(f => f.pos === ws[v].cbPos))
        fejl(ws[v].cbPos, ws[v].w, "overflødigt", false, B["overfl-grundled"](p.w, ws[v].w));
    }
  }
  /* opremsning af navne uden komma: "Sara Ali og Emma" */
  for (let i = u0; i + 3 < u1; i++) if (isCap(ws[i].w) && isCap(ws[i + 1].w) && ws[i + 2].l === "og" && isCap(ws[i + 3].w) && !ws[i + 1].cb && i > u0 && !FUNC.has(ws[i].l) && !FUNC.has(ws[i + 1].l)) spm(ws[i].e, ws[i + 1].s, "opremsning", B.opremsning());
  return {clauses, own};
}

/* ---------- belønning ---------- */
function vurder(clauses) {
  const hs = clauses.filter(c => (c.type === "HS" || c.type === "HS-sideordnet") && !c.splejs && c.words > 0).length;
  const ls = clauses.filter(c => (c.type === "LS" || c.type === "LS-indskudt") && !c.tom).length;   /* tomme ledsætninger tæller ikke (C2) */
  const ind = clauses.filter(c => c.type === "LS-indskudt" && !c.tom).length;
  let n;
  if (ls === 0) n = 1;
  else if (ls === 1) n = (ind ? 3 : 2) + (hs >= 2 ? 1 : 0);
  else if (ls === 2) n = hs >= 2 ? 5 : 4;
  else n = 5;
  return {niveau: n, hs, ls, ind};
}
const SPAERRER = W("opremsning navn mangler-hs tom-ledsaetning");   /* spørgsmål (ud over kommaFejl), der spærrer for point; ikke punktum-mulighed og spoergsmaalstegn */
const POINT = [0, 1, 2, 3, 5, 8];   /* to korrekt kommaterede helsætninger (med bindeord) giver 2 i stedet for 1 */
const ROS = ["", "klar og tydelig. Byg videre med en ledsætning (fx med 'fordi' eller 'når')", "god konstruktion!", "flot konstruktion!", "stærk konstruktion!", "mesterkonstruktion!"];

function analyser(tekst) {
  const t = String(tekst || "");
  const out = {saetninger: [], point: 0};
  for (const {s, e} of splitSaetninger(t)) {
    const R = {tekst: t.slice(s, e), start: s, slut: e, dele: [], struktur: "", kommaFejl: [], spoergsmaal: [], andreFejl: [], niveau: 0, stjerner: 0, point: 0, ros: ""};
    const ws = ordliste(t, s, e);
    /* sikre: stort begyndelsesbogstav og slut-tegn */
    const f = R.tekst.search(/\S/);
    if (!ws.length) continue;   /* kun tegn – ingen sætning */
    if (f >= 0 && /\p{Ll}/u.test(R.tekst[f])) { const m = R.tekst.slice(f).match(/^\p{L}+/u); R.andreFejl.push({pos: s + f, slut: s + f + (m ? m[0].length : 1), slags: "stort-bogstav", sikker: true, besked: B["stort-bogstav"]()}); }
    for (let i = 1; i < ws.length; i++) if (BYER.has(ws[i].w) && !ws[i].brk) R.spoergsmaal.push({pos: ws[i].s, slut: ws[i].e, slags: "navn", besked: B.navn(ws[i].w)});
    if (!/[.?!]["»«”“')]*$/.test(R.tekst)) R.andreFejl.push({pos: e, slut: e, slags: "slut-tegn", sikker: true, besked: B["slut-tegn"]()});
    if (/\.$/.test(R.tekst) && ws.length && !ws.some(y => y.cb || y.brk)) {
      const w0 = ws[0];
      if ((HV.has(w0.l) && ws.length > 2 && verbForm(ws[1].w, "strict")) || (!FUNC.has(w0.l) && VERB.has(w0.l) && ws.length > 1 && (PRON_STAERK.has(ws[1].l) || /^(det|der)$/.test(ws[1].l) || ws[1].w === "I")))
        R.spoergsmaal.push({pos: e - 1, slut: e, slags: "spoergsmaalstegn", besked: B["spm-tegn"]()});
    }
    /* enheder: replik og anførende sætning analyseres hver for sig */
    const units = []; let u = 0;
    for (let i = 1; i <= ws.length; i++) if (i === ws.length || ws[i].brk) { units.push([u, i]); u = i; }
    let alle = [];
    for (const [a, b] of units) {
      if (a >= b) continue;
      const {clauses, own} = analyserEnhed(ws, a, b, R);
      /* dele = sammenhængende stykker med samme ejer */
      let i = a;
      while (i < b) {
        const c = own[i]; let k = i; while (k + 1 < b && own[k + 1] === c) k++;
        const fortsat = R.dele.some(d => d._c === c);
        R.dele.push({type: c.type, start: ws[i].s, slut: ws[k].e, indleder: c.intro || null, fortsat, _c: c});
        i = k + 1;
      }
      alle = alle.concat(clauses.filter(c => c.words > 0).sort((p, q) => p.firstIdx - q.firstIdx));
    }
    R.dele.forEach(d => delete d._c);
    R.struktur = alle.map(c => c.type).join("+");
    if (alle.length && alle.every(c => c.type.startsWith("LS")) && !R.kommaFejl.length)
      R.spoergsmaal.push({pos: s, slut: e, slags: "mangler-hs", besked: B["mangler-hs"]()});
    /* point – kun når kommaerne er rigtige */
    const v = vurder(alle);
    R.niveau = v.niveau; R.stjerner = v.niveau;
    const sikre = R.kommaFejl.filter(x => x.sikker);
    const beskriv = alle.filter(c => !c.splejs).map(c => NAVN[c.type]).join(" + ");
    if (!ws.length) { R.niveau = R.stjerner = 0; }
    else if (!sikre.length && R.andreFejl.length) {
      R.point = 0; R.stjerner = 0;
      R.ros = "Næsten! " + R.andreFejl.map(a => a.slags === "stort-bogstav" ? "Husk stort bogstav først i sætningen." : "Husk tegnet til sidst.").join(" ");
    }
    else if (sikre.length) {
      const k = sikre[0];
      R.point = 0; R.stjerner = 0;   /* niveau bevares, så spillet kan vise "næsten 4 stjerner" */
      R.ros = "Næsten! Tjek kommaet foran '" + (k.slags === "overflødigt" ? k.ord : k.ord) + "'" + (k.slags === "overflødigt" ? " – der skal ikke være et." : ".");
    } else {
      R.point = POINT[v.niveau] + (v.niveau === 1 && v.hs >= 2 ? 1 : 0);
      R.ros = "Din sætning: " + beskriv + " – " + ROS[v.niveau];
    }
    /* C1: et åbent spørgsmål spærrer for point og stjerner, til eleven har rettet (eller tjekket) det */
    R.aabneSpoergsmaal = R.kommaFejl.filter(x => !x.sikker).map(x => ({pos: x.pos, slut: x.pos + 1, slags: x.slags, besked: x.besked}))
      .concat(R.spoergsmaal.filter(q => SPAERRER.has(q.slags)).map(q => ({pos: q.pos, slut: q.slut, slags: q.slags, besked: q.besked})));
    R.pointHvisRigtigt = R.point; R.stjernerHvisRigtigt = R.stjerner;
    R.pointOk = !sikre.length && !R.andreFejl.length && !R.aabneSpoergsmaal.length;
    if (!R.pointOk && R.point > 0) { R.point = 0; R.stjerner = 0; R.ros = B.aabent(); }
    R.kommaFejl.sort((a, b) => a.pos - b.pos);
    out.saetninger.push(R);
    out.point += R.point;
  }
  return out;
}

const API = {analyser, FORKLARING, NAVN, _intern: {splitSaetninger, ordliste, lsStart, subjectAt, verbForm, hsAfter}};
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.SAETNING = API;
})(typeof window !== "undefined" ? window : this);
