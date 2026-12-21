(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.TekstEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const WORD_RE = /\p{L}+(?:[’'-]\p{L}+)*|\d+(?:[.:]\d+)*/gu;
  const MARK_RE = /[.,!?]/g;

  function normalizeText(value) {
    return String(value || "").normalize("NFC").replace(/\r\n?/g, "\n").trim();
  }

  function normalizeWord(value) {
    return value.normalize("NFC").toLocaleLowerCase("da-DK");
  }

  function isUpperWord(value) {
    const firstLetter = Array.from(value).find((character) => /\p{L}/u.test(character));
    return Boolean(firstLetter && firstLetter === firstLetter.toLocaleUpperCase("da-DK") && firstLetter !== firstLetter.toLocaleLowerCase("da-DK"));
  }

  function parseText(value) {
    const text = normalizeText(value);
    const tokens = [];
    let match;
    WORD_RE.lastIndex = 0;
    while ((match = WORD_RE.exec(text)) !== null) {
      tokens.push({ value: match[0], index: match.index, end: WORD_RE.lastIndex });
    }

    const punctuationAfter = tokens.map(() => "");
    const paragraphStarts = [];
    for (let index = 0; index < tokens.length; index += 1) {
      const end = tokens[index].end;
      const nextStart = index + 1 < tokens.length ? tokens[index + 1].index : text.length;
      const between = text.slice(end, nextStart);
      punctuationAfter[index] = (between.match(MARK_RE) || []).join("");
      if (index + 1 < tokens.length && /\n\s*\n/.test(between)) paragraphStarts.push(index + 1);
    }

    return {
      text,
      words: tokens.map((token) => token.value),
      normalizedWords: tokens.map((token) => normalizeWord(token.value)),
      capitals: tokens.map((token) => isUpperWord(token.value)),
      punctuationAfter,
      paragraphStarts
    };
  }

  function sameArray(left, right) {
    return left.length === right.length && left.every((value, index) => value === right[index]);
  }

  function compareStructures(answer, target) {
    const errors = [];
    const maxLength = Math.max(answer.words.length, target.words.length);

    for (let index = 0; index < maxLength; index += 1) {
      if ((answer.punctuationAfter[index] || "") !== (target.punctuationAfter[index] || "")) {
        const nextWord = target.normalizedWords[index + 1] || "";
        const startCommaWords = new Set(["at", "da", "der", "fordi", "hvad", "hvem", "hvis", "når", "som"]);
        const subtype = (target.punctuationAfter[index] || "").includes(",") && startCommaWords.has(nextWord)
          ? "start-comma"
          : "punctuation";
        errors.push({
          type: "punctuation",
          subtype,
          index,
          expected: target.punctuationAfter[index] || "",
          actual: answer.punctuationAfter[index] || "",
          nextWord
        });
      }
      if (target.words[index] && /\p{L}/u.test(target.words[index]) && answer.capitals[index] !== target.capitals[index]) {
        errors.push({ type: "capital", index });
      }
    }

    const targetParagraphs = new Set(target.paragraphStarts);
    const answerParagraphs = new Set(answer.paragraphStarts);
    for (const index of targetParagraphs) {
      if (!answerParagraphs.has(index)) errors.push({ type: "paragraph", index });
    }
    for (const index of answerParagraphs) {
      if (!targetParagraphs.has(index)) errors.push({ type: "paragraph", index });
    }

    const targetPunctuationCount = target.punctuationAfter.filter(Boolean).length;
    const targetCapitalCount = target.capitals.filter(Boolean).length;
    const totalTargets = Math.max(1, targetPunctuationCount + targetCapitalCount + target.paragraphStarts.length);
    const score = Math.max(0, Math.min(1, (totalTargets - errors.length) / totalTargets));
    return { errors, totalTargets, score };
  }

  function summarizeErrors(errors) {
    return errors.reduce((summary, error) => {
      summary[error.type] = (summary[error.type] || 0) + 1;
      return summary;
    }, {});
  }

  function validateContextText(rawText, answerText, variants) {
    const raw = parseText(rawText);
    const answer = parseText(answerText);
    const changed = normalizeText(rawText) !== normalizeText(answerText);

    if (!sameArray(raw.normalizedWords, answer.normalizedWords)) {
      return {
        validAttempt: false,
        changed,
        solved: false,
        score: 0,
        totalTargets: 0,
        errors: [{ type: "words", index: -1 }],
        summary: { words: 1 },
        message: "Ordene skal blive stående i samme rækkefølge. Du må kun ændre tegn, store bogstaver og afsnit."
      };
    }

    const comparisons = variants.map((variant) => {
      const target = parseText(variant);
      const comparison = compareStructures(answer, target);
      return { variant, target, ...comparison };
    }).sort((left, right) => left.errors.length - right.errors.length || right.score - left.score);

    const best = comparisons[0];
    return {
      validAttempt: true,
      changed,
      solved: best.errors.length === 0,
      score: best.score,
      totalTargets: best.totalTargets,
      errors: best.errors,
      summary: summarizeErrors(best.errors),
      closestVariant: best.variant
    };
  }

  function sentenceCount(value) {
    const parsed = parseText(value);
    return parsed.punctuationAfter.filter((marks) => /[.!?]/.test(marks)).length;
  }

  function paragraphCount(value) {
    const text = normalizeText(value);
    if (!text) return 0;
    return text.split(/\n\s*\n/).filter((paragraph) => paragraph.trim()).length;
  }

  function analyzeTransfer(value, rules) {
    const text = normalizeText(value);
    const sentences = sentenceCount(text);
    const paragraphs = paragraphCount(text);
    const questions = [];
    const structureErrors = [];

    if (sentences < rules.minSentences) {
      structureErrors.push("sentences-low");
      questions.push(`Jeg kan finde ${sentences} tydelige ${sentences === 1 ? "sætning" : "sætninger"}. Hvad mangler læseren, før du når ${rules.minSentences}?`);
    }
    if (sentences > rules.maxSentences) {
      structureErrors.push("sentences-high");
      questions.push(`Jeg kan finde ${sentences} sætninger. Hvilke tanker kan samles, så du højst har ${rules.maxSentences}?`);
    }
    if (paragraphs < rules.minParagraphs) {
      structureErrors.push("paragraphs-low");
      questions.push("Hvor skifter teksten fokus eller funktion, så et nyt afsnit kan hjælpe læseren?");
    }
    if (paragraphs > rules.maxParagraphs) {
      structureErrors.push("paragraphs-high");
      questions.push(`Du har ${paragraphs} afsnit. Hvilke afsnit hænger så tæt sammen, at de kan samles?`);
    }
    if (text && !/[.!?]$/.test(text)) {
      structureErrors.push("ending");
      questions.push("Hvilket tegn skal vise, at din sidste tanke er afsluttet?");
    }

    const parsed = parseText(text);
    const sentenceLengths = [];
    let currentLength = 0;
    parsed.words.forEach((word, index) => {
      currentLength += 1;
      if (/[.!?]/.test(parsed.punctuationAfter[index] || "")) {
        sentenceLengths.push(currentLength);
        currentLength = 0;
      }
    });
    if (sentenceLengths.some((length) => length > 25)) {
      questions.push("En af dine sætninger er længere end 25 ord. Er der et naturligt sted, hvor tanken kan deles?");
    }

    const starts = text.split(/(?<=[.!?])\s+/).map((sentence) => (parseText(sentence).normalizedWords[0] || "")).filter(Boolean);
    if (starts.length >= 3 && new Set(starts).size === 1) {
      questions.push(`Flere sætninger begynder med “${starts[0]}”. Vil du beholde rytmen eller variere den?`);
    }

    if (!questions.length) questions.push("Strukturen passer til opgaven. Er forbindelsen mellem dine spor og din konklusion tydelig for en ny læser?");
    return { passed: Boolean(text) && structureErrors.length === 0, sentences, paragraphs, questions, structureErrors };
  }

  function readingComplete(quest, answers) {
    return quest.reading.every((question, index) => Number(answers[index]) === question.correct);
  }

  function combinationComplete(quest, state) {
    return Number(state.combineAnswer) === quest.combine.correct && Number(state.whyAnswer) === quest.combine.whyCorrect;
  }

  function canOpenRepair(quest, questState, validation) {
    return Boolean(
      validation.validAttempt &&
      validation.changed &&
      validation.score >= 0.5 &&
      readingComplete(quest, questState.readingAnswers || {}) &&
      combinationComplete(quest, questState)
    );
  }

  function cluePlacementComplete(quest, questState) {
    return quest.clues.every((clue) => questState.clueAnswers && questState.clueAnswers[clue.slot] === clue.value);
  }

  function escapeComplete(quest, questState) {
    if (!quest.escape) return true;
    return quest.escape.fields.every((field) => questState.escapeAnswers && questState.escapeAnswers[field.key] === field.correct);
  }

  return {
    normalizeText,
    parseText,
    validateContextText,
    sentenceCount,
    paragraphCount,
    analyzeTransfer,
    readingComplete,
    combinationComplete,
    canOpenRepair,
    cluePlacementComplete,
    escapeComplete
  };
});
