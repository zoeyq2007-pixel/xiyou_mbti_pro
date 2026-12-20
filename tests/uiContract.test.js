import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { achievementCatalog, questions, typeProfiles } from "../src/quizData.js";

const html = readFileSync("index.html", "utf8");
const app = readFileSync("src/app.js", "utf8");
const styles = readFileSync("styles.css", "utf8");

test("main page opens with a cover and without the old dashboard route copy", () => {
  assert.equal(html.includes('id="cover-view"'), true);
  assert.equal(html.includes("厚黑"), true);
  assert.equal(html.includes("云深处"), true);
  assert.equal(html.includes("一念慈悲"), true);
  assert.equal(html.includes("开始测试"), true);
  assert.equal(html.includes("当前倾向"), false);
  assert.equal(html.includes("外势"), true);
  assert.equal(html.includes("内修"), true);
  assert.equal(html.includes('class="dimension-primer"'), true);
  assert.equal(html.match(/class="dimension-card"/g)?.length, 8);
  assert.equal(html.match(/class="[^"]*dimension-art/g)?.length, 8);
  assert.equal(html.match(/data-dimension=/g)?.length, 8);
  assert.equal(html.includes('id="dimension-detail"'), true);
  assert.equal(styles.includes("dimension-atlas.png"), true);
  assert.equal(html.includes("借众声为风"), true);
  assert.equal(html.includes("隔妖雾观因果"), true);
  assert.equal(html.includes("另寻渡口"), true);
  assert.equal(styles.includes('body[data-view="cover"] .achievement-panel'), true);
  assert.equal(app.includes('document.body.dataset.view'), true);
  assert.equal(html.includes("取经仪表盘"), false);
  assert.equal(html.includes("长安"), false);
  assert.equal(html.includes("火焰山"), false);
  assert.equal(html.includes("灵山</i>"), false);
  assert.equal(app.includes("if (nodes.axisList)"), true);
});

test("question flow uses detailed option copy and previous next navigation", () => {
  assert.equal(html.includes('id="prev-button"'), true);
  assert.equal(html.includes('id="next-button"'), true);
  assert.equal(app.includes("score-delta"), true);
  assert.equal(app.includes("心法变化"), true);
  assert.equal(app.includes("optionExplanation"), true);
  assert.equal(questions.every((question) => question.options.every((option) => option.detail?.includes("所照情节"))), true);
  assert.equal(questions.every((question) => question.options.every((option) => option.detail?.includes(option.sourceTitle))), true);
  assert.equal(questions.every((question) => question.options.every((option) => option.sourceTitle && option.sourceStory?.length > 40)), true);
  assert.equal(questions.every((question) => new Set(question.options.map((option) => option.detail)).size === question.options.length), true);
  assert.equal(questions.some((question) => question.options.some((option) => option.detail?.includes("原著线索"))), false);
  assert.equal(app.includes("renderNavigation"), true);
  assert.equal(app.includes("rebuildStateFromAnswers"), true);
  assert.equal(app.includes("dimensionDetails"), true);
  assert.equal(app.includes("openDimensionDetail"), true);
  assert.equal(app.includes("answers.length <= viewIndex"), false);
});

test("option cards do not display the archetype label inline", () => {
  assert.equal(app.includes("<small>${option.role}</small>"), false);
});

test("achievement feedback has a popup title and role details", () => {
  assert.equal(html.includes('id="achievement-popup"'), true);
  assert.equal(html.includes('id="achievement-detail"'), true);
  assert.equal(html.includes('id="detail-story"'), true);
  assert.equal(app.includes("achievement.role"), true);
  assert.equal(app.includes("achievement.story"), true);
  assert.equal(app.includes("achievement.imageIndex"), true);
  assert.equal(app.includes("badge.note"), true);
  assert.equal(app.includes('class="latest-copy"'), true);
  assert.equal(app.includes("achievementCatalog"), true);
  assert.equal(app.includes("待解锁"), true);
  assert.equal(app.includes('class="badge-copy"'), true);
  assert.equal(achievementCatalog.some((achievement) => achievement.id === "complete-road"), true);
  assert.equal(app.includes('badge.id === "complete-road"'), false);
  assert.equal(styles.includes(".badge-card.finale"), false);
  assert.equal(app.includes("openAchievementDetail"), true);
  assert.equal(app.includes("badge-art"), true);
});

test("achievement catalog mixes special choices and score thresholds", () => {
  assert.equal(achievementCatalog.length < questions.length, true);
  assert.equal(achievementCatalog.some((achievement) => achievement.type === "choice"), true);
  assert.equal(achievementCatalog.some((achievement) => achievement.type === "threshold"), true);
  assert.equal(achievementCatalog.some((achievement) => achievement.type === "complete"), true);
  assert.equal(achievementCatalog.every((achievement) => achievement.story.length > 45), true);
});

test("special option achievements are balanced across A B C choices", () => {
  const counts = achievementCatalog
    .filter((achievement) => achievement.type === "choice")
    .reduce((all, achievement) => {
      all[achievement.optionKey] = (all[achievement.optionKey] ?? 0) + 1;
      return all;
    }, {});

  assert.deepEqual(counts, { A: 6, B: 6, C: 6 });
});

test("mobile layout allows full-page vertical scrolling", () => {
  assert.equal(/@media \(max-width: 680px\)[\s\S]*body \{[\s\S]*overflow: hidden;/.test(styles), false);
  assert.equal(styles.includes("overflow-y: auto"), true);
});

test("result page only keeps the restart journey action", () => {
  assert.equal(html.includes("复制结果"), false);
  assert.equal(html.includes("重新开始"), false);
  assert.equal(html.includes("再走一遍西天路"), true);
  assert.equal(/nodes\.againButton\.addEventListener[\s\S]*showOnly\(nodes\.coverView\)/.test(app), true);
});

test("achievement archetype labels are not repeated more than twice", () => {
  const counts = new Map();
  for (const question of questions) {
    for (const option of question.options) {
      counts.set(option.role, (counts.get(option.role) ?? 0) + 1);
    }
  }

  const repeated = [...counts.entries()].filter(([, count]) => count > 2);
  assert.deepEqual(repeated, []);
});

test("all result profiles have portrait and concrete story analysis", () => {
  assert.equal(Object.keys(typeProfiles).length, 16);
  for (const [type, profile] of Object.entries(typeProfiles)) {
    assert.equal(Number.isInteger(profile.portraitIndex), true, type);
    assert.equal(profile.plot.length > 70, true, type);
    assert.equal(profile.analysis.length > 70, true, type);
  }
  assert.equal(app.includes("resultPortrait"), true);
});
