document.addEventListener("DOMContentLoaded", () => {
  // Добавление товара
  const cartForms = document.querySelectorAll('form[method="POST"]');

  cartForms.forEach((form) => {
    const productInput = form.querySelector('input[name="productId"]');
    if (!productInput) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const productId = Number(productInput.value);
      try {
        const response = await fetch("/api/cart/add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, quantity: 1 }),
        });

        if (response.status === 401) {
          alert("Чтобы добавить товар в корзину, войдите в аккаунт");
          window.location.href = "/login";
          return;
        }
        if (!response.ok) {
          const err = await response.json();
          alert(err.error || "Ошибка при добавлении в корзину");
          return;
        }
        const btn = form.querySelector('button[type="submit"]');
        const originalText = btn.textContent;
        btn.textContent = "Добавлено";
        btn.classList.replace("btn-primary", "btn-success");
        setTimeout(() => {
          btn.textContent = originalText;
          btn.classList.replace("btn-success", "btn-primary");
        }, 1200);
      } catch (error) {
        console.error("Ошибка сети:", error);
      }
    });
  });

  // Вход в акк
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(loginForm);
      const data = Object.fromEntries(formData.entries());
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();
      if (response.ok) {
        window.location.href = "/";
      } else {
        alert(result.error || "Неверный email или пароль");
      }
    });
  }

  // Регистрация
  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(registerForm);
      const data = Object.fromEntries(formData.entries());

      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();
      if (response.ok) {
        window.location.href = "/";
      } else {
        alert(result.error || "Ошибка регистрации");
      }
    });
  }

  // Выход из акккаунта
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await fetch("/api/logout", { method: "POST" });
      window.location.href = "/";
    });
  }

  //  Удаление товаров
  document.querySelectorAll(".delete-cart-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const productId = form.dataset.productId;
      const response = await fetch(`/api/cart/${productId}`, {
        method: "DELETE",
      });
      if (response.ok) {
        window.location.reload();
      } else {
        alert("Не удалось удалить товар");
      }
    });
  });

  // Оформление заказа
  const checkoutForm = document.getElementById("checkoutForm");
  if (checkoutForm) {
    checkoutForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(checkoutForm).entries());
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (response.ok) {
        alert(`Заказ успешно оформлен!`);
        window.location.href = "/profile";
      } else {
        alert(result.error || "Ошибка при оформлении заказа");
      }
    });
  }
});
