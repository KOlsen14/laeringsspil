(function(root){
"use strict";
// Object order is spatial. The marked fragment is the only required edit.
const rooms={
  port:{
    title:"Billetkontoret",scene:0,props:["table","maskine","kort"],names:["Køreplan","Billetmaskine","Søkort"],key:0,goal:1,
    intro:"En billet sidder fast i maskinen. På væggen står der »Læs den sidste afgang, før du trækker i håndtaget.«",
    blocked:"Håndtaget sidder fast. Undersøg den sidste afgang på køreplanen.",
    find:"Mellem to overstregede afgange ligger en strimmel med en besked fra vagten.",
    line:"Vent med at trække, indtil lampen mellem den røde og den gule lyser.",why:"»indtil lampen mellem den røde og den gule lyser« er en tidsledsætning. Sæt startkomma før »indtil«. »at« hører sammen med »trække«.",
    win:"Tre lamper lyser på skift. Ved hvilken lampe skal du trække i håndtaget?",use:"Træk billetten fri",
    extra:"En rute ender brat ved et rev. På kortets bagside står der »Tæl først alle mærker. Tæl så dem, der går helt igennem.«"
  },
  glass:{
    title:"Gartnerens drivhus",scene:1,props:["potte","flaske","kande"],names:["Urtepotte","Glasflaske","Vandkande"],key:1,goal:2,
    intro:"Gartneren har gemt en vejviser. Noget rasler bag det grønne glas.",
    blocked:"Kanden er fuld af vand og alt for tung. Gartneren har lagt en vejledning i flasken.",
    find:"Du fisker en krøllet seddel op af flasken. Den viser, hvordan kanden kan tømmes.",
    line:"Når du trækker i den korteste snor, løber vandet fra kanden.",why:"»Når du trækker i den korteste snor« er en tidsledsætning. Slutkommaet står efter »snor«.",
    win:"Tre snore hænger fra kanden. Hvilken trækker du i?",use:"Løft vandkanden",
    extra:"Der er ridset et kompas i leret. Øst er til højre. Vend dig mod øst, og forestil dig, hvor din venstre hånd peger hen."
  },
  mast:{
    title:"Radiohytten",scene:2,props:["baand","mikrofon","sikring"],names:["Båndoptager","Mikrofon","Sikringsboks"],key:2,goal:0,
    intro:"Et bånd sidder i afspilleren. Der er intet lys i knapperne. Hvor kommer strømmen fra?",
    blocked:"Båndet rører sig ikke. Tjek sikringsboksen i den anden ende af hytten.",
    find:"Under et dæksel finder du tre kontakter og en besked fra Noa.",
    line:"Strømmen vender tilbage, hvis du løfter kontakten lige til venstre for lynet.",why:"»hvis du løfter kontakten lige til venstre for lynet« er en betingelse. Brug startkomma før »hvis«.",
    win:"Du ser tre kontakter i boksen. Hvilken vil du løfte?",use:"Afspil det sidste kald",
    extra:"Du banker let på mikrofonen. Intet svar. En lille seddel siger, at bådens ur og uret i fyret følges ad."
  },
  boat:{
    title:"Bådhuset",scene:3,props:["vest","bog","skilt"],names:["Redningsvest","Logbog","Træskilt"],key:0,goal:1,
    intro:"En hængelås holder logbogen lukket. Nattevagten har skrevet »Nøglen ligger i det, der holder dig flydende.«",
    blocked:"Bogen er låst. Find nøglen i noget, du kan bære på kroppen.",
    find:"Der klirrer noget i lommen. På indersiden af vesten står en besked.",
    line:"Jeg lagde kortet i venstre lomme, og min makker gemte nøglen i den anden.",why:"»Jeg lagde« og »min makker gemte« har hver sit grundled og udsagnsled. Kommaet står før »og«.",
    win:"Hvor på vesten vil du lede?",use:"Lås logbogen op",
    extra:"Træet er slidt. Du kan lige læse »Når mørket falder på, er begyndelsen vigtigere end slutningen.«"
  },
  light:{
    title:"Fyrkammeret",scene:4,props:["bog","radio","kort"],names:["Vagtjournal","Sender","Søkort"],key:0,goal:1,
    intro:"En enkelt linje i vagtjournalen afgør, om du må tænde senderen. Søkortet viser faren i tågen.",
    blocked:"Kontrollér først proceduren i vagtjournalen.",
    find:"Sidste vagt har efterladt en regel for nødkald.",
    line:"Før du sender, skal du kontrollere alle fire spor.",why:"»Før du sender« er en indledende ledsætning. Brug slutkomma efter »sender«.",
    win:"Knapperne på senderen lyser. Brug de fire spor til at genskabe kaldet.",use:"Betjen senderen",
    extra:"Et kryds ved det hvide blink markerer revet. Den sikre bøje ligger mellem båden og revet. I kanten står der »Kald på båden. Vælg kanal og retning. Gem tidspunktet til sidst.«"
  },
  lake:{
    title:"Broen ved skovsøen",scene:5,props:["kiste","flaske","lampe"],names:["Fiskekasse","Flaskepost","Lygte"],key:2,goal:1,
    intro:"Noget glimter ved rækværket. Lygten kan måske vise dig, hvad der ligger i vandet.",
    blocked:"Det er for mørkt. Undersøg lygten først.",find:"Du finder en seddel på lygtens håndtag.",
    line:"Lyset bliver stærkere, når du drejer på hjulet.",why:"Sæt startkomma før »når du drejer på hjulet«. Ledsætningen fortæller, hvornår det sker.",
    win:"Lysstriben rammer en flaske. I den ligger en seddel fra fyrpasseren.",use:"Træk flasken op",
    extra:"Kassen er fuld af ens propper. Hvorfor mon nogen har sendt den samme besked mange gange?"
  },
  cave:{
    title:"Grotten",scene:6,props:["kiste","ramme","lampe"],names:["Skibskiste","Ramme","Lygte"],key:0,goal:1,
    intro:"Idas stemme giver genlyd. »Find det, der engang holdt glasset på plads.« Kistens låg står på klem.",
    blocked:"Et lag salt dækker rammen. Måske er der noget i skibskisten, du kan bruge.",
    find:"Der ligger en børste i kisten. På skaftet er der ridset en besked.",
    line:"Jeg ved, at saltet skjuler et mærke.",why:"Ledsætningen »at saltet skjuler et mærke« fortæller, hvad personen ved. Sæt startkomma før »at«.",
    win:"Du har fundet en blød børste. Brug den på rammen med salt.",use:"Børst saltet af",
    extra:"Glasset på lygten er helt. Mellem stenene ligger et stykke af noget rødt."
  },
  hide:{
    title:"Udkigget",scene:7,props:["lampe","kort","kikkert"],names:["Lygte","Søkort","Kikkert"],key:1,goal:2,
    intro:"Noa har ridset en gåde i gelænderet. »Jeg trækker horisonten tæt på.« På søkortet er der et kryds.",
    blocked:"Linsen er rettet mod skoven. Søkortet viser, hvor du skal kigge hen.",
    find:"Ved krydset har nogen skrevet en vejledning.",
    line:"Drej kikkerten, indtil du ser begge lys.",why:"»indtil du ser begge lys« er en ledsætning. Sæt startkomma før »indtil«.",
    win:"Du følger stregen på kortet. Nu peger kikkerten mod to lys i mørket.",use:"Se gennem kikkerten",
    extra:"Du skærmer lygten med hånden. I det fjerne blinker et hvidt lys stadig."
  }
};
const discovery={
  port:"Maskinen klikker. Gennem en sprække kan du se en våd billet med mærker fra en tang.",
  glass:"Ved kandens fod stikker et hjørne af et ark op. Der er tegnet en pil på papiret.",
  boat:"Messingnøglen passer. En seddel hænger i en snor fra bogens ryg. »Fire begyndelser. Ét navn.«",
  mast:"Hjulene snurrer. En stemme bryder gennem støjen. Du kan lige skelne et klokkeslæt.",
  cave:"Rammen er dækket af salt. Du har børsten fra kisten. Måske skjuler der sig et mærke under saltet.",
  hide:"To lys dukker op mellem grenene. Der sidder en seddel under kikkertens rem."
};
const mechanisms={
  port:{choices:["Rød","Grøn","Gul"],answer:1,success:"Den grønne lampe lyser. Gå til billetmaskinen, og træk i håndtaget.",hint:"Find den røde og den gule lampe. Hvilken sidder imellem dem?"},
  glass:{choices:["Blå","Gul","Rød"],answer:0,success:"Proppen springer ud, og vandet løber væk. Nu kan du løfte kanden.",hint:"Hold øje med snorenes længde. Hvilken ender højest oppe?"},
  mast:{choices:["Venstre","Midten","Højre"],answer:1,success:"Båndoptageren summer. Du kan nu afspille beskeden.",hint:"Find først lynet. Gå så én kontakt til venstre."},
  boat:{choices:["Venstre lomme","Hætte","Højre lomme"],answer:2,success:"Du trækker en lille messingnøgle frem. Prøv den i logbogens lås.",hint:"Den første helsætning fortæller, hvor kortet ligger. Hvilken lomme er så tilbage?"}
};
const hints=["Hvornår må du trække? Find ordet, der indleder svaret.","Hvor slutter beskrivelsen af det, du skal gøre?","Hvilket ord indleder betingelsen for at få strøm?","Find udsagnsleddene »lagde« og »gemte«. Hvem udfører hver handling?","Hvor slutter den del, der fortæller hvornår?","Hvilket ord indleder forklaringen på, hvornår lyset ændrer sig?","Hvilket ord indleder det, som personen ved?","Hvilket ord viser, hvor længe du skal dreje?"];
for(const [id,r] of Object.entries(rooms)){
  r.mechanism=mechanisms[id];
  r.hint=hints[r.scene];
  r.after=r.line.split(",")[0].split(" ").length-1;
}
const layout=[
  [[20,61],[55,52],[82,73]],[[18,72],[47,54],[81,62]],[[20,61],[50,52],[80,55]],[[19,59],[52,55],[82,74]],
  [[20,69],[50,52],[80,69]],[[17,71],[50,55],[80,62]],[[19,66],[50,52],[82,72]],[[19,61],[48,58],[80,72]]
];
function objects(r){
  return layout[r.scene].map(([x,y],i)=>({x,y,i,name:r.names[i]}));
}
const art={
  table:'<path fill="#422319" d="M17 16h66v63H17z"/><path fill="#f3ce89" d="M21 21h58v53H21z"/><path fill="#a54323" d="M21 21h58v13H21z"/><path stroke="#825b38" d="M26 41h48M26 49h48M26 57h48M26 65h48M43 34v39M64 34v39"/><path stroke="#fff4cf" d="M32 27h36"/>',
  maskine:'<path fill="#2b5d5a" d="M17 36l7-21h53l6 21v40H17z"/><rect x="24" y="31" width="52" height="42" rx="4" fill="#184041"/><path fill="#dfa254" d="M30 35h40v15H30z"/><path stroke="#522d16" d="M34 43h32M40 39v8m10-8v8m10-8v8"/><path fill="#eaca91" d="M36 58h27l4 14H32z"/><path stroke="#ffc669" d="M82 55l9-27"/><circle cx="91" cy="27" r="6" fill="#ca4234"/>',
  kort:'<path fill="#f8d08c" d="M9 35l25-9 30 7 22-10 6 46-26 8-29-7-28 9z"/><path stroke="#a47648" d="M34 26l3 44m27-37 2 44"/><path fill="#699987" stroke="#997143" d="M13 44l19-9 4 15 15-1 1 11-27-4-10 13z"/><path stroke="#a53823" stroke-width="4" d="M67 40l13 12m0-14L67 53"/><path stroke-dasharray="3 5" d="M24 64q42 3 48-15"/>',
  potte:'<path fill="#668530" d="M50 46Q3 45 14 17q25 0 36 29Q27 11 53 5q16 12-3 41 16-37 39-30-4 30-39 30Z"/><path fill="#b44e29" d="M23 41h54L67 79H33z"/><path fill="#ef9450" d="M20 39h60v13H20z"/><path stroke="#fbba6c" d="M36 56l5 16"/>',
  flaske:'<path fill="#296347" d="M41 14h18v21q16 7 16 22v18q-23 10-50 0V55q0-12 16-20z"/><path fill="#e8aa60" d="M41 6h18v11H41z"/><path fill="#eaca8f" d="M34 48l30-4 4 20-30 4z"/><path stroke="#bce6a0" stroke-width="4" d="M46 23v15L34 47v9"/>',
  kande:'<path fill="none" stroke="#3d4341" stroke-width="7" d="M30 43q12-69 41-9 37 0 4 32"/><path fill="#729d95" d="M27 33h50v41q-22 8-50 0v-8L8 32l10-4 14 20z"/><path fill="#f9c779" d="M3 32l16-10 2 8-14 8z"/><path stroke="#d7ddba" d="M32 40h41M36 46v22M32 69h41"/>',
  baand:'<rect x="9" y="26" width="82" height="52" rx="6" fill="#38383d"/><rect x="14" y="30" width="72" height="34" rx="3" fill="#eac37f"/><path stroke="#bb4a29" stroke-width="6" d="M16 36h66"/><path stroke="#311e1e" stroke-width="9" d="M31 49h37"/><circle cx="30" cy="49" r="9" fill="#a57847"/><circle cx="69" cy="49" r="9" fill="#a57847"/><path stroke="#eeddbf" d="M26 49h8m-4-4v8m35-4h8m-4-4v8M29 70h40"/>',
  mikrofon:'<path fill="#937154" d="M42 54h16v16l18 3v6H24v-6l18-3z"/><path fill="none" stroke="#c5894f" stroke-width="6" d="M23 33q0 32 27 32t27-32"/><rect x="30" y="8" width="40" height="47" rx="17" fill="#b8b2a1"/><path stroke="#493832" stroke-width="4" d="M38 20h24M35 28h30M35 36h30M39 44h22"/>',
  sikring:'<rect x="17" y="12" width="66" height="66" rx="3" fill="#404d4c"/><path fill="#efd99c" d="M23 18h54v24H23z"/><path stroke="#b0451f" d="M49 38l16-15"/><path fill="#191c22" d="M24 48h52v23H24z"/><path fill="#eb522a" d="M41 49h18l8 13H33z"/>',
  vest:'<path fill="#ec6229" d="M20 18l19-6 10 23 12-23 19 6-5 24 11 33H14l11-33z"/><path stroke-width="6" d="M17 57h66M49 34v41"/><path stroke="#ffe59e" stroke-width="9" d="M28 34h10m22 0h10"/>',
  bog:'<path fill="#733427" d="M18 28l54-12 14 50-54 15-12-5z"/><path fill="#ffe4af" d="M25 67l56-15 4 12-56 14z"/><path fill="#9d4125" d="M15 22l56-12 11 45-56 15z"/><path fill="none" stroke="#ebaf56" d="M24 28l42-10 8 32-43 11zM34 34l26-6m-20 13 19-4"/><path fill="#d59431" d="M65 36l17-4 3 10-17 4z"/>',
  skilt:'<path fill="#67391d" d="M44 21h12v60H44z"/><path fill="#ae6331" d="M6 22h68l20 18-20 17H6z"/><path stroke="#fdd895" d="M15 32h53M24 39h47M14 47h38"/>',
  radio:'<rect x="5" y="22" width="90" height="56" rx="6" fill="#584434"/><rect x="12" y="29" width="76" height="22" rx="3" fill="#9fe7bd"/><path stroke="#235b49" d="M16 42h17l4-7 9 10 8-11 5 8h26"/><circle cx="22" cy="64" r="9" fill="#e8af56"/><circle cx="77" cy="64" r="9" fill="#e8af56"/><path stroke="#1f2521" stroke-width="4" d="M38 60h23m-23 7h23"/>',
  kiste:'<path fill="#8f4720" d="M8 37q0-23 18-23h48q18 0 18 23v41H8Z"/><path stroke="#ffc568" stroke-width="6" d="M21 18v59m58-59v59M10 40h80"/><path fill="#ebb458" d="M42 34h16v20H42z"/>',
  ramme:'<path fill="#302b24" stroke="#e1a34b" stroke-width="7" d="M14 21h72v55H14z"/><path fill="#f85430" d="M20 70l27-23-4 23z"/>',
  lampe:'<circle cx="50" cy="20" r="15" fill="none" stroke-width="4"/><path fill="#ffb540" d="M30 30h40v39H30z"/><path fill="#896745" d="M20 31l14-15h32l14 15zM24 67h52l5 12H19z"/><path stroke="#fffbd0" stroke-width="10" d="M50 37v25"/><path d="M30 31l40 38M70 31L30 69"/>',
  kikkert:'<path stroke-width="5" d="M26 80l25-40 23 40m-23-40v38"/><path fill="#ac7136" d="M8 47l72-33 10 25-74 19z"/><path fill="#e5b35a" d="M30 29L83 6l12 32-55 16z"/><path stroke="#ffedc8" d="M35 32l46-19"/><ellipse cx="87" cy="22" rx="5" ry="17" fill="#163a49" transform="rotate(-20 87 22)"/>'
};
function picture(id,stand=true){
 return `<svg aria-hidden="true" viewBox="0 0 132 122" class="relic">
  ${stand?'<g stroke="#391f16" stroke-width="3" fill="#784121"><path d="M14 80v38h12V86h80v32h12V80Z"/><path d="M9 79h114v18H9z"/><path fill="#bb7441" d="M9 83l13-23h88l13 23z"/><path stroke="#edb863" d="M11 85h110"/><path stroke="#854924" d="M23 68h82m-86 7h95"/></g>':""}
  <g stroke="#301e19" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(16 ${stand?0:15})">${art[id]}</g></svg>`;
}
function floor(r,f){
  const pos=objects(r),scene=r.scene;
  // The upper edge follows the front of the furniture, leaving a continuous aisle.
  function limit(x,y){
    x=Math.max(9,Math.min(91,x));
    const top=Math.max(50,...pos.map(p=>p.y+4-Math.max(0,Math.abs(x-p.x)-8)*3));
    return {x,y:Math.max(top,Math.min(94,y))};
  }
  return {objects:pos,limit};
}
function view(p,f,done){
  const r=rooms[p.id];
  const props=objects(r).map(({x,y,i,name})=>{
    const checked=i===r.key?f.switchOn:i===r.goal?done:f.seen.includes(i);
    const ready=i===r.goal&&f.switchOn&&!done;
    return `<button type="button" class="prop ${checked?"read":ready?"awake":""}" data-prop="${i}" aria-label="Undersøg ${name.toLowerCase()}" style="left:${x}%;top:${y}%">
      ${picture(r.props[i])}<span aria-hidden="true">${checked?"✓":ready?"!":"✦"}</span><b>${name}</b></button>`;
  }).join("");
  return `<div class="room-top"><button data-go="kort" class="back">← Gå ud</button><div><div class="cap">Fyrøen · ${p.name}</div><h1>${r.title}</h1></div>
    <div class="counter">${done?"Spor sikret":f.found?"I gang":f.switchOn?"Ny genstand klar":"På opdagelse"}</div></div>
    <div class="interior"><div class="room-board">
      <section class="floor room-art ${r.scene>=4?"other-room":""}" aria-label="${r.title}" style="--rx:${r.scene%2?100:0}%;--ry:${r.scene%4>=2?100:0}%">
      <div class="dust" aria-hidden="true">${Array.from({length:15},(_,i)=>`<i style="left:${7+(i*31)%90}%;top:${14+(i*19)%72}%;animation-delay:-${i*.77}s"></i>`).join("")}</div>
      ${props}<div id="walker" aria-label="Din figur">${Walking.sprite()}</div><div id="destination" hidden></div>
      </section>
      <div class="room-controls"><span id="guide">Tryk for at gå · Vælg en genstand for at undersøge den</span><button hidden id="near" class="primary"></button></div>
    </div><aside class="inspection" id="inspect" aria-live="polite"></aside></div>
    <div class="field-guide"><span><strong>På opdagelse</strong> Gå med piletaster eller WASD. Undersøg med E. Du kan også trykke direkte på tingene.</span>
    <button data-go="bog">Åbn notesbog</button></div>`;
}
function inspect(p,f,done,i,wrong,detail=false){
  const r=rooms[p.id],box=document.querySelector("#inspect");
  const task=i===r.key&&!f.switchOn&&!f.repaired;
  const title=i==null?done?"Du fandt sporet":f.switchOn?"Det næste spor":"Se dig omkring":r.names[i];
  const use=`<button class="primary" data-enter>${done?"Se resultatet":f.found?"Fortsæt opgaven":r.use} →</button>`;
  let content="";
  if(i==null)content=`<p>${done?"Du kan undersøge tingene igen eller tage tilbage til øen.":f.switchOn?r.mechanism?.success||r.win:f.repaired?"Beskeden er rettet. Vælg »"+r.names[r.key]+"« igen, og følg vejledningen.":r.intro}</p>`+(done||f.found?use:"");
  else if(i===r.goal)content=f.switchOn?`<p>${done?"Sporet er i din notesbog.":discovery[p.id]|| (p===Island.finale?"Du kan nu betjene senderen og kalde båden op.":p===Island.lake?"Flasken er inden for rækkevidde.":r.win)}</p>${use}`:`<p>${r.blocked}</p>`;
  else if(task){
    const words=r.line.replace(",","").split(" ");
    content=`<p>${r.find}</p><p class="instruction">Tryk på det ord, der skal stå komma efter.</p>
    <div class="scrap">${words.map((word,j)=>`<button data-comma="${j}" class="${wrong===j?"try-again":""}">${word}${wrong===j?",":""}</button>`).join("")}</div>
    <p class="whisper">${wrong==null?"Vi bruger startkomma.":(detail?r.why:wrong===r.after+1&&r.scene!==1&&r.scene!==4?"Kommaet skal stå før »"+words[wrong].toLowerCase()+"«. Tryk på ordet lige foran.":r.hint)+" Prøv igen."}</p>`;
  }else if(i===r.key&&r.mechanism&&!f.switchOn){
    content=`<blockquote>${r.line}</blockquote><p class="whisper">${r.why}</p><p>${r.win}</p>
      <div class="controls-row device ${p.id}">${r.mechanism.choices.map((t,j)=>'<button data-handle="'+j+'"><i aria-hidden="true"></i>'+t+(p.id==="glass"?'<small>'+["Kort","Lang","Mellem"][j]+'</small>':p.id==="mast"&&j===2?'<small>⚡ Lyn</small>':'')+'</button>').join("")}</div><p class="whisper" id="response"></p>`;
  }else if(i===r.key)content=`<blockquote>${r.line}</blockquote><p class="whisper">${r.why}</p><p>${r.mechanism?.success||r.win}</p>`;
  else content=`<p>${r.extra}</p>`;
  box.innerHTML=`<div class="inspect-title">${i==null?"":picture(r.props[i],false)}<div><div class="cap">${task?"Reparér beskeden":i==null?"På stedet":i===r.key?"Besked genskabt":i===r.goal?"Undersøg":"Ekstra ledetråd"}</div><h2>${title}</h2></div></div>${content}
    <div class="inventory" aria-label="Genstande i rummet">${r.names.map((n,j)=>`<button data-approach="${j}" title="${n}" aria-label="Gå til ${n.toLowerCase()}" class="${i===j?"selected":""}">${picture(r.props[j],false)}<small>${f.seen.includes(j)?n:"?"}</small></button>`).join("")}</div>`;
  document.querySelectorAll(".prop").forEach(el=>{
    const j=Number(el.dataset.prop);
    el.classList.toggle("selected",j===i);
    if(f.seen.includes(j)&&j!==r.key&&j!==r.goal){el.classList.add("read");el.querySelector("span").textContent="✓";}
  });
}
const api={rooms,objects,view,inspect,floor};
if(typeof module!=="undefined")module.exports=api;
root.Rooms=api;
})(globalThis);
