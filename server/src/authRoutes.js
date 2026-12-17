const express = require("express");
const { db } = require("./db");
const { hashPassword, verifyPassword } = require("./password");
const {
  createSession,
  destroySession,
  currentUser,
  sessionCookie,
  clearCookie,
  parseCookies,
} = require("./auth");

const router = express.Router();

router.post("/register", (req, res) => {
  const { first_name, last_name, email, password } = req.body;

  if (!first_name || !last_name || !email || !password) {
    return res
      .status(400)
      .json({ error: "Заполните имя, фамилию, email и пароль" });
  }
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(email.trim().toLowerCase());
  if (existing) {
    return res
      .status(409)
      .json({ error: "Пользователь с таким email уже зарегистрирован" });
  }
  const passwordHash = hashPassword(String(password));
  const result = db
    .prepare(
      `
    INSERT INTO users (first_name, last_name, email, password_hash, created_at)
    VALUES (?, ?, ?, ?, ?)
  `,
    )
    .run(
      first_name.trim(),
      last_name.trim(),
      email.trim(),
      passwordHash,
      new Date().toISOString(),
    );

  const userId = Number(result.lastInsertRowid);
  const token = createSession(userId);
  res.setHeader("Set-Cookie", sessionCookie(token));

  res.status(201).json({
    user: {
      id: userId,
      firstName: first_name.trim(),
      lastName: last_name.trim(),
      email: email.trim(),
    },
  });
});

router.post("/login", (req, res) => {
  const email = String(req.body.email || "").trim();
  const password = String(req.body.password || "");

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: "Неверный email или пароль" });
  }
  const token = createSession(user.id);
  res.setHeader("Set-Cookie", sessionCookie(token));
  res.json({
    user: {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
    },
  });
});

router.post("/logout", (req, res) => {
  const token = parseCookies(req.headers.cookie).sid;
  destroySession(token);
  res.setHeader("Set-Cookie", clearCookie());
  res.json({ ok: true });
});

router.get("/profile", (req, res) => {
  const user = currentUser(req);
  if (!user) {
    return res.status(401).json({ error: "Не авторизован" });
  }

  res.json({
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    },
  });
});

module.exports = router;
