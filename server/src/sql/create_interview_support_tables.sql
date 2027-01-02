CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  firebase_uid VARCHAR(255) UNIQUE NOT NULL,
  name TEXT,
  email TEXT,
  profile_picture TEXT
);

ALTER TABLE interviews ADD COLUMN IF NOT EXISTS proctored BOOLEAN DEFAULT true;

CREATE TABLE IF NOT EXISTS interview_answers (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES interview_questions(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS interview_results (
  id SERIAL PRIMARY KEY,
  interview_id INTEGER NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
  overall_score INTEGER NOT NULL,
  strengths TEXT,
  weaknesses TEXT,
  feedback TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE interview_results ADD COLUMN IF NOT EXISTS evaluation_data JSONB DEFAULT '{}';
