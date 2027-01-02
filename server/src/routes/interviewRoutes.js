import limitAiRequests from "../middleware/limitAiRequests.js";
import { getScoreHistory } from "../repositories/resultRepository.js";
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  createInterviewSession,
  fetchUserInterviews,
} from "../controllers/interviewController.js";

import {
  getInterviewDetails,
} from "../controllers/interviewDetailsController.js";

import {
  generateCodingChallenge,
  generateAdaptiveNextQuestion,
  generateSwotAnalysis,
} from "../services/aiService.js";

const router = express.Router();

router.post(
  "/",
  authMiddleware,
  limitAiRequests,
  createInterviewSession
);

router.get(
  "/",
  authMiddleware,
  fetchUserInterviews
);

router.post("/coding/generate", authMiddleware, limitAiRequests, async (req, res) => {
  try {
    const { topic, difficulty, numQuestions } = req.body;
    const challenges = await generateCodingChallenge({ topic, difficulty, numQuestions });
    res.json({ success: true, challenges });
  } catch (err) {
    console.error("Generate coding route error:", err);
    res.status(err.status || 502).json({ message: err.status ? err.message : "Failed to generate AI coding challenge." });
  }
});

// POST /adaptive/next - Generates next adaptive question based on response depth
router.post("/adaptive/next", authMiddleware, limitAiRequests, async (req, res) => {
  try {
    const { topic, history, roleRubric } = req.body;
    if (typeof topic !== "string" || !topic.trim() || !Array.isArray(history) || history.length > 30) {
      return res.status(400).json({ message: "Invalid topic or interview history." });
    }
    const result = await generateAdaptiveNextQuestion({ topic, history, roleRubric });
    res.json({ success: true, ...result });
  } catch (err) {
    console.error("Adaptive next error:", err);
    res.status(500).json({ error: "Failed to generate next adaptive question." });
  }
});

// POST /adaptive/evaluate - Generates SWOT Analysis & Role Rubric Scores
router.post("/adaptive/evaluate", authMiddleware, limitAiRequests, async (req, res) => {
  try {
    const { topic, qnaPairs, roleRubric } = req.body;
    if (typeof topic !== "string" || !topic.trim() || !Array.isArray(qnaPairs) || qnaPairs.length > 30) {
      return res.status(400).json({ message: "Invalid topic or interview answers." });
    }
    const swotReport = await generateSwotAnalysis({ topic, qnaPairs, roleRubric });
    res.json({ success: true, swotReport });
  } catch (err) {
    console.error("SWOT evaluation error:", err);
    res.status(500).json({ error: "Failed to generate SWOT analysis report." });
  }
});

router.get("/analytics/history", authMiddleware, async (req, res) => {
  const sessions = await getScoreHistory(req.user.uid);
  res.json({ success: true, analytics: { sessions } });
});

router.get(
  "/:id",
  authMiddleware,
  getInterviewDetails
);

export default router;