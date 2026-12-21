const test = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../engine.js");
const content = require("../content.js");

test("alle censurerede facitter valideres", () => {
  for (const quest of content.quests) {
    for (const variant of quest.variants) {
      const result = engine.validateContextText(quest.rawText, variant, quest.variants);
      assert.equal(result.validAttempt, true, quest.title);
      assert.equal(result.solved, true, quest.title);
      assert.equal(result.score, 1, quest.title);
    }
  }
});

test("svar uden startkomma afvises i betaens valgte stil", () => {
  const quest = content.quests[2];
  const withoutStartComma = quest.variants[0]
    .replace("radiotårnet, da", "radiotårnet da")
    .replace("fyrpasseren, som", "fyrpasseren som");
  const result = engine.validateContextText(quest.rawText, withoutStartComma, quest.variants);
  assert.equal(result.validAttempt, true);
  assert.equal(result.solved, false);
  assert.ok(result.summary.punctuation >= 2);
  assert.ok(result.errors.some((error) => error.subtype === "start-comma"));
});

test("ændrede ord gør forsøget ugyldigt", () => {
  const quest = content.quests[0];
  const result = engine.validateContextText(quest.rawText, quest.variants[0].replace("færgen", "båden"), quest.variants);
  assert.equal(result.validAttempt, false);
  assert.equal(result.summary.words, 1);
});

test("arbejdsport kræver læsning og begrundelse", () => {
  const quest = content.quests[0];
  const validation = engine.validateContextText(quest.rawText, quest.variants[0], quest.variants);
  const incomplete = { readingAnswers: {}, combineAnswer: "0", whyAnswer: "0" };
  assert.equal(engine.canOpenRepair(quest, incomplete, validation), false);

  const complete = {
    readingAnswers: { 0: "0", 1: "1", 2: "0" },
    combineAnswer: "0",
    whyAnswer: "0"
  };
  assert.equal(engine.canOpenRepair(quest, complete, validation), true);
});

test("Din tur 3 kræver 4–6 sætninger i præcis to afsnit", () => {
  const rules = content.quests[2].transfer;
  const oneParagraph = "Et lys blinkede. En båd vendte. Jeg fandt et kort. Derfor ringede jeg efter hjælp.";
  assert.equal(engine.analyzeTransfer(oneParagraph, rules).passed, false);

  const twoParagraphs = "Et lys blinkede. En båd vendte.\n\nJeg fandt et kort. Derfor ringede jeg efter hjælp.";
  const analysis = engine.analyzeTransfer(twoParagraphs, rules);
  assert.equal(analysis.sentences, 4);
  assert.equal(analysis.paragraphs, 2);
  assert.equal(analysis.passed, true);
});

test("teksttælleren forveksler ikke klokkeslættet 21.14 med et punktum", () => {
  assert.equal(engine.sentenceCount("Klokken er 21.14. Fyret blinker."), 2);
});
