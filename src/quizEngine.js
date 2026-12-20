import { achievementCatalog, questions, scoreKeys, typeProfiles } from "./quizData.js?v=20261219-2";

export function createInitialState() {
  return {
    index: 0,
    scores: Object.fromEntries(scoreKeys.map((key) => [key, 0])),
    answers: [],
    achievements: [],
    selectedRoles: []
  };
}

export function answerQuestion(state, question, optionKey) {
  const option = question.options.find((item) => item.key === optionKey);
  if (!option) {
    throw new Error(`Unknown option ${optionKey} for question ${question.id}`);
  }

  const scores = { ...state.scores };
  for (const [key, value] of Object.entries(option.scores)) {
    scores[key] = (scores[key] ?? 0) + value;
  }

  const nextState = {
    ...state,
    index: state.index + 1,
    scores,
    answers: [...state.answers, { questionId: question.id, optionKey, role: option.role }],
    selectedRoles: [...state.selectedRoles, option.role]
  };

  return {
    ...nextState,
    achievements: evaluateAchievements(nextState)
  };
}

export function evaluateAchievements(state) {
  return achievementCatalog.filter((achievement) => isAchievementUnlocked(achievement, state));
}

export function isAchievementUnlocked(achievement, state) {
  if (achievement.type === "choice") {
    return state.answers.some((answer) => (
      answer.questionId === achievement.questionId && answer.optionKey === achievement.optionKey
    ));
  }
  if (achievement.type === "threshold") {
    return (state.scores[achievement.axis] ?? 0) >= achievement.threshold;
  }
  if (achievement.type === "complete") {
    return state.answers.length >= questions.length;
  }
  return false;
}

function tieBreak(answers, salt) {
  if (!answers?.length) return false;
  const signature = answers
    .map((answer) => `${answer.questionId}${answer.optionKey}`)
    .join("|");
  let hash = salt;
  for (let index = 0; index < signature.length; index += 1) {
    hash = (hash * 33 + signature.charCodeAt(index)) % 104729;
  }
  return hash % 2 === 0;
}

function pickPole(scores, left, right, answers, salt, fallbackRight = false) {
  if (scores[left] > scores[right]) return left;
  if (scores[right] > scores[left]) return right;
  if (answers?.length) return tieBreak(answers, salt) ? left : right;
  return fallbackRight ? right : left;
}

export function getType(scores, answers = []) {
  return [
    pickPole(scores, "E", "I", answers, 11, true),
    pickPole(scores, "S", "N", answers, 23, true),
    pickPole(scores, "T", "F", answers, 37),
    pickPole(scores, "J", "P", answers, 53)
  ].join("");
}

export function getDominantRoles(selectedRoles) {
  const counts = selectedRoles.reduce((all, role) => {
    all[role] = (all[role] ?? 0) + 1;
    return all;
  }, {});

  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hans-CN"))
    .slice(0, 3)
    .map(([role, count]) => ({ role, count }));
}

export function getAxisPercent(scores, left, right) {
  const total = scores[left] + scores[right];
  if (total === 0) return 50;
  return Math.round((scores[right] / total) * 100);
}

export function getResult(state) {
  const type = getType(state.scores, state.answers);
  const profile = typeProfiles[type];

  return {
    type,
    ...profile,
    dominantRoles: getDominantRoles(state.selectedRoles),
    axes: [
      { left: "I", right: "E", value: getAxisPercent(state.scores, "I", "E") },
      { left: "S", right: "N", value: getAxisPercent(state.scores, "S", "N") },
      { left: "F", right: "T", value: getAxisPercent(state.scores, "F", "T") },
      { left: "P", right: "J", value: getAxisPercent(state.scores, "P", "J") }
    ]
  };
}
