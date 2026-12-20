import assert from "node:assert/strict";
import test from "node:test";
import { createInitialState, answerQuestion, getResult } from "../src/quizEngine.js";
import { questions } from "../src/quizData.js";

test("answerQuestion adds MBTI scores without unlocking every ordinary option", () => {
  const state = createInitialState();
  const next = answerQuestion(state, questions[0], "A");

  assert.equal(next.index, 1);
  assert.equal(next.scores.I, 1);
  assert.equal(next.scores.N, 1);
  assert.equal(next.scores.F, 1);
  assert.equal(next.scores.J, 1);
  assert.equal(next.scores.E, 0);
  assert.equal(next.scores.S, 0);
  assert.equal(next.scores.T, 0);
  assert.equal(next.scores.P, 0);
  assert.equal(Object.values(next.scores).reduce((sum, value) => sum + value, 0), 4);
  assert.equal(next.achievements.length, 0);
});

test("each option changes all four independent dimension pairs", () => {
  const pairKeys = [
    ["E", "I"],
    ["S", "N"],
    ["T", "F"],
    ["J", "P"]
  ];

  for (const question of questions) {
    for (const option of question.options) {
      assert.equal(Object.keys(option.scores).length, 4, `${question.id}${option.key}`);
      for (const [left, right] of pairKeys) {
        assert.equal(Boolean(option.scores[left]) !== Boolean(option.scores[right]), true, `${question.id}${option.key} ${left}/${right}`);
      }
    }
  }
});

test("straight A answers still leave every dimension with reachable scores", () => {
  const straightA = questions.reduce((nextState, question) => {
    return answerQuestion(nextState, question, "A");
  }, createInitialState());

  assert.deepEqual(straightA.scores, {
    E: 19,
    I: 11,
    S: 16,
    N: 14,
    T: 15,
    F: 15,
    J: 14,
    P: 16
  });
  for (const score of Object.values(straightA.scores)) {
    assert.equal(score > 0, true);
  }
});

test("special choices and score thresholds unlock achievements", () => {
  const state = createInitialState();
  const special = answerQuestion(state, questions[0], "B");

  assert.equal(special.achievements.length, 1);
  assert.equal(special.achievements[0].title, "孝道流程王");

  const threshold = Array.from({ length: 18 }).reduce((nextState) => {
    return answerQuestion(nextState, questions[0], "A");
  }, createInitialState());

  assert.equal(threshold.achievements.some((achievement) => achievement.title === "定海心灯"), true);
});

test("getResult resolves a high INTJ route to the late Sun Wukong archetype", () => {
  const state = createInitialState();
  const tuned = {
    ...state,
    scores: { E: 2, I: 10, S: 1, N: 12, T: 11, F: 2, J: 9, P: 3 },
    selectedRoles: ["斗战胜佛型", "孙悟空型", "风险预防型"],
    achievements: []
  };

  const result = getResult(tuned);

  assert.equal(result.type, "INTJ");
  assert.equal(result.character, "孙悟空");
  assert.equal(result.title, "后期成佛状态的战略家");
});

test("random answer paths distribute all 16 results near evenly", () => {
  const keys = ["E", "I", "S", "N", "T", "F", "J", "P"];
  const runs = 50000;
  let seed = 123456789;
  const counts = {};

  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }

  for (let run = 0; run < runs; run += 1) {
    const scores = Object.fromEntries(keys.map((key) => [key, 0]));
    const answers = [];

    for (const question of questions) {
      const option = question.options[Math.floor(rand() * question.options.length)];
      answers.push({ questionId: question.id, optionKey: option.key, role: option.role });
      for (const [key, value] of Object.entries(option.scores)) {
        scores[key] += value;
      }
    }

    const result = getResult({ scores, answers, selectedRoles: [], achievements: [] });
    counts[result.type] = (counts[result.type] ?? 0) + 1;
  }

  assert.equal(Object.keys(counts).length, 16);
  for (const count of Object.values(counts)) {
    const percent = count / runs;
    assert.equal(percent > 0.045 && percent < 0.085, true, `imbalanced percent ${percent}`);
  }
});

test("createInitialState returns a clean state every time", () => {
  const first = createInitialState();
  const second = createInitialState();

  first.scores.E = 99;
  first.achievements.push({ id: "x" });

  assert.equal(second.scores.E, 0);
  assert.equal(second.achievements.length, 0);
  assert.equal(second.index, 0);
});
