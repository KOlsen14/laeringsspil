/* Bøjet sandhed – borgrummet: mur, vindue, måne, figurer, lys og lyd. Alt er tegnet i SVG og CSS. */
(function (root) {
"use strict";
/* ---------- muren og rummets kendetegn ---------- */
function sten() {
  let s = "", y = 0, r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  while (y < 640) { const h = 44 + rnd() * 16; let x = -rnd() * 80; while (x < 1600) { const w = 80 + rnd() * 90; s += `<rect x="${x.toFixed()}" y="${y.toFixed()}" width="${(w - 4).toFixed()}" height="${(h - 4).toFixed()}" rx="7" fill="#fff" opacity="${(0.015 + rnd() * 0.05).toFixed(3)}"/>`; x += w; } y += h; }
  return s;
}
const STEN = sten();
const TING = [
  /* kapellet: to spidsbuer og et alter med lysestager */
  `<g opacity=".55"><path d="M250 470V250q0-70 60-120q60 50 60 120v220z" fill="#0a1024"/><path d="M262 470V254q0-62 48-104q48 42 48 104v216z" fill="#263a78"/><path d="M310 150v320M262 300h96M262 380h96" stroke="#080b18" stroke-width="7"/><path d="M1230 470V250q0-70 60-120q60 50 60 120v220z" fill="#0a1024"/><path d="M1242 470V254q0-62 48-104q48 42 48 104v216z" fill="#263a78"/><path d="M1290 150v320M1242 300h96M1242 380h96" stroke="#080b18" stroke-width="7"/></g>`,
  /* køkkenet: gryde, kroge og bundter af urter */
  `<g fill="#06070d"><path d="M150 120h340v9H150z"/><path d="M200 129v60m90-60v40m90-40v76" stroke="#06070d" stroke-width="6"/><path d="M170 189h60q4 62-30 62t-30-62zM262 169h56l-10 92h-36zM352 205h56q0 50-28 50t-28-50z"/><path d="M1130 150h320v9h-320z"/><path d="M1180 159q-26 60 0 104q26-44 0-104zm90 0q-26 70 0 124q26-54 0-124zm90 0q-26 60 0 104q26-44 0-104z" fill="#152018"/></g>`,
  /* tårnet: klokke og bjælker */
  `<g fill="#06070d"><path d="M0 60h1600v24H0z"/><path d="M300 84h12v60h-12z"/><path d="M306 140q56 0 60 90q2 50 26 66H220q24-16 26-66q4-90 60-90z" fill="#2b2415"/><circle cx="306" cy="306" r="15"/><path d="M1290 84v300" stroke="#1b1610" stroke-width="9"/><path d="M1276 380q14 40 28 0z"/></g>`,
  /* porten: faldgitter i begge sider */
  `<g stroke="#05060b" stroke-width="13" fill="none" opacity=".9"><path d="M170 470V210q100-120 200 0v260M170 270h200M170 350h200M170 430h200M220 160v310M270 146v324M320 160v310"/><path d="M1230 470V210q100-120 200 0v260M1230 270h200M1230 350h200M1230 430h200M1280 160v310M1330 146v324M1380 160v310"/></g>`,
  /* kælderen: hvælving og tønder */
  `<g><path d="M0 0h1600v90Q800-60 0 90z" fill="#05060b"/><path d="M0 640V200Q90 90 210 60M1600 640V200Q1510 90 1390 60" stroke="#05060b" stroke-width="44" fill="none" opacity=".75"/><g fill="#20150d" stroke="#090604" stroke-width="7"><ellipse cx="190" cy="430" rx="68" ry="74"/><ellipse cx="335" cy="430" rx="68" ry="74"/><ellipse cx="262" cy="308" rx="68" ry="74"/><ellipse cx="1300" cy="430" rx="68" ry="74"/><ellipse cx="1440" cy="430" rx="68" ry="74"/></g></g>`
];
/* månen: fase 0 (tynd segl) til 5 (fuldmåne) */
function maane(n) {
  const R = 62, x = R * Math.cos(Math.PI * Math.min(1, 0.16 + n * 0.168)), e = Math.abs(x).toFixed(1);
  const fuld = n >= 5;
  return `<g transform="translate(800 168)"><circle r="150" fill="url(#skaer)" opacity="${0.35 + n * 0.13}"/><circle r="${R}" fill="#18213f"/>` +
    (fuld ? `<circle r="${R}" fill="#f2ecd2"/>` : `<path d="M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${e} ${R} 0 0 ${x > 0 ? 0 : 1} 0 ${-R}z" fill="#efe9d0"/>`) +
    `<g fill="#b9b194" opacity="${fuld ? .35 : .22}"><circle cx="24" cy="-18" r="10"/><circle cx="34" cy="16" r="6"/>${fuld ? '<circle cx="-20" cy="14" r="13"/><circle cx="-26" cy="-24" r="6"/>' : ""}</g></g>`;
}
const VAEG = ["#1a2140", "#241d2b", "#161f38", "#1a2232", "#1c1a22"];
function mur(nat, fase) {
  return `<svg viewBox="0 0 1600 640" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs>
  <radialGradient id="skaer"><stop offset="0" stop-color="#cfdcff" stop-opacity=".75"/><stop offset="1" stop-color="#7f9bff" stop-opacity="0"/></radialGradient>
  <linearGradient id="nat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1330"/><stop offset="1" stop-color="#2a3b74"/></linearGradient>
  <linearGradient id="ned" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></linearGradient></defs>
  <rect width="1600" height="640" fill="${VAEG[nat] || VAEG[0]}"/>${STEN}${TING[nat] || ""}
  <path d="M655 372V168q0-104 145-146q145 42 145 146v204z" fill="#070912"/><path d="M673 358V172q0-90 127-130q127 40 127 130v186z" fill="url(#nat)"/>
  <g fill="#dfe7ff"><circle cx="705" cy="120" r="1.8"/><circle cx="742" cy="86" r="1.4"/><circle cx="890" cy="104" r="1.8"/><circle cx="905" cy="226" r="1.4"/><circle cx="700" cy="240" r="1.6"/></g>${maane(fase)}
  <path d="M673 358v-42l34-42 22 34 30-48 34 52 28-38 36 50 30-34 40 46v22z" fill="#070b18"/><path d="M800 42v316M673 214h254" stroke="#070912" stroke-width="9"/>
  <path d="M640 372h320v17H640z" fill="#0c0e18"/><path d="M690 372L540 640h520L910 372z" fill="#9db4ff" opacity="${(0.03 + fase * 0.012).toFixed(3)}"/><rect width="1600" height="640" fill="url(#ned)"/></svg>`;
}
/* ---------- figurerne: hætte, kappe og intet ansigt ---------- */
const TEGN = {
  munken: '<path d="M0-13v26M-8-5H8" stroke-width="4"/>', smeden: '<path d="M0 14V-4M-11-12H9v9H-11z" stroke-width="4"/>',
  kokken: '<path d="M0 15V0" stroke-width="4"/><ellipse cy="-7" rx="7" ry="8" stroke-width="3.4"/>', vaeveren: '<path d="M-9-12H9M-9 12H9M-6-12v24M6-12v24M-6-5L6 1M-6 2L6 8" stroke-width="2.8"/>',
  jaegeren: '<path d="M-5-14Q13 0-5 14M-5-14V14M-13 0H11M7-4l5 4-5 4" stroke-width="2.8"/>', vagten: '<path d="M-6-7H6V9H-6zM-3-7q3-9 6 0M0-2v6" stroke-width="3"/>'
};
function figur(f, i) {
  const u = "f" + f.id;
  return `<svg viewBox="0 0 220 300" aria-hidden="true"><defs>
  <linearGradient id="${u}k" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#242636"/><stop offset=".5" stop-color="#14151f"/><stop offset="1" stop-color="#07080d"/></linearGradient>
  <radialGradient id="${u}h" cx=".5" cy=".45"><stop offset=".6" stop-color="#000"/><stop offset="1" stop-color="#050509"/></radialGradient></defs>
  <g class="skygge"><path d="M110 8C62 8 42 52 44 104C16 128 4 190 0 300H220C216 190 204 128 176 104C178 52 158 8 110 8z"/><path class="oere" d="M62 44L46-42L98 16zM158 44L174-42L122 16z"/></g>
  <g class="krop"><path d="M110 28C70 28 54 66 57 112C32 132 20 196 14 300H206C200 196 188 132 163 112C166 66 150 28 110 28z" fill="url(#${u}k)"/>
  <path class="lyskant" d="M57 112C54 66 70 28 110 28C150 28 166 66 163 112" fill="none" stroke="${f.farve}" stroke-width="2.4" opacity=".75"/>
  <path d="M60 116C84 150 136 150 160 116C176 138 160 176 110 178C60 176 44 138 60 116z" fill="#1c1e2c"/><path d="M60 116C84 150 136 150 160 116" fill="none" stroke="${f.farve}" stroke-width="2" opacity=".6"/>
  <path d="M110 46C80 46 73 78 78 108C83 134 98 142 110 142C122 142 137 134 142 108C147 78 140 46 110 46z" fill="url(#${u}h)"/>
  <path d="M110 44C78 44 71 78 76 109" fill="none" stroke="#3a3d55" stroke-width="3"/><path d="M110 44C142 44 149 78 144 109" fill="none" stroke="#2a2c40" stroke-width="3"/>
  <g class="oejne" fill="#ffb13d"><path d="M88 94l15 6-14 3zM132 94l-15 6 14 3z"/></g>
  <path d="M70 180Q56 236 52 300M110 180v120M150 180Q164 236 168 300" stroke="#05060a" stroke-width="4" fill="none" opacity=".8"/><path d="M84 182Q78 240 78 300M136 182Q142 240 142 300" stroke="#2c2f43" stroke-width="2.4" fill="none" opacity=".7"/>
  <circle cx="110" cy="206" r="24" fill="#0b0c13" stroke="${f.farve}" stroke-width="2.6"/><g transform="translate(110 206)" stroke="${f.farve}" fill="none" stroke-linecap="round" stroke-linejoin="round">${TEGN[f.id]}</g></g></svg>`;
}
const lys = (n, taendt) => `<span class="lys${taendt ? "" : " slukket"}" style="--h:${[34, 46, 56, 44, 36][n]}px;--d:${(n * -0.37).toFixed(2)}s"><i></i></span>`;

/* ---------- lyd: vind, knitren og et hyl (Web Audio, ingen filer) ---------- */
const Lyd = {
  c: null, til: false,
  start() {
    if (this.c) return; const C = root.AudioContext || root.webkitAudioContext; if (!C) return;
    const c = this.c = new C(), m = this.m = c.createGain(); m.gain.value = 0; m.connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let z = 0; for (let i = 0; i < d.length; i++) { z = 0.97 * z + 0.03 * (Math.random() * 2 - 1); d[i] = z * 6; }
    const n = c.createBufferSource(); n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 380; f.Q.value = 1.6; const g = c.createGain(); g.gain.value = 0.2;
    const o = c.createOscillator(), og = c.createGain(); o.frequency.value = 0.09; og.gain.value = 190; o.connect(og).connect(f.frequency); const o2 = c.createOscillator(), og2 = c.createGain(); o2.frequency.value = 0.05; og2.gain.value = 0.09; o2.connect(og2).connect(g.gain);
    n.connect(f).connect(g).connect(m); n.start(); o.start(); o2.start();
    setInterval(() => { if (this.til && Math.random() < .6) this.stoej(.012, 2600, .05); }, 260);
  },
  saet(til) { this.til = til; if (til) { this.start(); if (this.c) this.c.resume(); } if (this.m) this.m.gain.setTargetAtTime(til ? 1 : 0, this.c.currentTime, .3); },
  stoej(t, fr, v) { const c = this.c; if (!c || !this.til) return; const b = c.createBuffer(1, Math.ceil(c.sampleRate * t), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = fr; const g = c.createGain(); g.gain.value = v; s.connect(f).connect(g).connect(this.m); s.start(); },
  hyl() { const c = this.c; if (!c || !this.til) return; const t = c.currentTime + .2;
    [[1, .07], [2.01, .022], [1.007, .04]].forEach(([k, v]) => { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = "triangle"; f.type = "lowpass"; f.frequency.value = 1100; const F = o.frequency; F.setValueAtTime(230 * k, t); F.exponentialRampToValueAtTime(520 * k, t + .8); F.setValueAtTime(520 * k, t + 1.8); F.linearRampToValueAtTime(490 * k, t + 2.4); F.exponentialRampToValueAtTime(260 * k, t + 3.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .5); g.gain.setValueAtTime(v, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 3.6); o.connect(f).connect(g).connect(this.m); o.start(t); o.stop(t + 3.7); }); },
  segl() { this.stoej(.12, 900, .5); }, pust() { this.stoej(.5, 500, .35); }, skrift() { this.stoej(.16, 3400, .12); }
};
root.Rum = { mur, figur, lys, Lyd };
})(self);
