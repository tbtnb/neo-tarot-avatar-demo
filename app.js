const ASSET = "assets/immersive/generated/";
const CARD_ROOT = "cards/";

const scenes = {
  threshold: `${ASSET}threshold-room.png`,
  arrival: `${ASSET}arrival-witch.png`,
  listening: `${ASSET}listening-witch.png`,
  speaking: `${ASSET}speaking-witch.png`,
  guide: `${ASSET}guide-witch.png`,
  selection: `${ASSET}selection-table.png`,
  thinking: `${ASSET}thinking-witch.png`,
  reveal: `${ASSET}reveal-witch.png`,
  comfort: `${ASSET}comfort-witch.png`,
  closing: `${ASSET}closing-blessing.png`
};

const cards = [
  { id: 18, name: "月亮", arcana: "XVIII · THE MOON", keyword: "看见不确定，而不是急着消灭它", tone: "moon" },
  { id: 19, name: "太阳", arcana: "XIX · THE SUN", keyword: "让真实的喜悦成为你的证据", tone: "sun" },
  { id: 16, name: "高塔", arcana: "XVI · THE TOWER", keyword: "松开的结构，正在为你腾出空间", tone: "tower" },
  { id: 2, name: "女祭司", arcana: "II · THE HIGH PRIESTESS", keyword: "答案已经出现，只是还没有被说出口", tone: "moon" },
  { id: 6, name: "恋人", arcana: "VI · THE LOVERS", keyword: "选择不是判断对错，而是承认渴望", tone: "sun" },
  { id: 9, name: "隐者", arcana: "IX · THE HERMIT", keyword: "后退一步，才听得见自己的声音", tone: "moon" },
  { id: 10, name: "命运之轮", arcana: "X · WHEEL OF FORTUNE", keyword: "变化已经开始，你不必独自推动一切", tone: "sun" },
  { id: 13, name: "死神", arcana: "XIII · DEATH", keyword: "结束不是失去，而是关系改变了形状", tone: "tower" },
  { id: 14, name: "节制", arcana: "XIV · TEMPERANCE", keyword: "慢一点，让相反的部分重新流动", tone: "sun" },
  { id: 17, name: "星星", arcana: "XVII · THE STAR", keyword: "希望不是保证，是你仍愿意抬头", tone: "moon" },
  { id: 21, name: "世界", arcana: "XXI · THE WORLD", keyword: "你正在抵达一个完整的句点", tone: "sun" }
];

const chapters = ["门槛", "倾诉", "澄清", "仪式", "选牌", "揭示", "解读", "告别"];

const state = {
  phase: "threshold",
  chapter: 0,
  question: "",
  focus: "",
  picks: [],
  revealIndex: 0,
  sound: false,
  subtitles: true,
  gesture: false,
  busy: false,
  sceneLayer: "a"
};

const el = Object.fromEntries([
  "app", "sceneA", "sceneB", "particleOverlay", "chapter", "chapterNumber", "chapterTitle",
  "focusHint", "focusText", "dialogue", "speaker", "emotion", "line", "choices", "questionForm",
  "questionInput", "questionForm", "micButton", "cardRitual", "cardFan", "ritualKicker", "ritualCount",
  "gestureToggle", "gestureDot", "gestureText", "reachingHand", "revealStage", "revealedCards",
  "revealArcana", "revealKeyword", "sceneProgress", "soundButton", "subtitleButton", "menuButton",
  "settings", "scrim", "closeSettings", "soundSwitch", "subtitleSwitch", "motionSwitch", "restartButton",
  "debugButton", "agentState", "ambientAudio", "brandButton", "loaderText"
].map((id) => [id, document.getElementById(id)]));

function preloadImages() {
  const sources = [...Object.values(scenes), "assets/immersive/keyed/first-person-hand.png", "assets/immersive/keyed/mystic-particles.png"];
  return Promise.allSettled(sources.map((src) => new Promise((resolve) => {
    const image = new Image();
    image.onload = resolve;
    image.onerror = resolve;
    image.src = src;
  })));
}

function init() {
  el.sceneA.style.backgroundImage = `url("${scenes.threshold}")`;
  el.sceneA.classList.add("is-visible");
  el.particleOverlay.src = "assets/immersive/keyed/mystic-particles.png";
  el.reachingHand.src = "assets/immersive/keyed/first-person-hand.png";
  renderProgress();
  renderAgentState();
  bindEvents();
  if (window.lucide) window.lucide.createIcons();

  const reveal = () => {
    el.app.classList.remove("is-loading");
    window.setTimeout(() => showChapter(0), 550);
  };
  preloadImages().then(reveal);
  window.setTimeout(reveal, 4600);
}

function bindEvents() {
  el.focusHint.addEventListener("click", enterRoom);
  el.brandButton.addEventListener("click", () => openSettings(true));
  el.menuButton.addEventListener("click", () => openSettings(true));
  el.closeSettings.addEventListener("click", () => openSettings(false));
  el.scrim.addEventListener("click", () => openSettings(false));
  el.restartButton.addEventListener("click", restart);
  el.debugButton.addEventListener("click", () => el.agentState.classList.toggle("is-visible"));
  el.soundButton.addEventListener("click", toggleSound);
  el.soundSwitch.addEventListener("change", () => setSound(el.soundSwitch.checked));
  el.subtitleButton.addEventListener("click", toggleSubtitles);
  el.subtitleSwitch.addEventListener("change", () => setSubtitles(el.subtitleSwitch.checked));
  el.motionSwitch.addEventListener("change", () => el.app.classList.toggle("reduced-motion", el.motionSwitch.checked));
  el.gestureToggle.addEventListener("click", toggleGesture);
  el.questionForm.addEventListener("submit", submitQuestion);
  el.micButton.addEventListener("click", simulateVoiceInput);
  el.dialogue.addEventListener("click", (event) => {
    if (event.target.closest("button, input, form") || state.busy) return;
    const next = el.dialogue.dataset.next;
    if (next && typeof actions[next] === "function") actions[next]();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() === "d") el.agentState.classList.toggle("is-visible");
    if (event.key === "Escape") openSettings(false);
  });
}

function enterRoom() {
  state.phase = "arrival";
  el.focusHint.classList.add("is-hidden");
  transitionScene("arrival");
  window.setTimeout(() => {
    showDialogue("弥娅", "她刚刚抬起眼睛", "晚上好。先不必告诉我发生了什么——让我知道，今晚把你带到这里的，是哪一种感觉？", [
      ["有件事一直悬着", askQuestion],
      ["我站在一个选择前", () => askQuestion("我正面对一个重要选择")],
      ["只是想听听内心", () => askQuestion("我想更清楚地听见自己的内心")]
    ]);
  }, 900);
}

function askQuestion(seed = "") {
  state.phase = "listening";
  state.chapter = 1;
  updateChapter();
  transitionScene("listening");
  clearChoices();
  el.line.textContent = "慢慢说。这里没有正确的提问方式。";
  el.emotion.textContent = "正在倾听";
  el.questionForm.classList.add("is-visible");
  el.questionInput.value = seed;
  el.questionInput.focus();
  el.dialogue.dataset.next = "";
  renderAgentState();
}

function submitQuestion(event) {
  event.preventDefault();
  const value = el.questionInput.value.trim();
  if (!value) {
    el.questionInput.focus();
    return;
  }
  state.question = value;
  el.questionForm.classList.remove("is-visible");
  state.phase = "clarify";
  state.chapter = 2;
  updateChapter();
  transitionScene("speaking");
  showDialogue("弥娅", "确认问题的边界", `我听见了。关于“${trimQuestion(value)}”，你此刻更想看清哪一部分？`, [
    ["它正在怎样影响我", () => chooseFocus("当下的影响")],
    ["我真正害怕失去什么", () => chooseFocus("内心的恐惧")],
    ["下一步可以怎么走", () => chooseFocus("未来的行动")]
  ]);
}

function chooseFocus(focus) {
  state.focus = focus;
  state.phase = "ritual";
  state.chapter = 3;
  updateChapter();
  transitionScene("guide");
  showDialogue("弥娅", "邀请你进入仪式", `好。我们不预测一个固定的结局，只照亮“${focus}”。先把双脚放稳，做一次缓慢的呼吸。`, [], "beginRitual");
}

const actions = {
  beginRitual() {
    showDialogue("弥娅", "等待你的呼吸", "吸气时想起那件事。呼气时，允许答案暂时没有名字。准备好，就把手伸向牌面。", [["我准备好了", showSelection]]);
  },
  revealNext() { revealNext(); },
  beginReading() { beginReading(); },
  readingTwo() { readingTwo(); },
  readingThree() { readingThree(); },
  closeReading() { closeReading(); }
};

function showSelection() {
  state.phase = "selection";
  state.chapter = 4;
  updateChapter();
  transitionScene("selection");
  hideDialogue();
  el.cardRitual.classList.add("is-visible");
  el.particleOverlay.classList.add("is-visible");
  buildCardFan();
  renderAgentState();
}

function buildCardFan() {
  el.cardFan.innerHTML = "";
  cards.forEach((card, index) => {
    const button = document.createElement("button");
    const rotation = -28 + index * 5.6;
    const lift = Math.abs(index - 5) * 3.3;
    button.className = "tarot-card";
    button.type = "button";
    button.setAttribute("aria-label", `第 ${index + 1} 张牌`);
    button.style.backgroundImage = `url("${CARD_ROOT}back.png")`;
    button.style.transform = `translateX(calc(-50% + ${(index - 5) * 63}px)) translateY(${lift}px) rotate(${rotation}deg)`;
    button.addEventListener("mouseenter", () => button.classList.add("is-focused"));
    button.addEventListener("mouseleave", () => button.classList.remove("is-focused"));
    button.addEventListener("click", () => pickCard(card, button));
    el.cardFan.appendChild(button);
  });
}

function pickCard(card, node) {
  if (state.picks.includes(card) || state.picks.length >= 3) return;
  state.picks.push(card);
  node.classList.add("is-picked");
  el.cardRitual.classList.add("hand-active");
  window.setTimeout(() => el.cardRitual.classList.remove("hand-active"), 700);
  const remaining = 3 - state.picks.length;
  el.ritualCount.textContent = remaining ? `再选择${remaining === 2 ? "第二" : "最后一"}张牌` : "牌阵已经完成";
  el.ritualKicker.textContent = remaining ? "不要分析，让视线先于判断" : "过去 · 此刻 · 正在形成的方向";
  renderAgentState();
  if (!remaining) window.setTimeout(prepareReveal, 950);
}

function prepareReveal() {
  state.phase = "reveal";
  state.chapter = 5;
  state.revealIndex = 0;
  updateChapter();
  el.cardRitual.classList.remove("is-visible");
  el.particleOverlay.classList.remove("is-visible");
  transitionScene("thinking");
  showDialogue("弥娅", "在牌面前停顿", "三张牌已经落定。我们一张一张看，不急着把它们变成结论。", [], "revealNext");
}

function revealNext() {
  if (state.revealIndex >= state.picks.length) {
    actions.beginReading();
    return;
  }
  const card = state.picks[state.revealIndex];
  state.revealIndex += 1;
  transitionScene(state.revealIndex === 1 ? "reveal" : card.tone === "tower" ? "comfort" : "thinking");
  el.revealStage.classList.add("is-visible");
  const image = document.createElement("img");
  image.className = "revealed-card";
  image.src = `${CARD_ROOT}${card.id}.png`;
  image.alt = `${card.name}塔罗牌`;
  el.revealedCards.appendChild(image);
  el.revealArcana.textContent = card.arcana;
  el.revealKeyword.textContent = card.keyword;
  const positions = ["过去留下的回声", "你此刻站立的位置", "正在形成的方向"];
  showDialogue("弥娅", positions[state.revealIndex - 1], `第${["一", "二", "三"][state.revealIndex - 1]}张是「${card.name}」。先留意你看到它的第一反应——那往往比牌义更靠近你。`, [], state.revealIndex < 3 ? "revealNext" : "beginReading");
}

function beginReading() {
  state.phase = "reading";
  state.chapter = 6;
  updateChapter();
  const [first, second, third] = state.picks;
  transitionScene(second.tone === "tower" ? "comfort" : "speaking");
  el.revealStage.classList.remove("is-visible");
  showDialogue("弥娅", "Agent 正在组织牌阵关系", `「${first.name}」不是在说你判断错了，而是在提醒：过去那段经验，让你习惯先怀疑自己的感受。`, [], "readingTwo");
}

function readingTwo() {
  const second = state.picks[1];
  transitionScene(second.tone === "tower" ? "comfort" : "listening");
  showDialogue("弥娅", "把牌义带回你的问题", `而「${second.name}」落在此刻。它问的不是“结果会不会好”，而是：当你不再证明自己时，你真正想保留什么？`, [], "readingThree");
}

function readingThree() {
  const third = state.picks[2];
  transitionScene(third.tone === "tower" ? "comfort" : "reveal");
  showDialogue("弥娅", "给出可执行的落点", `最后的「${third.name}」没有替你决定。它给你的行动是：未来三天，只完成一个能让身体松下来的小选择，再观察答案是否变清楚。`, [["替我记下这次启示", saveReading], ["我想再安静一会儿", () => actions.closeReading()]]);
}

function saveReading() {
  const summary = `NEO TAROT · 月蚀之室\n问题：${state.question}\n焦点：${state.focus}\n牌阵：${state.picks.map((card) => card.name).join(" · ")}\n行动：未来三天，完成一个能让身体松下来的小选择。`;
  navigator.clipboard?.writeText(summary).catch(() => {});
  showDialogue("弥娅", "已收进你的私人札记", "我已经替你记下。牌不会命令你，它只是让你在离开之前，更诚实地看见自己。", [["结束今晚的占卜", () => actions.closeReading()]]);
}

function closeReading() {
  state.phase = "closing";
  state.chapter = 7;
  updateChapter();
  transitionScene("closing");
  showDialogue("弥娅", "黎明将近", "带走有用的部分，其余的留在这张桌上。愿你下一次做选择时，不必背叛自己的感受。", [["回到门外", restart], ["再看一眼我的牌", showFinalCards]]);
}

function showFinalCards() {
  el.revealStage.classList.add("is-visible");
  el.revealArcana.textContent = state.picks.map((card) => card.name).join(" · ");
  el.revealKeyword.textContent = "答案不在牌里，在你看到牌时产生的那一刻诚实里";
  hideDialogue();
  window.setTimeout(() => showDialogue("弥娅", "房间保持安静", "你可以停留多久都可以。准备离开时，点一下这里。", [["离开房间", restart]]), 1200);
}

function transitionScene(key) {
  const incoming = state.sceneLayer === "a" ? el.sceneB : el.sceneA;
  const outgoing = state.sceneLayer === "a" ? el.sceneA : el.sceneB;
  incoming.style.backgroundImage = `url("${scenes[key] || scenes.arrival}")`;
  incoming.classList.add("is-visible");
  incoming.classList.toggle("is-dim", key === "selection");
  outgoing.classList.remove("is-visible");
  outgoing.classList.remove("is-dim");
  state.sceneLayer = state.sceneLayer === "a" ? "b" : "a";
}

function showDialogue(name, mood, text, options = [], next = "") {
  el.dialogue.classList.add("is-visible");
  el.speaker.textContent = name;
  el.emotion.textContent = mood;
  el.questionForm.classList.remove("is-visible");
  el.dialogue.dataset.next = "";
  clearChoices();
  typeLine(text, () => {
    options.forEach(([label, handler]) => addChoice(label, handler));
    el.dialogue.dataset.next = next;
  });
  renderAgentState();
}

function typeLine(text, done) {
  window.clearInterval(typeLine.timer);
  state.busy = true;
  el.line.textContent = "";
  if (!state.subtitles) {
    el.line.textContent = text;
    state.busy = false;
    done?.();
    return;
  }
  let index = 0;
  typeLine.timer = window.setInterval(() => {
    el.line.textContent += text[index] || "";
    index += 1;
    if (index >= text.length) {
      window.clearInterval(typeLine.timer);
      state.busy = false;
      done?.();
    }
  }, 28);
}

function addChoice(label, handler) {
  const button = document.createElement("button");
  button.className = "choice";
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", handler, { once: true });
  el.choices.appendChild(button);
}

function clearChoices() { el.choices.innerHTML = ""; }
function hideDialogue() { el.dialogue.classList.remove("is-visible"); }

function showChapter(index) {
  state.chapter = index;
  updateChapter();
  el.chapter.classList.add("is-visible");
  window.setTimeout(() => el.chapter.classList.remove("is-visible"), 2400);
}

function updateChapter() {
  el.chapterNumber.textContent = state.chapter === 0 ? "序章" : `第 ${state.chapter} 幕`;
  el.chapterTitle.textContent = chapters[state.chapter];
  el.chapter.classList.add("is-visible");
  window.clearTimeout(updateChapter.timer);
  updateChapter.timer = window.setTimeout(() => el.chapter.classList.remove("is-visible"), 2200);
  renderProgress();
}

function renderProgress() {
  el.sceneProgress.innerHTML = chapters.map((_, index) => `<span class="progress-dot${index === state.chapter ? " is-active" : index < state.chapter ? " is-past" : ""}"></span>`).join("");
}

function renderAgentState() {
  const payload = {
    phase: state.phase,
    intent: state.phase === "clarify" ? "clarify_question" : state.phase,
    question: state.question || null,
    reading_focus: state.focus || null,
    selected_cards: state.picks.map((card) => card.name),
    avatar_state: state.phase === "reading" ? "empathetic_explanation" : state.phase,
    next_allowed: state.phase === "selection" ? ["card_hover", "card_select"] : ["dialogue", "branch"]
  };
  el.agentState.textContent = JSON.stringify(payload, null, 2);
}

function toggleGesture() {
  state.gesture = !state.gesture;
  el.gestureDot.classList.toggle("is-on", state.gesture);
  el.gestureText.textContent = state.gesture ? "手势追踪已连接" : "鼠标选牌";
  el.gestureToggle.textContent = state.gesture ? "改用鼠标" : "开启手势";
  if (state.gesture) {
    const nodes = [...el.cardFan.children];
    let cursor = 0;
    window.clearInterval(toggleGesture.timer);
    toggleGesture.timer = window.setInterval(() => {
      nodes.forEach((node) => node.classList.remove("is-focused"));
      if (!state.gesture || state.picks.length >= 3) return window.clearInterval(toggleGesture.timer);
      const target = nodes[cursor % nodes.length];
      if (!target.classList.contains("is-picked")) target.classList.add("is-focused");
      cursor += 1;
    }, 900);
  } else {
    window.clearInterval(toggleGesture.timer);
    [...el.cardFan.children].forEach((node) => node.classList.remove("is-focused"));
  }
}

function simulateVoiceInput() {
  el.micButton.classList.add("is-active");
  el.questionInput.placeholder = "正在聆听……";
  window.setTimeout(() => {
    el.questionInput.value = "我不知道该继续等待，还是主动结束这段关系";
    el.questionInput.placeholder = "例如：我是否该继续这段关系？";
    el.micButton.classList.remove("is-active");
  }, 1350);
}

function toggleSound() { setSound(!state.sound); }
function setSound(on) {
  state.sound = on;
  el.soundSwitch.checked = on;
  el.soundButton.classList.toggle("is-active", on);
  el.soundButton.innerHTML = `<i data-lucide="${on ? "volume-2" : "volume-x"}"></i>`;
  if (on) el.ambientAudio.play().catch(() => { state.sound = false; }); else el.ambientAudio.pause();
  if (window.lucide) window.lucide.createIcons();
}

function toggleSubtitles() { setSubtitles(!state.subtitles); }
function setSubtitles(on) {
  state.subtitles = on;
  el.subtitleSwitch.checked = on;
  el.subtitleButton.classList.toggle("is-active", on);
  el.line.style.opacity = on ? "1" : ".22";
}

function openSettings(open) {
  el.settings.classList.toggle("is-open", open);
  el.settings.setAttribute("aria-hidden", String(!open));
  el.scrim.classList.toggle("is-visible", open);
  renderAgentState();
}

function restart() {
  window.clearInterval(toggleGesture.timer);
  state.phase = "threshold";
  state.chapter = 0;
  state.question = "";
  state.focus = "";
  state.picks = [];
  state.revealIndex = 0;
  state.gesture = false;
  el.questionInput.value = "";
  el.cardFan.innerHTML = "";
  el.revealedCards.innerHTML = "";
  el.cardRitual.classList.remove("is-visible", "hand-active");
  el.revealStage.classList.remove("is-visible");
  el.dialogue.classList.remove("is-visible");
  el.focusHint.classList.remove("is-hidden");
  el.particleOverlay.classList.remove("is-visible");
  openSettings(false);
  transitionScene("threshold");
  showChapter(0);
  renderAgentState();
}

function trimQuestion(value) {
  return value.length > 24 ? `${value.slice(0, 24)}……` : value;
}

init();
