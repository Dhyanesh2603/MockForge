import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import pool from "../src/config/db.js";
import { createClashRoomInDb, getClashRoomByCode, saveClashQuestions } from "../src/repositories/clashRepository.js";
import { getScoreHistory } from "../src/repositories/resultRepository.js";
import { joinClash, setClashReady, submitClash } from "../src/services/clashMatchService.js";

test("Clash keeps both submissions, finalizes once, and returns the saved result on retry", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  t.mock.method(pool, "query", (sql, args) => db.query(sql, args));
  t.mock.method(pool, "connect", async () => ({
    query: (sql, args) => db.query(sql, args),
    release() {},
  }));
  const migrations = [
    "create_interviews_table.sql",
    "create_interview_questions_table.sql",
    "create_interview_support_tables.sql",
    "create_clash_tables.sql",
  ];
  for (const file of migrations) {
    const sql = await readFile(new URL(`../src/sql/${file}`, import.meta.url), "utf8");
    await db.exec(sql);
    await db.exec(sql);
  }

  const roomCode = "CLASH-TEST";
  await createClashRoomInDb({
    roomCode, hostUserId: "host", role: "Engineer",
    techStack: "JavaScript", difficulty: "Easy", numQuestions: 1, matchType: "coding",
  });
  const [{ id }] = await saveClashQuestions(roomCode, [
    { id: "model-id", title: "Sum", description: "Add two numbers.", hiddenTestCases: [{ input: "private" }] },
  ]);
  assert.deepEqual((await joinClash(roomCode, { uid: "host" })).questions, []);
  await joinClash(roomCode, { uid: "guest" });
  await assert.rejects(joinClash(roomCode, { uid: "third" }), { status: 403 });
  assert.equal((await setClashReady(roomCode, "host", true)).started, false);
  const start = await setClashReady(roomCode, "guest", true);
  assert.equal(start.started, true);
  assert.equal(String(start.questions[0].id), String(id));
  assert.equal(start.questions[0].hiddenTestCases, undefined);

  const hostAnswers = [{ questionId: id, answerText: "return 1 + 2;" }];
  const guestAnswers = [{ questionId: id, answerText: "console.log(3);" }];
  await assert.rejects(submitClash(roomCode, "third", hostAnswers), { status: 403 });
  assert.equal(await submitClash(roomCode, "host", hostAnswers), null);
  assert.equal((await getClashRoomByCode(roomCode)).status, "in_progress");

  const evaluator = t.mock.method(globalThis, "fetch", async (_url, options) => {
    assert.match(options.body, /return 1 \+ 2/);
    assert.match(options.body, /console\.log\(3\)/);
    const content = JSON.stringify({ player1: { questionScores: [90] }, player2: { questionScores: [80] } });
    return Response.json({ choices: [{ message: { content } }] });
  });
  const result = await submitClash(roomCode, "guest", guestAnswers);
  assert.equal(result.winnerUserId, "host");
  assert.equal((await getClashRoomByCode(roomCode)).status, "completed");
  assert.deepEqual(await submitClash(roomCode, "guest", []), result);
  assert.equal(evaluator.mock.callCount(), 1);

  await db.exec(`
    INSERT INTO interviews (user_id, role, tech_stack, difficulty)
    VALUES ('host', 'Engineer', 'JS', 'Easy'), ('guest', 'Designer', 'CSS', 'Easy');
    INSERT INTO interview_results (interview_id, overall_score) VALUES (1, 70), (2, 85);
  `);
  assert.deepEqual((await getScoreHistory("host")).map((row) => row.overall_score), [70]);
});
