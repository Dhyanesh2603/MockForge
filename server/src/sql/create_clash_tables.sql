CREATE TABLE IF NOT EXISTS clash_rooms (
  id BIGSERIAL PRIMARY KEY,
  room_code VARCHAR(20) UNIQUE NOT NULL,
  host_user_id VARCHAR(100) NOT NULL,
  role VARCHAR(100) NOT NULL,
  tech_stack VARCHAR(100) NOT NULL,
  difficulty VARCHAR(50) NOT NULL,
  num_questions INT DEFAULT 3,
  proctored BOOLEAN DEFAULT true,
  status VARCHAR(20) DEFAULT 'waiting', -- 'waiting', 'in_progress', 'completed'
  created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE clash_rooms ADD COLUMN IF NOT EXISTS proctored BOOLEAN DEFAULT true;
ALTER TABLE clash_rooms ADD COLUMN IF NOT EXISTS match_type VARCHAR(50) DEFAULT 'interview';

CREATE TABLE IF NOT EXISTS clash_questions (
  id BIGSERIAL PRIMARY KEY,
  room_code VARCHAR(20) REFERENCES clash_rooms(room_code) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  order_index INT NOT NULL
);

CREATE TABLE IF NOT EXISTS clash_participants (
  id BIGSERIAL PRIMARY KEY,
  room_code VARCHAR(20) REFERENCES clash_rooms(room_code) ON DELETE CASCADE,
  user_id VARCHAR(100) NOT NULL,
  user_name VARCHAR(100) NOT NULL,
  user_picture TEXT DEFAULT '',
  status VARCHAR(20) DEFAULT 'joined', -- 'joined', 'ready', 'submitted'
  current_question_index INT DEFAULT 0,
  score INT DEFAULT 0,
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(room_code, user_id)
);

CREATE TABLE IF NOT EXISTS clash_answers (
  id BIGSERIAL PRIMARY KEY,
  room_code VARCHAR(20) REFERENCES clash_rooms(room_code) ON DELETE CASCADE,
  user_id VARCHAR(100) NOT NULL,
  question_id BIGINT NOT NULL,
  answer_text TEXT NOT NULL,
  submitted_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(room_code, user_id, question_id)
);

CREATE TABLE IF NOT EXISTS clash_results (
  id BIGSERIAL PRIMARY KEY,
  room_code VARCHAR(20) UNIQUE REFERENCES clash_rooms(room_code) ON DELETE CASCADE,
  winner_user_id VARCHAR(100), -- NULL if tie
  evaluation_data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);
