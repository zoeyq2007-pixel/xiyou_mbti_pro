import { achievementCatalog, questions } from "./quizData.js?v=20261219-2";
import { answerQuestion, createInitialState, getResult } from "./quizEngine.js?v=20261219-2";

document.body.dataset.appVersion = "20261219-2";

const nodes = {
  coverView: document.querySelector("#cover-view"),
  questionView: document.querySelector("#question-view"),
  resultView: document.querySelector("#result-view"),
  startButton: document.querySelector("#start-button"),
  startButtonTop: document.querySelector("#start-button-top"),
  resetButton: document.querySelector("#reset-button"),
  questionPanel: document.querySelector(".question-panel"),
  againButton: document.querySelector("#again-button"),
  prevButton: document.querySelector("#prev-button"),
  nextButton: document.querySelector("#next-button"),
  sceneLabel: document.querySelector("#scene-label"),
  questionCounter: document.querySelector("#question-counter"),
  questionTitle: document.querySelector("#question-title"),
  questionPrompt: document.querySelector("#question-prompt"),
  optionList: document.querySelector("#option-list"),
  progressLabel: document.querySelector("#progress-label"),
  progressPercent: document.querySelector("#progress-percent"),
  progressFill: document.querySelector("#progress-fill"),
  axisList: document.querySelector("#axis-list"),
  badgeCount: document.querySelector("#badge-count"),
  methodEI: document.querySelector("#method-ei"),
  methodSN: document.querySelector("#method-sn"),
  methodTF: document.querySelector("#method-tf"),
  methodJP: document.querySelector("#method-jp"),
  latestAchievement: document.querySelector("#latest-achievement"),
  achievementList: document.querySelector("#achievement-list"),
  achievementPopup: document.querySelector("#achievement-popup"),
  popupTitle: document.querySelector("#popup-title"),
  popupRole: document.querySelector("#popup-role"),
  achievementDetail: document.querySelector("#achievement-detail"),
  detailClose: document.querySelector("#detail-close"),
  detailArt: document.querySelector("#detail-art"),
  detailScene: document.querySelector("#detail-scene"),
  detailTitle: document.querySelector("#detail-title"),
  detailRole: document.querySelector("#detail-role"),
  detailStory: document.querySelector("#detail-story"),
  detailNote: document.querySelector("#detail-note"),
  dimensionDetail: document.querySelector("#dimension-detail"),
  dimensionClose: document.querySelector("#dimension-close"),
  dimensionArt: document.querySelector("#dimension-art"),
  dimensionKicker: document.querySelector("#dimension-kicker"),
  dimensionTitle: document.querySelector("#dimension-title"),
  dimensionSummary: document.querySelector("#dimension-summary"),
  dimensionReading: document.querySelector("#dimension-reading"),
  dimensionHomework: document.querySelector("#dimension-homework"),
  resultType: document.querySelector("#result-type"),
  resultPortrait: document.querySelector("#result-portrait"),
  resultCharacter: document.querySelector("#result-character"),
  resultTitle: document.querySelector("#result-title"),
  resultSummary: document.querySelector("#result-summary"),
  resultQuote: document.querySelector("#result-quote"),
  resultPlot: document.querySelector("#result-plot"),
  resultAnalysis: document.querySelector("#result-analysis"),
  dominantRoles: document.querySelector("#dominant-roles"),
  resultAxes: document.querySelector("#result-axes"),
  toast: document.querySelector("#toast")
};

window.addEventListener("error", (event) => {
  document.body.dataset.lastError = event.message;
});

let state = createInitialState();
let viewIndex = 0;
let answers = Array(questions.length).fill(null);
let fillingGaps = false;

const STORAGE_KEY = "xiyou-xinfa-progress-v1";

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ answers, viewIndex }));
  } catch (_) {
    // 隐私模式等场景下无法存储，不影响答题
  }
}

function clearProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {
    // 同上
  }
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved?.answers) || saved.answers.length !== questions.length) return;
    answers = questions.map((question, index) => (
      question.options.some((option) => option.key === saved.answers[index]) ? saved.answers[index] : null
    ));
    if (Number.isInteger(saved.viewIndex)) {
      viewIndex = Math.min(Math.max(saved.viewIndex, 0), questions.length - 1);
    }
    rebuildStateFromAnswers();
  } catch (_) {
    // 存档损坏时从头开始
  }
}

const axes = [
  ["I", "E", "内修", "外势"],
  ["S", "N", "实境", "玄悟"],
  ["F", "T", "义情", "权断"],
  ["P", "J", "变通", "法度"]
];

const methodLabels = {
  E: "外势",
  I: "内修",
  S: "实境",
  N: "玄悟",
  T: "权断",
  F: "义情",
  J: "法度",
  P: "变通"
};

const dimensionDetails = {
  E: {
    title: "外势",
    kicker: "借势成局",
    art: "0% 0%",
    summary: "借众声为风，倚名分、人脉与场面开山辟路。",
    reading: "《西游记》写“势”，常不只写个人本领。悟空斗不过青牛精的金刚琢，便上天入海遍请神佛；狮驼岭三魔可怖，也不只因妖法高强，更因城池、妖兵、层级和声势压人。外势看的是人物会不会把孤身困局扩成众人同局。",
    homework: "阅读时，这一维可用来解释人物如何调动外部资源：名分、关系、官职、兵势、香火和舆论。外势高者重开场、重援手、重声量，善把个人选择变成一场可以借力的局。"
  },
  I: {
    title: "内修",
    kicker: "定心守一",
    art: "33.333% 0%",
    summary: "收一念于心灯，独行时先问本心明不明。",
    reading: "唐僧逢女儿国而不留，沙僧在流沙河苦刑中忍受，镇元大仙守五庄观而不急入天庭，这些情节都不是外放的胜利，而是内里有一盏灯。内修看人物能否在诱惑、屈辱、孤独中守住自己的根本。",
    homework: "这一维适合分析人物的精神秩序。内修高者未必声势浩大，却能在无人喝彩时自持；他们的力量来自戒、忍、愿、信，也来自对自身边界的清醒。"
  },
  S: {
    title: "实境",
    kicker: "脚踏尘土",
    art: "66.666% 0%",
    summary: "先看粮草、证据、刀兵与眼前可行之路。",
    reading: "西游路上并非处处谈玄。八戒常问饭食住处，沙僧挑担守马，悟空也要验妖气、查来历、看地势。实境不是庸俗，而是把宏大取经落到身体、器物、风险和下一步上。",
    homework: "这一维可解释人物面对问题时是否从现实材料出发。实境高者看证据、资源、代价和执行路径；他们未必最浪漫，却常能指出西行路上最容易被忽略的石头和泥坑。"
  },
  N: {
    title: "玄悟",
    kicker: "雾里观因",
    art: "100% 0%",
    summary: "隔妖雾观因果，于一声哭、一阵风里辨伏笔。",
    reading: "白骨精三变，红孩儿假作受难孩童，黄风怪一阵怪风，表面都像偶然险境，深处却藏着因果、身份和机关。玄悟看人物是否能越过眼前表象，读出故事背后的伏线。",
    homework: "这一维适合作为文学阅读中的象征分析。玄悟高者重来历、隐喻、因果和长线结构；他们不只问“发生了什么”，还问“为何如此发生”。"
  },
  T: {
    title: "权断",
    kicker: "挥棒斩丝",
    art: "0% 100%",
    summary: "临局敢断，知筹码轻重，必要时挥棒斩乱丝。",
    reading: "悟空三打白骨精，是不顾当场情面也要斩妖；灵山索要人事，他也敢把潜规则掀到明处。权断看的是人物在混乱、误解、利益冲突中，是否敢作硬判断。",
    homework: "这一维可用于分析西游中的厚黑与决断。权断高者重效率、边界和代价，常把情面放在大局之后；他们的危险在于过刚，价值也在于不让局面烂在温吞里。"
  },
  F: {
    title: "义情",
    kicker: "悲悯护人",
    art: "33.333% 100%",
    summary: "以悲悯护人，不把承诺与亏欠轻抛路旁。",
    reading: "唐僧见苦便救，白龙马危时救主，奎木狼对百花羞仍有软处。西游并非只有斗法和算计，许多关口都由情、义、恩、亏欠推动，义情看的是人物是否仍把他者当人。",
    homework: "这一维适合分析人物的人伦意识。义情高者重悲悯、承诺、报恩与不忍；它可能带来风险，也使取经路不至沦为纯粹的功利计算。"
  },
  J: {
    title: "法度",
    kicker: "戒律名分",
    art: "66.666% 100%",
    summary: "守戒律名分，使散乱人心归于章程。",
    reading: "紧箍咒、通关文牒、师徒名分、天庭官阶，都是《西游记》里反复出现的秩序装置。法度看人物是否相信章程、礼法和名分能约束欲望，也能让队伍不散。",
    homework: "这一维可用来分析制度与礼法在小说中的作用。法度高者重流程、身份、戒律和责任，他们未必灵活，却能让混乱之路保有可继续前行的框架。"
  },
  P: {
    title: "变通",
    kicker: "临机转圜",
    art: "100% 100%",
    summary: "随风转身，能于八十一难中另寻渡口。",
    reading: "悟空七十二变，遇难便变形探路；八戒时时盘算退路；人参果树一难里，观音甘露又使追责化为结拜。变通看人物能否在定局里开旁门，在死路上寻活水。",
    homework: "这一维适合分析叙事中的转机。变通高者不迷信一条路走到底，善借变化、妥协、重组和转身续命；它让西游的难不只是阻碍，也成为故事翻新的机关。"
  }
};

function lastItem(items) {
  return items[items.length - 1];
}

function answeredCount() {
  return answers.filter(Boolean).length;
}

function rebuildStateFromAnswers() {
  state = answers.reduce((nextState, optionKey, index) => {
    if (!optionKey) return nextState;
    return answerQuestion(nextState, questions[index], optionKey);
  }, createInitialState());
}

function showOnly(view) {
  [nodes.coverView, nodes.questionView, nodes.resultView].forEach((item) => item.classList.add("hidden"));
  view.classList.remove("hidden");
  document.body.dataset.view = view.id.replace("-view", "");
}

function scorePercent(left, right) {
  const total = state.scores[left] + state.scores[right];
  return total === 0 ? 50 : Math.round((state.scores[right] / total) * 100);
}

function scrollToPanel() {
  const { top } = nodes.questionPanel.getBoundingClientRect();
  if (top < 0 || top > window.innerHeight / 2) {
    nodes.questionPanel.scrollIntoView({ block: "start" });
  }
}

function goToFirstUnanswered() {
  fillingGaps = true;
  viewIndex = answers.findIndex((answer) => !answer);
  renderQuestion();
  renderStatus();
  scrollToPanel();
  saveProgress();
}

function renderCoverActions() {
  const answered = answeredCount();
  let label = "开始测试";
  if (answered >= questions.length) label = "查看上次结果";
  else if (answered > 0) label = `继续测试（已答 ${answered} / ${questions.length}）`;
  nodes.startButton.textContent = label;
  nodes.startButtonTop.textContent = label;
  nodes.resetButton.classList.toggle("hidden", answered === 0);
}

function resetJourney() {
  state = createInitialState();
  answers = Array(questions.length).fill(null);
  viewIndex = 0;
  fillingGaps = false;
  clearProgress();
  renderStatus();
  renderAchievements();
  renderQuestion();
  renderCoverActions();
}

function renderStatus() {
  const answered = answeredCount();
  const progress = Math.round((answered / questions.length) * 100);
  nodes.progressLabel.textContent = answered >= questions.length ? "已抵达终局" : `第 ${viewIndex + 1} / ${questions.length} 难`;
  nodes.progressPercent.textContent = `${progress}%`;
  nodes.progressFill.style.width = `${progress}%`;
  nodes.badgeCount.textContent = `${state.achievements.length}/${achievementCatalog.length}`;
  nodes.methodEI.textContent = `${state.scores.E} / ${state.scores.I}`;
  nodes.methodSN.textContent = `${state.scores.S} / ${state.scores.N}`;
  nodes.methodTF.textContent = `${state.scores.T} / ${state.scores.F}`;
  nodes.methodJP.textContent = `${state.scores.J} / ${state.scores.P}`;

  if (nodes.axisList) {
    nodes.axisList.innerHTML = axes
      .map(([left, right, leftLabel, rightLabel]) => {
        const value = scorePercent(left, right);
        return `
          <div class="axis-item">
            <div class="axis-labels"><span>${left} ${leftLabel}</span><strong>${rightLabel} ${right}</strong></div>
            <div class="axis-track"><span style="width:${value}%"></span></div>
          </div>
        `;
      })
      .join("");
  }
}

function formatScoreDelta(scores) {
  return Object.entries(scores)
    .map(([key, value]) => `${methodLabels[key]} +${value}`)
    .join("、");
}

function optionExplanation(option) {
  return option.detail;
}

function badgePosition(index) {
  const x = (index % 6) * 100 / 5;
  const y = Math.floor(index / 6) * 100 / 4;
  return `${x}% ${y}%`;
}

function badgeStyle(index) {
  return `background-position:${badgePosition(index)};`;
}

function renderNavigation() {
  nodes.prevButton.disabled = viewIndex === 0;
  nodes.nextButton.disabled = false;
  nodes.nextButton.textContent = viewIndex === questions.length - 1 ? "看结果" : "下一题";
}

function renderQuestion() {
  const question = questions[viewIndex];
  if (!question) {
    renderResult();
    return;
  }

  nodes.sceneLabel.textContent = question.scene;
  nodes.questionCounter.textContent = `${viewIndex + 1} / ${questions.length}`;
  nodes.questionTitle.textContent = question.title;
  nodes.questionPrompt.textContent = question.prompt;
  nodes.optionList.innerHTML = "";

  question.options.forEach((option) => {
    const button = document.createElement("button");
    button.className = `option-card${answers[viewIndex] === option.key ? " selected" : ""}`;
    button.type = "button";
    button.innerHTML = `
      <span class="option-key">${option.key}</span>
      <span class="option-body">
        <strong>${option.title}</strong>
        <em>${option.text}</em>
        <span class="option-explain">${optionExplanation(option)}</span>
        <small class="score-delta">心法变化：${formatScoreDelta(option.scores)}</small>
      </span>
    `;
    button.addEventListener("click", () => choose(option.key));
    nodes.optionList.append(button);
  });
  renderNavigation();
}

function renderAchievements() {
  const latest = lastItem(state.achievements);
  if (latest) {
    nodes.latestAchievement.innerHTML = `
      <button class="latest-achievement-button unlocked" type="button" data-achievement="${latest.id}">
        <i class="badge-art" style="${badgeStyle(latest.imageIndex)}"></i>
        <span class="latest-copy">
          <span>最新成就</span>
          <strong>${latest.title}</strong>
          <small>${latest.role}</small>
          <p>${latest.note}</p>
        </span>
      </button>
    `;
  } else {
    nodes.latestAchievement.innerHTML = "<span>尚未解锁</span><p>第一枚徽章正在路上。</p>";
  }

  const unlockedIds = new Set(state.achievements.map((achievement) => achievement.id));
  const sortedCatalog = achievementCatalog
    .slice()
    .sort((a, b) => Number(!unlockedIds.has(a.id)) - Number(!unlockedIds.has(b.id)));

  nodes.achievementList.innerHTML = sortedCatalog
    .map((badge) => {
      const unlocked = unlockedIds.has(badge.id);
      return `
      <button class="badge-card ${unlocked ? "unlocked" : "locked"}" type="button" data-achievement="${badge.id}">
        <i class="badge-art" style="${badgeStyle(badge.imageIndex)}"></i>
        <span class="badge-copy">
          <strong>${badge.title}</strong>
          <small>${unlocked ? badge.role : `待解锁：${badge.hint}`}</small>
          <p>${unlocked ? badge.note : badge.story}</p>
        </span>
      </button>
    `;
    })
    .join("");

  nodes.latestAchievement.querySelector("[data-achievement]")?.addEventListener("click", (event) => {
    openAchievementDetail(event.currentTarget.dataset.achievement);
  });
  nodes.achievementList.querySelectorAll("[data-achievement]").forEach((button) => {
    button.addEventListener("click", () => openAchievementDetail(button.dataset.achievement));
  });
}

function showToast(text) {
  nodes.toast.textContent = text;
  nodes.toast.classList.add("visible");
  window.setTimeout(() => nodes.toast.classList.remove("visible"), 1500);
}

function showAchievementPopup(achievement) {
  if (!nodes.achievementPopup || !nodes.popupTitle || !nodes.popupRole) return;
  nodes.popupTitle.textContent = achievement.title;
  nodes.popupRole.textContent = `${achievement.role}：${achievement.note}`;
  nodes.achievementPopup.setAttribute("aria-hidden", "false");
  nodes.achievementPopup.classList.add("visible");
  window.setTimeout(() => {
    nodes.achievementPopup.classList.remove("visible");
    nodes.achievementPopup.setAttribute("aria-hidden", "true");
  }, 1900);
}

function openAchievementDetail(id) {
  const achievement = achievementCatalog.find((item) => item.id === id);
  if (!achievement) return;
  const unlocked = state.achievements.some((item) => item.id === id);
  nodes.detailArt.style.backgroundPosition = badgePosition(achievement.imageIndex);
  nodes.detailScene.textContent = achievement.scene;
  nodes.detailTitle.textContent = achievement.title;
  nodes.detailRole.textContent = unlocked ? achievement.role : `待解锁：${achievement.hint}`;
  nodes.detailStory.textContent = achievement.story;
  nodes.detailNote.textContent = unlocked ? achievement.note : "这枚成就还没有点亮，继续走取经路或调整选择路线就可能触发。";
  nodes.achievementDetail.classList.remove("hidden");
}

function closeAchievementDetail() {
  nodes.achievementDetail.classList.add("hidden");
}

function openDimensionDetail(key) {
  const detail = dimensionDetails[key];
  if (!detail) return;
  nodes.dimensionArt.style.backgroundPosition = detail.art;
  nodes.dimensionKicker.textContent = detail.kicker;
  nodes.dimensionTitle.textContent = detail.title;
  nodes.dimensionSummary.textContent = detail.summary;
  nodes.dimensionReading.textContent = detail.reading;
  nodes.dimensionHomework.textContent = detail.homework;
  nodes.dimensionDetail.classList.remove("hidden");
}

function closeDimensionDetail() {
  nodes.dimensionDetail.classList.add("hidden");
}

function choose(optionKey) {
  document.body.dataset.chooseStep = "start";
  const previousAchievementIds = new Set(state.achievements.map((achievement) => achievement.id));
  const wasIncomplete = answeredCount() < questions.length;
  answers[viewIndex] = optionKey;
  rebuildStateFromAnswers();
  document.body.dataset.chooseStep = "answered";
  renderStatus();
  document.body.dataset.chooseStep = "status";
  renderAchievements();
  document.body.dataset.chooseStep = "achievements";

  const newlyUnlocked = state.achievements.filter((achievement) => !previousAchievementIds.has(achievement.id));

  const isLast = viewIndex === questions.length - 1;
  let gapToast = "";
  if (answeredCount() >= questions.length && (isLast || wasIncomplete)) {
    fillingGaps = false;
    window.setTimeout(renderResult, 350);
  } else if (answeredCount() < questions.length && (isLast || fillingGaps)) {
    goToFirstUnanswered();
    gapToast = `第 ${viewIndex + 1} 题还没答`;
  } else {
    viewIndex = Math.min(viewIndex + 1, questions.length - 1);
    renderQuestion();
    renderStatus();
    scrollToPanel();
  }
  saveProgress();
  document.body.dataset.chooseStep = "question";

  if (newlyUnlocked.length > 0) {
    const latest = lastItem(newlyUnlocked);
    showToast(`解锁成就：${latest.title}`);
    showAchievementPopup(latest);
  } else {
    showToast(gapToast || "选择已记录");
  }
  document.body.dataset.chooseStep = "done";
}

function renderResult() {
  const result = getResult(state);
  nodes.resultType.textContent = "心法签";
  const portraitX = (result.portraitIndex % 4) * 100 / 3;
  const portraitY = Math.floor(result.portraitIndex / 4) * 100 / 3;
  nodes.resultPortrait.style.backgroundPosition = `${portraitX}% ${portraitY}%`;
  nodes.resultCharacter.textContent = result.character;
  nodes.resultTitle.textContent = `${result.title} · ${result.tag}`;
  nodes.resultSummary.textContent = result.summary;
  nodes.resultQuote.textContent = result.quote;
  nodes.resultPlot.textContent = result.plot;
  nodes.resultAnalysis.textContent = result.analysis;
  nodes.dominantRoles.innerHTML = result.dominantRoles
    .map((item) => `<span>${item.role}<strong>${item.count}</strong></span>`)
    .join("");
  nodes.resultAxes.innerHTML = result.axes
    .map((axis) => `
      <div class="result-axis">
        <span>${methodLabels[axis.left]}</span>
        <div><i style="width:${axis.value}%"></i></div>
        <strong>${methodLabels[axis.right]}</strong>
      </div>
    `)
    .join("");
  showOnly(nodes.resultView);
  renderStatus();
  scrollToPanel();
}

function start() {
  if (answeredCount() >= questions.length) {
    renderResult();
    return;
  }
  showOnly(nodes.questionView);
  renderQuestion();
  renderStatus();
  scrollToPanel();
}

nodes.startButton.addEventListener("click", start);
nodes.startButtonTop.addEventListener("click", start);
nodes.resetButton.addEventListener("click", resetJourney);
nodes.detailClose.addEventListener("click", closeAchievementDetail);
nodes.achievementDetail.addEventListener("click", (event) => {
  if (event.target === nodes.achievementDetail) closeAchievementDetail();
});
nodes.dimensionClose.addEventListener("click", closeDimensionDetail);
nodes.dimensionDetail.addEventListener("click", (event) => {
  if (event.target === nodes.dimensionDetail) closeDimensionDetail();
});
document.querySelectorAll("[data-dimension]").forEach((button) => {
  button.addEventListener("click", () => openDimensionDetail(button.dataset.dimension));
});
nodes.prevButton.addEventListener("click", () => {
  if (viewIndex === 0) return;
  fillingGaps = false;
  viewIndex -= 1;
  renderQuestion();
  renderStatus();
  scrollToPanel();
  saveProgress();
});
nodes.nextButton.addEventListener("click", () => {
  if (viewIndex === questions.length - 1) {
    if (answeredCount() >= questions.length) {
      renderResult();
    } else {
      const missing = questions.length - answeredCount();
      goToFirstUnanswered();
      showToast(`还有 ${missing} 题未答，先补第 ${viewIndex + 1} 题`);
    }
    return;
  }
  viewIndex += 1;
  renderQuestion();
  renderStatus();
  scrollToPanel();
  saveProgress();
});
nodes.againButton.addEventListener("click", () => {
  resetJourney();
  showOnly(nodes.coverView);
  scrollToPanel();
});

loadProgress();
renderQuestion();
showOnly(nodes.coverView);
renderStatus();
renderAchievements();
renderCoverActions();
