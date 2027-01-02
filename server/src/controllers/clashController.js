import { randomInt } from "node:crypto";
import withTransaction from "../repositories/withTransaction.js";
import { generateInterviewQuestions, generateCodingChallenge } from "../services/aiService.js";
import {
  createClashRoomInDb,
  saveClashQuestions,
  getClashRoomByCode,
  getClashQuestions,
  addOrUpdateParticipant,
  getClashParticipants,
  getClashResult,
} from "../repositories/clashRepository.js";
import { submitClash } from "../services/clashMatchService.js";

// Helper to generate 6-character uppercase room codes (e.g. "CLASH-78A")
function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(randomInt(chars.length));
  }
  return `CLASH-${code}`;
}

export const createClashRoom = async (req, res) => {
  try {
    const { role, techStack, difficulty, numQuestions = 3, proctored = true, matchType = "interview" } = req.body;
    const hostUserId = req.user.uid;

    if (![role, techStack, difficulty].every((value) => typeof value === "string" && value.trim()) ||
        role.length > 100 || techStack.length > 100 || difficulty.length > 50 ||
        !["interview", "coding"].includes(matchType) ||
        !Number.isInteger(Number(numQuestions)) || Number(numQuestions) < 1 || Number(numQuestions) > 10) {
      return res.status(400).json({ message: "Invalid match settings" });
    }

    const roomCode = generateRoomCode();
    // Generate shared questions for both candidates
    let rawQuestions = [];
    if (matchType === "coding") {
      rawQuestions = await generateCodingChallenge({
        topic: techStack || role,
        difficulty,
        numQuestions: Number(numQuestions) || 3,
      });
    } else {
      rawQuestions = await generateInterviewQuestions({
        role,
        techStack,
        difficulty,
        numQuestions: Number(numQuestions) || 3,
      });
    }

    const room = await withTransaction(async (db) => {
      const room = await createClashRoomInDb({
        roomCode,
        hostUserId,
        role,
        techStack,
        difficulty,
        numQuestions: rawQuestions.length,
        proctored: Boolean(proctored),
        matchType,
      }, db);
      await saveClashQuestions(roomCode, rawQuestions, db);
      await addOrUpdateParticipant({
        roomCode,
        userId: hostUserId,
        userName: (req.user.name || req.user.email || "Host Candidate").slice(0, 100),
        userPicture: req.user.picture || "",
      }, db);
      return room;
    });

    return res.status(201).json({
      message: "Clash room created successfully",
      roomCode,
      room,
    });
  } catch (error) {
    console.error("Create Clash Room Error:", error);
    return res.status(500).json({ message: "Failed to create clash room" });
  }
};

export const getClashRoomDetails = async (req, res) => {
  try {
    const { roomCode } = req.params;
    const room = await getClashRoomByCode(roomCode);

    if (!room) {
      return res.status(404).json({ message: "Clash room not found" });
    }

    const participants = await getClashParticipants(roomCode);
    const isMember = participants.some((p) => p.user_id === req.user.uid);
    if (!isMember && (room.status !== "waiting" || participants.length >= 2)) {
      return res.status(403).json({ message: "This room is closed." });
    }
    const questions = isMember && room.status !== "waiting" ? await getClashQuestions(roomCode) : [];
    return res.status(200).json({
      room,
      questions,
      participants,
    });
  } catch (error) {
    console.error("Get Clash Room Error:", error);
    return res.status(500).json({ message: "Failed to fetch clash room details" });
  }
};

export const submitClashAnswers = async (req, res) => {
  try {
    const { roomCode } = req.params;
    const namespace = req.app.get("clashNamespace");
    const result = await submitClash(roomCode, req.user.uid, req.body?.answers, (participants, allSubmitted) => {
      namespace?.to(roomCode).emit("participant_submitted", { userId: req.user.uid, participants });
      if (allSubmitted) namespace?.to(roomCode).emit("evaluating_match", { message: "Evaluating match..." });
    });
    if (result) namespace?.to(roomCode).emit("match_completed", { result });
    return res.status(result ? 200 : 202).json({ result });
  } catch (error) {
    if (!error.status) console.error("Submit Clash Answers Error:", error);
    return res.status(error.status || 500).json({ message: error.status ? error.message : "Failed to submit clash answers" });
  }
};

export const getClashMatchResult = async (req, res) => {
  try {
    const { roomCode } = req.params;
    const participants = await getClashParticipants(roomCode);
    if (!participants.some((p) => p.user_id === req.user.uid)) {
      return res.status(403).json({ message: "Clash membership required." });
    }
    const resultRow = await getClashResult(roomCode);

    if (!resultRow) {
      return res.status(404).json({ message: "Clash result not found yet" });
    }

    return res.status(200).json({
      roomCode,
      winnerUserId: resultRow.winner_user_id,
      result: resultRow.evaluation_data,
    });
  } catch (error) {
    console.error("Get Clash Result Error:", error);
    return res.status(500).json({ message: "Failed to fetch clash result" });
  }
};
