import { createInterview, getUserInterviews } from "../repositories/interviewRepository.js";
import { saveInterviewQuestions } from "../repositories/questionRepository.js";
import { generateInterviewQuestions } from "../services/aiService.js";
import withTransaction from "../repositories/withTransaction.js";

export const createInterviewSession = async (req, res) => {
  try {
    const {
      role, techStack, difficulty,
      numQuestions = 10,
      experience = "", interviewType = "",
      focusAreas = "", targetCompany = "",
      jobDescription = "", additionalContext = "",
      proctored = true,
    } = req.body;

    if (![role, techStack, difficulty].every((value) => typeof value === "string" && value.trim()))
      return res.status(400).json({ message: "role, techStack and difficulty are required" });

    const questions = await generateInterviewQuestions({
      role, techStack, difficulty,
      numQuestions: Number(numQuestions),
      experience, interviewType, focusAreas,
      targetCompany, jobDescription, additionalContext,
    });

    const interview = await withTransaction(async (db) => {
      const created = await createInterview({
        userId: req.user.uid, role, techStack, difficulty, proctored: Boolean(proctored),
      }, db);
      await saveInterviewQuestions(created.id, questions, db);
      return created;
    });

    return res.status(201).json({ message: "Created", interview, questions });
  } catch (err) {
    console.error("CREATE INTERVIEW ERROR:", err);
    return res.status(err.status || 502).json({ message: err.status ? err.message : "Could not create interview." });
  }
};

export const fetchUserInterviews = async (req, res) => {
  try {
    const interviews = await getUserInterviews(req.user.uid);
    return res.status(200).json({ interviews });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
