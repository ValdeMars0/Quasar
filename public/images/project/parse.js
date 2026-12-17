(async () => {
  const catalogName = "televisions"; // <-- МЕНЯЙТЕ ЭТО ИМЯ: phones, tablets, headphones, laptops, computers, televisions
  const limit = 7;

  const cards = Array.from(document.querySelectorAll(".catalog-product")).slice(
    0,
    limit,
  );
  const items = [];

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const safeName = (str) =>
    str
      .replace(/[\\/*?:"<>|]/g, "")
      .replace(/\s+/g, "_")
      .slice(0, 50);

  console.log(
    `Начинаю сбор ${cards.length} товаров для категории "${catalogName}"...`,
  );

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const linkEl = card.querySelector("a.catalog-product__name");
    const priceEl = card.querySelector(".product-buy__price");
    const imgEl = card.querySelector(".catalog-product__image-link img");

    if (!linkEl) continue;

    const url = linkEl.href;
    const rawTitle = linkEl.innerText.trim();
    const title = rawTitle.replace(/\s*\[.*?\]$/, "").trim();
    const price = priceEl
      ? parseInt(priceEl.innerText.replace(/\D/g, ""), 10) || 0
      : 0;
    const imgUrl = imgEl
      ? imgEl.getAttribute("src") || imgEl.getAttribute("data-src") || ""
      : "";

    console.log(`[${i + 1}/${cards.length}] Открываю вкладку товара: ${title}`);

    let description = "";
    const specs = {};

    try {
      // Открываем карточку товара в новой вкладке, чтобы выполнился JS сайта
      const tab = window.open(url, "_blank");
      if (!tab) {
        console.error(
          "Браузер заблокировал открытие вкладки! Разрешите всплывающие окна (Pop-ups) для dns-shop.ru в адресной строке.",
        );
        break;
      }

      // Ждем 3.5 секунды, пока страница и характеристики полностью прогрузятся
      await sleep(3500);

      const doc = tab.document;

      // Достаем описание
      const descEl = doc.querySelector(".product-card-description-text");
      if (descEl) description = descEl.innerText.trim();

      // Достаем характеристики (ищем по актуальным классам таблицы DNS)
      const rows = doc.querySelectorAll(".product-characteristics__spec");
      rows.forEach((row) => {
        const k = row
          .querySelector(".product-characteristics__spec-title")
          ?.innerText.replace(":", "")
          .trim();
        const v = row
          .querySelector(".product-characteristics__spec-value")
          ?.innerText.trim();
        if (k && v) {
          specs[k] = v;
        }
      });

      // Закрываем вкладку товара
      tab.close();
    } catch (e) {
      console.warn(`Ошибка при сборе деталей для ${title}`, e);
    }

    console.log(`   -> Собрано характеристик: ${Object.keys(specs).length}`);

    // Скачиваем картинку
    let imageLocalPath = "";
    if (imgUrl && imgUrl.startsWith("http")) {
      try {
        const imgRes = await fetch(imgUrl);
        const blob = await imgRes.blob();
        const ext = imgUrl.split(".").pop().split("?")[0] || "jpg";
        const fileName = `${catalogName}__${safeName(title)}.${ext}`;

        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        a.click();

        imageLocalPath = `${catalogName}/${safeName(title)}.${ext}`;
      } catch (e) {
        console.warn(`Не удалось скачать фото для ${title}`, e);
      }
    }

    items.push({
      catalog: catalogName,
      title: title,
      description: description,
      price: price,
      specs: specs,
      image: imageLocalPath,
    });

    await sleep(1000 + Math.random() * 1000);
  }

  // Скачиваем JSON категории
  const jsonBlob = new Blob([JSON.stringify(items, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(jsonBlob);
  a.download = `${catalogName}.json`;
  a.click();

  console.log("Готово! Проверьте папку Загрузки.");
})();
