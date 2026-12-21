// helper
const fs=require("fs"),path=require("path");
/* v3 pakke 1: stier relativt til repoet (før /tmp/revA) */
const RD=path.resolve(__dirname,"../../..")+"/";
const MOCK=fs.readFileSync(RD+"test/mock_supabase.js","utf8");
/* eget lag oven på mocken: fejlinjektion + log af alle rpc-kald med rækkefølge */
const WRAP=`(function(){const cc=window.supabase.createClient;window.supabase.createClient=function(){const c=cc.apply(this,arguments);const r=c.rpc;window.__log=[];c.rpc=function(n,a){window.__log.push([n,JSON.parse(JSON.stringify(a||{})),Date.now()]);const f=(window.__fail||{})[n];if(f){return new Promise(res=>setTimeout(()=>res({data:null,error:{message:"netværksfejl"}}),50));}return r.call(this,n,a);};return c;};})();`;
const errors=[];
async function newPage(browser,file,opt={}){
  const ctx=await browser.newContext({viewport:opt.vp||{width:1280,height:800},deviceScaleFactor:1});
  if(opt.init) await ctx.addInitScript(opt.init[0],opt.init[1]);
  const page=await ctx.newPage();
  await page.route(/cdn\.jsdelivr\.net\/npm\/@supabase/,r=>r.fulfill({status:200,contentType:"application/javascript",body:MOCK+"\n"+WRAP}));
  await page.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,contentType:"text/css",body:""}));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
  page.on("pageerror",e=>errors.push("PAGEERROR "+e.message));
  await page.goto("file://"+file+(opt.q||""));
  return {page,ctx};
}
const TESTF=RD+"test/index_test.html", PROD=path.resolve(RD,"../../redaktionen/v2/index.html");
const st=page=>page.evaluate(()=>{const $=id=>document.getElementById(id);const ov=!$("ov").hidden;return{ov,md:ov?$("md").innerText:"",sec:["sPlay","sWrite","sSmed","sLogin","sWorld","sShop"].find(id=>!$(id).hidden)};});
async function login(page){await page.fill("#lc","482913");await page.fill("#la","Lynræv-17");await page.fill("#lp","1234");await page.click("#fLogin button, #fLogin [type=submit]");await page.waitForFunction(()=>!document.getElementById("sWorld").hidden,null,{timeout:5000});}
async function closeAll(page){for(let i=0;i<5;i++){const s=await st(page);if(!s.ov)break;await page.click("#md [data-ok]").catch(()=>{});await page.waitForTimeout(40);}}
module.exports={chromium:require("playwright").chromium,newPage,TESTF,PROD,st,login,closeAll,errors};
