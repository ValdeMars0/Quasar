const express = require("express");
const { db } = require("./db");
const { currentUser } = require("./auth");

const router = express.Router();

function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: "Необходима авторизация" });
  req.user = user;
  next();
}

router.post("/cart/add", requireAuth, (req, res) => {
  const productId = Number(req.body.productId);
  const quantity = Math.max(1, Number(req.body.quantity || 1));

  if (!productId) {
    return res.status(400).json({ error: "Не указан товар" });
  }

  const product = db
    .prepare("SELECT id FROM products WHERE id = ?")
    .get(productId);
  if (!product) {
    return res.status(404).json({ error: "Товар не найден" });
  }

  db.prepare(
    `
    INSERT INTO cart_items (user_id, product_id, quantity)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = quantity + excluded.quantity
  `,
  ).run(req.user.id, productId, quantity);

  res.json({ ok: true });
});

router.delete("/cart/:productId", requireAuth, (req, res) => {
  const productId = Number(req.params.productId);
  db.prepare("DELETE FROM cart_items WHERE user_id = ? AND product_id = ?").run(
    req.user.id,
    productId,
  );
  res.json({ ok: true });
});

router.post("/orders", requireAuth, (req, res) => {
  const deliveryAddress = String(req.body.delivery_address || "").trim();
  const comment = String(req.body.comment || "").trim();
  if (!deliveryAddress) {
    return res.status(400).json({ error: "Укажите адрес доставки" });
  }
  const items = db
    .prepare(
      `
    SELECT ci.product_id, ci.quantity, p.price
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.user_id = ?
  `,
    )
    .all(req.user.id);
  if (!items.length) {
    return res.status(400).json({ error: "Корзина пуста" });
  }
  const totalPrice = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const createdAt = new Date().toISOString();
  const orderResult = db
    .prepare(
      `
    INSERT INTO orders (user_id,  total_price, delivery_address, comment, created_at)
    VALUES (?, ?, ?, ?, ?)
  `,
    )
    .run(req.user.id, totalPrice, deliveryAddress, comment, createdAt);
  const orderId = Number(orderResult.lastInsertRowid);

  const insertItem = db.prepare(
    "INSERT INTO order_items (order_id, product_id, quantity) VALUES (?, ?, ?)",
  );
  for (const item of items) {
    insertItem.run(orderId, item.product_id, item.quantity);
  }
  db.prepare("DELETE FROM cart_items WHERE user_id = ?").run(req.user.id);

  res.status(201).json({ ok: true, orderId });
});

module.exports = router;
