/* Bøjet sandhed – borgrummet i 3D. Man sidder på sin egen plads ved det runde bord og ser med sin persons øjne.
   Blikket følger det, der sker: den, der taler, Abbeden, der går rundt, vinduet, når det hyler.
   Kropssproget er tilfældigt og røber ALDRIG, hvem der er ulven – kun sproget tæller.
   Falder tilbage til den flade tegning (Rum i rum.js), hvis 3D ikke kan køre. */
const API = { klar: false }; window.Bord3D = API;
const Q = new URLSearchParams(location.search), STILLE = Q.has("stop3d");
const enkel = () => { try { return Q.get("grafik") === "enkel" || localStorage.getItem("bs-grafik") === "enkel"; } catch (e) { return false; } };
const ro = matchMedia("(prefers-reduced-motion: reduce)").matches, G = Math.PI / 180;
if (!enkel()) start().catch(e => { console.info("3D kan ikke køre her – bruger enkel grafik.", e && e.message); document.body.classList.remove("tre"); });

async function start() {
const T = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js");
const canvas = document.createElement("canvas"); canvas.id = "scene"; canvas.setAttribute("aria-hidden", "true");
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
document.body.prepend(canvas); const haette = document.createElement("div"); haette.id = "haette"; canvas.after(haette); const laag = document.createElement("div"); laag.id = "laag"; laag.innerHTML = "<i></i><i></i>"; haette.after(laag);
let pr = Math.min(devicePixelRatio || 1, 1.5); renderer.setPixelRatio(pr); renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new T.Scene(); scene.background = new T.Color("#05060c"); scene.fog = new T.Fog("#070914", 8, 19);
const cam = new T.PerspectiveCamera(50, 1, 0.08, 60); cam.rotation.order = "YXZ";
const M = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .92, metalness: 0 }, o));
const net = (g, m, x = 0, y = 0, z = 0) => { const n = new T.Mesh(g, m); n.position.set(x, y, z); return n; };
let fr = 11; const rnd = () => (fr = (fr * 16807) % 2147483647) / 2147483647;
const laerred = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

/* ---------- lys ---------- */
scene.add(new T.HemisphereLight("#8fa4ee", "#2a2230", 1.15));
const maaneL = new T.DirectionalLight("#9db6ff", 2.4); maaneL.position.set(0, 5.5, -7); scene.add(maaneL);
const stear = new T.PointLight("#ffb066", 26, 16, 1.55); stear.position.set(0, 1.62, 0); stear.castShadow = true; stear.shadow.mapSize.set(512, 512); stear.shadow.bias = -.004; stear.shadow.radius = 5; stear.shadow.camera.near = .25; scene.add(stear);
const ild = new T.PointLight("#ff6a22", 0, 8, 1.8); scene.add(ild);

/* ---------- rummet ---------- */
const sten = laerred(1024, 512, (c, w, h) => { c.fillStyle = "#33343d"; c.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) { let x = -(r % 2) * 50; while (x < w) { const b = 80 + rnd() * 70, l = 92 + rnd() * 46; c.fillStyle = `rgb(${l},${l},${l + 7})`; c.beginPath(); c.roundRect(x + 2, r * 64 + 2, b - 4, 60, 9); c.fill(); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${rnd() < .5 ? "0,0,0" : "255,255,255"},${rnd() * .09})`; c.fillRect(x + rnd() * b, r * 64 + rnd() * 60, 3 + rnd() * 16, 2 + rnd() * 6); } x += b; } } });
sten.wrapS = sten.wrapT = T.RepeatWrapping; const gulvT = sten.clone(); sten.repeat.set(7, 1.6); gulvT.repeat.set(3, 6); gulvT.needsUpdate = true;
const vaegM = M("#8c94b8", { map: sten, bumpMap: sten, bumpScale: 1.4, side: T.BackSide }); const vaeg = net(new T.CylinderGeometry(7.6, 7.6, 7, 64, 1, true), vaegM, 0, 3.5, 0); vaeg.receiveShadow = true; scene.add(vaeg);
const gulv = net(new T.CircleGeometry(7.6, 48), M("#6d6f80", { map: gulvT, bumpMap: gulvT, bumpScale: 1 })); gulv.rotation.x = -Math.PI / 2; gulv.receiveShadow = true; scene.add(gulv);
const loft = net(new T.ConeGeometry(7.7, 2.6, 32, 1, true), M("#2b2d3d", { side: T.BackSide }), 0, 8.2, 0); scene.add(loft);
const ribM = M("#4a4d62"); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4, soejle = net(new T.CylinderGeometry(.2, .26, 7, 10), ribM, Math.sin(a) * 7.35, 3.5, -Math.cos(a) * 7.35); scene.add(soejle); }
/* vinduet mod nord med måne, bjerge og en ulv, der kan ses, når det hyler */
const bue = (b, h) => { const s = new T.Shape(); s.moveTo(-b, 0); s.lineTo(-b, h * .58); s.quadraticCurveTo(-b, h * .86, 0, h); s.quadraticCurveTo(b, h * .86, b, h * .58); s.lineTo(b, 0); s.closePath(); return s; };
const himmelC = document.createElement("canvas"); himmelC.width = 640; himmelC.height = 900; const himmelT = new T.CanvasTexture(himmelC); himmelT.colorSpace = T.SRGBColorSpace;
function malHimmel(f, ulv) {
  const c = himmelC.getContext("2d"), g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, "#0a1230"); g.addColorStop(1, "#3a4f93"); c.fillStyle = g; c.fillRect(0, 0, 640, 900);
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(225,232,255,${.3 + r() * .7})`; c.fillRect(r() * 640, r() * 640, 2 + r() * 2, 2 + r() * 2); }
  const x = 320, y = 330, R = 92, h = c.createRadialGradient(x, y, R * .8, x, y, 330); h.addColorStop(0, `rgba(205,218,255,${.3 + f * .1})`); h.addColorStop(1, "rgba(130,155,255,0)"); c.fillStyle = h; c.fillRect(0, 0, 640, 900);
  c.fillStyle = "#1a2447"; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.fillStyle = "#fbf5da"; c.beginPath(); if (f >= 5) c.arc(x, y, R, 0, 7); else { const k = Math.cos(Math.PI * (.16 + f * .168)); c.arc(x, y, R, -Math.PI / 2, Math.PI / 2); c.ellipse(x, y, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, k > 0); } c.fill();
  c.fillStyle = "rgba(160,150,118,.3)"; [[30, -30, 15], [46, 24, 9], [18, 50, 11]].forEach(([a, b, q]) => { c.beginPath(); c.arc(x + a, y + b, q, 0, 7); c.fill(); });
  c.fillStyle = "#111a38"; c.beginPath(); c.moveTo(0, 900); [[0, 690], [90, 600], [170, 680], [270, 575], [390, 690], [480, 610], [640, 700], [640, 900]].forEach(p => c.lineTo(...p)); c.fill();
  c.fillStyle = "#070b18"; c.beginPath(); c.moveTo(0, 900); [[0, 790], [130, 740], [300, 706], [350, 700], [420, 730], [640, 800], [640, 900]].forEach(p => c.lineTo(...p)); c.fill();
  if (ulv) { c.save(); c.translate(322, 706); c.scale(1.5, 1.5); c.beginPath(); c.moveTo(-34, 2); [[-30, -24], [-18, -40], [-4, -48], [4, -66], [14, -92], [19, -88], [15, -74], [20, -66], [13, -54], [12, -34], [16, 2], [9, 2], [4, -18], [-6, -14], [-10, 2]].forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-32, 0); c.quadraticCurveTo(-52, -6, -56, 4); c.lineTo(-30, 4); c.fill(); c.restore(); }
  himmelT.needsUpdate = true;
}
{ const sg = new T.ShapeGeometry(bue(1.45, 4.1), 20), uv = sg.attributes.uv, p = sg.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 1.45) / 2.9, p.getY(i) / 4.1); const v = new T.Group(); v.add(net(sg, new T.MeshBasicMaterial({ map: himmelT, fog: false }), 0, 0, 0));
  const ramme = bue(1.8, 4.55); ramme.holes.push(new T.Path(bue(1.45, 4.1).getPoints(20))); v.add(net(new T.ExtrudeGeometry(ramme, { depth: .5, bevelSize: .05, bevelThickness: .05 }), M("#5b5f78"), 0, -.05, 0)); const jern = M("#0b0c14"); v.add(net(new T.BoxGeometry(.07, 4.1, .07), jern, 0, 2.05, .12), net(new T.BoxGeometry(2.9, .07, .07), jern, 0, 1.5, .12), net(new T.BoxGeometry(2.9, .07, .07), jern, 0, 2.75, .12)); v.position.set(0, 1.35, -7.25); scene.add(v); }
/* smalle vinduer rundt langs muren, så der også er måneskin bag en */
const slidM = new T.MeshBasicMaterial({ color: "#5872c4" }), ramM = M("#3f4258"); for (const g of [70, 115, 160, 200, 245, 290]) { const a = g * G, v = new T.Group(); v.add(net(new T.ShapeGeometry(bue(.17, 1.7)), slidM, 0, 0, .06)); const r = bue(.33, 2.05); r.holes.push(new T.Path(bue(.17, 1.7).getPoints(8))); v.add(net(new T.ExtrudeGeometry(r, { depth: .12, bevelEnabled: false }), ramM, 0, -.1, 0)); v.position.set(Math.sin(a) * 7.4, 2.4, -Math.cos(a) * 7.4); v.lookAt(0, 2.4, 0); scene.add(v); }

/* bordet */
const trae = laerred(1024, 1024, (c, w) => { c.fillStyle = "#5a3820"; c.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { const l = rnd() * 16 - 8; c.fillStyle = `rgb(${92 + l},${57 + l * .7},${33 + l * .5})`; c.fillRect(i * 128 + 1, 0, 126, w); for (let j = 0; j < 34; j++) { c.strokeStyle = `rgba(25,12,5,${.08 + rnd() * .2})`; c.lineWidth = 1 + rnd() * 2; const x = i * 128 + rnd() * 126; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + rnd() * 14 - 7, 300, x + rnd() * 14 - 7, 700, x, w); c.stroke(); } c.fillStyle = "#1c0e06"; c.fillRect(i * 128 - 1, 0, 3, w); } c.strokeStyle = "rgba(230,160,80,.3)"; c.lineWidth = 7; c.beginPath(); c.arc(512, 512, 452, 0, 7); c.stroke(); });
const BR = 2.3, plade = net(new T.CylinderGeometry(BR, BR - .05, .12, 64), [M("#2f1b0e"), M("#ffffff", { map: trae, roughness: .62 }), M("#1a0e07")], 0, .72, 0); plade.receiveShadow = true; scene.add(plade); scene.add(net(new T.CylinderGeometry(.42, .75, .68, 16), M("#24150b"), 0, .34, 0));
/* fem stearinlys */
const flT = laerred(64, 128, (c) => { const g = c.createRadialGradient(32, 84, 2, 32, 74, 44); g.addColorStop(0, "#fff"); g.addColorStop(.35, "#ffe08a"); g.addColorStop(.7, "rgba(255,130,30,.75)"); g.addColorStop(1, "rgba(255,80,0,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(32, 2); c.bezierCurveTo(62, 56, 62, 122, 32, 124); c.bezierCurveTo(2, 122, 2, 56, 32, 2); c.fill(); });
const skT = laerred(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,180,90,.8)"); g.addColorStop(.3, "rgba(255,130,40,.25)"); g.addColorStop(1, "rgba(255,100,20,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), roegT = laerred(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(200,205,220,.5)"); g.addColorStop(1, "rgba(200,205,220,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
const spr = (m, s, o = {}) => { const p = new T.Sprite(new T.SpriteMaterial(Object.assign({ map: m, transparent: true, depthWrite: false, fog: false }, o))); p.scale.set(s[0], s[1], 1); return p; };
const LYS = [[0, 0, .4], [.27, .12, .28], [-.24, .16, .32], [.1, -.27, .24], [-.17, -.22, .2]].map(([x, z, h], i) => { const g = new T.Group(); g.position.set(x, .78, z); g.add(net(new T.CylinderGeometry(.05, .058, h, 12), M("#efe0b6", { emissive: "#d08a3c", emissiveIntensity: .62 }), 0, h / 2, 0), net(new T.CylinderGeometry(.12, .13, .02, 16), M("#6b5a2a", { metalness: .7, roughness: .4 }), 0, .01, 0)); const fl = spr(flT, [.1, .2], { blending: T.AdditiveBlending }), sk = spr(skT, [.95, .95], { blending: T.AdditiveBlending, opacity: .55 }), ro_ = spr(roegT, [.2, .3], { opacity: 0 }); fl.position.y = h + .08; sk.position.y = h + .08; ro_.position.y = h + .2; g.add(fl, sk, ro_); scene.add(g); return { g, fl, sk, ro: ro_, h, paa: 1, maal: 1, roeg: 0, i }; });
/* støv i lyset */
const stoevG = new T.BufferGeometry(), sp = new Float32Array(160 * 3); for (let i = 0; i < 160; i++) { sp[i * 3] = rnd() * 9 - 4.5; sp[i * 3 + 1] = .9 + rnd() * 3; sp[i * 3 + 2] = rnd() * 9 - 4.5; } stoevG.setAttribute("position", new T.BufferAttribute(sp, 3)); const stoev = new T.Points(stoevG, new T.PointsMaterial({ color: "#ffcf96", size: .014, transparent: true, opacity: .5, depthWrite: false })); scene.add(stoev);

/* ---------- personerne ---------- */
const vaev = laerred(256, 256, c => { c.fillStyle = "#b9b9c4"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const l = rnd() < .5 ? 0 : 255; c.fillStyle = `rgba(${l},${l},${l},${rnd() * .16})`; rnd() < .5 ? c.fillRect(rnd() * 256, rnd() * 256, 5, 1) : c.fillRect(rnd() * 256, rnd() * 256, 1, 5); } }); vaev.wrapS = vaev.wrapT = T.RepeatWrapping; vaev.repeat.set(5, 4);
const stofM = c => M(c, { side: T.DoubleSide, map: vaev, bumpMap: vaev, bumpScale: .7, roughness: 1 });
const haetteForm = (x, y, z) => { const o = Math.max(0, y / .3); y *= 1.28; if (y > 0) { z -= o * o * .11; y += o * o * o * .05; } if (y < 0) { const u = -y / .38; x *= 1 + u * .22; z *= 1 + u * .12; } return [x, y, z]; };
const TEGN = { munken: "M0-13v26M-8-5H8", smeden: "M0 14V-4M-11-12H9v9H-11z", kokken: "M0 15V0M-7-7a7 8 0 1 0 14 0a7 8 0 1 0-14 0", vaeveren: "M-9-12H9M-9 12H9M-6-12v24M6-12v24M-6-5L6 1M-6 2L6 8", jaegeren: "M-5-14Q13 0-5 14M-5-14V14M-13 0H11M7-4l5 4-5 4", vagten: "M-6-7H6V9H-6zM-3-7q3-9 6 0M0-2v6", abbed: "M0-14V14M-9-6H9M-5 8H5", s0: "M-8 10Q0-14 8 10M-5 2H5", s1: "M-9 11L7-11l4 4L-4 11z", s2: "M-9 8Q-7-12 0-12T9 8zM0 8v5", s3: "M0 14V-4M0 2Q-12-2-9-12Q1-10 0 2M0-2Q10-6 9-13Q1-12 0-2", s4: "M-11-7H11V9H-11zM-11-7L0 3L11-7" };
const fold = (g, a) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = Math.atan2(z, x), f_ = Math.max(0, 1.32 - y), k = 1 + a * (Math.sin(v * 13 + y * 2.4) + .55 * Math.sin(v * 7 - y * 3.1) - .35 * Math.pow(Math.abs(Math.sin(v * 6.5)), 6)) * Math.min(1, f_); p.setXYZ(i, x * k, y, z * k * .84); } g.computeVertexNormals(); return g; };
const kropG = fold(new T.LatheGeometry([[.74, 0], [.66, .35], [.58, .75], [.53, 1], [.43, 1.18], [.25, 1.3], [.12, 1.36]].map(p => new T.Vector2(...p)), 72), .085), langG = fold(new T.LatheGeometry([[.62, -.5], [.56, -.1], [.51, .4], [.48, .9], [.42, 1.16], [.25, 1.3], [.12, 1.36]].map(p => new T.Vector2(...p)), 72), .09), kaabeG = fold(new T.LatheGeometry([[.6, .93], [.57, 1.04], [.48, 1.18], [.3, 1.31], [.17, 1.38]].map(p => new T.Vector2(...p)), 72), .2);
const W = .82, hG = new T.SphereGeometry(.3, 34, 22, Math.PI / 2 + W, 2 * Math.PI - 2 * W, 0, Math.PI * .8); { const p = hG.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...haetteForm(p.getX(i), p.getY(i), p.getZ(i))); hG.computeVertexNormals(); }
const kantP = []; for (const s of [1, -1]) { const L = []; for (let i = 0; i <= 14; i++) { const th = Math.PI * .8 * i / 14, ph = Math.PI / 2 + s * W, q = haetteForm(-.303 * Math.cos(ph) * Math.sin(th), .303 * Math.cos(th), .303 * Math.sin(ph) * Math.sin(th)); L.push(new T.Vector3(...q)); } if (s > 0) kantP.push(...L.reverse()); else kantP.push(...L.slice(1)); }
const kantG = new T.TubeGeometry(new T.CatmullRomCurve3(kantP), 48, .017, 6), ansG = new T.SphereGeometry(.27, 20, 16), armG = s => new T.TubeGeometry(new T.CatmullRomCurve3([[.36, 1.14, .02], [.53, .96, .3], [.42, .87, .62], [.2, .85, .84]].map(p => new T.Vector3(p[0] * s, p[1], p[2]))), 16, .1, 9), armGs = [armG(1), armG(-1)], haandG = new T.SphereGeometry(.075, 10, 8), oereG = new T.ConeGeometry(.125, .5, 7), stolG = (() => { const s = new T.Shape(); s.moveTo(-.42, 0); s.lineTo(-.42, 1.35); s.quadraticCurveTo(-.4, 1.62, 0, 1.78); s.quadraticCurveTo(.4, 1.62, .42, 1.35); s.lineTo(.42, 0); return new T.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }); })();
const sortM = new T.MeshBasicMaterial({ color: "#010103" }), haandM = M("#0d0d13"), stolM = M("#2a1a10");
function person(farve, tegn, o = {}) {
  const g = new T.Group(), krop = new T.Group(), hoved = new T.Group(), stof = stofM(o.stof || "#1b1d2b"), kant = M(farve, { emissive: farve, emissiveIntensity: .3, roughness: .6 });
  const r = net(o.staar ? langG : kropG, stof), k = net(kaabeG, stofM(o.kaabe || "#23263a")), h = net(hG, stof); r.castShadow = h.castShadow = true; krop.add(r, k);
  const sm = laerred(128, 128, c => { c.fillStyle = "#12131c"; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = farve; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 57, 0, 7); c.stroke(); c.translate(64, 64); c.scale(2.5, 2.5); c.lineWidth = 3.2; c.lineCap = c.lineJoin = "round"; c.stroke(new Path2D(TEGN[tegn])); });
  const med = net(new T.CircleGeometry(.115, 24), new T.MeshStandardMaterial({ map: sm, emissiveMap: sm, emissive: "#ffffff", emissiveIntensity: .35, roughness: .5 }), 0, 1.06, .52); med.rotation.x = -.28; krop.add(med);
  if (!o.staar) { armGs.forEach(a => krop.add(net(a, stof))); krop.add(net(haandG, haandM, .15, .84, .87), net(haandG, haandM, -.15, .84, .87)); const st = net(stolG, stolM, 0, .1, -.62); g.add(st); }
  hoved.position.y = 1.53; const ans = net(ansG, sortM, 0, -.01, -.035); ans.scale.set(.92, 1.2, .9); hoved.add(h, net(kantG, kant), ans);
  const oejM = new T.MeshBasicMaterial({ color: "#ffb02e", transparent: true, opacity: 0 }), oj = [-1, 1].map(s => { const e = net(new T.SphereGeometry(.026, 8, 6), oejM, s * .085, .03, .225); e.scale.set(1.5, .55, .5); e.rotation.z = s * .32; hoved.add(e); return e; }), oer = [-1, 1].map(s => { const e = net(oereG, stof, s * .2, .38, -.07); e.rotation.z = -s * .3; e.scale.setScalar(.001); hoved.add(e); return e; });
  krop.add(hoved); g.add(krop); scene.add(g);
  return { g, krop, hoved, oejM, oer, kant, yaw: 0, pitch: 0, laen: 0, laenM: 0, rejs: 0, rejsM: 0, ulv: 0, kig: null, naeste: rnd() * 5, fase: rnd() * 9, farve };
}
const saet = (p, a, r) => { p.a = a; p.g.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); p.g.rotation.y = Math.atan2(-p.g.position.x, -p.g.position.z); };
const SAG = window.SAG, F = SAG.FIGURER.map(f => f.id), SR = 2.95, VID = {}, MED = [], PERS = SAG.PERSONER; SAG.FIGURER.forEach((f, i) => { VID[f.id] = person(f.farve, f.id); saet(VID[f.id], (-77.5 + 31 * i) * G, SR); });
PERS.forEach((p, i) => { const q = person(p.farve, "s" + i, { stof: "#2a2430", kaabe: "#352c3a" }); saet(q, (180 + [0, 29, -29, 58, -58][i]) * G, SR); q.g.visible = false; MED.push(q); });
const ABB = person("#e6d9a8", "abbed", { stof: "#5b5c66", kaabe: "#777680", staar: true }); ABB.g.scale.setScalar(1.06); let abbA = 100, abbM = 100, abbR = 4.55;
/* breve foran vidnerne */
const brevM = M("#ecdcb4", { emissive: "#6b5426", emissiveIntensity: .35 }), voksM = M("#a1281b", { roughness: .4 }), BREV = {}; F.forEach(f => { const g = new T.Group(), a = VID[f].a; g.add(net(new T.BoxGeometry(.34, .012, .24), brevM), net(new T.CylinderGeometry(.04, .045, .02, 12), voksM, 0, .015, .02)); g.position.set(Math.sin(a) * 1.72, .79, -Math.cos(a) * 1.72); g.rotation.y = -a + .15; g.visible = false; scene.add(g); BREV[f] = g; });

/* ---------- hver nat har sit rum ---------- */
const paa = (g, o, grad, r, y = 0) => { const a = grad * G; o.position.set(Math.sin(a) * r, y, -Math.cos(a) * r); o.rotation.y = Math.atan2(-o.position.x, -o.position.z); g.add(o); return o; }, gr = (...n) => { const g = new T.Group(); g.add(...n); return g; };
const RUM = [
  g => { const st = M("#777a92"), guld = M("#b48b3c", { metalness: .6, roughness: .35 }); for (const v of [-44, 44]) { const t = laerred(128, 320, (c, w, h) => { const F_ = ["#b3303a", "#2e59b8", "#d9a02f", "#2c8a63", "#7a3fa8"]; for (let y = 0; y < 8; y++) for (let x = 0; x < 3; x++) { c.fillStyle = F_[(x * 2 + y * 3) % 5]; c.fillRect(x * 43 + 3, y * 40 + 3, 38, 35); } c.globalAlpha = .38; c.fillStyle = "#000"; c.fillRect(0, 0, w, h); }); const sg = new T.ShapeGeometry(bue(.62, 2.9), 14), uv = sg.attributes.uv, p = sg.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + .62) / 1.24, p.getY(i) / 2.9); const r = bue(.85, 3.25); r.holes.push(new T.Path(bue(.62, 2.9).getPoints(14))); paa(g, gr(net(sg, new T.MeshBasicMaterial({ map: t }), 0, 0, .05), net(new T.ExtrudeGeometry(r, { depth: .3, bevelEnabled: false }), st, 0, -.05, 0)), v, 7.35, 2); }
    paa(g, gr(net(new T.BoxGeometry(1.7, 1, .7), st, 0, .5, 0), net(new T.BoxGeometry(1.95, .1, .9), M("#e4dcc4"), 0, 1.03, 0), net(new T.BoxGeometry(.09, 1.1, .07), guld, 0, 1.65, 0), net(new T.BoxGeometry(.6, .09, .07), guld, 0, 1.85, 0)), -88, 6.3); },
  g => { const jern = M("#15161d", { metalness: .5, roughness: .5 }), st = M("#5c5560"); g.userData.ild = [-46, 5.9]; paa(g, gr(net(new T.BoxGeometry(2.3, .5, .9), st, 0, 2.15, 0), net(new T.BoxGeometry(.4, 2, .9), st, -.95, 1, 0), net(new T.BoxGeometry(.4, 2, .9), st, .95, 1, 0), net(new T.BoxGeometry(1.5, 3, .6), st, 0, 3.9, -.2), net(new T.PlaneGeometry(1.5, 1.8), new T.MeshBasicMaterial({ color: "#d1500f" }), 0, .95, -.3), net(new T.SphereGeometry(.36, 18, 12), jern, 0, 1.05, .1), net(new T.CylinderGeometry(.015, .015, .9), jern, 0, 1.75, .1)), -46, 6.7);
    const hy = gr(net(new T.BoxGeometry(2.4, .08, .35), stolM, 0, 2.6, 0), net(new T.BoxGeometry(2.4, .08, .35), stolM, 0, 3.3, 0)); for (let i = 0; i < 7; i++) hy.add(net(new T.CylinderGeometry(.1, .13, .3, 12), M(["#8a4a2c", "#6d7752", "#a88a4c"][i % 3]), -1 + i * .33, i % 2 ? 2.8 : 3.5, 0)); for (let i = 0; i < 5; i++) { const p = net(new T.CylinderGeometry(.19, .15, .16, 16), jern, -.9 + i * .45, 2.25 - (i % 2) * .15, .05); hy.add(p); } paa(g, hy, 47, 7.1); },
  g => { const br = M("#8a6a2c", { metalness: .7, roughness: .38 }), kl = gr(net(new T.LatheGeometry([[.05, 1.1], [.3, 1.05], [.4, .75], [.48, .3], [.66, .02], [.7, 0]].map(p => new T.Vector2(...p)), 28), M("#8a6a2c", { metalness: .7, roughness: .38, side: T.DoubleSide })), net(new T.SphereGeometry(.12, 12, 10), br, 0, -.02, 0)); g.userData.klokke = kl; paa(g, kl, -38, 5.6, 3.15); g.add(net(new T.CylinderGeometry(.02, .02, 4), stolM, kl.position.x, 6.1, kl.position.z)); for (const v of [-70, -10, 50]) { const b = net(new T.BoxGeometry(14.6, .22, .26), stolM, 0, 5.3, 0); b.rotation.y = v * G; g.add(b); } paa(g, gr(...Array.from({ length: 9 }, (_, i) => net(new T.BoxGeometry(1, .14, .42), M("#666a80"), 0, .2 + i * .42, -i * .02))), 47, 7); },
  g => { const jern = M("#171923", { metalness: .6, roughness: .45 }); for (const v of [-46, 46]) { const p = new T.Group(); for (let i = -3; i <= 3; i++) p.add(net(new T.BoxGeometry(.08, 3.3 - Math.abs(i) * .16, .08), jern, i * .3, 1.65, 0)); for (let i = 0; i < 6; i++) p.add(net(new T.BoxGeometry(2, .07, .1), jern, 0, .3 + i * .5, 0)); p.add(net(new T.PlaneGeometry(2.1, 3.3), new T.MeshBasicMaterial({ color: "#26356a" }), 0, 1.65, -.12)); const r = bue(1.35, 3.9); r.holes.push(new T.Path(bue(1.05, 3.45).getPoints(14))); p.add(net(new T.ExtrudeGeometry(r, { depth: .35, bevelEnabled: false }), M("#5c617c"), 0, 0, -.1)); paa(g, p, v, 7); } },
  g => { const tr = M("#5b3a21"), bd = M("#2a2c35", { metalness: .6, roughness: .5 }), td = () => { const b = gr(net(new T.CylinderGeometry(.44, .44, 1.1, 18), tr), net(new T.CylinderGeometry(.46, .46, .07, 18), bd, 0, .32, 0), net(new T.CylinderGeometry(.46, .46, .07, 18), bd, 0, -.32, 0)); b.rotation.x = Math.PI / 2; return b; }; for (const v of [-46, 46]) { const s = new T.Group(); [[-.5, .46], [.5, .46], [0, 1.28]].forEach(([x, y]) => { const t = td(); t.position.set(x, y, 0); s.add(t); }); paa(g, s, v, 6.4); } for (let i = 0; i < 4; i++) { const b = net(new T.TorusGeometry(7.2, .24, 8, 30, Math.PI), M("#3d3f50"), 0, .2, 0); b.scale.y = .72; b.rotation.y = i * Math.PI / 4 + .39; g.add(b); } }
].map(f => { const g = new T.Group(); f(g); g.visible = false; scene.add(g); return g; });
const VF = ["#8f97c4", "#a48f86", "#7f90bd", "#8794b0", "#8a8078"];

/* ---------- hvad der sker, og hvor man kigger ---------- */
let O = { nat: 0, fase: "forside", lys: 5, maane: 4, plads: "s0", spillere: [] }, vist = {}, noegle = "", hold = null, tid = 0, sidst = 0, labels = [], hulEl = null, mus = { x: 0, y: 0 }, traek = null, egen = { y: 0, p: 0, t: -99 };
const blik = { yaw: 0, pitch: -.05, vy: 0, vp: 0, fov: 50, r: SR, cx: 0, cy: 0 };
const punkt = m => { const v = new T.Vector3(); if (!m || m === "midt") return v.set(0, 1.2, -1); if (m === "vindue") return v.set(0, 3.1, -7.2); if (m === "abbed") { ABB.hoved.getWorldPosition(v); return v; } if (m === "lys") return v.set(0, 1.15, 0); if (m === "mig") return cam.position.clone(); const p = VID[m] || (m[0] === "s" && MED[+m[1]]); if (p) { p.hoved.getWorldPosition(v); v.y -= .06; } return v; };
API.hold = (m, s) => { hold = { m, til: tid + s }; };
/* opdater: spillet fortæller, hvad der er sandt nu. Alt andet er bevægelse. */
API.opdater = o => {
  const g = O; O = Object.assign({ lys: 5, spillere: [], breve: [], mist: {} }, o);
  if (o.nat !== g.nat || o.maane !== g.maane) { const f = () => { visRum(o.nat); malHimmel(o.maane, false); }; if (g.nat !== undefined && o.nat !== g.nat && g.fase !== "forside" && !["forside", "lobby"].includes(o.fase) && !ro) { laag.classList.add("luk"); setTimeout(f, 380); setTimeout(() => laag.classList.remove("luk"), 700); } else f(); }
  if (o.runde !== g.runde || o.fase !== g.fase) {
    if (o.fase === "hyl") { API.hold("vindue", 5.5); malHimmel(o.maane, true); setTimeout(() => malHimmel(O.maane, false), 6500); }
    if (o.fase === "segl") { abbM = abbA > 0 ? -100 : 100; F.forEach(f => BREV[f].visible = false); setTimeout(() => O.fase === "segl" && API.hold("abbed", 7), 500); }
    if (o.fase === "dom") API.hold("vindue", 3); if (o.fase === "slut") API.hold(o.ulv, 1e6); if (o.fase === "forside" || o.fase === "lobby") hold = null; if (g.fase === "slut") hold = null;
  }
  if (o.lys < g.lys && o.fase !== "forside") { API.hold("lys", 2.4); LYS.forEach(l => { if (l.maal && [2, 1, 3, 0, 4].indexOf(l.i) >= o.lys) l.roeg = 1; }); }
  for (const [id, f] of Object.entries(O.mist)) if (f && f !== (g.mist || {})[id] && id !== o.mig && VID[f]) API.hold(f, 1.8);
  LYS.forEach(l => l.maal = [2, 1, 3, 0, 4].indexOf(l.i) < o.lys ? 1 : 0);
  MED.forEach((p, i) => p.g.visible = !!O.spillere[i] && !O.spillere[i].off && O.plads !== "s" + i); F.forEach(f => VID[f].g.visible = O.plads !== f);
  if (o.fase === "vidner" || o.fase === "segl") { if (o.fase === "vidner") F.forEach(f => BREV[f].visible = O.breve.includes(f)); } else F.forEach(f => BREV[f].visible = false);
  if (STILLE || ro) API.frem(1.2);
};
function visRum(n) { RUM.forEach((r, i) => r.visible = i === n); vaegM.color.set(VF[n] || VF[0]); const i = RUM[n] && RUM[n].userData.ild; ild.userData.paa = !!i; if (i) ild.position.set(Math.sin(i[0] * G) * i[1], 1.3, -Math.cos(i[0] * G) * i[1]); }
/* navneskiltene er rigtige knapper i siden. De følger figurerne og lægger sig i kanten, når man kigger væk. */
API.skilte = () => { labels = [...document.querySelectorAll("[data-skilt]")]; hulEl = document.querySelector("[data-hul]"); placer(true); };
const pv = new T.Vector3();
function placer() {
  const w = innerWidth, h = innerHeight, r = hulEl && hulEl.isConnected ? hulEl.getBoundingClientRect() : { left: 0, right: w, top: 0, bottom: h * .7 }; const kant = { v: [], h: [] }, set_ = [];
  for (const e of labels) { const m = e.dataset.skilt, p = VID[m] || (m === "abbed" ? ABB : MED[+m[1]]); if (!p || !p.g.visible) { e.style.visibility = "hidden"; continue; }
    p.hoved.getWorldPosition(pv); pv.y += .46 + p.ulv * .2; pv.project(cam); const bag = pv.z > 1, x = bag ? (pv.x > 0 ? -1e4 : 1e4) : (pv.x + 1) / 2 * w, y = (1 - pv.y) / 2 * h, ven = e.tagName !== "BUTTON"; set_.push([e, p, bag, x, y, ven]); }
  /* er der skilte i kanten, skal de nærmeste figurers skilte også derud, så de ikke dækker hinanden */
  const smal = r.right - r.left < 520, B = { v: 60, h: 60 }; for (const s of ["v", "h"]) if (set_.some(([, , , x, , ven]) => !ven && (s === "v" ? x < r.left + 60 : x > r.right - 60))) B[s] = smal ? 100 : 200;
  for (const [e, p, bag, x, y, ven] of set_) { const ude = ven ? (x < r.left - 30 || x > r.right + 60 ? "v" : "") : x < r.left + B.v ? "v" : x > r.right - B.h ? "h" : "";
    if (ude) kant[ude].push([e, p.a, bag, x]); else { e.classList.remove("v", "h"); e.style.visibility = r.bottom - r.top < 60 ? "hidden" : "visible"; e.style.transform = `translate(${(ven ? Math.max(r.left + 40, Math.min(r.right - 40, x)) : x).toFixed(1)}px,${Math.max(r.top + 46, Math.min(r.bottom - 6, y)).toFixed(1)}px) translate(-50%,-100%)`; } }
  for (const s of ["v", "h"]) kant[s].filter(k => { if (k[0].tagName !== "BUTTON") { k[0].style.visibility = "hidden"; return false; } return true; }).sort((a, b) => a[1] - b[1]).forEach(([e], i) => { e.classList.toggle("v", s === "v"); e.classList.toggle("h", s === "h"); const synlig = r.bottom - r.top > 60; e.style.visibility = synlig ? "visible" : "hidden"; e.style.transform = `translate(${s === "v" ? r.left + 4 : r.right - 4}px,${r.top + 70 + i * 42}px) translate(${s === "v" ? 0 : -100}%,-100%)`; });
}
const mod = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), vnk = a => Math.atan2(Math.sin(a), Math.cos(a));
/* hvem kigger på hvad? */
function kigEfter(p, id, dt) {
  let m; const f = O.fase; if (hold && ["vindue", "lys"].includes(hold.m)) m = hold.m; else if (f === "slut") m = O.ulv === id ? "mig" : O.ulv; else if (f === "segl") m = Math.abs(abbM - abbA) > 2 ? "abbed" : null; else if (f === "forhoer") m = id === "abbed" ? "mig" : O.stirrer ? "mig" : null; else if (O.taler) m = id === O.taler ? "mig" : O.taler;
  if (!m && O.mist && id[0] === "s" && O.spillere[+id[1]]) m = O.mist[O.spillere[+id[1]].id]; if (!m) { if (tid > p.naeste) { p.naeste = tid + 2.5 + Math.random() * 6; p.kig = ["midt", "lys", "mig", F[Math.floor(Math.random() * 6)], F[Math.floor(Math.random() * 6)]][Math.floor(Math.random() * 5)]; } m = p.kig || "midt"; } if (m === id) m = "midt";
  const t = punkt(m), h = new T.Vector3(); p.hoved.getWorldPosition(h); const y = Math.max(-1.15, Math.min(1.15, vnk(Math.atan2(t.x - h.x, t.z - h.z) - p.g.rotation.y))), q = Math.max(-.45, Math.min(.4, -Math.atan2(t.y - h.y, Math.hypot(t.x - h.x, t.z - h.z))));
  p.yaw = mod(p.yaw, y, 3.2, dt); p.pitch = mod(p.pitch, q, 3, dt);
}
function skridt(dt) {
  tid += dt; if (hold && tid > hold.til) hold = null;
  /* Abbeden går bag stolene og lægger breve */
  const gaar = Math.abs(abbM - abbA) > .5; if (O.fase === "forhoer") { saet(ABB, 116 * G, 3.05); } else { if (gaar) { abbA += Math.sign(abbM - abbA) * Math.min(Math.abs(abbM - abbA), 24 * dt); if (O.fase === "segl") F.forEach(f => { const a = VID[f].a / G; if (O.plads !== f && Math.sign(abbM) * (abbA - a) > 0) BREV[f].visible = true; }); } saet(ABB, abbA * G, abbR); if (gaar) ABB.g.rotation.y += Math.sign(abbM - abbA) * -.9; }
  ABB.g.position.y = .53 + (gaar && O.fase !== "forhoer" ? Math.abs(Math.sin(tid * 5)) * .035 : 0); ABB.laenM = O.fase === "forhoer" ? (O.stirrer ? .3 : .08) : 0;
  const alle = [...F.map(f => [f, VID[f]]), ...MED.map((p, i) => ["s" + i, p]), ["abbed", ABB]];
  for (const [id, p] of alle) { if (!p.g.visible) continue; kigEfter(p, id, dt); const taler = O.taler === id, erU = O.fase === "slut" && O.ulv === id; if (id !== "abbed") p.laenM = taler ? .2 : erU ? -.02 : O.fase === "slut" ? -.1 : 0; p.rejsM = erU ? 1 : 0; p.laen = mod(p.laen, p.laenM, 2.6, dt); p.rejs = mod(p.rejs, p.rejsM, 1.3, dt); p.ulv = mod(p.ulv, erU && p.rejs > .5 ? 1 : 0, 1.5, dt);
    p.krop.position.y = p.rejs * .42 + Math.sin(tid * 1.3 + p.fase) * .006; p.krop.rotation.x = p.laen; p.krop.rotation.z = Math.sin(tid * .5 + p.fase) * .012; p.hoved.rotation.set(p.pitch - p.laen * .7 + (taler ? Math.sin(tid * 5.2) * .035 * (Math.sin(tid * 1.7) > -.3 ? 1 : 0) : 0), p.yaw, Math.sin(tid * .7 + p.fase) * .03, "YXZ"); p.oejM.opacity = p.ulv; p.oer.forEach(e => e.scale.setScalar(Math.max(.001, p.ulv))); }
  /* lys, røg, ild, klokke */
  let sum = 0; for (const l of LYS) { l.paa = mod(l.paa, l.maal, 5, dt); const fl = 1 + Math.sin(tid * 9 + l.i * 2) * .07 + Math.sin(tid * 23 + l.i) * .05; sum += l.paa * fl; l.fl.scale.set(.1 * l.paa, .2 * l.paa * fl, 1); l.sk.material.opacity = .5 * l.paa * fl; if (l.roeg > 0) { l.roeg = Math.max(0, l.roeg - dt * .35); l.ro.material.opacity = l.roeg * .9; l.ro.position.y = l.h + .15 + (1 - l.roeg) * .8; l.ro.scale.set(.15 + (1 - l.roeg) * .4, .3 + (1 - l.roeg) * .6, 1); } }
  stear.intensity = 5 + sum * 4.4; stear.position.x = Math.sin(tid * 7) * .015; ild.intensity = ild.userData.paa ? 26 + Math.sin(tid * 11) * 4 + Math.sin(tid * 27) * 3 : 0; maaneL.intensity = 1.9 + (O.maane || 0) * .3; const kl = RUM[2].userData.klokke; if (RUM[2].visible) kl.rotation.z = Math.sin(tid * 1.4) * (hold && hold.m === "vindue" ? .16 : .02); stoev.rotation.y = tid * .012; stoev.position.y = Math.sin(tid * .2) * .1;
  /* øjnene */
  const pl = VID[O.plads] || MED[+O.plads[1]], bred = ["raad", "dom", "rolle", "lobby"].includes(O.fase), forside = O.fase === "forside", r = SR + (bred ? .75 : forside ? 1.4 : .05); blik.r = mod(blik.r, r, 2, dt); const ud = blik.r;
  cam.position.set(Math.sin(pl.a) * ud, 1.66 + (bred ? .28 : 0) + Math.sin(tid * 1.1) * .008, -Math.cos(pl.a) * ud);
  const maal = hold ? hold.m : O.fokus || "midt", t = punkt(maal === O.plads ? "midt" : maal); if (!hold && bred && O.fokus) t.lerp(punkt("midt").setY(1.35), .68); const dy = vnk(Math.atan2(t.x - cam.position.x, -(t.z - cam.position.z)) - blik.yaw), pm = Math.atan2(t.y - cam.position.y, Math.hypot(t.x - cam.position.x, t.z - cam.position.z));
  const k = ro ? 60 : 13, d = ro ? 16 : 6.4; blik.vy += (dy * k - blik.vy * d) * dt; blik.vp += ((pm - blik.pitch) * k - blik.vp * d) * dt; if (ro || STILLE) { blik.yaw += dy; blik.pitch = pm; blik.vy = blik.vp = 0; } else { blik.yaw += blik.vy * dt; blik.pitch += blik.vp * dt; }
  if (!traek && tid - egen.t > 3.5) { egen.y = mod(egen.y, 0, 1.6, dt); egen.p = mod(egen.p, 0, 1.6, dt); }
  blik.fov = mod(blik.fov, maal === "vindue" ? 56 : bred ? 62 : O.taler || O.fase === "forhoer" ? 42 : O.fase === "slut" ? 44 : 50, 1.8, dt);
  cam.rotation.set(blik.pitch + egen.p - (ro ? 0 : mus.y * .05), -(blik.yaw + egen.y + (ro ? 0 : mus.x * .13)), ro ? 0 : -blik.vy * .018);
  /* det, man ser på, skal ligge i det frie felt mellem panelerne */
  const w = innerWidth, h = innerHeight, hr = hulEl && hulEl.isConnected ? hulEl.getBoundingClientRect() : null, cx = hr ? (hr.left + hr.right) / 2 : w / 2, cy = hr ? Math.max(h * .16, (Math.max(0, hr.top) + Math.min(h, hr.bottom)) / 2 + 14) : h * .4; if (!blik.cx) { blik.cx = cx; blik.cy = cy; } blik.cx = mod(blik.cx, cx, STILLE ? 99 : 4, dt); blik.cy = mod(blik.cy, cy, STILLE ? 99 : 4, dt);
  cam.aspect = w / h; cam.fov = Math.min(80, w < h ? blik.fov * 1.35 : blik.fov); cam.setViewOffset(w, h, w / 2 - blik.cx, h / 2 - blik.cy, w, h); cam.updateMatrixWorld();
}
let sk = 0, st = { b: 0, h: 0 }; const tegn = () => { if (st.b !== innerWidth || st.h !== innerHeight) { st = { b: innerWidth, h: innerHeight }; renderer.setSize(st.b, st.h, false); } if (sk++ % 3 === 0 || STILLE) renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); placer(); };
API.frem = s => { for (let i = 0; i < s * 20; i++) skridt(.05); }; API.tegn = tegn; API.info = () => Object.assign({}, renderer.info.render);
/* langsom computer: først færre detaljer, så den enkle grafik */
let mf = 0, mt = 0, trin = 0; let varm = 0; function maal(ms) { if (varm++ < 8) return; mf++; mt += Math.min(ms, 1500); if (mf < 5 || (mf < 70 && mt < 4000)) return; const g = mt / mf; mf = mt = 0; if (g > 42 && trin < 3) { trin++; if (trin === 1) { pr = 1; renderer.setPixelRatio(.9); st.b = 0; } if (trin === 2) { renderer.shadowMap.enabled = false; stear.castShadow = false; renderer.setPixelRatio(.65); st.b = 0; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); } if (trin === 3 && g > 85) API.sluk(true); } }
let stop = false; function loop(n) { if (stop) return; requestAnimationFrame(loop); if (document.hidden) { sidst = n; return; } const ms = n - sidst; sidst = n; if (ms > 0 && ms < 9000) { maal(ms); let dt = Math.min(.1, ms / 1000); while (dt > 0) { skridt(Math.min(.033, dt)); dt -= .033; } } tegn(); }
API.sluk = auto => { stop = true; API.klar = false; document.body.classList.remove("tre"); canvas.remove(); haette.remove(); laag.remove(); try { if (!auto) localStorage.setItem("bs-grafik", "enkel"); else sessionStorage.setItem("bs-langsom", "1"); } catch (e) { } renderer.dispose(); window.dispatchEvent(new Event("bord3d")); };
/* man kan også selv se sig om: bevæg musen eller træk i rummet */
addEventListener("pointermove", e => { mus.x = e.clientX / innerWidth * 2 - 1; mus.y = e.clientY / innerHeight * 2 - 1; if (traek) { egen.y = Math.max(-1.9, Math.min(1.9, traek.y - (e.clientX - traek.x) * .005)); egen.p = Math.max(-.5, Math.min(.6, traek.p + (e.clientY - traek.v) * .004)); egen.t = tid; } });
addEventListener("pointerdown", e => { if (!e.target.closest("button,a,input,textarea,.panel,.perg,.boks,#lag,summary")) traek = { x: e.clientX, v: e.clientY, y: egen.y, p: egen.p }; }); for (const n of ["pointerup", "pointercancel", "blur"]) addEventListener(n, () => traek = null);
addEventListener("keydown", e => { if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !/INPUT|TEXTAREA/.test(e.target.tagName) && O.fase !== "forside") { egen.y = Math.max(-1.9, Math.min(1.9, egen.y + (e.key === "ArrowLeft" ? -.25 : .25))); egen.t = tid; } });
canvas.addEventListener("webglcontextlost", () => API.sluk(true));
if (sessionStorage.getItem("bs-langsom")) { canvas.remove(); haette.remove(); laag.remove(); renderer.dispose(); return; }
malHimmel(4, false); visRum(0); API.klar = true; document.body.classList.add("tre"); window.dispatchEvent(new Event("bord3d")); if (!STILLE) requestAnimationFrame(n => { sidst = n; loop(n); });
}
