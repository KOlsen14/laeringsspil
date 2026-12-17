/* Sikker – signering og kryptering til flerspiller over offentlige Supabase-broadcast-kanaler (WebCrypto, P-256).
   Værten SIGNERER alt, den sender (ECDSA); deltagerne husker værtens nøgle fra første besked (trust on first use)
   og afviser alt andet. Deltagerne KRYPTERER alt, de sender til værten (ECDH → AES-GCM), så ingen andre kan læse
   eller efterligne dem – heller ikke en, der lytter med på kanalen.
   Genbrug i nye spil: Sikker.vaert(gemteJwk?) og Sikker.deltager(gemteJwk?). */
(function (root) {
  "use strict";
  const S = crypto.subtle, enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = buf => { let s = ""; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const SIG = { name: "ECDSA", namedCurve: "P-256" }, DH = { name: "ECDH", namedCurve: "P-256" };
  const pub = j => ({ kty: j.kty, crv: j.crv, x: j.x, y: j.y });
  const lig = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
  async function aes(dhPrivJwk, andenPubJwk) {
    const priv = await S.importKey("jwk", dhPrivJwk, DH, false, ["deriveKey"]);
    const p = await S.importKey("jwk", pub(andenPubJwk), DH, false, []);
    return S.deriveKey({ name: "ECDH", public: p }, priv, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function laas(key, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = await S.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(obj))); return { iv: b64(iv), c: b64(c) }; }
  async function aabn(key, iv, c) { return JSON.parse(dec.decode(await S.decrypt({ name: "AES-GCM", iv: unb64(iv) }, key, unb64(c)))); }

  /* ---------- værten ---------- */
  async function vaert(gemt) {
    let j = gemt;
    if (!j) {
      const s = await S.generateKey(SIG, true, ["sign", "verify"]), d = await S.generateKey(DH, true, ["deriveKey"]);
      j = { sp: await S.exportKey("jwk", s.privateKey), sq: await S.exportKey("jwk", s.publicKey), dp: await S.exportKey("jwk", d.privateKey), dq: await S.exportKey("jwk", d.publicKey) };
    }
    const signKey = await S.importKey("jwk", j.sp, SIG, false, ["sign"]);
    const nogler = new Map(); // id → {jwk, key}
    let kaede = Promise.resolve();
    return {
      jwk: j,
      /* signer et objekt → payload til broadcast (data som tekst, så nøglerækkefølge ikke kan ændres undervejs) */
      async pak(obj) {
        const d = JSON.stringify(obj);
        const s = await S.sign({ name: "ECDSA", hash: "SHA-256" }, signKey, enc.encode(d));
        return { t: "sig", d, s: b64(s), k: { s: pub(j.sq), h: pub(j.dq) } };
      },
      /* åbn en deltagers besked. kendt(id) → gemt JWK eller null. ny = må en ukendt deltager registreres? */
      aabn(p, kendt, ny) {
        const job = kaede.then(async () => {
          if (!p || typeof p.id !== "string" || p.id.length > 40 || typeof p.iv !== "string" || typeof p.c !== "string" || p.c.length > 4000) return null;
          let e = nogler.get(p.id);
          const gem = kendt(p.id);
          if (!e && gem) { e = { jwk: gem, key: await aes(j.dp, gem) }; nogler.set(p.id, e); }
          if (!e) {
            if (!ny() || !p.h || typeof p.h.x !== "string") return null;
            try { e = { jwk: pub(p.h), key: await aes(j.dp, p.h), ny: true }; } catch (x) { return null; }
          }
          let obj; try { obj = await aabn(e.key, p.iv, p.c); } catch (x) { return null; }
          if (!obj || obj.id !== p.id) return null;
          if (e.ny) { delete e.ny; nogler.set(p.id, e); obj.__jwk = e.jwk; }
          return obj;
        });
        kaede = job.catch(() => null);
        return job;
      },
      /* krypter en privat besked til én deltager (fx Holdkampens ledetråde) – kun den deltager kan læse den.
         Kræver, at deltageren har meldt sig (aabn har set en gyldig besked fra id). */
      async lukTil(id, obj) {
        const e = nogler.get(id); if (!e) return null;
        const l = await laas(e.key, obj); return { t: "lp", iv: l.iv, c: l.c };
      }
    };
  }

  /* ---------- deltageren ---------- */
  async function deltager(gemt) {
    let j = gemt;
    if (!j) { const d = await S.generateKey(DH, true, ["deriveKey"]); j = { dp: await S.exportKey("jwk", d.privateKey), dq: await S.exportKey("jwk", d.publicKey) }; }
    let vaertK = null, key = null, kaede = Promise.resolve();
    return {
      jwk: j,
      get klar() { return !!key; },
      vaertNoegle() { return vaertK; },
      /* lås værtens nøgle (fra tidligere i sessionen eller fra første gyldige besked) */
      async laasVaert(k) { vaertK = { s: pub(k.s), h: pub(k.h) }; key = await aes(j.dp, vaertK.h); },
      /* bekræft værtens signatur → objektet, eller null */
      bekraeft(p) {
        const job = kaede.then(async () => {
          if (!p || p.t !== "sig" || typeof p.d !== "string" || typeof p.s !== "string" || !p.k || !p.k.s || !p.k.h) return null;
          if (vaertK && (!lig(vaertK.s, p.k.s) || !lig(vaertK.h, p.k.h))) return null;
          let ok = false;
          try { const v = await S.importKey("jwk", pub(p.k.s), SIG, false, ["verify"]); ok = await S.verify({ name: "ECDSA", hash: "SHA-256" }, v, unb64(p.s), enc.encode(p.d)); } catch (x) { ok = false; }
          if (!ok) return null;
          if (!vaertK) await this.laasVaert(p.k);
          try { return JSON.parse(p.d); } catch (x) { return null; }
        });
        kaede = job.catch(() => null);
        return job;
      },
      /* krypter en besked til værten */
      /* åbn en privat besked fra værten (lukTil) → objektet, eller null */
      async aabnFra(p) {
        if (!key || !p || p.t !== "lp" || typeof p.iv !== "string" || typeof p.c !== "string") return null;
        try { return await aabn(key, p.iv, p.c); } catch (x) { return null; }
      },
      async lukket(id, obj) { const l = await laas(key, Object.assign({}, obj, { id })); return { id, h: pub(j.dq), iv: l.iv, c: l.c }; }
    };
  }
  root.Sikker = { vaert, deltager };
})(typeof self !== "undefined" ? self : this);
