import assert from "node:assert/strict";
import test from "node:test";
import { initial } from "../lib/learning";
import { materialProject, standardPlan, todayRecommendations } from "../lib/material-plan";

const day = "2026-11-30";
const date = day + "T01:00:00Z";

test("material planning leaves the original alone and links each step to the previous step", () => {
  const text = "  원문\n\n둘째 줄  ";
  const project = materialProject({ id: "a", title: "자료", lang: "fr", level: "B1", text }, standardPlan("뉴스 영상"));
  assert.equal(project.material?.text, text);
  assert.equal(project.chunks[0].minutes, 2);
  assert.deepEqual(project.chunks[1].requires, [project.chunks[0].id]);
  assert.ok(project.chunks.every((chunk) => chunk.activities[0].text === ""));
});

test("recommendations respect daily selection, environment, time and the next unfinished step", () => {
  const a = materialProject({ id: "a", title: "영상", lang: "fr", level: "B1", text: "" }, standardPlan("영상"));
  const b = materialProject({ id: "b", title: "교재", lang: "fr", level: "B1", text: "" }, standardPlan("문법교재"));
  const state = { ...initial, todayProjects: { day, ids: ["a", "b"] } };
  assert.deepEqual(todayRecommendations([a,b], state, 5, 0, day).map(({ project }) => project.id), ["b"]);
  assert.equal(todayRecommendations([a,b], state, 5, 1, "2026-12-01").length, 0);
  const first = a.chunks[0];
  const completed = [{ id: first.id, projectId: a.id, title: first.title, skill: first.skill, minutes: 2, date }];
  const next = todayRecommendations([a,b], { ...state, completed }, 2, 1, day);
  assert.equal(next[0].chunk.id, a.chunks[1].id);
  assert.equal(next[0].chunk.minutes, 2);
});
