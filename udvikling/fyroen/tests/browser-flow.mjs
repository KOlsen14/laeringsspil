import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { writeFile } from "node:fs/promises";
import { runIsland } from "./island-flow.mjs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const profilePath = await mkdtemp(path.join(os.tmpdir(), "tekstvaerkstedet-edge-"));
const port = 9337;
const classic=process.argv.includes("--classic");
const pageUrl = pathToFileURL(path.resolve(import.meta.dirname, "..", classic?"klassisk.html":process.argv.includes("--web")?"../../fyroen/index.html":process.argv.includes("--bundle")?"Signalet fra Fyroen.html":"index.html")).href;
const browser = spawn(edgePath, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  `--user-data-dir=${profilePath}`,
  `--remote-debugging-port=${port}`,
  "about:blank"
], { stdio: "ignore" });

async function waitForEndpoint() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (response.ok) return response.json();
    } catch { /* Browseren starter stadig. */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("DevTools-endpointet blev ikke klar");
}

function cdpClient(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl);
  let id = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  });
  return {
    ready: new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    }),
    send(method, params = {}) {
      return new Promise((resolve, reject) => {
        id += 1;
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
    close() { socket.close(); }
  };
}

try {
  const pages = await waitForEndpoint();
  const page = pages.find((item) => item.type === "page");
  assert.ok(page, "En browserfane skal findes");
  const cdp = cdpClient(page.webSocketDebuggerUrl);
  await cdp.ready;
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true
  });
  await cdp.send("Page.navigate", { url: pageUrl });

  if(!classic){
    await runIsland(cdp,process.argv.includes("--preview")?async name=>{
      const shot=await cdp.send("Page.captureScreenshot",{format:"png"});
      await writeFile(path.join(import.meta.dirname,"fyroen-"+name+".png"),Buffer.from(shot.data,"base64"));
    }:null);
  }else{
  const expression = `
    (async () => {
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const fire = (element, type) => element.dispatchEvent(new Event(type, { bubbles: true }));
      const setRadio = (name, value) => {
        const element = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
        element.checked = true;
        fire(element, 'change');
      };
      const fillQuest = async (index, ownText, reflection) => {
        const quest = window.TEKSTVAERKSTEDET_CONTENT.quests[index];
        const editor = document.querySelector('#context-editor');
        editor.value = quest.variants[0];
        fire(editor, 'input');
        quest.reading.forEach((question, questionIndex) => setRadio('reading-' + questionIndex, question.correct));
        setRadio('combine', quest.combine.correct);
        setRadio('why', quest.combine.whyCorrect);
        document.querySelector('#check-work').click();
        await sleep(700);

        document.querySelectorAll('[data-clue-slot]').forEach((select) => {
          const option = Array.from(select.options).find((item) => item.value);
          select.value = option.value;
          fire(select, 'change');
        });
        document.querySelectorAll('[data-escape-key]').forEach((select) => {
          const field = quest.escape.fields.find((item) => item.key === select.dataset.escapeKey);
          select.value = field.correct;
          fire(select, 'change');
        });

        const transfer = document.querySelector('#transfer-editor');
        transfer.value = ownText;
        fire(transfer, 'input');
        const reflectionField = document.querySelector('#reflection');
        reflectionField.value = reflection;
        fire(reflectionField, 'input');
        document.querySelector('#check-transfer').click();
        await sleep(50);
        const publish = document.querySelector('#publish');
        if (publish.disabled) throw new Error('Afslutningsknappen er låst i quest ' + (index + 1) + ': ' + document.querySelector('#publish-status').textContent);
        publish.click();
        await sleep(80);
      };

      await sleep(100);
      const mobileLayout = {
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        dialogRight: document.querySelector('#onboarding-dialog').getBoundingClientRect().right
      };
      document.querySelector('#start-button').click();
      await sleep(50);
      await fillQuest(0, 'En nøgle lå på molen. Den var stadig varm.', 'Punktummet gjorde de to tanker tydelige.');
      await fillQuest(1, 'Jeg fandt en radio. Den virkede ikke, fordi batteriet manglede. Derfor gemte jeg den.', 'Fordi viser årsagen til, at radioen ikke virkede.');
      await fillQuest(2, 'Et tal stod på billetten. Et kort pegede mod nord.\\n\\nDerfor indstillede jeg radioen. Amina bør sende koden nu.', 'Andet afsnit begynder, da teksten skifter fra spor til konklusion.');
      return {
        title: document.querySelector('.completion h2')?.textContent,
        body: document.querySelector('.completion')?.textContent,
        clues: Array.from(document.querySelectorAll('#clue-slots dd')).map((item) => item.textContent),
        mobileLayout,
        state: JSON.parse(localStorage.getItem('tekstvaerkstedet:v1'))
      };
    })()
  `;

  const result = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || "Browserflowet kastede en fejl");
  const value = result.result.value;
  assert.equal(value.title, "Fyret er tændt");
  assert.match(value.body, /evakueringen gjaldt næste dag/);
  assert.deepEqual(value.clues, ["314", "nord", "22"]);
  assert.equal(value.mobileLayout.clientWidth, 390);
  assert.equal(value.mobileLayout.scrollWidth, 390);
  assert.ok(value.mobileLayout.dialogRight <= 390, "Onboarding-dialogen skal være inden for mobilviewporten");
  assert.ok(Object.values(value.state.questStates).every((questState) => questState.completed));
  console.log("Browserflow: 3/3 quests gennemført, sporkort og slutafsløring godkendt.");
  }
  cdp.close();
} finally {
  browser.kill();
  await Promise.race([
    new Promise((resolve) => browser.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 1200))
  ]);
  try {
    await rm(profilePath, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 });
  } catch {
    // En Edge-låsefil kan kortvarigt være låst på Windows. Det påvirker ikke testresultatet.
  }
}

// Edge/Undici kan holde en tom Windows-handle åben efter en vellykket CDP-test.
process.exit(0);
