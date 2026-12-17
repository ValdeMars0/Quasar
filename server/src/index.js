const express = require("express");
const path = require("path");
const hbs = require("hbs");
const { currentUser } = require("./auth");
const authRoutes = require("./authRoutes");
const orderRoutes = require("./orderRoutes");
const appRoutes = require("./client");
const { seed } = require("./seed");

const app = express();
const port = Number(process.env.PORT || 3000);
const created = seed();

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "..", "public")));

app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "..", "views"));
app.set("view options", { layout: "layouts/main" });
hbs.registerPartials(path.join(__dirname, "..", "views", "partials"));

app.use((req, res, next) => {
  const user = currentUser(req);
  res.locals.user = user;
  if (user) {
    const first = user.firstName?.[0]?.toUpperCase() || "";
    const last = user.lastName?.[0]?.toUpperCase() || "";
    res.locals.userInitials = `${first}${last}` || "?";
  } else {
    res.locals.userInitials = null;
  }
  next();
});

app.use("/api", authRoutes);
app.use("/api", orderRoutes);
app.use("/", appRoutes);

app.listen(port, () => {
  console.log(`Сервер запущен: http://localhost:${port}`);
  if (created) {
    console.log("База данных заполнена.");
  }
});
