-- Tekstværkstedet v3 · Pakke 1 · A1 (KRITISK): rv_gem_fremskridt FLETTER i stedet for at overskrive.
-- Projekt: tekstvaerkstedet (psrhvryccxezmukmoawk). IKKE ANVENDT – Kim/lead anvender den, når pakken er godkendt.
--
-- Før: update public.students set fremskridt = p_fremskridt  (blind overskrivning).
--      Fejlede hentningen ved login, sendte klienten en tom stilling, og serverens fremskridt blev slettet.
--      To faner/computere overskrev hinanden (sidste skrivning vandt).
-- Nu:  den gemte og den nye stilling flettes med samme regler som klientens flet()/fletK() i spil_skabelon.html:
--   * Grundstilling (mønter, niveauer, udseende, position …) = den, der er nået længst (point(): låse ×100,
--     fundne steder ×3, runder ×2, Din tur/smedje ×2, ankomst ×1).
--     Lige point (opfølgning efter review runde 2): den NYE vinder kun, hvis den ikke er bagud på
--       1) akt  – en tæller, som v3-klienten øger ved hver gemning (en tom/gammel stilling har en lavere akt), og ved lige akt
--       2) rv_fremskridt_maal – sum(stjerner) + ejede ting + baner med niveau + mærker (falder aldrig ved normalt spil;
--          tips og niveau-tal er udeladt, fordi de falder, når et tip bruges, eller eleven rykker et niveau ned).
--     Så kan en tom stilling (fejlet hentning, ny computer) ikke nulstille mønter, tips, udseende og historik,
--     og en gammel fane kan ikke få mønterne tilbage efter et køb i en anden fane (køb øger ejede ting).
--     Køb i butikken på samme stade går stadig igennem (ejede ting stiger, akt stiger).
--   * akt = max af de to.
--   * Foreningsmængde: låse (sand, hvis sand i én af dem), kapitler, spor, fundne steder, set, mærker, ejede ting,
--     lille-opgaver, smedje-sætninger (smT, sidste 10).
--   * Max: stjerner pr. bane, forkert-tællere, runder (st), smN, smBest.
--   * Eller: intro, slut, ank, stDone, dt, sm.
--   * Quests: den, der er nået længst (done > klar > aktiv > tilbud).
-- Afvisning som før: ugyldigt/udløbet token, ikke-objekt eller > 20000 tegn.
-- Loft: bliver den flettede stilling > 40000 tegn (fx mange nye mærke-nøgler), afvises gemningen, og den gamle beholdes.
-- Rækken låses (for update), så to samtidige gemninger ikke taber hinandens fletning.
-- Mocken (test/mock_supabase.js, fletFremskridt) er en 1:1-oversættelse af denne fil; test/test_flet_sql.js
-- sammenligner dem på tilfældige stillinger mod en lokal Postgres.

begin;

create or replace function public.rv_jtrue(v jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select v is not null and jsonb_typeof(v) <> 'null' and v <> 'false'::jsonb and v <> '0'::jsonb and v <> '""'::jsonb
$$;

create or replace function public.rv_jobj(v jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'object' then v else '{}'::jsonb end
$$;

create or replace function public.rv_jnum(v jsonb) returns numeric
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'number' then v::text::numeric else 0 end
$$;

create or replace function public.rv_jarr(v jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'array' then v else '[]'::jsonb end
$$;

-- foreningsmængde af to lister: rækkefølge efter første forekomst (a før b); p_sidste > 0 → kun de sidste n
create or replace function public.rv_union(a jsonb, b jsonb, p_sidste int default 0) returns jsonb
language sql immutable set search_path = '' as $$
  with alle as (
    select e.v, min(e.n) n from (
      select x.v, x.n from jsonb_array_elements(public.rv_jarr(a)) with ordinality x(v, n)
      union all
      select y.v, y.n + 1000000 from jsonb_array_elements(public.rv_jarr(b)) with ordinality y(v, n)
    ) e group by e.v
  ), valgt as (
    select v, n from alle order by n desc limit case when p_sidste > 0 then p_sidste else null end
  )
  select coalesce((select jsonb_agg(v order by n) from valgt), '[]'::jsonb)
$$;

-- som klientens point(): hvor langt er eleven nået
create or replace function public.rv_fremskridt_point(o jsonb) returns numeric
language sql immutable set search_path = '' as $$
  select
    coalesce((select count(*) * 100 from jsonb_each(public.rv_jobj(public.rv_jobj(o -> 'story') -> 'laas')) l where public.rv_jtrue(l.value)), 0)
  + coalesce((select sum(
        (select count(*) from jsonb_object_keys(public.rv_jobj(k.value -> 'fundet'))) * 3
      + public.rv_jnum(k.value -> 'st') * 2
      + case when public.rv_jtrue(k.value -> 'dt') then 2 else 0 end
      + case when public.rv_jtrue(k.value -> 'sm') then 2 else 0 end
      + case when public.rv_jtrue(k.value -> 'ank') then 1 else 0 end)
     from jsonb_each(public.rv_jobj(public.rv_jobj(o -> 'by') -> 'k')) k), 0)
$$;

-- uafgjort på point: et mål, der ikke falder ved normalt spil (som klientens maal())
create or replace function public.rv_fremskridt_maal(o jsonb) returns numeric
language sql immutable set search_path = '' as $$
  select coalesce((select sum(public.rv_jnum(s.value)) from jsonb_each(public.rv_jobj(o -> 'stars')) s), 0)
       + jsonb_array_length(public.rv_jarr(o -> 'owned'))
       + (select count(*) from jsonb_object_keys(public.rv_jobj(o -> 'lvl')))
       + (select count(*) from jsonb_object_keys(public.rv_jobj(o -> 'maerker')))
$$;

-- vinder den nye stilling n over den gemte g? (som klientens nyVinder())
create or replace function public.rv_ny_vinder(g jsonb, n jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when public.rv_fremskridt_point(n) <> public.rv_fremskridt_point(g) then public.rv_fremskridt_point(n) > public.rv_fremskridt_point(g)
    when public.rv_jnum(n -> 'akt') <> public.rv_jnum(g -> 'akt') then public.rv_jnum(n -> 'akt') > public.rv_jnum(g -> 'akt')
    else public.rv_fremskridt_maal(n) >= public.rv_fremskridt_maal(g) end
$$;

-- som klientens fletK(): ét kvarter
create or replace function public.rv_flet_kvarter(a0 jsonb, b0 jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare a jsonb := public.rv_jobj(a0); b jsonb := public.rv_jobj(b0); vg jsonb; f jsonb := '{}'::jsonb; k text;
  sa boolean; sb boolean;
begin
  vg := case when public.rv_jnum(a -> 'st') >= public.rv_jnum(b -> 'st') then a else b end;
  for k in select jsonb_object_keys(public.rv_jobj(a -> 'forkert')) union select jsonb_object_keys(public.rv_jobj(b -> 'forkert')) loop
    f := f || jsonb_build_object(k, greatest(public.rv_jnum(public.rv_jobj(a -> 'forkert') -> k), public.rv_jnum(public.rv_jobj(b -> 'forkert') -> k)));
  end loop;
  sa := public.rv_jtrue(a -> 'sm'); sb := public.rv_jtrue(b -> 'sm');
  return a || b || jsonb_build_object(
    'ank', public.rv_jtrue(a -> 'ank') or public.rv_jtrue(b -> 'ank'),
    'fundet', public.rv_jobj(a -> 'fundet') || public.rv_jobj(b -> 'fundet'),
    'forkert', f,
    'set', public.rv_jobj(a -> 'set') || public.rv_jobj(b -> 'set'),
    'st', greatest(public.rv_jnum(a -> 'st'), public.rv_jnum(b -> 'st')),
    'valg', case when jsonb_typeof(vg -> 'valg') = 'array' then vg -> 'valg' else '[]'::jsonb end,
    'stDone', public.rv_jtrue(a -> 'stDone') or public.rv_jtrue(b -> 'stDone'),
    'dt', public.rv_jtrue(a -> 'dt') or public.rv_jtrue(b -> 'dt'),
    'sm', sa or sb,
    'smSprang', case when sa and sb then public.rv_jtrue(a -> 'smSprang') and public.rv_jtrue(b -> 'smSprang')
                     when sa then public.rv_jtrue(a -> 'smSprang') else public.rv_jtrue(b -> 'smSprang') end,
    'smN', greatest(public.rv_jnum(a -> 'smN'), public.rv_jnum(b -> 'smN')),
    'smBest', greatest(public.rv_jnum(a -> 'smBest'), public.rv_jnum(b -> 'smBest')),
    'smT', public.rv_union(a -> 'smT', b -> 'smT', 10));
end $$;

-- hele stillingen: g = den gemte, n = den nye
create or replace function public.rv_flet_fremskridt(g0 jsonb, n jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare g jsonb := public.rv_jobj(g0); win jsonb; o jsonb; sg jsonb; sn jsonb; bg jsonb; bn jsonb; bw jsonb;
  stars jsonb := '{}'::jsonb; laas jsonb := '{}'::jsonb; kk jsonb := '{}'::jsonb; qq jsonb := '{}'::jsonb; k text; x jsonb; y jsonb;
begin
  if g = '{}'::jsonb then return n; end if;
  win := case when public.rv_ny_vinder(g, n) then n else g end;
  o := win;
  for k in select jsonb_object_keys(public.rv_jobj(g -> 'stars')) union select jsonb_object_keys(public.rv_jobj(n -> 'stars')) loop
    stars := stars || jsonb_build_object(k, greatest(public.rv_jnum(public.rv_jobj(g -> 'stars') -> k), public.rv_jnum(public.rv_jobj(n -> 'stars') -> k)));
  end loop;
  sg := public.rv_jobj(g -> 'story'); sn := public.rv_jobj(n -> 'story');
  for k in select jsonb_object_keys(public.rv_jobj(sg -> 'laas')) union select jsonb_object_keys(public.rv_jobj(sn -> 'laas')) loop
    laas := laas || jsonb_build_object(k, public.rv_jtrue(public.rv_jobj(sg -> 'laas') -> k) or public.rv_jtrue(public.rv_jobj(sn -> 'laas') -> k));
  end loop;
  bg := public.rv_jobj(g -> 'by'); bn := public.rv_jobj(n -> 'by'); bw := case when win = n then bn else bg end;
  for k in select jsonb_object_keys(public.rv_jobj(bg -> 'k')) union select jsonb_object_keys(public.rv_jobj(bn -> 'k')) loop
    kk := kk || jsonb_build_object(k, public.rv_flet_kvarter(public.rv_jobj(bg -> 'k') -> k, public.rv_jobj(bn -> 'k') -> k));
  end loop;
  for k in select jsonb_object_keys(public.rv_jobj(bg -> 'q')) union select jsonb_object_keys(public.rv_jobj(bn -> 'q')) loop
    x := public.rv_jobj(public.rv_jobj(bg -> 'q') -> k); y := public.rv_jobj(public.rv_jobj(bn -> 'q') -> k);
    -- som klienten: den, der er nået længst; lige → den nye (findes den kun i den gemte, beholdes den)
    qq := qq || jsonb_build_object(k, case when y = '{}'::jsonb or
      (case x ->> 's' when 'aktiv' then 1 when 'klar' then 2 when 'done' then 3 else 0 end) >
      (case y ->> 's' when 'aktiv' then 1 when 'klar' then 2 when 'done' then 3 else 0 end) then x else y end);
  end loop;
  o := o || jsonb_build_object(
    'stars', stars,
    'story', sg || sn || jsonb_build_object(
      'intro', public.rv_jtrue(sg -> 'intro') or public.rv_jtrue(sn -> 'intro'),
      'slut', public.rv_jtrue(sg -> 'slut') or public.rv_jtrue(sn -> 'slut'),
      'kap', public.rv_jobj(sg -> 'kap') || public.rv_jobj(sn -> 'kap'),
      'spor', public.rv_jobj(sg -> 'spor') || public.rv_jobj(sn -> 'spor'),
      'laas', laas),
    'by', bw || jsonb_build_object(
      'pos', coalesce(nullif(bw -> 'pos', 'null'::jsonb), nullif(bg -> 'pos', 'null'::jsonb), nullif(bn -> 'pos', 'null'::jsonb), 'null'::jsonb),
      'k', kk, 'q', qq,
      'lille', public.rv_jobj(bg -> 'lille') || public.rv_jobj(bn -> 'lille')),
    'maerker', public.rv_jobj(g -> 'maerker') || public.rv_jobj(n -> 'maerker'),
    'owned', public.rv_union(g -> 'owned', n -> 'owned'),
    'akt', greatest(public.rv_jnum(g -> 'akt'), public.rv_jnum(n -> 'akt')));
  -- som klienten (pushNow): bliver det for stort, ryger historikken først
  if length(o::text) > 20000 then o := o - 'hist'; end if;
  return o;
end $$;

create or replace function public.rv_gem_fremskridt(p_token uuid, p_fremskridt jsonb)
returns json language plpgsql security definer set search_path = '' as $$
declare sid uuid; gl jsonb; ny jsonb;
begin
  select ss.student_id into sid from public.student_sessions ss where ss.token = p_token and ss.expires_at > now();
  if sid is null then raise exception 'Sessionen er udløbet. Log ind igen'; end if;
  if jsonb_typeof(p_fremskridt) is distinct from 'object' or length(p_fremskridt::text) > 20000 then raise exception 'Ugyldigt fremskridt'; end if;
  select st.fremskridt into gl from public.students st where st.id = sid for update;
  ny := public.rv_flet_fremskridt(gl, p_fremskridt);
  -- loft: rækken må ikke kunne vokse ubegrænset (den gamle beholdes, da undtagelsen ruller tilbage)
  if length(ny::text) > 40000 then raise exception 'Fremskridtet er for stort'; end if;
  update public.students set fremskridt = ny where id = sid;
  return json_build_object('ok', true);
end $$;

-- hjælperne er rene funktioner; de skal ikke kunne kaldes via API'et
revoke execute on function public.rv_jtrue(jsonb), public.rv_jobj(jsonb), public.rv_jnum(jsonb), public.rv_jarr(jsonb),
  public.rv_union(jsonb, jsonb, int), public.rv_fremskridt_point(jsonb), public.rv_fremskridt_maal(jsonb), public.rv_ny_vinder(jsonb, jsonb),
  public.rv_flet_kvarter(jsonb, jsonb),
  public.rv_flet_fremskridt(jsonb, jsonb) from public, anon, authenticated;

commit;
