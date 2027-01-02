import pool from "../config/db.js";

export const createClashRoomInDb = async ({
  roomCode,
  hostUserId,
  role,
  techStack,
  difficulty,
  numQuestions,
  proctored = true,
  matchType = "interview",
}, db = pool) => {
  const query = `
    INSERT INTO clash_rooms (room_code, host_user_id, role, tech_stack, difficulty, num_questions, proctored, match_type)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
  `;
  const res = await db.query(query, [
    roomCode,
    hostUserId,
    role,
    techStack,
    difficulty,
    numQuestions,
    Boolean(proctored),
    matchType,
  ]);
  return res.rows[0];
};

export const saveClashQuestions = async (roomCode, questions, db = pool) => {
  const inserted = [];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    let qText = "";
    if (typeof q === "string") {
      qText = q;
    } else if (typeof q === "object" && q !== null) {
      qText = JSON.stringify(q);
    } else {
      qText = String(q || `Question ${i + 1}`);
    }

    const res = await db.query(
      `INSERT INTO clash_questions (room_code, question_text, order_index)
       VALUES ($1, $2, $3) RETURNING *`,
      [roomCode, qText, i + 1]
    );
    inserted.push(res.rows[0]);
  }
  return inserted;
};

export const getClashRoomByCode = async (roomCode, db = pool) => {
  const res = await db.query(`SELECT * FROM clash_rooms WHERE room_code = $1`, [roomCode]);
  return res.rows[0] || null;
};

export const getClashQuestions = async (roomCode, db = pool) => {
  const res = await db.query(
    `SELECT * FROM clash_questions WHERE room_code = $1 ORDER BY order_index ASC`,
    [roomCode]
  );
  return res.rows.map((row) => {
    try {
      if (typeof row.question_text === "string" && (row.question_text.startsWith("{") || row.question_text.startsWith("["))) {
        const parsed = JSON.parse(row.question_text);
        const { hiddenTestCases, ...question } = parsed;
        return { ...question, question_text: question.description, id: row.id };
      }
    } catch (e) {}
    return row;
  });
};

export const addOrUpdateParticipant = async ({
  roomCode,
  userId,
  userName,
  userPicture,
  status = "joined",
}, db = pool) => {
  const query = `
    INSERT INTO clash_participants (room_code, user_id, user_name, user_picture, status)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (room_code, user_id)
    DO UPDATE SET user_name = EXCLUDED.user_name,
                  user_picture = EXCLUDED.user_picture
    RETURNING *
  `;
  const res = await db.query(query, [
    roomCode,
    userId,
    userName || "Anonymous",
    userPicture || "",
    status,
  ]);
  return res.rows[0];
};

export const getClashParticipants = async (roomCode, db = pool) => {
  const res = await db.query(
    `SELECT * FROM clash_participants WHERE room_code = $1 ORDER BY joined_at ASC`,
    [roomCode]
  );
  return res.rows;
};

export const updateParticipantStatus = async (roomCode, userId, status, db = pool) => {
  const res = await db.query(
    `UPDATE clash_participants SET status = $1 WHERE room_code = $2 AND user_id = $3 RETURNING *`,
    [status, roomCode, userId]
  );
  return res.rows[0];
};

export const updateParticipantProgress = async (roomCode, userId, questionIndex, db = pool) => {
  await db.query(
    `UPDATE clash_participants SET current_question_index = $1 WHERE room_code = $2 AND user_id = $3`,
    [questionIndex, roomCode, userId]
  );
};

export const updateClashRoomStatus = async (roomCode, status, db = pool) => {
  const res = await db.query(
    `UPDATE clash_rooms SET status = $1 WHERE room_code = $2 RETURNING *`,
    [status, roomCode]
  );
  return res.rows[0];
};

export const saveClashAnswer = async ({ roomCode, userId, questionId, answerText }, db = pool) => {
  const query = `
    INSERT INTO clash_answers (room_code, user_id, question_id, answer_text)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (room_code, user_id, question_id)
    DO UPDATE SET answer_text = EXCLUDED.answer_text, submitted_at = NOW()
    RETURNING *
  `;
  const res = await db.query(query, [roomCode, userId, questionId, answerText]);
  return res.rows[0];
};

export const getClashAnswersByRoom = async (roomCode, db = pool) => {
  const res = await db.query(
    `SELECT * FROM clash_answers WHERE room_code = $1`,
    [roomCode]
  );
  return res.rows;
};

export const saveClashResult = async ({ roomCode, winnerUserId, evaluationData }, db = pool) => {
  const query = `
    INSERT INTO clash_results (room_code, winner_user_id, evaluation_data)
    VALUES ($1, $2, $3)
    ON CONFLICT (room_code)
    DO UPDATE SET winner_user_id = EXCLUDED.winner_user_id,
                  evaluation_data = EXCLUDED.evaluation_data,
                  created_at = NOW()
    RETURNING *
  `;
  const res = await db.query(query, [
    roomCode,
    winnerUserId,
    JSON.stringify(evaluationData),
  ]);
  return res.rows[0];
};

export const getClashResult = async (roomCode, db = pool) => {
  const res = await db.query(`SELECT * FROM clash_results WHERE room_code = $1`, [roomCode]);
  return res.rows[0] || null;
};
