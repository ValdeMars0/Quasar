const crypto = require("node:crypto");
const { db } = require("./db");

const COOKIE = "sid";
const SESSION_HOURS = 12;

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of String(header).split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function createSession(userId) {
  const token = crypto.randomBytes(24).toString("hex");
  db.prepare(
    "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
  ).run(token, userId, new Date().toISOString());
  return token;
}

function destroySession(token) {
  if (token) db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  const row = db
    .prepare(
      `
    SELECT u.id, u.first_name, u.last_name, u.email, s.created_at AS session_created
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `,
    )
    .get(token);
  if (!row) return null;
  if (
    Date.now() - new Date(row.session_created).getTime() >
    SESSION_HOURS * 3600 * 1000
  ) {
    destroySession(token);
    return null;
  }
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    token,
  };
}

function sessionCookie(token) {
  return `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_HOURS * 3600}`;
}

function clearCookie() {
  return `${COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
}

module.exports = {
  createSession,
  destroySession,
  currentUser,
  sessionCookie,
  clearCookie,
  parseCookies,
};
