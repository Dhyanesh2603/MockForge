import {
  addOrUpdateParticipant, getClashRoomByCode, getClashParticipants,
  getClashQuestions, updateParticipantStatus, updateParticipantProgress,
  updateClashRoomStatus, saveClashAnswer, getClashAnswersByRoom,
  getClashResult, saveClashResult,
} from "../repositories/clashRepository.js";
import withTransaction from "../repositories/withTransaction.js";
import { evaluateClashMatch } from "./clashEvaluationService.js";

function reject(status, message) {
  throw Object.assign(new Error(message), { status });
}

function withRoom(roomCode, run) {
  if (typeof roomCode !== "string" || roomCode.length > 20) reject(400, "Invalid room code.");
  return withTransaction(async (db) => {
    await db.query("SELECT id FROM clash_rooms WHERE room_code = $1 FOR UPDATE", [roomCode]);
    const room = await getClashRoomByCode(roomCode, db);
    if (!room) reject(404, "Clash room not found.");
    const participants = await getClashParticipants(roomCode, db);
    return run(db, room, participants);
  });
}

export function joinClash(roomCode, user) {
  return withRoom(roomCode, async (db, room, participants) => {
    if (!participants.some((p) => p.user_id === user.uid)) {
      if (room.status !== "waiting" || participants.length >= 2) reject(403, "This room is closed.");
      await addOrUpdateParticipant({
        roomCode, userId: user.uid, userName: (user.name || user.email || "Candidate").slice(0, 100),
        userPicture: user.picture || "",
      }, db);
      participants = await getClashParticipants(roomCode, db);
    }
    return { room, participants, questions: room.status === "waiting" ? [] : await getClashQuestions(roomCode, db) };
  });
}

export function setClashReady(roomCode, userId, ready) {
  return withRoom(roomCode, async (db, room, participants) => {
    if (room.status !== "waiting" || !participants.some((p) => p.user_id === userId)) {
      reject(409, "This match is no longer accepting ready updates.");
    }
    await updateParticipantStatus(roomCode, userId, ready === true ? "ready" : "joined", db);
    participants = await getClashParticipants(roomCode, db);
    const started = participants.length === 2 && participants.every((p) => p.status === "ready");
    if (started) room = await updateClashRoomStatus(roomCode, "in_progress", db);
    return { room, participants, started, questions: started ? await getClashQuestions(roomCode, db) : [] };
  });
}

export function setClashProgress(roomCode, userId, questionIndex) {
  return withRoom(roomCode, async (db, room, participants) => {
    if (room.status !== "in_progress" || !participants.some((p) => p.user_id === userId && p.status !== "submitted")) {
      reject(409, "Progress is unavailable.");
    }
    if (!Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex >= room.num_questions) {
      reject(400, "Invalid question index.");
    }
    await updateParticipantProgress(roomCode, userId, questionIndex, db);
  });
}

export async function submitClash(roomCode, userId, answers, onSubmitted = () => {}) {
  const participants = await withRoom(roomCode, async (db, room, roster) => {
    const player = roster.find((p) => p.user_id === userId);
    if (!player) reject(403, "Clash membership required.");
    if (player.status === "submitted") return roster;
    if (room.status !== "in_progress") reject(409, "This match is not in progress.");
    const questions = await getClashQuestions(roomCode, db);
    const ids = new Set(questions.map((q) => String(q.id)));
    if (!Array.isArray(answers) || answers.length > ids.size || answers.some((answer) =>
      !answer || !ids.has(String(answer.questionId)) || typeof answer.answerText !== "string"
    )) reject(400, "Invalid match answers.");

    for (const answer of answers) {
      await saveClashAnswer({ roomCode, userId, questionId: answer.questionId, answerText: answer.answerText }, db);
    }
    await updateParticipantStatus(roomCode, userId, "submitted", db);
    return getClashParticipants(roomCode, db);
  });

  const allSubmitted = participants.length === 2 && participants.every((p) => p.status === "submitted");
  onSubmitted(participants, allSubmitted);
  if (!allSubmitted) return null;

  return withRoom(roomCode, async (db, room) => {
    const existing = await getClashResult(roomCode, db);
    if (existing) return existing.evaluation_data;
    const result = await evaluateClashMatch({
      roomCode, role: room.role, techStack: room.tech_stack, difficulty: room.difficulty,
      matchType: room.match_type, participants,
      questions: await getClashQuestions(roomCode, db),
      answers: await getClashAnswersByRoom(roomCode, db),
    });
    const saved = await saveClashResult({ roomCode, winnerUserId: result.winnerUserId, evaluationData: result }, db);
    await updateClashRoomStatus(roomCode, "completed", db);
    return saved.evaluation_data;
  });
}
