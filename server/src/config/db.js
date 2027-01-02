import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const { DATABASE_URL, DATABASE_CA_CERT } = process.env;

const url = DATABASE_URL ? new URL(DATABASE_URL) : undefined;
const tlsMode = url?.searchParams.get("sslmode") ?? process.env.PGSSLMODE;
const useTls = Boolean(DATABASE_CA_CERT || (tlsMode && tlsMode !== "disable") || url?.searchParams.get("ssl") === "true");

// Configure TLS here so connection-string flags cannot override certificate verification.
for (const key of ["sslmode", "ssl", "sslcert", "sslkey", "sslrootcert", "uselibpqcompat"]) {
  url?.searchParams.delete(key);
}

const pool = new Pool({
  connectionString: url?.toString(),
  ssl: useTls ? {
    rejectUnauthorized: true,
    ...(DATABASE_CA_CERT && { ca: DATABASE_CA_CERT.replace(/\\n/g, "\n") }),
  } : false,
});

export default pool;
