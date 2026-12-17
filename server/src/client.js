const express = require("express");
const path = require("path");
const { db } = require("./db");
const router = express.Router();

const PUBLIC_DIR = path.join(__dirname, "..", "..", "public");

//главная страница
router.get("/", (req, res) => {
  res.render("index", {});
});
//корзина
router.get("/cart", (req, res) => {
  if (!res.locals.user) {
    return res.redirect("/login");
  }
  const products = db
    .prepare(
      `
    SELECT p.*, c.title AS catalog, ci.quantity, (p.price * ci.quantity) AS subtotal
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    JOIN catalogs c ON p.catalog_id = c.id
    WHERE ci.user_id = ?
  `,
    )
    .all(res.locals.user.id);
  const totalPrice = products.reduce((sum, p) => sum + p.subtotal, 0);
  res.render("cart", { products, totalPrice });
});
//профиль
router.get("/profile", (req, res) => {
  if (!res.locals.user) {
    return res.redirect("/login");
  }
  res.render("profile", {});
});
//вход в акк
router.get("/login", (req, res) => {
  if (res.locals.user) return res.redirect("/profile");
  res.sendFile(path.join(PUBLIC_DIR, "enter-page.html"));
});
//регистрация
router.get("/register", (req, res) => {
  if (res.locals.user) return res.redirect("/profile");
  res.sendFile(path.join(PUBLIC_DIR, "register-page.html"));
});
router.get("/project", (req, res) => {
  res.render("project", {});
});
// страница каталога
router.get("/:catalog", (req, res) => {
  const { catalog } = req.params;
  const catalogData = db
    .prepare("SELECT * FROM catalogs WHERE title = ?")
    .get(catalog);

  if (!catalogData) {
    return res.status(404).send("Каталог не найден");
  }

  const products = db
    .prepare(
      `
    SELECT p.*, c.title AS catalog
    FROM products p
    JOIN catalogs c ON p.catalog_id = c.id
    WHERE p.catalog_id = ?
  `,
    )
    .all(catalogData.id);
  res.render("catalog", { catalogData, products });
});
// старница товара
router.get("/:catalog/:id", (req, res) => {
  const { catalog, id } = req.params;
  const product = db
    .prepare(
      `
    SELECT p.*, c.title AS catalog
    FROM products p
    JOIN catalogs c ON p.catalog_id = c.id
    WHERE c.title = ? AND p.id = ?
  `,
    )
    .get(catalog, id);

  if (!product) {
    return res.status(404).send("Товар не найден");
  }

  product.specs = JSON.parse(product.specs);
  res.render("product", { product });
});

module.exports = router;
