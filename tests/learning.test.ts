import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildProject,
  catalog,
  complete,
  defaultProfile,
  initial,
  projectProgress,
  recommend,
  replan,
  reviewWord,
} from "../lib/learning.ts";

const project = catalog[0];
const chunk = project.chunks[0];

test("A and G: an onboarded French learner receives seeded curriculum without credentials", () => {
  const state = {
    ...initial,
    profile: { ...defaultProfile, goals: ["해외 뉴스 이해하기"] },
  };
  assert.equal(state.profile.daily, 30);
  assert.equal(recommend(state, 5, 0)[0].project.id, "economy");
});

test("B and C: recommend vocabulary, record it once, then unlock linked reading", () => {
  assert.equal(recommend(initial, 5, 0)[0].chunk.id, "economy-v");
  assert(
    !recommend(initial, 10, 0).some(
      (result) => result.chunk.id === "economy-r",
    ),
  );
  const next = complete(initial, project, chunk, 5);
  assert.equal(complete(next, project, chunk, 5), next);
  assert.equal(next.words.length, 8);
  assert.equal(projectProgress(project, next), 14);
  assert.equal(recommend(next, 10, 0)[0].chunk.id, "economy-r");
  assert(!recommend(next, 10, 0).some((item) => item.chunk.environment > 0));
});

test("D: user text becomes a playable and prioritized project with its own prerequisites", () => {
  const custom = buildProject(
    "custom",
    "Le train",
    "나의 자료",
    "나의 자료",
    "fr",
    "B1",
    "Le train arrive à midi. Le billet coûte dix euros.",
  );
  assert(
    custom.chunks
      .flatMap((c) => c.activities)
      .some((a) => a.text.includes("Le train")),
  );
  assert.equal(
    recommend({ ...initial, custom: [custom], active: ["custom"] }, 5, 0)[0]
      .project.id,
    "custom",
  );
  assert.equal(
    buildProject(
      "link",
      "URL",
      "나의 자료",
      "나의 자료",
      "fr",
      "B1",
      "",
      "링크",
      "https://example.com",
    ).chunks.length,
    0,
  );
});

test("E: a shorter activity block retains existing progress after serializing", () => {
  const reading = project.chunks.find((c) => c.id === "economy-r")!;
  const position = 1;
  const end = replan(reading, position, 3);
  assert.equal(end, 2);
  const state = JSON.parse(
    JSON.stringify({
      ...initial,
      positions: { [reading.id]: end },
      paused: reading.id,
    }),
  );
  assert.equal(state.positions[reading.id], 2);
  assert.equal(state.paused, reading.id);
});

test("F: correct recall and missed recall schedule different next reviews", () => {
  const now = new Date("2026-11-30T00:00:00Z");
  const word = complete(initial, project, chunk, 5, now.toISOString()).words[0];
  const success = reviewWord(word, true, now);
  const missed = reviewWord(success, false, now);
  assert.equal(success.correct, 1);
  assert.equal(success.due, "2026-12-01T00:00:00.000Z");
  assert.equal(missed.due, "2026-11-30T00:10:00.000Z");
  assert.equal(missed.streak, 0);
});
