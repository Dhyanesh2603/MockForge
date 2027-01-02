import { readFile } from "node:fs/promises";
import pool from "./config/db.js";

const files = [
  "create_interviews_table.sql",
  "create_interview_questions_table.sql",
  "create_interview_support_tables.sql",
  "create_clash_tables.sql",
];

try {
  const statements = await Promise.all(files.map((file) =>
    readFile(new URL(`./sql/${file}`, import.meta.url), "utf8")
  ));
  await pool.query(statements.join("\n"));
  console.log("Database schema is up to date.");
} finally {
  await pool.end();
}
