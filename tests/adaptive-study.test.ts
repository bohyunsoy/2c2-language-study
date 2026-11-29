import { test } from "node:test";
import assert from "node:assert/strict";
import { demoActivities, planStudy } from "../lib/adaptive-study.ts";
import {
  catalog,
  defaultProfile,
  examProject,
  type Profile,
  type Session,
} from "../lib/learning.ts";

test("available time and fast completions change activity count for the same skill", () => {
  const chunk = catalog[0].chunks.find((item) => item.skill === "어휘")!;
  const basic = planStudy(defaultProfile, chunk, 5, []);
  assert.equal(basic.activityCount, 8);
  assert(
    planStudy(defaultProfile, chunk, 10, []).activityCount >
      basic.activityCount,
  );
  const sessions: Session[] = [0, 1].map((i) => ({
    id: String(i),
    projectId: "economy",
    title: "어휘",
    skill: "어휘",
    minutes: 1,
    date: "2026-11-29",
    seconds: 60,
    generated: basic,
  }));
  assert(
    planStudy(defaultProfile, chunk, 5, sessions).activityCount >
      basic.activityCount,
  );
  assert.equal(
    planStudy({ ...defaultProfile, lang: "en" }, chunk, 5, sessions)
      .activityCount,
    basic.activityCount,
  );
  assert.equal(
    planStudy(
      defaultProfile,
      chunk,
      5,
      sessions.map((s) => ({ ...s, seconds: 1 })),
    ).fasterPace,
    false,
  );
});

test("current JLPT level and target set a bridge level with exam exercises", () => {
  const profile: Profile = {
    ...defaultProfile,
    lang: "ja",
    level: "N5",
    examLevel: "N2",
    goals: ["자격증 취득"],
  };
  const project = examProject(profile)!;
  const chunk = project.chunks.find((c) => c.skill === "듣기")!;
  const plan = planStudy(profile, chunk, 10, []);
  assert.equal(plan.practiceLevel, "N4");
  const activities = demoActivities(profile, chunk, plan, project.level);
  assert.equal(activities.length, plan.activityCount);
  assert.equal(activities[0].audio, true);
  assert(activities[0].choices?.includes(activities[0].answer!));
});
