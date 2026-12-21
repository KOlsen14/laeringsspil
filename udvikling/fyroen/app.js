(function () {
  "use strict";

  const content = window.TEKSTVAERKSTEDET_CONTENT;
  const engine = window.TekstEngine;
  const SAVE_KEY = "tekstvaerkstedet:v1";
  let storageAvailable = true;

  const elements = {
    questNav: document.querySelector("#quest-nav"),
    clueSlots: document.querySelector("#clue-slots"),
    questView: document.querySelector("#quest-view"),
    appMessage: document.querySelector("#app-message"),
    saveStatus: document.querySelector("#save-status"),
    onboarding: document.querySelector("#onboarding-dialog"),
    rules: document.querySelector("#rules-dialog"),
    reset: document.querySelector("#reset-dialog")
  };

  function questStateTemplate(quest) {
    return {
      phase: "draft",
      draftText: quest.rawText,
      attempts: 0,
      hintLevel: 0,
      readingAnswers: {},
      combineAnswer: "",
      whyAnswer: "",
      workPassed: false,
      grammarSolved: false,
      clueAnswers: {},
      escapeAnswers: {},
      escapeSolved: false,
      transferText: "",
      transferPassed: false,
      reflection: "",
      completed: false
    };
  }

  function defaultState() {
    return {
      schemaVersion: content.schemaVersion,
      contentVersion: content.contentVersion,
      activeQuestId: content.quests[0].id,
      introSeen: false,
      clueBoard: {},
      questStates: Object.fromEntries(content.quests.map((quest) => [quest.id, questStateTemplate(quest)]))
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (!saved) return defaultState();
      const parsed = JSON.parse(saved);
      if (parsed.schemaVersion !== content.schemaVersion || parsed.contentVersion !== content.contentVersion) return defaultState();
      const fresh = defaultState();
      fresh.activeQuestId = parsed.activeQuestId || fresh.activeQuestId;
      fresh.introSeen = Boolean(parsed.introSeen);
      fresh.clueBoard = parsed.clueBoard || {};
      for (const quest of content.quests) {
        fresh.questStates[quest.id] = { ...fresh.questStates[quest.id], ...(parsed.questStates?.[quest.id] || {}) };
      }
      return fresh;
    } catch (error) {
      storageAvailable = false;
      showMessage("Det gemte forløb kunne ikke læses. Du kan spille videre i denne fane.");
      return defaultState();
    }
  }

  let state = loadState();

  function saveState() {
    if (!storageAvailable) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      elements.saveStatus.textContent = "Gemt lokalt";
    } catch (error) {
      storageAvailable = false;
      elements.saveStatus.textContent = "Gemmer kun i fanen";
      showMessage("Browseren afviste lokal lagring. Spillet virker, men fremskridtet forsvinder, når fanen lukkes.");
    }
  }

  function showMessage(message) {
    if (!elements.appMessage) return;
    elements.appMessage.textContent = message;
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>'"]/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    })[character]);
  }

  function questUnlocked(index) {
    return index === 0 || state.questStates[content.quests[index - 1].id].completed;
  }

  function renderNavigation() {
    elements.questNav.replaceChildren();
    content.quests.forEach((quest, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const questState = state.questStates[quest.id];
      button.type = "button";
      button.disabled = !questUnlocked(index);
      if (state.activeQuestId === quest.id) button.setAttribute("aria-current", "page");
      const label = questState.completed ? "Løst" : questUnlocked(index) ? (questState.workPassed ? "Korrektur" : "Aktiv") : "Låst";
      button.innerHTML = `
        <span class="quest-number">${quest.number}</span>
        <span><strong>${escapeHTML(quest.title)}</strong><small>${escapeHTML(quest.textType)}</small></span>
        <span class="quest-state">${label}</span>`;
      button.addEventListener("click", () => {
        state.activeQuestId = quest.id;
        saveState();
        render();
        document.querySelector("#quest-main")?.focus();
      });
      item.append(button);
      elements.questNav.append(item);
    });
  }

  function renderClueBoard() {
    elements.clueSlots.replaceChildren();
    content.clueSlots.forEach((slot) => {
      const wrapper = document.createElement("div");
      wrapper.className = "clue-slot";
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = slot.label;
      description.textContent = state.clueBoard[slot.key] || "—";
      wrapper.append(term, description);
      elements.clueSlots.append(wrapper);
    });
  }

  function choiceMarkup(name, options, selected) {
    return options.map((option, index) => `
      <label class="choice">
        <input type="radio" name="${escapeHTML(name)}" value="${index}" ${String(selected) === String(index) ? "checked" : ""}>
        <span>${escapeHTML(option)}</span>
      </label>`).join("");
  }

  function setFeedback(id, title, messages, type) {
    const box = document.getElementById(id);
    if (!box) return;
    box.className = `feedback ${type || ""}`.trim();
    box.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = title;
    box.append(heading);
    const list = document.createElement("ul");
    for (const message of messages) {
      const item = document.createElement("li");
      item.textContent = message;
      list.append(item);
    }
    box.append(list);
    box.hidden = false;
    box.setAttribute("tabindex", "-1");
    box.focus({ preventScroll: true });
  }

  function grammarFeedback(validation) {
    if (!validation.validAttempt) return [validation.message];
    if (validation.solved) return ["Alle kernemål er på plads: tegn, store bogstaver og tekststruktur."];
    const messages = [];
    if (validation.errors.some((error) => error.subtype === "start-comma")) {
      messages.push("Her mangler komma efter spillets valgte stil: Vi sætter komma før ledsætninger.");
    }
    if (validation.summary.punctuation) messages.push(`${validation.summary.punctuation} tegnsted${validation.summary.punctuation === 1 ? "" : "er"} skal undersøges igen. Læs én hel tanke ad gangen.`);
    if (validation.summary.capital) messages.push(`${validation.summary.capital} sted${validation.summary.capital === 1 ? "" : "er"} med stort eller lille begyndelsesbogstav skal undersøges.`);
    if (validation.summary.paragraph) messages.push("Tekstens afsnit viser endnu ikke det funktionelle skift tydeligt.");
    return messages;
  }

  function incorrectReadingHints(quest, questState) {
    const hints = [];
    quest.reading.forEach((question, index) => {
      if (questState.readingAnswers[index] === undefined || Number(questState.readingAnswers[index]) !== question.correct) {
        hints.push(`${question.level}: ${question.hint}`);
      }
    });
    return hints;
  }

  function renderQuest(quest) {
    const questState = state.questStates[quest.id];
    if (questState.completed && quest.id === "taarnet") {
      elements.questView.innerHTML = `
        <section class="completion">
          <div class="completion-mark" aria-hidden="true">✓</div>
          <p class="eyebrow">Mission fuldført</p>
          <h2>Fyret er tændt</h2>
          <p>314 var signalets kode, nord var antennens retning, og klokken 22 var sendetidspunktet. Billetten med morgendagens dato viste, at evakueringen gjaldt næste dag — fyrpasseren forsøgte at hjælpe, ikke true.</p>
          <p>Du fik tre tekster gennem korrektur, begrundede dine valg og overførte grebene til din egen skrivning.</p>
          <button id="review-q1" class="button primary">Se missionen igen</button>
        </section>`;
      document.querySelector("#review-q1").addEventListener("click", () => {
        state.activeQuestId = content.quests[0].id;
        saveState();
        render();
      });
      return;
    }

    if (questState.completed) {
      const currentIndex = content.quests.findIndex((item) => item.id === quest.id);
      const nextQuest = content.quests[currentIndex + 1];
      elements.questView.innerHTML = `
        <header class="quest-hero">
          <div class="quest-meta"><span class="meta-pill">Quest ${quest.number} af 3</span><span class="meta-pill">Afsluttet og låst</span></div>
          <h2>${escapeHTML(quest.title)}</h2>
          <p>Teksten er arkiveret. En afsluttet quest er skrivebeskyttet, så din godkendte progression ikke ændres bagefter.</p>
        </header>
        <section class="quest-card">
          <div class="section-heading"><p class="eyebrow">Godkendt tekst</p><h2>Din korrektur</h2></div>
          <div class="editor-wrap"><textarea class="context-editor" readonly>${escapeHTML(questState.draftText)}</textarea></div>
          <div class="section-heading" style="margin-top:1.2rem"><p class="eyebrow">Din tur</p><h2>Din egen tekst</h2></div>
          <div class="editor-wrap"><textarea class="own-editor" readonly>${escapeHTML(questState.transferText)}</textarea></div>
          ${nextQuest ? `<div class="button-row"><button id="go-next" class="button primary">Gå til næste quest</button></div>` : ""}
        </section>`;
      document.querySelector("#go-next")?.addEventListener("click", () => {
        state.activeQuestId = nextQuest.id;
        saveState();
        render();
      });
      return;
    }

    const progress = questState.completed ? 100 : questState.grammarSolved && questState.transferPassed ? 90 : questState.workPassed ? 55 : Math.min(45, questState.attempts * 12);
    const phaseText = questState.completed ? "Arkiveret" : questState.workPassed ? "Korrekturfasen" : "Kladdefasen";
    const repairClass = questState.workPassed ? "" : "locked";
    const repairHidden = questState.workPassed ? "" : "hidden";

    elements.questView.innerHTML = `
      <header class="quest-hero">
        <div class="quest-meta">
          <span class="meta-pill">Quest ${quest.number} af 3</span>
          <span class="meta-pill">${escapeHTML(quest.world)}</span>
          <span class="meta-pill">${escapeHTML(quest.textType)}</span>
        </div>
        <h2>${escapeHTML(quest.title)}</h2>
        <p>${escapeHTML(quest.dek)}</p>
      </header>

      <div class="phase-banner">
        <div><span class="small-note">Aktuel fase</span><br><strong>${phaseText}</strong></div>
        <div style="min-width: min(230px, 42%)"><div class="progress-meter" aria-label="Questfremskridt"><span style="width:${progress}%"></span></div></div>
      </div>

      <section class="quest-card" aria-labelledby="edit-heading">
        <div class="section-heading">
          <p class="eyebrow"><span class="step-number">01</span> · Grammatik i kontekst</p>
          <h2 id="edit-heading">Gør teksten læsbar</h2>
          <p>Du må kun ændre punktum, komma, store bogstaver og afsnit. Vi bruger startkomma.</p>
        </div>
        <div class="editor-wrap">
          <div class="editor-bar"><span>Arbejdstekst</span><span>6–8 min.</span></div>
          <textarea id="context-editor" class="context-editor" spellcheck="false" aria-describedby="edit-help">${escapeHTML(questState.draftText)}</textarea>
        </div>
        <p id="edit-help" class="small-note">Ordene skal blive i samme rækkefølge. Brug Enter to gange for at begynde et nyt afsnit.</p>
        <div class="button-row">
          <button id="check-work" class="button primary" type="button">${questState.workPassed ? "Tjek korrekturen" : "Tjek arbejdsporten"}</button>
          <button id="hint-button" class="button secondary" type="button">Få et hint</button>
        </div>
        <div id="grammar-feedback" class="feedback" hidden aria-live="polite"></div>
      </section>

      <section class="quest-card" aria-labelledby="read-heading">
        <div class="section-heading">
          <p class="eyebrow"><span class="step-number">02</span> · Læs og forstå</p>
          <h2 id="read-heading">Følg sporet i tre dybder</h2>
          <p>Forkerte svar giver et nyt spor — ikke straf.</p>
        </div>
        <div class="question-grid">
          ${quest.reading.map((question, index) => `
            <fieldset class="question-card">
              <legend class="question-level">${escapeHTML(question.level)}</legend>
              <h3>${escapeHTML(question.prompt)}</h3>
              <div class="choice-list">${choiceMarkup(`reading-${index}`, question.options, questState.readingAnswers[index])}</div>
            </fieldset>`).join("")}
        </div>
      </section>

      <section class="quest-card" aria-labelledby="combine-heading">
        <div class="section-heading">
          <p class="eyebrow"><span class="step-number">03</span> · Sætningskombination</p>
          <h2 id="combine-heading">Byg én præcis forbindelse</h2>
          <p>Vælg først sætningen — og forklar derefter, hvorfor den virker.</p>
        </div>
        <div class="combine-box">
          <div class="sentence-pair"><span class="sentence-chip">${escapeHTML(quest.combine.left)}</span><span class="operator">+</span><span class="sentence-chip">${escapeHTML(quest.combine.right)}</span></div>
          <fieldset class="question-card"><legend class="question-level">Vælg kombination</legend><div class="choice-list">${choiceMarkup("combine", quest.combine.options, questState.combineAnswer)}</div></fieldset>
          <fieldset class="question-card"><legend class="question-level">Hvorfor-kort</legend><div class="choice-list">${choiceMarkup("why", quest.combine.why, questState.whyAnswer)}</div></fieldset>
        </div>
      </section>

      <section id="repair-section" class="quest-card ${repairClass} ${repairHidden}" aria-labelledby="repair-heading">
        <div class="section-heading">
          <p class="eyebrow"><span class="step-number">04</span> · Korrektur og spor</p>
          <h2 id="repair-heading" tabindex="-1">Få alle kernemål på plads</h2>
          <p>Arbejdsporten er åbnet. Nu skal kendte fejl rettes, før teksten kan afsluttes.</p>
        </div>
        ${quest.clues.length ? `
          <div class="clue-place">
            <h3>Placér fundene på sporkortet</h3>
            <div class="clue-form">
              ${quest.clues.map((clue) => `
                <label class="field-label">${escapeHTML(clue.prompt)}
                  <select data-clue-slot="${clue.slot}">
                    ${clue.options.map((option, index) => {
                      const optionValue = index === 1 ? clue.value : "";
                      return `<option value="${escapeHTML(optionValue)}" ${questState.clueAnswers[clue.slot] === optionValue && optionValue ? "selected" : ""}>${escapeHTML(option)}</option>`;
                    }).join("")}
                  </select>
                </label>`).join("")}
            </div>
          </div>` : ""}
        ${quest.escape ? escapeMarkup(quest, questState) : ""}
        <div id="repair-feedback" class="feedback" hidden aria-live="polite"></div>
      </section>

      <section id="transfer-section" class="quest-card ${repairClass} ${repairHidden}" aria-labelledby="transfer-heading">
        <div class="section-heading">
          <p class="eyebrow"><span class="step-number">05</span> · Din tur</p>
          <h2 id="transfer-heading">Brug grebet i din egen tekst</h2>
          <p>${escapeHTML(quest.transfer.prompt)}</p>
        </div>
        <div class="editor-wrap">
          <div class="editor-bar"><span>Din tekst</span><span>${quest.transfer.minSentences}–${quest.transfer.maxSentences} sætninger</span></div>
          <textarea id="transfer-editor" class="own-editor" spellcheck="true">${escapeHTML(questState.transferText)}</textarea>
        </div>
        <div class="button-row"><button id="check-transfer" class="button secondary" type="button">Spørg tekstretteren</button></div>
        <div id="transfer-feedback" class="feedback" hidden aria-live="polite"></div>
        <label class="field-label" for="reflection">${escapeHTML(quest.transfer.reflection)}
          <textarea id="reflection" class="text-input" rows="2">${escapeHTML(questState.reflection)}</textarea>
        </label>
        <div class="button-row"><button id="publish" class="button primary wide" type="button">${escapeHTML(quest.publishLabel)}</button></div>
        <p id="publish-status" class="small-note" aria-live="polite"></p>
      </section>`;

    wireQuestEvents(quest, questState);
    updatePublishState(quest, questState);
  }

  function escapeMarkup(quest, questState) {
    const boardReady = content.clueSlots.every((slot) => state.clueBoard[slot.key]);
    return `
      <div class="escape-panel">
        <h3>Signalpanelet</h3>
        <p class="small-note">${boardReady ? "Brug sporkortet til at indstille panelet." : "Panelet reagerer først, når de tidligere sporfelter er udfyldt."}</p>
        <div class="clue-form">
          ${quest.escape.fields.map((field) => `
            <label class="field-label">${escapeHTML(field.label)}
              <select data-escape-key="${field.key}" ${boardReady ? "" : "disabled"}>
                <option value="">Vælg</option>
                ${field.options.map((option) => `<option value="${escapeHTML(option)}" ${questState.escapeAnswers[field.key] === option ? "selected" : ""}>${escapeHTML(option)}</option>`).join("")}
              </select>
            </label>`).join("")}
        </div>
      </div>`;
  }

  function wireQuestEvents(quest, questState) {
    const editor = document.querySelector("#context-editor");
    editor.addEventListener("input", () => {
      questState.draftText = editor.value;
      saveState();
      updatePublishState(quest, questState);
    });

    quest.reading.forEach((question, index) => {
      document.querySelectorAll(`input[name="reading-${index}"]`).forEach((input) => input.addEventListener("change", () => {
        questState.readingAnswers[index] = input.value;
        saveState();
      }));
    });
    document.querySelectorAll('input[name="combine"]').forEach((input) => input.addEventListener("change", () => {
      questState.combineAnswer = input.value;
      saveState();
    }));
    document.querySelectorAll('input[name="why"]').forEach((input) => input.addEventListener("change", () => {
      questState.whyAnswer = input.value;
      saveState();
    }));

    document.querySelector("#hint-button").addEventListener("click", () => {
      questState.hintLevel = Math.min(3, questState.hintLevel + 1);
      const messages = [
        "Læs højt. Hvor slutter en hel tanke, og hvor begynder den næste?",
        "Se især ved men, og, da, hvis og som. Kan du finde hel- og ledsætninger omkring ordene?",
        "Regelblik: I denne beta sætter vi komma før ledsætninger. Du skal stadig selv placere tegnene i teksten."
      ];
      setFeedback("grammar-feedback", `Hint ${questState.hintLevel} af 3`, [messages[questState.hintLevel - 1]], "");
      saveState();
    });

    document.querySelector("#check-work").addEventListener("click", () => {
      questState.attempts += 1;
      const validation = engine.validateContextText(quest.rawText, questState.draftText, quest.variants);
      if (validation.solved) questState.grammarSolved = true;

      if (!questState.workPassed) {
        if (engine.canOpenRepair(quest, questState, validation)) {
          questState.workPassed = true;
          setFeedback("grammar-feedback", "Arbejdsporten er åbnet", ["Du har arbejdet med mindst halvdelen af kernemålene, læst i tre dybder og begrundet din sætningskombination. Nu begynder korrekturen."], "success");
          saveState();
          window.setTimeout(() => {
            render();
            document.querySelector("#repair-heading")?.focus();
          }, 500);
          return;
        }
        const messages = grammarFeedback(validation);
        if (!engine.readingComplete(quest, questState.readingAnswers)) messages.push(...incorrectReadingHints(quest, questState));
        if (!engine.combinationComplete(quest, questState)) messages.push("Sætningskombinationen og hvorfor-kortet skal begge være fagligt begrundede.");
        if (validation.validAttempt && validation.score < .5) messages.push("Mindst halvdelen af tekstens kernemål skal være løst, før korrekturfasen åbner.");
        setFeedback("grammar-feedback", "Ikke helt gennem arbejdsporten endnu", messages, "error");
      } else {
        setFeedback("grammar-feedback", validation.solved ? "Teksten er korrekturlæst" : "Der er stadig kernemål at undersøge", grammarFeedback(validation), validation.solved ? "success" : "error");
      }
      saveState();
      updatePublishState(quest, questState);
    });

    document.querySelectorAll("[data-clue-slot]").forEach((select) => select.addEventListener("change", () => {
      questState.clueAnswers[select.dataset.clueSlot] = select.value;
      const clue = quest.clues.find((item) => item.slot === select.dataset.clueSlot);
      if (clue && select.value === clue.value) state.clueBoard[clue.slot] = clue.value;
      else delete state.clueBoard[select.dataset.clueSlot];
      saveState();
      renderClueBoard();
      updatePublishState(quest, questState);
    }));

    document.querySelectorAll("[data-escape-key]").forEach((select) => select.addEventListener("change", () => {
      questState.escapeAnswers[select.dataset.escapeKey] = select.value;
      questState.escapeSolved = engine.escapeComplete(quest, questState);
      if (questState.escapeSolved) setFeedback("repair-feedback", "Signalpanelet er låst op", ["314 · nord · 22. Nu kan beredskabsmeddelelsen gøres færdig."], "success");
      saveState();
      updatePublishState(quest, questState);
    }));

    const transferEditor = document.querySelector("#transfer-editor");
    const reflection = document.querySelector("#reflection");
    if (transferEditor) transferEditor.addEventListener("input", () => {
      questState.transferText = transferEditor.value;
      questState.transferPassed = false;
      saveState();
      updatePublishState(quest, questState);
    });
    if (reflection) reflection.addEventListener("input", () => {
      questState.reflection = reflection.value;
      saveState();
      updatePublishState(quest, questState);
    });

    document.querySelector("#check-transfer")?.addEventListener("click", () => {
      const analysis = engine.analyzeTransfer(questState.transferText, quest.transfer);
      questState.transferPassed = analysis.passed;
      const title = analysis.passed ? "Rammen er opfyldt" : "Tekstretteren har spørgsmål";
      setFeedback("transfer-feedback", title, analysis.questions, analysis.passed ? "success" : "");
      saveState();
      updatePublishState(quest, questState);
    });

    document.querySelector("#publish")?.addEventListener("click", () => publishQuest(quest, questState));
  }

  function publishRequirements(quest, questState) {
    const validation = engine.validateContextText(quest.rawText, questState.draftText, quest.variants);
    const clueReady = engine.cluePlacementComplete(quest, questState);
    const escapeReady = engine.escapeComplete(quest, questState) && (!quest.escape || content.clueSlots.every((slot) => state.clueBoard[slot.key]));
    return {
      ready: questState.workPassed && validation.solved && clueReady && escapeReady && questState.transferPassed && Boolean(questState.reflection.trim()),
      validation,
      clueReady,
      escapeReady
    };
  }

  function updatePublishState(quest, questState) {
    const button = document.querySelector("#publish");
    const status = document.querySelector("#publish-status");
    if (!button || !status) return;
    const requirements = publishRequirements(quest, questState);
    button.disabled = !requirements.ready;
    const missing = [];
    if (!questState.workPassed) missing.push("arbejdsport");
    if (!requirements.validation.solved) missing.push("korrektur uden kendte kernefejl");
    if (!requirements.clueReady) missing.push("sporfund");
    if (!requirements.escapeReady) missing.push("signalpanel");
    if (!questState.transferPassed) missing.push("Din tur-rammen");
    if (!questState.reflection.trim()) missing.push("refleksion");
    status.textContent = requirements.ready ? "Klar til afslutning." : `Mangler: ${missing.join(" · ")}.`;
  }

  function publishQuest(quest, questState) {
    const requirements = publishRequirements(quest, questState);
    if (!requirements.ready) {
      updatePublishState(quest, questState);
      return;
    }
    questState.completed = true;
    questState.phase = "completed";
    const index = content.quests.findIndex((item) => item.id === quest.id);
    if (index < content.quests.length - 1) {
      state.activeQuestId = content.quests[index + 1].id;
      showMessage(`${quest.title} er afsluttet. Næste quest er låst op.`);
    } else {
      state.activeQuestId = quest.id;
      showMessage("Missionen er løst. Fyret svarer.");
    }
    saveState();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function render() {
    renderNavigation();
    renderClueBoard();
    const quest = content.quests.find((item) => item.id === state.activeQuestId) || content.quests[0];
    renderQuest(quest);
  }

  document.querySelector("#rules-button").addEventListener("click", () => elements.rules.showModal());
  document.querySelector("#reset-button").addEventListener("click", () => elements.reset.showModal());
  document.querySelector("#confirm-reset").addEventListener("click", () => {
    try { localStorage.removeItem(SAVE_KEY); } catch (error) { /* Fortsæt med hukommelsestilstand. */ }
    state = defaultState();
    saveState();
    render();
    window.setTimeout(() => elements.onboarding.showModal(), 0);
  });
  document.querySelector("#start-button").addEventListener("click", () => {
    state.introSeen = true;
    saveState();
  });

  render();
  if (!state.introSeen) window.setTimeout(() => elements.onboarding.showModal(), 0);
})();
