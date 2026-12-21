import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
const file = name=>join(import.meta.dirname,name);
const read = name=>readFile(file(name),"utf8");
const web = process.argv.includes("--web");
let doc = await read("index.html");
let css = await read("island.css");
if (!web) {
  doc = doc.replace(/<link rel="preload"[^>]+>/,"");
  css = css.replace('url("fyroen.png")',"var(--island-image)");
  for(const name of ["interior","interior2"]){
    const uri="data:image/png;base64,"+(await readFile(file(name+".png"))).toString("base64");
    css=css.replace('url("'+name+'.png")',()=> 'url("'+uri+'")');
  }
}
doc = doc.replace('<link rel="stylesheet" href="island.css">',()=>'<style>'+css+'</style>');
for(const script of ["engine.js","island.js","voyage.js","walk.js","rooms.js","crew.js","lobby.js","play.js"]){
  const source = await read(script);
  doc = doc.replace('<script src="'+script+'"></script>',()=>'<script>'+source+'</script>');
}
doc = doc.replace('<a href="klassisk.html">Åbn den første beta</a>',"");
if (web) {
  const out = file("../../fyroen");
  await mkdir(out, { recursive: true });
  for (const image of ["fyroen.png", "interior.png", "interior2.png"]) {
    await copyFile(file(image), join(out, image));
  }
  await writeFile(join(out, "index.html"), doc, "utf8");
} else {
 const png = "data:image/png;base64,"+(await readFile(file("fyroen.png"))).toString("base64");
 doc = doc
 .replaceAll('<img src="fyroen.png"', '<img src="${window.islandImage}"')
 .replace("<body>",()=>'<body><script>window.islandImage="'+png+'";document.documentElement.style.setProperty("--island-image","url("+window.islandImage+")");</script>');
await writeFile(file("Signalet fra Fyroen.html"),doc,"utf8");
}
