const DETECTED_SITE_BASE_PATH = (() => {
  if (typeof document === "undefined" || !document.currentScript?.src) {
    return null;
  }

  try {
    const scriptRootUrl = new URL("../", document.currentScript.src);
    return scriptRootUrl.pathname.endsWith("/")
      ? scriptRootUrl.pathname
      : `${scriptRootUrl.pathname}/`;
  } catch {
    return null;
  }
})();

function getSiteBasePath() {
  if (typeof window === "undefined") return "/";

  if (DETECTED_SITE_BASE_PATH) {
    return DETECTED_SITE_BASE_PATH;
  }

  if (/github\.io$/i.test(window.location.hostname)) {
    const segments = window.location.pathname.split("/").filter(Boolean);
    if (segments.length > 0) {
      return `/${segments[0]}/`;
    }
  }

  return "/";
}

function toSitePath(path = "") {
  const normalizedPath = String(path).replace(/^\/+/, "");
  const basePath = getSiteBasePath();
  return normalizedPath ? `${basePath}${normalizedPath}` : basePath;
}

function resolveAssetPath(assetPath = "") {
  const normalizedAssetPath = String(assetPath).trim();
  if (!normalizedAssetPath) return "";

  if (
    /^(?:[a-z]+:)?\/\//i.test(normalizedAssetPath) ||
    /^(data:|blob:)/i.test(normalizedAssetPath)
  ) {
    return normalizedAssetPath;
  }

  if (normalizedAssetPath.startsWith("/")) {
    return toSitePath(normalizedAssetPath.slice(1));
  }

  return normalizedAssetPath;
}

function isProductAvailable(product) {
  return Boolean(product) && product.isAvailable !== false;
}

function getAvailableProducts() {
  return products.filter(isProductAvailable);
}

function getProductGalleryImages(product) {
  if (!product || typeof product !== "object") return [];

  const galleryImages = Array.isArray(product.galleryImages)
    ? product.galleryImages.filter(
        (imagePath) => typeof imagePath === "string" && imagePath.trim(),
      )
    : [];

  if (galleryImages.length > 0) return galleryImages;

  return typeof product.mainImage === "string" && product.mainImage.trim()
    ? [product.mainImage]
    : [];
}

function buildProductImagePlaceholderMarkup(product, modifierClass = "") {
  const classNames = ["product-image-placeholder", modifierClass]
    .filter(Boolean)
    .join(" ");

  return `<div class="${classNames}" role="img" aria-label="${product.model} ${product.color} — zdjęcie do uzupełnienia"><span>Zdjęcie w przygotowaniu</span></div>`;
}

function buildProductCardImageMarkup(product) {
  const imagePath =
    (typeof product.mainImage === "string" && product.mainImage.trim()
      ? product.mainImage
      : "") || getProductGalleryImages(product)[0];

  if (!imagePath) return buildProductImagePlaceholderMarkup(product);

  return `<img src="${resolveAssetPath(imagePath)}" alt="${product.model} ${product.color}">`;
}

function buildProductPriceMarkup(product) {
  const hasDiscountedPrice =
    Number.isFinite(product.price) &&
    Number.isFinite(product.regularPrice) &&
    product.regularPrice > product.price;

  if (!hasDiscountedPrice) {
    return `<span class="price">${product.price} zł</span>`;
  }

  return `
    <span class="product-prices">
      <del class="regular-price"><span class="visually-hidden">Cena regularna: </span>${product.regularPrice} zł</del>
      <span class="price"><span class="visually-hidden">Cena promocyjna: </span>${product.price} zł</span>
    </span>
  `;
}

function getProductAvailabilityLabel(product) {
  if (!isProductAvailable(product)) {
    // Jeśli produkt jest niedostępny, sprawdzamy czy na stałe, czy chwilowo
    return product.isPermanentlyUnavailable === true ? "niedostępna" : "chwilowo niedostępna";
  }
  return product.isLastItems === true ? "ostatnie sztuki" : "dostępna";
}

function buildBuyButtonMarkup(product) {
  if (!isProductAvailable(product)) {
    return '<span class="buy-button is-disabled" aria-disabled="true">KUP</span>';
  }

  return `<a href="${toSitePath("zamowienie/")}?slug=${encodeURIComponent(product.slug)}" class="buy-button" data-buy-slug="${product.slug}">KUP</a>`;
}

// Renderowanie listy modeli
// Renderowanie listy modeli z podziałem wierszy dla Faworytek
function renderModels() {
  const container = document.getElementById("modelsContainer");
  const productsByModel = getProductsByModel();
  if (!isPralinkiPublicLaunchEnabled()) {
    delete productsByModel.Pralinka;
  }
  const modelDescriptions = {
    Faworyta:
      "Duża, wyrazista torba typu statement, która pomieści wszystkie Twoje historie i zdefiniuje każdą stylizację.",
    Faworytka:
      "Mniejsza siostra FAWORYTY, to ten sam silny charakter, ale w bardziej kompaktowym rozmiarze.",
    Pralinka:
      "To najmniejsza i najsłodsza spośród naszych modeli.",
  };

  container.innerHTML = "";

  Object.entries(productsByModel).forEach(([model, items]) => {
    // Tworzymy sekcję modelu
    const section = document.createElement("section");
    section.className = "model-section";

    // Tytuł modelu
    const title = document.createElement("div");
    title.className = "model-title";
    title.innerHTML = `<span class="label">model</span><span class="name">${model}</span>`;
    section.appendChild(title);

    const description = modelDescriptions[model];
    if (description) {
      const intro = document.createElement("p");
      intro.className = "model-intro";
      intro.textContent = description;
      section.appendChild(intro);
    }

    // --- KLUCZOWA ZMIANA STRUCTURALNA DLA FAWORYTEK ---
    if (model === 'Faworytka' && items.length === 5) {
      // Tworzymy dwa osobne kontenery (DIVE-y) jako wiersze
      const row1 = document.createElement("div");
      row1.className = "products-grid faworytka-row-first"; // DODAJEMY TĘ KLASĘ ZAMIAST STYLU INLINE

      const row2 = document.createElement("div");
      row2.className = "products-grid";

      items.forEach((product, index) => {
        const productCard = document.createElement("a");
        const isUnavailable = !isProductAvailable(product);
        const isLast = isProductAvailable(product) && product.isLastItems === true;

        let cardClass = "product-card";
        if (isUnavailable) cardClass += " is-unavailable";
        if (isLast) cardClass += " is-last-items";
        productCard.className = cardClass;

        productCard.href = `${toSitePath("produkt/")}?slug=${encodeURIComponent(product.slug)}`;
        productCard.dataset.productSlug = product.slug;

        const badgeText = product.isPermanentlyUnavailable === true ? "niedostępna" : "chwilowo niedostępna";

        productCard.innerHTML = `
          <div class="image-wrapper">
            ${buildProductCardImageMarkup(product)}
            ${isUnavailable ? `<span class="product-unavailable-badge">${badgeText}</span>` : ""}
          </div>
          <div class="product-info">
            <span class="color-label">kolor</span>
            <span class="color-name">${product.color}</span>
            ${buildProductPriceMarkup(product)}
          </div>
        `;

        // Pierwsze dwa produkty (indeksy 0, 1) trafiają do pierwszego rzędu
        if (index < 2) {
          row1.appendChild(productCard);
        } else {
          // Pozostałe trzy produkty (indeksy 2, 3, 4) trafiają do drugiego rzędu
          row2.appendChild(productCard);
        }
      });

      section.appendChild(row1);
      section.appendChild(row2);

    } else {
      // STANDARDOWE RENDEROWANIE (Dla dużych FAWORYT i wszystkich innych modeli)
      const grid = document.createElement("div");
      grid.className = "products-grid";

      items.forEach((product) => {
        const productCard = document.createElement("a");
        const isUnavailable = !isProductAvailable(product);
        const isLast = isProductAvailable(product) && product.isLastItems === true;

        let cardClass = "product-card";
        if (isUnavailable) cardClass += " is-unavailable";
        if (isLast) cardClass += " is-last-items";
        productCard.className = cardClass;

        productCard.href = `${toSitePath("produkt/")}?slug=${encodeURIComponent(product.slug)}`;
        productCard.dataset.productSlug = product.slug;

        const badgeText = product.isPermanentlyUnavailable === true ? "niedostępna" : "chwilowo niedostępna";

        productCard.innerHTML = `
          <div class="image-wrapper">
            ${buildProductCardImageMarkup(product)}
            ${isUnavailable ? `<span class="product-unavailable-badge">${badgeText}</span>` : ""}
          </div>
          <div class="product-info">
            <span class="color-label">kolor</span>
            <span class="color-name">${product.color}</span>
            ${buildProductPriceMarkup(product)}
          </div>
        `;

        grid.appendChild(productCard);
      });

      section.appendChild(grid);
    }

    container.appendChild(section);
  });
}

function getOrderProductLabel(product) {
  return `${product.model} ${product.color}`.toUpperCase();
}

function getOrderSeedProduct() {
  const urlParams = new URLSearchParams(window.location.search);
  const slug = urlParams.get("slug");
  if (!slug) return null;

  const product = getProductBySlug(slug);
  return isProductAvailable(product) ? product : null;
}

const ORDER_FORM_DRAFT_STORAGE_KEY = "cemborka-order-form-draft";
const ORDER_FORM_FRESH_SEED_STORAGE_KEY = "cemborka-order-fresh-seed";
const PRALINKI_INVITE_ACCESS_STORAGE_KEY = "cemborka-pralinki-invite-access";
const PRODUCT_ENTRY_SOURCE_STORAGE_KEY = "cemborka-product-entry-source";

function canUseSessionStorage() {
  try {
    return (
      typeof window !== "undefined" &&
      typeof window.sessionStorage !== "undefined"
    );
  } catch {
    return false;
  }
}

function isPralinkiPublicLaunchEnabled() {
  return (
    typeof PRALINKI_PUBLIC_LAUNCH !== "undefined" &&
    PRALINKI_PUBLIC_LAUNCH === true
  );
}

function markPralinkiInviteAccess() {
  if (!canUseSessionStorage()) return;

  try {
    window.sessionStorage.setItem(PRALINKI_INVITE_ACCESS_STORAGE_KEY, "true");
  } catch {
    // Ignorujemy błąd zapisu w sessionStorage.
  }
}

function hasStoredPralinkiInviteAccess() {
  if (!canUseSessionStorage()) return false;

  try {
    return (
      window.sessionStorage.getItem(PRALINKI_INVITE_ACCESS_STORAGE_KEY) ===
      "true"
    );
  } catch {
    return false;
  }
}

function setProductEntrySource(source) {
  if (!canUseSessionStorage()) return;

  try {
    window.sessionStorage.setItem(PRODUCT_ENTRY_SOURCE_STORAGE_KEY, source);
  } catch {
    // Ignorujemy błąd zapisu w sessionStorage.
  }
}

function getProductEntrySource() {
  if (!canUseSessionStorage()) return "";

  try {
    return (
      window.sessionStorage.getItem(PRODUCT_ENTRY_SOURCE_STORAGE_KEY) || ""
    );
  } catch {
    return "";
  }
}

function canIncludePralinkiInOrder(seedProduct = getOrderSeedProduct()) {
  return (
    isPralinkiPublicLaunchEnabled() ||
    seedProduct?.model === "Pralinka" ||
    hasStoredPralinkiInviteAccess()
  );
}

function getOrderAllowedProducts(seedProduct = getOrderSeedProduct()) {
  const includePralinki = canIncludePralinkiInOrder(seedProduct);
  return getAvailableProducts().filter(
    (product) => includePralinki || product.model !== "Pralinka",
  );
}

function getOrderAvailableProductsByModel(seedProduct = getOrderSeedProduct()) {
  return getOrderAllowedProducts(seedProduct).reduce((groups, product) => {
    if (!groups[product.model]) {
      groups[product.model] = [];
    }
    groups[product.model].push(product);
    return groups;
  }, {});
}

function buildOrderModelGroupOptions(selectedModel) {
  const groups = getOrderAvailableProductsByModel();
  const modelNames = Object.keys(groups);

  return modelNames
    .map((modelName) => {
      const selectedAttr = modelName === selectedModel ? "selected" : "";
      return `<option value="${modelName}" ${selectedAttr}>${modelName.toUpperCase()}</option>`;
    })
    .join("");
}

function buildOrderColorOptions(modelName, selectedSlug) {
  const groups = getOrderAvailableProductsByModel();
  const groupProducts = groups[modelName] || getOrderAllowedProducts();

  return groupProducts
    .map((product) => {
      const selectedAttr = product.slug === selectedSlug ? "selected" : "";
      return `<option value="${product.slug}" data-full-label="${getOrderProductLabel(product)}" ${selectedAttr}>${product.color.toUpperCase()}</option>`;
    })
    .join("");
}

function buildOrderQuantityOptions(selectedQuantity) {
  const maxQuantity = 10;
  const numericQty = Number(selectedQuantity) || 1;

  return Array.from({ length: maxQuantity }, (_, index) => {
    const value = index + 1;
    const selectedAttr = value === numericQty ? "selected" : "";
    return `<option value="${value}" ${selectedAttr}>x${value}</option>`;
  }).join("");
}

function consumeOrderFreshSeedSlug() {
  if (!canUseSessionStorage()) return null;

  try {
    const slug = window.sessionStorage.getItem(
      ORDER_FORM_FRESH_SEED_STORAGE_KEY,
    );
    if (slug) {
      window.sessionStorage.removeItem(ORDER_FORM_FRESH_SEED_STORAGE_KEY);
    }
    return slug || null;
  } catch {
    return null;
  }
}

function readOrderFormDraft() {
  if (!canUseSessionStorage()) return null;

  try {
    const rawDraft = window.sessionStorage.getItem(
      ORDER_FORM_DRAFT_STORAGE_KEY,
    );
    if (!rawDraft) return null;

    const parsedDraft = JSON.parse(rawDraft);
    return parsedDraft && typeof parsedDraft === "object" ? parsedDraft : null;
  } catch {
    return null;
  }
}

function writeOrderFormDraft(form) {
  if (!canUseSessionStorage() || !(form instanceof HTMLFormElement)) return;

  const deliveryMethod = form.querySelector("#deliveryMethod");
  const customerName = form.querySelector("#customerName");
  const customerEmail = form.querySelector("#customerEmail");
  const customerAddress = form.querySelector("#customerAddress");
  const customerPhone = form.querySelector("#customerPhone");
  const orderConsent = form.querySelector("#orderConsent");

  const seedProduct = getOrderSeedProduct();

  const draft = {
    seedSlug: seedProduct?.slug || "",
    items: buildOrderItemsPayload(form).map((item) => ({
      slug: item.modelSlug,
      quantity: item.quantity,
    })),
    deliveryMethod:
      deliveryMethod instanceof HTMLSelectElement ? deliveryMethod.value : "",
    customerName:
      customerName instanceof HTMLInputElement ? customerName.value : "",
    customerEmail:
      customerEmail instanceof HTMLInputElement ? customerEmail.value : "",
    customerAddress:
      customerAddress instanceof HTMLInputElement ? customerAddress.value : "",
    customerPhone:
      customerPhone instanceof HTMLInputElement ? customerPhone.value : "",
    orderConsent:
      orderConsent instanceof HTMLInputElement ? orderConsent.checked : false,
  };

  try {
    window.sessionStorage.setItem(
      ORDER_FORM_DRAFT_STORAGE_KEY,
      JSON.stringify(draft),
    );
  } catch {
    // Ignorujemy błąd zapisu, żeby nie blokować formularza.
  }
}

function clearOrderFormDraft() {
  if (!canUseSessionStorage()) return;

  try {
    window.sessionStorage.removeItem(ORDER_FORM_DRAFT_STORAGE_KEY);
  } catch {
    // Ignorujemy błąd czyszczenia, żeby nie blokować formularza.
  }
}

function getOrderDraftItems(draft, fallbackSlug, allowedProducts = getOrderAllowedProducts()) {
  const fallbackItems = [{ slug: fallbackSlug, quantity: 1 }];
  if (!draft || !Array.isArray(draft.items) || draft.items.length === 0)
    return fallbackItems;

  const allowedSlugs = new Set(allowedProducts.map((product) => product.slug));

  const validItems = draft.items.filter((item) => {
    if (!item || typeof item !== "object") return false;
    const product =
      typeof item.slug === "string" ? getProductBySlug(item.slug) : null;
    if (!isProductAvailable(product) || !allowedSlugs.has(product.slug)) {
      return false;
    }

    const quantity = Number(item.quantity);
    return Number.isFinite(quantity) && quantity >= 1;
  });

  return validItems.length > 0 ? validItems : fallbackItems;
}

function applyOrderFormDraft(form, draft) {
  if (!(form instanceof HTMLFormElement) || !draft || typeof draft !== "object")
    return;

  const deliveryMethod = form.querySelector("#deliveryMethod");
  const customerName = form.querySelector("#customerName");
  const customerEmail = form.querySelector("#customerEmail");
  const customerAddress = form.querySelector("#customerAddress");
  const customerPhone = form.querySelector("#customerPhone");
  const orderConsent = form.querySelector("#orderConsent");

  if (
    deliveryMethod instanceof HTMLSelectElement &&
    typeof draft.deliveryMethod === "string"
  ) {
    const optionExists = Array.from(deliveryMethod.options).some(
      (option) => option.value === draft.deliveryMethod,
    );
    if (optionExists) {
      deliveryMethod.value = draft.deliveryMethod;
      syncOrderCustomSelectUI(deliveryMethod);
    }
  }

  if (
    customerName instanceof HTMLInputElement &&
    typeof draft.customerName === "string"
  ) {
    customerName.value = draft.customerName;
  }

  if (
    customerEmail instanceof HTMLInputElement &&
    typeof draft.customerEmail === "string"
  ) {
    customerEmail.value = draft.customerEmail;
  }

  if (
    customerAddress instanceof HTMLInputElement &&
    typeof draft.customerAddress === "string"
  ) {
    customerAddress.value = draft.customerAddress;
  }

  if (
    customerPhone instanceof HTMLInputElement &&
    typeof draft.customerPhone === "string"
  ) {
    customerPhone.value = draft.customerPhone;
  }

  if (orderConsent instanceof HTMLInputElement) {
    orderConsent.checked = draft.orderConsent === true;
  }
}

let orderCustomSelectEventsBound = false;

function closeAllOrderCustomSelects(exceptField) {
  document.querySelectorAll(".order-field-select.is-open").forEach((field) => {
    if (exceptField && field === exceptField) return;
    field.classList.remove("is-open", "is-dropup");

    const trigger = field.querySelector(".order-custom-trigger");
    if (trigger) trigger.setAttribute("aria-expanded", "false");
  });
}

function syncOrderCustomSelectUI(selectEl) {
  const field = selectEl.closest(".order-field-select");
  if (!field) return;

  const selectedOption = selectEl.options[selectEl.selectedIndex];
  const valueNode = field.querySelector(".order-custom-value");
  if (valueNode && selectedOption) {
    valueNode.textContent = selectedOption.textContent;
  }

  field.querySelectorAll(".order-custom-option").forEach((optionButton) => {
    optionButton.classList.toggle(
      "is-selected",
      optionButton.dataset.value === selectEl.value,
    );
  });
}

function populateOrderCustomSelectOptions(selectEl) {
  const field = selectEl?.closest(".order-field-select");
  const menu = field?.querySelector(".order-custom-menu");
  if (!menu) return;

  menu.innerHTML = "";

  Array.from(selectEl.options).forEach((optionEl) => {
    const optionButton = document.createElement("button");
    optionButton.type = "button";
    optionButton.className = "order-custom-option";
    optionButton.dataset.value = optionEl.value;
    optionButton.textContent = optionEl.textContent;
    optionButton.setAttribute("role", "option");

    if (optionEl.selected) {
      optionButton.classList.add("is-selected");
    }

    optionButton.addEventListener("click", () => {
      selectEl.value = optionEl.value;
      selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      closeAllOrderCustomSelects();
    });

    menu.appendChild(optionButton);
  });
}

function updateOrderCustomMenuPlacement(field) {
  const menu = field?.querySelector(".order-custom-menu");
  if (!field || !menu) return;

  const rect = field.getBoundingClientRect();
  const viewportHeight =
    window.visualViewport?.height || window.innerHeight || 800;
  const headerEl = document.querySelector(".header");
  const headerBottom = headerEl
    ? Math.max(0, headerEl.getBoundingClientRect().bottom)
    : 0;

  const spaceBelow = viewportHeight - rect.bottom - 16;
  const spaceAbove = rect.top - headerBottom - 16;
  const shouldDropUp = spaceBelow < 190 && spaceAbove > spaceBelow;

  field.classList.toggle("is-dropup", shouldDropUp);

  const availableSpace = shouldDropUp ? spaceAbove : spaceBelow;
  const clampedMaxHeight = Math.max(
    132,
    Math.min(280, Math.floor(availableSpace)),
  );
  menu.style.maxHeight = `${clampedMaxHeight}px`;

  const selectedOption = menu.querySelector(".order-custom-option.is-selected");
  if (selectedOption) {
    window.requestAnimationFrame(() => {
      const optionTop = selectedOption.offsetTop;
      const optionBottom = optionTop + selectedOption.offsetHeight;
      if (optionBottom > menu.clientHeight) {
        menu.scrollTop = Math.max(
          0,
          optionTop - (menu.clientHeight - selectedOption.offsetHeight) / 2,
        );
      } else {
        menu.scrollTop = 0;
      }
    });
  }
}

function openOrderCustomSelect(field, trigger) {
  closeAllOrderCustomSelects(field);
  field.classList.add("is-open");
  trigger.setAttribute("aria-expanded", "true");
  updateOrderCustomMenuPlacement(field);
}

function setupOrderCustomSelect(selectEl) {
  if (!selectEl || selectEl.dataset.customized === "true") return;

  const field = selectEl.closest(".order-field-select");
  if (!field) return;

  selectEl.classList.add("order-native-select");

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "order-custom-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");

  const fieldLabel = field.querySelector("label");
  if (fieldLabel) {
    fieldLabel.addEventListener("click", (event) => {
      event.preventDefault();
      trigger.click();
    });
  }

  const valueNode = document.createElement("span");
  valueNode.className = "order-custom-value";
  trigger.appendChild(valueNode);

  const menu = document.createElement("div");
  menu.className = "order-custom-menu";
  menu.setAttribute("role", "listbox");

  field.appendChild(trigger);
  field.appendChild(menu);

  populateOrderCustomSelectOptions(selectEl);

  trigger.addEventListener("click", () => {
    const isOpen = field.classList.contains("is-open");
    if (!isOpen) {
      openOrderCustomSelect(field, trigger);
    } else {
      closeAllOrderCustomSelects();
    }
  });

  trigger.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeAllOrderCustomSelects();
      return;
    }

    if (
      event.key === "Enter" ||
      event.key === " " ||
      event.key === "ArrowDown"
    ) {
      event.preventDefault();
      if (!field.classList.contains("is-open")) {
        openOrderCustomSelect(field, trigger);
      }
    }
  });

  selectEl.addEventListener("change", () => syncOrderCustomSelectUI(selectEl));

  syncOrderCustomSelectUI(selectEl);
  selectEl.dataset.customized = "true";
}

function initializeOrderCustomSelects(root) {
  const scope = root || document;
  scope.querySelectorAll(".order-field-select select").forEach((selectEl) => {
    setupOrderCustomSelect(selectEl);
  });

  if (!orderCustomSelectEventsBound) {
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".order-field-select")) {
        closeAllOrderCustomSelects();
      }
    });
    window.addEventListener(
      "resize",
      () => {
        const openField = document.querySelector(".order-field-select.is-open");
        if (openField) {
          updateOrderCustomMenuPlacement(openField);
        }
      },
      { passive: true },
    );
    orderCustomSelectEventsBound = true;
  }
}

function createOrderItemRow(selectedSlug, quantity) {
  const groups = getOrderAvailableProductsByModel();
  const modelNames = Object.keys(groups);
  const selectedProduct =
    (selectedSlug && getProductBySlug(selectedSlug)) || null;
  const resolvedModel =
    selectedProduct && groups[selectedProduct.model]
      ? selectedProduct.model
      : modelNames[0] || "";
  const groupProducts = groups[resolvedModel] || [];
  const resolvedSlug = groupProducts.some(
    (product) => product.slug === selectedSlug,
  )
    ? selectedSlug
    : groupProducts[0]?.slug || "";

  const row = document.createElement("div");
  row.className = "order-item-row";

  row.innerHTML = `
    <div class="order-field order-field-select order-model-group-field">
      <label>Model</label>
      <select class="order-model-group-select" required>
        ${buildOrderModelGroupOptions(resolvedModel)}
      </select>
      <span class="order-select-icon material-symbols-outlined" aria-hidden="true">keyboard_arrow_down</span>
    </div>
    <div class="order-field order-field-select order-color-field">
      <label>Kolor</label>
      <select class="order-model-select" name="orderModel[]" required>
        ${buildOrderColorOptions(resolvedModel, resolvedSlug)}
      </select>
      <span class="order-select-icon material-symbols-outlined" aria-hidden="true">keyboard_arrow_down</span>
    </div>
    <div class="order-field order-field-select order-quantity-field">
      <label>Ilość</label>
      <select class="order-quantity-select" name="orderQuantity[]" required>
        ${buildOrderQuantityOptions(quantity)}
      </select>
      <span class="order-select-icon material-symbols-outlined" aria-hidden="true">keyboard_arrow_down</span>
    </div>
    <button type="button" class="remove-order-row" aria-label="Usuń tę torebkę">
      <span class="order-icon material-symbols-outlined" aria-hidden="true">close</span>
    </button>
  `;

  const groupSelect = row.querySelector(".order-model-group-select");
  const colorSelect = row.querySelector(".order-model-select");

  if (groupSelect && colorSelect) {
    if (resolvedModel) {
      groupSelect.value = resolvedModel;
    }
    if (resolvedSlug) {
      colorSelect.value = resolvedSlug;
    }

    groupSelect.addEventListener("change", () => {
      const nextModel = groupSelect.value;
      const nextGroupProducts =
        getOrderAvailableProductsByModel()[nextModel] || [];
      const nextSlug = nextGroupProducts[0]?.slug || "";

      colorSelect.innerHTML = buildOrderColorOptions(nextModel, nextSlug);
      if (nextSlug) {
        colorSelect.value = nextSlug;
      }
      populateOrderCustomSelectOptions(colorSelect);
      syncOrderCustomSelectUI(colorSelect);
      colorSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }

  return row;
}

function updateOrderRemoveButtonsState() {
  const rows = document.querySelectorAll(".order-item-row");
  const isSingleRow = rows.length <= 1;

  rows.forEach((row) => {
    const removeButton = row.querySelector(".remove-order-row");
    if (!removeButton) return;

    removeButton.disabled = isSingleRow;
    removeButton.classList.toggle("is-disabled", isSingleRow);
  });
}

function normalizeOrderFieldValue(field) {
  if (!field || typeof field.value !== "string") return "";
  return field.value.trim();
}

function isValidOrderPhone(phoneValue) {
  const compact = phoneValue.replace(/[\s-]/g, "");
  return (
    /^\d{9}$/.test(compact) ||
    /^48\d{9}$/.test(compact) ||
    /^\+48\d{9}$/.test(compact)
  );
}

function isValidOrderEmail(emailValue) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailValue);
}

function setOrderFieldInvalidState(field, isInvalid) {
  const fieldWrapper = field.closest(".order-field");
  if (!fieldWrapper) return;

  fieldWrapper.classList.toggle("has-error", isInvalid);
  field.setAttribute("aria-invalid", isInvalid ? "true" : "false");
}

function clearOrderFormErrors(form) {
  form.querySelectorAll(".order-field.has-error").forEach((fieldWrapper) => {
    fieldWrapper.classList.remove("has-error");
  });

  form.querySelectorAll('[aria-invalid="true"]').forEach((field) => {
    field.setAttribute("aria-invalid", "false");
  });

  const errorNode = form.querySelector("#orderFormError");
  if (errorNode) {
    errorNode.hidden = true;
    errorNode.textContent = "";
  }

  const consentErrorNode = form.querySelector("#orderConsentError");
  if (consentErrorNode) {
    consentErrorNode.hidden = true;
    consentErrorNode.textContent = "";
  }
}

function validateOrderForm(form) {
  const requiredFields = Array.from(form.querySelectorAll("[required]"));
  const invalidDataFields = [];
  let consentField = null;
  let isConsentInvalid = false;

  requiredFields.forEach((field) => {
    let isInvalid = false;

    if (field instanceof HTMLInputElement && field.type === "checkbox") {
      consentField = field;
      isInvalid = !field.checked;
      isConsentInvalid = isInvalid;
    } else {
      const value = normalizeOrderFieldValue(field);
      isInvalid = value.length === 0;

      if (!isInvalid && field.id === "customerEmail") {
        isInvalid = !isValidOrderEmail(value);
      }

      if (!isInvalid && field.id === "customerPhone") {
        isInvalid = !isValidOrderPhone(value);
      }
    }

    setOrderFieldInvalidState(field, isInvalid);

    if (
      isInvalid &&
      !(field instanceof HTMLInputElement && field.type === "checkbox")
    ) {
      invalidDataFields.push(field);
    }
  });

  const errorNode = form.querySelector("#orderFormError");
  const consentErrorNode = form.querySelector("#orderConsentError");

  if (errorNode) {
    if (invalidDataFields.length > 0) {
      errorNode.textContent =
        "Formularz nie jest poprawnie uzupełniony. Uzupełnij wszystkie wymagane pola i sprawdź format e-maila oraz telefonu.";
      errorNode.hidden = false;
    } else {
      errorNode.hidden = true;
      errorNode.textContent = "";
    }
  }

  if (consentErrorNode) {
    consentErrorNode.hidden = true;
    consentErrorNode.textContent = "";
  }

  return {
    isValid: invalidDataFields.length === 0 && !isConsentInvalid,
    firstInvalidField:
      invalidDataFields[0] || (isConsentInvalid ? consentField : null),
  };
}

function setOrderSubmitState(form, isSubmitting) {
  const submitButton = form.querySelector(".order-submit-button");
  if (!submitButton) return;

  submitButton.disabled = isSubmitting;
  submitButton.textContent = isSubmitting ? "WYSYŁAM..." : "WYŚLIJ";
}

function showOrderSubmitError(form, message) {
  const submitErrorNode = form.querySelector("#orderSubmitError");
  if (!submitErrorNode) return;

  submitErrorNode.textContent = message;
  submitErrorNode.hidden = false;
}

function clearOrderSubmitError(form) {
  const submitErrorNode = form.querySelector("#orderSubmitError");
  if (!submitErrorNode) return;

  submitErrorNode.hidden = true;
  submitErrorNode.textContent = "";
}

function buildOrderItemsPayload(form) {
  return Array.from(form.querySelectorAll(".order-item-row")).map(
    (row, index) => {
      const modelSelect = row.querySelector(".order-model-select");
      const quantitySelect = row.querySelector(".order-quantity-select");

      const selectedOption = modelSelect?.options[modelSelect.selectedIndex];
      const modelSlug = modelSelect?.value || "";
      const matchedProduct = modelSlug ? getProductBySlug(modelSlug) : null;
      const modelLabel = matchedProduct
        ? getOrderProductLabel(matchedProduct)
        : selectedOption?.dataset.fullLabel ||
          selectedOption?.textContent?.trim() ||
          "";
      const quantityValue = quantitySelect?.value || "";

      return {
        lp: index + 1,
        modelSlug,
        modelLabel,
        quantity: Number(quantityValue) || 1,
      };
    },
  );
}

function buildOrderMailPayload(form) {
  const customerName = normalizeOrderFieldValue(
    form.querySelector("#customerName"),
  );
  const customerEmail = normalizeOrderFieldValue(
    form.querySelector("#customerEmail"),
  );
  const customerAddress = normalizeOrderFieldValue(
    form.querySelector("#customerAddress"),
  );
  const customerPhone = normalizeOrderFieldValue(
    form.querySelector("#customerPhone"),
  );
  const deliverySelect = form.querySelector("#deliveryMethod");
  const deliveryMethod = deliverySelect?.value || "";
  const deliveryLabel =
    deliverySelect?.options[
      deliverySelect.selectedIndex
    ]?.textContent?.trim() || "";
  const orderItems = buildOrderItemsPayload(form);

  // Czysty payload strukturalny - Go/backend sam formatuje maila z tych danych.
  return {
    customerName,
    customerEmail,
    customerPhone,
    customerAddress,
    deliveryMethod,
    deliveryLabel,
    orderItems,
  };
}

async function submitOrderFormData(form) {
  const endpoint =
    typeof ORDER_FORM_CONFIG !== "undefined" && ORDER_FORM_CONFIG.endpoint
      ? ORDER_FORM_CONFIG.endpoint.trim()
      : "";

  if (!endpoint) {
    throw new Error("ORDER_FORM_ENDPOINT_MISSING");
  }

  const payload = buildOrderMailPayload(form);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("ORDER_FORM_SUBMIT_FAILED");
  }

  return { ok: true };
}

function renderOrderSuccessState(container) {
  if (!container) return;

  clearOrderFormDraft();
  container.classList.add("is-success");
  container.innerHTML = `
    <section class="order-success-panel" aria-live="polite">
      <span class="material-symbols-outlined order-success-check" aria-hidden="true">check</span>
      <p class="order-success-thanks">Dziękujemy!</p>
      <h2 class="order-success-title">FORMULARZ<br>WYSŁANY!</h2>
      <img src="${toSitePath("images/bag.png")}" alt="Ilustracja torebki" class="order-success-image">
    </section>
  `;
}

function renderOrderForm() {
  const container = document.getElementById("orderFormContainer");
  if (!container) return;

  const initialProduct = getOrderSeedProduct();
  if (!initialProduct) {
    window.location.href = toSitePath("modele/");
    return;
  }

  if (initialProduct.model === "Pralinka") {
    markPralinkiInviteAccess();
  }

  const availableProducts = getOrderAllowedProducts(initialProduct);
  if (availableProducts.length === 0) {
    window.location.href = toSitePath("modele/");
    return;
  }

  container.innerHTML = `
    <section class="order-hero">
      <h1 class="order-title">KUPUJĘ!</h1>
      <p class="order-subtitle">Cieszymy się, że tu jesteś!<br>Zamówienie możesz złożyć przez poniższy formularz.</p>
    </section>

    <form id="orderForm" class="order-form" novalidate>
      <div id="orderItems" class="order-items"></div>
      <button type="button" id="addOrderRow" class="add-order-row" aria-label="Dodaj kolejną torebkę">
        <span class="order-icon material-symbols-outlined" aria-hidden="true">add</span>
      </button>

      <div class="order-field order-field-select order-delivery-field">
        <label for="deliveryMethod">Sposób dostawy</label>
        <select id="deliveryMethod" name="deliveryMethod" required>
          <option value="dpd-pickup">Automat DPD (13 zł)</option>
          <option value="inpost-kurier">Kurier InPost (22 zł)</option>
          <option value="dpd-kurier">Kurier DPD (24 zł)</option>
          <option value="inpost-paczkomat">Paczkomat InPost (19 zł)</option>
        </select>
        <span class="order-select-icon material-symbols-outlined" aria-hidden="true">keyboard_arrow_down</span>
      </div>

      <div class="order-field order-field-data">
        <label for="customerName">Imię i Nazwisko</label>
        <input class="order-input" type="text" id="customerName" name="customerName" autocomplete="name" required>
      </div>

      <div class="order-field order-field-data">
        <label for="customerEmail">E-mail</label>
        <input class="order-input" type="email" id="customerEmail" name="customerEmail" autocomplete="email" autocapitalize="off" spellcheck="false" required>
      </div>

      <div class="order-field order-field-data">
        <label for="customerAddress">Adres do wysyłki lub numer automatu paczkowego</label>
        <input class="order-input" type="text" id="customerAddress" name="customerAddress" autocomplete="street-address" required>
      </div>

      <div class="order-field order-field-data">
        <label for="customerPhone">Telefon</label>
        <input class="order-input" type="tel" id="customerPhone" name="customerPhone" inputmode="tel" autocomplete="tel" placeholder="" pattern="^(\\+48|48)?[\\s\\-]*\\d(?:[\\s\\-]*\\d){8}$" title="Podaj numer telefonu, np. +48 123 456 789" required>
      </div>

      <div class="order-field order-consent-field">
        <label class="order-consent-label" for="orderConsent">
          <input type="checkbox" id="orderConsent" name="orderConsent" required>
          <span>Akceptuję <a href="${toSitePath("regulamin/")}" target="_blank" rel="noopener">Regulamin</a> i <a href="${toSitePath("polityka-prywatnosci/")}" target="_blank" rel="noopener">Politykę Prywatności</a> sklepu CEMBORKA</span>
        </label>
      </div>

      <p id="orderFormError" class="order-form-error" role="alert" aria-live="polite" hidden></p>
      <p id="orderConsentError" class="order-form-error" role="alert" aria-live="polite" hidden></p>

      <p class="order-payment-info">Możliwy sposób płatność: Blik / przelew</p>

      <button type="submit" class="order-submit-button">WYŚLIJ</button>
      <p id="orderSubmitError" class="order-submit-error" role="alert" aria-live="polite" hidden></p>
      <p class="order-disclaimer">Po wysłaniu formularza, dostaniesz od nas informację zwrotną z finalizacją zamówienia i szczegółami płatności.</p>
    </form>
  `;

  container.classList.remove("is-success");

  const itemsContainer = document.getElementById("orderItems");
  const addRowButton = document.getElementById("addOrderRow");
  const orderForm = document.getElementById("orderForm");
  const orderDraft = readOrderFormDraft();
  const freshSeedSlug = consumeOrderFreshSeedSlug();
  const shouldUseSeedProduct =
    freshSeedSlug === initialProduct.slug ||
    !orderDraft ||
    orderDraft.seedSlug !== initialProduct.slug;

  getOrderDraftItems(
    shouldUseSeedProduct ? null : orderDraft,
    initialProduct.slug,
    availableProducts,
  ).forEach((item) => {
    itemsContainer.appendChild(createOrderItemRow(item.slug, item.quantity));
  });

  initializeOrderCustomSelects(container);
  applyOrderFormDraft(orderForm, orderDraft);
  updateOrderRemoveButtonsState();
  writeOrderFormDraft(orderForm);

  addRowButton.addEventListener("click", () => {
    const groups = getOrderAvailableProductsByModel(initialProduct);
    const defaultAddSlug =
      initialProduct.model === "Pralinka" && groups.Pralinka?.[0]
        ? groups.Pralinka[0].slug
        : availableProducts[0].slug;
    const newRow = createOrderItemRow(defaultAddSlug, 1);
    itemsContainer.appendChild(newRow);
    initializeOrderCustomSelects(newRow);
    updateOrderRemoveButtonsState();
    writeOrderFormDraft(orderForm);
  });

  itemsContainer.addEventListener("click", (event) => {
    const removeButton = event.target.closest(".remove-order-row");
    if (!removeButton || removeButton.disabled) return;

    const row = removeButton.closest(".order-item-row");
    if (row) {
      row.remove();
      updateOrderRemoveButtonsState();
      writeOrderFormDraft(orderForm);
    }
  });

  orderForm.addEventListener("input", (event) => {
    const field = event.target;
    if (
      !(field instanceof HTMLInputElement) &&
      !(field instanceof HTMLSelectElement)
    )
      return;

    writeOrderFormDraft(orderForm);

    if (!field.hasAttribute("required")) return;
    if (orderForm.dataset.validationAttempted !== "true") return;

    if (field instanceof HTMLInputElement && field.type === "checkbox") {
      setOrderFieldInvalidState(field, !field.checked);
      return;
    }

    const value = normalizeOrderFieldValue(field);
    let isInvalid = value.length === 0;

    if (!isInvalid && field.id === "customerEmail") {
      isInvalid = !isValidOrderEmail(value);
    }

    if (!isInvalid && field.id === "customerPhone") {
      isInvalid = !isValidOrderPhone(value);
    }

    setOrderFieldInvalidState(field, isInvalid);
  });

  orderForm.addEventListener("change", (event) => {
    const field = event.target;
    if (
      !(field instanceof HTMLSelectElement) &&
      !(field instanceof HTMLInputElement)
    )
      return;

    writeOrderFormDraft(orderForm);

    if (!field.hasAttribute("required")) return;
    if (orderForm.dataset.validationAttempted !== "true") return;

    const isInvalid =
      field instanceof HTMLInputElement && field.type === "checkbox"
        ? !field.checked
        : normalizeOrderFieldValue(field).length === 0;

    setOrderFieldInvalidState(field, isInvalid);

    if (field instanceof HTMLInputElement && field.type === "checkbox") {
      const consentErrorNode = orderForm.querySelector("#orderConsentError");
      if (consentErrorNode && field.checked) {
        consentErrorNode.hidden = true;
        consentErrorNode.textContent = "";
      }
    }
  });

  orderForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    orderForm.dataset.validationAttempted = "true";
    clearOrderFormErrors(orderForm);
    clearOrderSubmitError(orderForm);

    const result = validateOrderForm(orderForm);
    if (!result.isValid) {
      result.firstInvalidField?.focus({ preventScroll: true });
      result.firstInvalidField?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    try {
      setOrderSubmitState(orderForm, true);
      const response = await submitOrderFormData(orderForm);

      if (!response?.ok) {
        throw new Error("Submit failed");
      }

      renderOrderSuccessState(container);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "ORDER_FORM_ENDPOINT_MISSING"
      ) {
        showOrderSubmitError(
          orderForm,
          "Wysylka formularza nie jest jeszcze skonfigurowana. Ustaw endpoint w js/data.js (ORDER_FORM_CONFIG.endpoint).",
        );
      } else {
        showOrderSubmitError(
          orderForm,
          "Nie udało się wysłać formularza. Spróbuj ponownie za chwilę.",
        );
      }
    } finally {
      setOrderSubmitState(orderForm, false);
    }
  });
}

// Renderowanie szczegółów produktu
function renderProductDetail() {
  // Pobieramy slug z URL
  const urlParams = new URLSearchParams(window.location.search);
  const slug = urlParams.get("slug");

  if (!slug) {
    window.location.href = toSitePath("modele/");
    return;
  }

  const product = getProductBySlug(slug);

  if (!product) {
    window.location.href = toSitePath("modele/");
    return;
  }

  if (product.model === "Pralinka") {
    markPralinkiInviteAccess();

    if (!isPralinkiPublicLaunchEnabled() && document.head) {
      let robotsMeta = document.head.querySelector('meta[name="robots"]');
      if (!(robotsMeta instanceof HTMLMetaElement)) {
        robotsMeta = document.createElement("meta");
        robotsMeta.setAttribute("name", "robots");
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.setAttribute("content", "noindex, nofollow");
    }
  }

  document.title = `${product.model} ${product.color} - CEMBORKA`;
  const canonicalUrl = `https://www.cemborka.com/produkt/?slug=${encodeURIComponent(product.slug)}`;
  const canonicalLink = document.getElementById("canonicalLink");
  if (canonicalLink instanceof HTMLLinkElement) {
    canonicalLink.href = canonicalUrl;
  }
  const ogUrlMeta = document.getElementById("ogUrlMeta");
  if (ogUrlMeta instanceof HTMLMetaElement) {
    ogUrlMeta.content = canonicalUrl;
  }

  const container = document.getElementById("productContainer");
  container.innerHTML = ""; // Zawsze czyść kontener

  // --- Struktura dla wersji mobilnej (pozostaje bez zmian) ---
  renderMobileView(container, product);

  // --- Nowa, dodatkowa struktura TYLKO dla wersji desktopowej ---
  renderDesktopView(container, product);

  // Po dodaniu obu widoków do DOM, inicjalizujemy galerię i zakładki
  setupDesktopGallery();
  initializeTabs();
  setupDesktopDescriptionExpand();
  setupProductImageZoom(product, container);
}

let productLightboxState = {
  images: [],
  index: 0,
};

let productLightboxTouchState = {
  startX: 0,
  startY: 0,
  isTracking: false,
};

let productLightboxZoomState = {
  scale: 1,
  minScale: 1,
  maxScale: 4,
  originX: 50,
  originY: 50,
};

function createProductLightbox() {
  const lightbox = document.createElement("div");
  lightbox.className = "product-lightbox";
  lightbox.hidden = true;
  lightbox.setAttribute("aria-hidden", "true");

  lightbox.innerHTML = `
    <div class="product-lightbox-backdrop" data-lightbox-close="true"></div>
    <div class="product-lightbox-dialog" role="dialog" aria-modal="true" aria-label="Podgląd zdjęcia produktu">
      <button type="button" class="product-lightbox-close" aria-label="Zamknij podgląd zdjęcia">
        <span class="order-icon material-symbols-outlined" aria-hidden="true">close</span>
      </button>
      <div class="product-lightbox-stage">
        <button type="button" class="product-lightbox-arrow prev" aria-label="Poprzednie zdjęcie">
          <img src="${toSitePath("images/back-icon.png")}" alt="" class="back-icon">
        </button>
        <img src="" alt="" class="product-lightbox-image">
        <button type="button" class="product-lightbox-arrow next" aria-label="Następne zdjęcie">
          <img src="${toSitePath("images/back-icon.png")}" alt="" class="back-icon back-icon-next">
        </button>
      </div>
      <p class="product-lightbox-counter" aria-live="polite"></p>
    </div>
  `;

  const stage = lightbox.querySelector(".product-lightbox-stage");
  const imageNode = lightbox.querySelector(".product-lightbox-image");
  if (stage instanceof HTMLElement) {
    stage.addEventListener("touchstart", handleProductLightboxTouchStart, {
      passive: true,
    });
    stage.addEventListener("touchend", handleProductLightboxTouchEnd, {
      passive: true,
    });
    stage.addEventListener("touchcancel", resetProductLightboxTouchState, {
      passive: true,
    });
    stage.addEventListener("mousemove", handleProductLightboxMouseMove);
    stage.addEventListener("wheel", handleProductLightboxWheel, {
      passive: false,
    });
  }

  if (imageNode instanceof HTMLImageElement) {
    imageNode.addEventListener("load", syncProductLightboxArrowOffsets);
    imageNode.addEventListener("load", syncProductLightboxZoom);
    imageNode.addEventListener("click", handleProductLightboxImageClick);
  }

  lightbox.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    if (
      target.dataset.lightboxClose === "true" ||
      target.closest(".product-lightbox-close")
    ) {
      closeProductLightbox();
      return;
    }

    const prevArrow = target.closest(".product-lightbox-arrow.prev");
    if (prevArrow instanceof HTMLButtonElement) {
      changeProductLightboxImage(-1);
      prevArrow.blur();
      return;
    }

    const nextArrow = target.closest(".product-lightbox-arrow.next");
    if (nextArrow instanceof HTMLButtonElement) {
      changeProductLightboxImage(1);
      nextArrow.blur();
    }
  });

  document.body.appendChild(lightbox);
  return lightbox;
}

function handleProductLightboxTouchStart(event) {
  const touch = event.changedTouches[0];
  if (!touch) return;

  productLightboxTouchState.startX = touch.clientX;
  productLightboxTouchState.startY = touch.clientY;
  productLightboxTouchState.isTracking = true;
}

function handleProductLightboxTouchEnd(event) {
  if (!productLightboxTouchState.isTracking) return;

  const touch = event.changedTouches[0];
  if (!touch) {
    resetProductLightboxTouchState();
    return;
  }

  const deltaX = touch.clientX - productLightboxTouchState.startX;
  const deltaY = touch.clientY - productLightboxTouchState.startY;
  const absDeltaX = Math.abs(deltaX);
  const absDeltaY = Math.abs(deltaY);

  if (absDeltaX > 48 && absDeltaX > absDeltaY) {
    changeProductLightboxImage(deltaX < 0 ? 1 : -1);
  }

  resetProductLightboxTouchState();
}

function resetProductLightboxTouchState() {
  productLightboxTouchState.startX = 0;
  productLightboxTouchState.startY = 0;
  productLightboxTouchState.isTracking = false;
}

function canUseDesktopLightboxZoom() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

function clampProductLightboxZoomScale(scale) {
  return Math.min(
    productLightboxZoomState.maxScale,
    Math.max(productLightboxZoomState.minScale, scale),
  );
}

function setProductLightboxZoomOriginFromPointer(event, imageNode) {
  if (!(imageNode instanceof HTMLImageElement)) return;

  const imageRect = imageNode.getBoundingClientRect();
  if (!imageRect.width || !imageRect.height) return;

  const relativeX = ((event.clientX - imageRect.left) / imageRect.width) * 100;
  const relativeY = ((event.clientY - imageRect.top) / imageRect.height) * 100;

  productLightboxZoomState.originX = Math.min(100, Math.max(0, relativeX));
  productLightboxZoomState.originY = Math.min(100, Math.max(0, relativeY));
}

function syncProductLightboxZoom() {
  const lightbox = document.querySelector(".product-lightbox");
  if (!(lightbox instanceof HTMLElement)) return;

  const stage = lightbox.querySelector(".product-lightbox-stage");
  const imageNode = lightbox.querySelector(".product-lightbox-image");

  if (!(stage instanceof HTMLElement)) return;
  if (!(imageNode instanceof HTMLImageElement)) return;

  const isDesktopZoom = canUseDesktopLightboxZoom();
  const scale = isDesktopZoom
    ? clampProductLightboxZoomScale(productLightboxZoomState.scale)
    : 1;
  const isZoomed = scale > 1.01;

  productLightboxZoomState.scale = scale;
  imageNode.style.transformOrigin = `${productLightboxZoomState.originX}% ${productLightboxZoomState.originY}%`;
  imageNode.style.transform = `scale(${scale})`;
  stage.classList.toggle("is-zoomed", isZoomed);
  imageNode.classList.toggle("is-zoomed", isZoomed);

  requestAnimationFrame(syncProductLightboxArrowOffsets);
}

function resetProductLightboxZoom() {
  productLightboxZoomState.scale = 1;
  productLightboxZoomState.originX = 50;
  productLightboxZoomState.originY = 50;
  syncProductLightboxZoom();
}

function handleProductLightboxImageClick(event) {
  const imageNode = event.currentTarget;
  if (!(imageNode instanceof HTMLImageElement)) return;
  if (!canUseDesktopLightboxZoom()) return;

  if (productLightboxZoomState.scale > 1.01) {
    resetProductLightboxZoom();
    return;
  }

  setProductLightboxZoomOriginFromPointer(event, imageNode);
  productLightboxZoomState.scale = 2.5;
  syncProductLightboxZoom();
}

function handleProductLightboxMouseMove(event) {
  if (!canUseDesktopLightboxZoom()) return;
  if (productLightboxZoomState.scale <= 1.01) return;

  const lightbox = document.querySelector(".product-lightbox");
  if (!(lightbox instanceof HTMLElement) || lightbox.hidden) return;

  const imageNode = lightbox.querySelector(".product-lightbox-image");
  if (!(imageNode instanceof HTMLImageElement)) return;

  setProductLightboxZoomOriginFromPointer(event, imageNode);
  syncProductLightboxZoom();
}

function handleProductLightboxWheel(event) {
  if (!canUseDesktopLightboxZoom()) return;

  const lightbox = document.querySelector(".product-lightbox");
  if (!(lightbox instanceof HTMLElement) || lightbox.hidden) return;

  const imageNode = lightbox.querySelector(".product-lightbox-image");
  if (!(imageNode instanceof HTMLImageElement)) return;

  event.preventDefault();
  setProductLightboxZoomOriginFromPointer(event, imageNode);

  const nextScale = clampProductLightboxZoomScale(
    productLightboxZoomState.scale + (event.deltaY < 0 ? 0.4 : -0.4),
  );

  if (nextScale <= 1.01) {
    resetProductLightboxZoom();
    return;
  }

  productLightboxZoomState.scale = nextScale;
  syncProductLightboxZoom();
}

function ensureProductLightbox() {
  return document.querySelector(".product-lightbox") || createProductLightbox();
}

function updateProductLightbox() {
  const lightbox = ensureProductLightbox();
  const imageNode = lightbox.querySelector(".product-lightbox-image");
  const counterNode = lightbox.querySelector(".product-lightbox-counter");
  const prevButton = lightbox.querySelector(".product-lightbox-arrow.prev");
  const nextButton = lightbox.querySelector(".product-lightbox-arrow.next");

  if (!(imageNode instanceof HTMLImageElement)) return;
  if (!(counterNode instanceof HTMLElement)) return;
  if (!(prevButton instanceof HTMLButtonElement)) return;
  if (!(nextButton instanceof HTMLButtonElement)) return;

  const totalImages = productLightboxState.images.length;
  const currentImage = productLightboxState.images[productLightboxState.index];
  if (!currentImage) return;

  resetProductLightboxZoom();
  imageNode.src = currentImage.src;
  imageNode.alt = currentImage.alt;
  counterNode.textContent = `${productLightboxState.index + 1} / ${totalImages}`;

  const shouldShowNav = totalImages > 1;
  prevButton.hidden = !shouldShowNav;
  nextButton.hidden = !shouldShowNav;

  requestAnimationFrame(syncProductLightboxArrowOffsets);
}

function openProductLightbox(images, startIndex) {
  if (!Array.isArray(images) || images.length === 0) return;

  productLightboxState.images = images;
  productLightboxState.index = Math.max(
    0,
    Math.min(startIndex, images.length - 1),
  );
  productLightboxState.savedScrollY = window.scrollY;

  const lightbox = ensureProductLightbox();
  lightbox.hidden = false;
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.top = `-${productLightboxState.savedScrollY}px`;
  document.body.classList.add("product-lightbox-open");

  updateProductLightbox();
}

function closeProductLightbox() {
  const lightbox = document.querySelector(".product-lightbox");
  if (!(lightbox instanceof HTMLElement)) return;

  resetProductLightboxZoom();
  lightbox.hidden = true;
  lightbox.setAttribute("aria-hidden", "true");
  document.body.classList.remove("product-lightbox-open");
  document.body.style.top = "";
  window.scrollTo({
    top: productLightboxState.savedScrollY || 0,
    behavior: "instant",
  });
  resetProductLightboxTouchState();
}

function syncProductLightboxArrowOffsets() {
  // Arrow positions are now fixed via CSS (no dynamic gap tracking).
  // This function is intentionally a no-op but kept to avoid call-site errors.
}

function changeProductLightboxImage(direction) {
  const totalImages = productLightboxState.images.length;
  if (totalImages <= 1) return;

  productLightboxState.index += direction;

  if (productLightboxState.index < 0) {
    productLightboxState.index = totalImages - 1;
  } else if (productLightboxState.index >= totalImages) {
    productLightboxState.index = 0;
  }

  updateProductLightbox();
}

function setupProductImageZoom(product, container) {
  if (!(container instanceof HTMLElement)) return;

  const images = getProductGalleryImages(product).map((src, index) => ({
    src: resolveAssetPath(src),
    alt: `${product.model} ${product.color} - zdjęcie ${index + 1}`,
  }));

  container
    .querySelectorAll("[data-product-image-index]")
    .forEach((imageNode) => {
      if (
        !(imageNode instanceof HTMLElement) ||
        imageNode.dataset.zoomBound === "true"
      )
        return;

      imageNode.classList.add("is-zoomable");
      imageNode.setAttribute("role", "button");
      imageNode.setAttribute("tabindex", "0");
      imageNode.setAttribute("aria-label", "Powiększ zdjęcie produktu");

      const openZoom = () => {
        const imageIndex = Number(imageNode.dataset.productImageIndex) || 0;
        openProductLightbox(images, imageIndex);
      };

      imageNode.addEventListener("click", openZoom);
      imageNode.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openZoom();
        }
      });

      imageNode.dataset.zoomBound = "true";
    });

  if (document.body.dataset.productLightboxKeyboardBound !== "true") {
    document.addEventListener("keydown", (event) => {
      if (!document.body.classList.contains("product-lightbox-open")) return;

      if (event.key === "Escape") {
        closeProductLightbox();
        return;
      }

      if (event.key === "ArrowLeft") {
        changeProductLightboxImage(-1);
        return;
      }

      if (event.key === "ArrowRight") {
        changeProductLightboxImage(1);
      }
    });

    window.addEventListener("resize", () => {
      requestAnimationFrame(() => {
        syncProductLightboxZoom();
        syncProductLightboxArrowOffsets();
      });
    });

    document.body.dataset.productLightboxKeyboardBound = "true";
  }
}

function buildDesktopDescriptionMarkup(descriptionText) {
  const text = (descriptionText || "").trim();
  const marker =
    "Ten dekoracyjny detal łączy ozdobną formę z funkcjonalnością, skrywając";
  const markerIndex = text.indexOf(marker);

  if (markerIndex === -1) {
    return `<p class="description">${text}</p>`;
  }

  const splitEnd = markerIndex + marker.length;
  const shortText = text.slice(0, splitEnd).trim();
  const longText = text.slice(splitEnd).trim();

  if (!longText) {
    return `<p class="description">${text}</p>`;
  }

  return `
    <p class="description description-collapsible">
      <span class="description-short">${shortText}</span><span class="description-more" hidden> ${longText}<button type="button" class="description-collapse-inline" aria-expanded="true" aria-label="Zwiń opis" hidden>...</button></span>
    </p>
    <button type="button" class="description-expand-button" aria-expanded="false" aria-label="Rozwiń opis">...</button>
  `;
}

function setupDesktopDescriptionExpand() {
  document
    .querySelectorAll(".description.description-collapsible")
    .forEach((descriptionNode) => {
      if (descriptionNode.dataset.bound === "true") return;

      const expandButton = descriptionNode.nextElementSibling;
      const hiddenPart = descriptionNode.querySelector(".description-more");
      const collapseButton = descriptionNode.querySelector(
        ".description-collapse-inline",
      );

      if (!(expandButton instanceof HTMLButtonElement)) return;
      if (!(hiddenPart instanceof HTMLElement)) return;
      if (!(collapseButton instanceof HTMLButtonElement)) return;

      expandButton.addEventListener("click", () => {
        hiddenPart.hidden = false;
        collapseButton.hidden = false;
        descriptionNode.classList.add("is-expanded");
        expandButton.hidden = true;
        expandButton.setAttribute("aria-expanded", "true");
        syncDesktopDetailsColumnHeight();
      });

      collapseButton.addEventListener("click", () => {
        hiddenPart.hidden = true;
        collapseButton.hidden = true;
        descriptionNode.classList.remove("is-expanded");
        expandButton.hidden = false;
        expandButton.setAttribute("aria-expanded", "false");
        syncDesktopDetailsColumnHeight();
      });

      descriptionNode.dataset.bound = "true";
    });
}

function renderMobileView(container, product) {
  const productImages = getProductGalleryImages(product);
  const firstImage = productImages[0] || "";
  const firstImageMarkup = firstImage
    ? `<img src="${resolveAssetPath(firstImage)}" alt="${product.model} ${product.color} - zdjęcie 1" class="main-image" data-product-image-index="0">`
    : buildProductImagePlaceholderMarkup(
        product,
        "product-image-placeholder--detail",
      );
  const firstImageDisplayMarkup = product.model === "Pralinka"
    ? `<div class="pralinka-detail-image-frame">${firstImageMarkup}</div>`
    : firstImageMarkup;

  const tabsList = [
    { id: "szczegoly-mob", label: "SZCZEGÓŁY", content: product.details },
    { id: "material-mob", label: "MATERIAŁ", content: product.material },
    { id: "pielegnacja-mob", label: "PIELĘGNACJA", content: product.care },
    { id: "dostawa-mob", label: "DOSTAWA", content: product.delivery },
  ];

  // Kontener dla widoku mobilnego
  const mobileWrapper = document.createElement("div");
  mobileWrapper.className = `product-wrapper${product.model === "Pralinka" ? " product-wrapper--pralinka" : ""}`; // Ten kontener będzie ukryty na desktopie

  mobileWrapper.innerHTML = `
    <div class="main-info">
      <div class="product-title">
        <span class="label">model</span>
        <span class="name">${product.model}</span>
      </div>
      <div class="product-content">
        ${firstImageDisplayMarkup}
        <div class="color-title">
          <span class="label">kolor</span>
          <span class="name">${product.color}</span>
          <span class="status${!isProductAvailable(product) ? " is-unavailable" : product.isLastItems === true ? " is-last-items" : ""}">${getProductAvailabilityLabel(product)}</span>
        </div>
        <p class="description">${product.description}</p>
      </div>
    </div>
    ${
      productImages.length > 1
        ? `
      <div class="gallery">
        ${productImages
          .slice(1)
          .map((imgSrc, index) => {
            const imageMarkup = `<img src="${resolveAssetPath(imgSrc)}" alt="${product.model} ${product.color} - zdjęcie ${index + 2}" class="gallery-image" data-product-image-index="${index + 1}">`;
            return product.model === "Pralinka"
              ? `<div class="pralinka-detail-image-frame">${imageMarkup}</div>`
              : imageMarkup;
          })
          .join("")}
      </div>
    `
        : ""
    }
  `;
  container.appendChild(mobileWrapper);

  const footerActions = document.createElement("div");
  footerActions.className = "footer-actions"; // Ten kontener też będzie ukryty na desktopie
  footerActions.innerHTML = `
    <div class="tabs">
      ${tabsList.map((tab) => `<button class="tab-button" onclick="toggleMobileTab(this, '${tab.id}')">${tab.label}</button>`).join("")}
      <div id="tabsContentContainer-mob">
        ${tabsList.map((tab) => `<div class="tabs-content" id="${tab.id}">${tab.content}</div>`).join("")}
      </div>
    </div>
    <div class="purchase-section">
      ${buildProductPriceMarkup(product)}
      ${buildBuyButtonMarkup(product)}
    </div>
  `;
  container.appendChild(footerActions);
}

function renderDesktopView(container, product) {
  const productImages = getProductGalleryImages(product);
  const tabsList = [
    { id: "szczegoly-desk", label: "SZCZEGÓŁY", content: product.details },
    { id: "material-desk", label: "MATERIAŁ", content: product.material },
    { id: "pielegnacja-desk", label: "PIELĘGNACJA", content: product.care },
    { id: "dostawa-desk", label: "DOSTAWA", content: product.delivery },
  ];

  const desktopLayout = document.createElement("div");
  desktopLayout.className = `product-layout-grid${product.model === "Pralinka" ? " product-layout-grid--pralinka" : ""}`; // Ten layout jest widoczny tylko na desktopie

  desktopLayout.innerHTML = `
    <div class="product-image-column">
      <div class="desktop-gallery-container">
        ${
          productImages.length > 0
            ? productImages
                .map(
                  (imgSrc, index) => `
          <img src="${resolveAssetPath(imgSrc)}" alt="${product.model} ${product.color} - zdjęcie ${index + 1}" class="gallery-image ${index === 0 ? "active" : ""}" data-index="${index}" data-product-image-index="${index}">
        `,
                )
                .join("")
            : buildProductImagePlaceholderMarkup(
                product,
                "product-image-placeholder--detail",
              )
        }
        ${
          productImages.length > 1
            ? `
          <button class="gallery-arrow prev" onclick="changeDesktopImage(-1)"><img src="${toSitePath("images/back-icon.png")}" alt="Wstecz" class="back-icon"></button>
          <button class="gallery-arrow next" onclick="changeDesktopImage(1)"><img src="${toSitePath("images/back-icon.png")}" alt="Dalej" class="back-icon back-icon-next"></button>
        `
            : ""
        }
      </div>
    </div>
    <div class="product-details-column">
      <div class="product-title">
        <span class="label">model</span>
        <span class="name">${product.model}</span>
      </div>
      <div class="color-title">
        <span class="label">kolor</span>
        <span class="name">${product.color}</span>
        <span class="status${!isProductAvailable(product) ? " is-unavailable" : product.isLastItems === true ? " is-last-items" : ""}">${getProductAvailabilityLabel(product)}</span>
      </div>
      ${buildDesktopDescriptionMarkup(product.description)}
      <div class="purchase-section">
        ${buildProductPriceMarkup(product)}
        ${buildBuyButtonMarkup(product)}
      </div>
      <div class="tabs-section">
        <div class="tabs">
          ${tabsList.map((tab, index) => `<button class="tab-button" onclick="toggleDesktopTab(this, '${tab.id}')">${tab.label}</button>`).join("")}
        </div>
        <div class="tabs-content-container">
          ${tabsList.map((tab, index) => `<div id="${tab.id}" class="tabs-content">${tab.content}</div>`).join("")}
        </div>
      </div>
    </div>
  `;
  container.appendChild(desktopLayout);

  // Po dodaniu elementu do DOM, inicjalizujemy galerię
  setupDesktopGallery();
  syncDesktopDetailsColumnHeight();
}

let currentDesktopImageIndex = 0;
let totalDesktopImages = 0;
let desktopDetailsColumnObserver = null;
let desktopDetailsResizeBound = false;
let desktopDetailsSyncFrameId = 0;
let lastDesktopProductViewportMode = null;

function resetProductPageScrollPosition() {
  if (!document.body.classList.contains("product-page")) return;

  if (window.scrollY !== 0 || window.scrollX !== 0) {
    window.scrollTo(0, 0);
  }
  if (document.documentElement.scrollTop !== 0) {
    document.documentElement.scrollTop = 0;
  }
  if (document.body.scrollTop !== 0) {
    document.body.scrollTop = 0;
  }

  const detailContainer = document.querySelector(".product-detail-container");
  if (
    detailContainer instanceof HTMLElement &&
    detailContainer.scrollTop !== 0
  ) {
    detailContainer.scrollTop = 0;
  }
}

function scheduleDesktopProductLayoutSync() {
  syncDesktopDetailsColumnHeight();
  syncDesktopGalleryArrowOffsets();

  if (desktopDetailsSyncFrameId) {
    cancelAnimationFrame(desktopDetailsSyncFrameId);
  }

  desktopDetailsSyncFrameId = requestAnimationFrame(() => {
    desktopDetailsSyncFrameId = 0;
    syncDesktopDetailsColumnHeight();
    syncDesktopGalleryArrowOffsets();
  });
}

function setupDesktopGallery() {
  const galleryContainer = document.querySelector(".desktop-gallery-container");
  if (!galleryContainer) return;

  const images = galleryContainer.querySelectorAll(".gallery-image");
  totalDesktopImages = images.length;
  currentDesktopImageIndex = 0;

  images.forEach((img) => {
    if (!img.complete) {
      img.addEventListener(
        "load",
        () => {
          syncDesktopGalleryArrowOffsets();
          syncDesktopDetailsColumnHeight();
        },
        { once: true },
      );
    }
  });

  setupDesktopDetailsColumnObserver();
  updateDesktopGallery();
}

function changeDesktopImage(direction) {
  currentDesktopImageIndex += direction;

  if (currentDesktopImageIndex < 0) {
    currentDesktopImageIndex = totalDesktopImages - 1;
  } else if (currentDesktopImageIndex >= totalDesktopImages) {
    currentDesktopImageIndex = 0;
  }

  updateDesktopGallery();
}

function updateDesktopGallery() {
  const galleryContainer = document.querySelector(".desktop-gallery-container");
  if (!galleryContainer) return;

  const images = galleryContainer.querySelectorAll(".gallery-image");

  images.forEach((img, index) => {
    img.classList.toggle("active", index === currentDesktopImageIndex);
  });

  syncDesktopGalleryArrowOffsets();
  syncDesktopDetailsColumnHeight();
}

function syncDesktopDetailsColumnHeight() {
  const detailsColumn = document.querySelector(".product-details-column");

  if (!(detailsColumn instanceof HTMLElement)) return;

  const tabsContentContainer = detailsColumn.querySelector(
    ".tabs-content-container",
  );

  if (!window.matchMedia("(min-width: 1024px)").matches) {
    if (tabsContentContainer instanceof HTMLElement) {
      tabsContentContainer.classList.remove("is-scrollable");
    }

    detailsColumn.style.removeProperty("--desktop-gallery-height");
    detailsColumn.style.removeProperty("--desktop-tabs-max-height");
    lastDesktopProductViewportMode = "mobile";
    return;
  }

  if (window.matchMedia("(min-width: 1024px) and (max-height: 900px)").matches) {
    if (tabsContentContainer instanceof HTMLElement) {
      tabsContentContainer.classList.remove("is-scrollable");
    }

    detailsColumn.style.removeProperty("--desktop-gallery-height");
    detailsColumn.style.removeProperty("--desktop-tabs-max-height");

    if (lastDesktopProductViewportMode === "mobile") {
      resetProductPageScrollPosition();
    }
    lastDesktopProductViewportMode = "desktop-compact";
    return;
  }

  resetProductPageScrollPosition();
  lastDesktopProductViewportMode = "desktop-locked";

  const galleryContainer = document.querySelector(".desktop-gallery-container");
  const tabsSection = detailsColumn.querySelector(".tabs-section");
  const tabsHeader =
    tabsSection instanceof HTMLElement
      ? tabsSection.querySelector(".tabs")
      : null;
  const tabsScrollableContainer =
    tabsSection instanceof HTMLElement
      ? tabsSection.querySelector(".tabs-content-container")
      : null;

  if (
    !(galleryContainer instanceof HTMLElement) ||
    !(tabsSection instanceof HTMLElement) ||
    !(tabsHeader instanceof HTMLElement) ||
    !(tabsScrollableContainer instanceof HTMLElement)
  ) {
    detailsColumn.style.removeProperty("--desktop-gallery-height");
    detailsColumn.style.removeProperty("--desktop-tabs-max-height");
    return;
  }

  detailsColumn.style.removeProperty("--desktop-gallery-height");
  detailsColumn.style.removeProperty("--desktop-tabs-max-height");

  const galleryHeight = Math.round(
    galleryContainer.getBoundingClientRect().height,
  );

  if (galleryHeight > 0) {
    detailsColumn.style.setProperty(
      "--desktop-gallery-height",
      `${galleryHeight}px`,
    );
  } else {
    tabsScrollableContainer.classList.remove("is-scrollable");
    return;
  }

  const staticChildrenHeight = Array.from(detailsColumn.children)
    .filter((child) => child !== tabsSection)
    .reduce((total, child) => total + getOuterHeight(child), 0);

  const tabsHeaderHeight = getOuterHeight(tabsHeader);
  const availableTabsHeight = Math.max(
    0,
    galleryHeight - staticChildrenHeight - tabsHeaderHeight,
  );

  detailsColumn.style.setProperty(
    "--desktop-tabs-max-height",
    `${availableTabsHeight}px`,
  );

  requestAnimationFrame(() => {
    syncDesktopTabsOverflowState(tabsScrollableContainer);
  });
}

function syncDesktopTabsOverflowState(tabsContentContainer) {
  if (!(tabsContentContainer instanceof HTMLElement)) return;

  const hasOverflow =
    tabsContentContainer.scrollHeight - tabsContentContainer.clientHeight > 1;
  tabsContentContainer.classList.toggle("is-scrollable", hasOverflow);
}

function getOuterHeight(element) {
  if (!(element instanceof HTMLElement)) return 0;

  const computedStyle = window.getComputedStyle(element);
  const marginTop = parseFloat(computedStyle.marginTop) || 0;
  const marginBottom = parseFloat(computedStyle.marginBottom) || 0;

  return element.getBoundingClientRect().height + marginTop + marginBottom;
}

function setupDesktopDetailsColumnObserver() {
  if (desktopDetailsColumnObserver) {
    desktopDetailsColumnObserver.disconnect();
    desktopDetailsColumnObserver = null;
  }

  const galleryContainer = document.querySelector(".desktop-gallery-container");

  if (!desktopDetailsResizeBound) {
    window.addEventListener("resize", scheduleDesktopProductLayoutSync);
    if (window.visualViewport) {
      window.visualViewport.addEventListener(
        "resize",
        scheduleDesktopProductLayoutSync,
      );
    }
    desktopDetailsResizeBound = true;
  }

  if (!(galleryContainer instanceof HTMLElement)) {
    syncDesktopDetailsColumnHeight();
    return;
  }

  if (typeof ResizeObserver === "undefined") {
    syncDesktopDetailsColumnHeight();
    return;
  }

  desktopDetailsColumnObserver = new ResizeObserver(() => {
    syncDesktopDetailsColumnHeight();
    syncDesktopGalleryArrowOffsets();
  });

  desktopDetailsColumnObserver.observe(galleryContainer);
  syncDesktopDetailsColumnHeight();
}

function syncDesktopGalleryArrowOffsets() {
  if (!window.matchMedia("(min-width: 1024px)").matches) return;

  const galleryContainer = document.querySelector(".desktop-gallery-container");
  if (!galleryContainer) return;

  const activeImage = galleryContainer.querySelector(".gallery-image.active");
  if (!activeImage) return;

  const containerWidth = galleryContainer.clientWidth;
  const containerHeight = galleryContainer.clientHeight;
  const naturalWidth = activeImage.naturalWidth;
  const naturalHeight = activeImage.naturalHeight;

  if (!containerWidth || !containerHeight || !naturalWidth || !naturalHeight)
    return;

  const scale = Math.min(
    containerWidth / naturalWidth,
    containerHeight / naturalHeight,
  );
  const renderedWidth = naturalWidth * scale;
  const sideGap = Math.max(0, (containerWidth - renderedWidth) / 2);

  galleryContainer.style.setProperty("--gallery-side-gap", `${sideGap}px`);
}

function initializeTabs() {
  // Ta funkcja może być pusta, jeśli używamy `onclick` bezpośrednio w HTML,
  // lub można tu przenieść logikę z `toggleTab` dla lepszej praktyki.
  // Na razie zostawiamy `onclick` dla prostoty.
}

function scrollMobileProductPageToBottom(footerElement) {
  if (!footerElement) return;
  if (window.matchMedia("(min-width: 1024px)").matches) return;

  const purchaseSection = footerElement.querySelector(".purchase-section");
  if (!purchaseSection) return;

  window.scrollTo({
    top: document.documentElement.scrollHeight,
    behavior: "smooth",
  });
}

// Dedykowana funkcja dla zakładek mobilnych
function toggleMobileTab(buttonEl, tabId) {
  const footer = buttonEl.closest(".footer-actions");
  const allButtons = footer.querySelectorAll(".tab-button");

  const contentContainer = document.getElementById("tabsContentContainer-mob");
  const allContents = contentContainer.querySelectorAll(".tabs-content");
  const targetContent = contentContainer.querySelector(`#${tabId}`);

  const isCurrentlyActive = buttonEl.classList.contains("active");

  allContents.forEach((c) => c.classList.remove("active"));
  allButtons.forEach((b) => b.classList.remove("active"));

  if (isCurrentlyActive) {
    buttonEl.blur();
    return;
  }

  if (!isCurrentlyActive) {
    if (targetContent) targetContent.classList.add("active");
    buttonEl.classList.add("active");

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollMobileProductPageToBottom(footer);
      });
    });
  }
}

// Dedykowana funkcja dla zakładek na desktopie
function toggleDesktopTab(buttonEl, tabId) {
  const section = buttonEl.closest(".tabs-section");
  const allButtons = section.querySelectorAll(".tab-button");
  const contentContainer = section.querySelector(".tabs-content-container");
  const allContents = contentContainer.querySelectorAll(".tabs-content");
  const targetContent = contentContainer.querySelector(`#${tabId}`);

  const isCurrentlyActive = buttonEl.classList.contains("active");

  // Ukryj wszystko
  allContents.forEach((c) => c.classList.remove("active"));
  allButtons.forEach((b) => b.classList.remove("active"));

  // Jeśli nie była aktywna, pokaż ją
  if (!isCurrentlyActive) {
    if (targetContent) targetContent.classList.add("active");
    buttonEl.classList.add("active");
  }

  syncDesktopDetailsColumnHeight();
}

function getParentPageUrl() {
  const path = window.location.pathname.toLowerCase();

  if (path.includes("/zamowienie")) {
    const urlParams = new URLSearchParams(window.location.search);
    const slug = urlParams.get("slug");

    if (slug) {
      return `${toSitePath("produkt/")}?slug=${encodeURIComponent(slug)}`;
    }

    return toSitePath("modele/");
  }

  if (path.includes("/produkt")) {
    const urlParams = new URLSearchParams(window.location.search);
    const slug = urlParams.get("slug");
    const product =
      slug && typeof getProductBySlug === "function"
        ? getProductBySlug(slug)
        : null;

    if (
      product?.model === "Pralinka" &&
      (!isPralinkiPublicLaunchEnabled() ||
        getProductEntrySource() === "pralinki")
    ) {
      return toSitePath("pralinki/");
    }

    return toSitePath("modele/");
  }

  if (path.includes("/modele")) {
    return toSitePath();
  }

  if (path.includes("/o-marce")) {
    return toSitePath();
  }

  if (path.includes("/kontakt")) {
    return toSitePath();
  }

  if (path.includes("/pralinki")) {
    return toSitePath();
  }

  if (path.includes("/regulamin") || path.includes("/polityka-prywatnosci")) {
    return toSitePath();
  }

  return null;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function navigateWithPageTransition(targetUrl) {
  if (!targetUrl) return;

  const current = window.location.href;
  if (current === targetUrl || current === targetUrl + "/") return;

  if (prefersReducedMotion()) {
    window.location.href = targetUrl;
    return;
  }

  document.body.classList.add("page-transition-leave");

  window.setTimeout(() => {
    window.location.href = targetUrl;
  }, 220);
}

function isAnimatableInternalLink(linkEl) {
  if (!linkEl) return false;

  const href = linkEl.getAttribute("href");
  if (!href || href.startsWith("#")) return false;

  if (linkEl.hasAttribute("download")) return false;

  const target = linkEl.getAttribute("target");
  if (target && target.toLowerCase() === "_blank") return false;

  if (/^(mailto:|tel:|javascript:)/i.test(href)) return false;

  const destination = new URL(linkEl.href, window.location.href);
  if (destination.origin !== window.location.origin) return false;

  const currentWithoutHash = `${window.location.origin}${window.location.pathname}${window.location.search}`;
  const destinationWithoutHash = `${destination.origin}${destination.pathname}${destination.search}`;

  return currentWithoutHash !== destinationWithoutHash;
}

function setupPageTransitions() {
  if (!prefersReducedMotion()) {
    document.body.classList.add("page-transition-enter");
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!isAnimatableInternalLink(link)) return;

    event.preventDefault();
    navigateWithPageTransition(link.href);
  });
}

function resetPageTransitionState() {
  const body = document.body;
  if (!body) return;

  body.classList.remove("page-transition-leave");
  body.classList.remove("page-transition-enter");

  if (prefersReducedMotion()) return;

  // Wymuś ukrycie, żeby animacja miała punkt startowy
  body.style.opacity = "0";

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      body.style.opacity = "";
      body.classList.add("page-transition-enter");
    });
  });
}

function setupHolidayNotice() {
  const overlay = document.getElementById("holidayNoticeOverlay");
  const dialog = overlay?.querySelector(".holiday-notice");
  const closeButton = overlay?.querySelector(".holiday-notice-close");

  if (!overlay || !dialog || !closeButton) return;

  const backgroundElements = [
    document.querySelector(".header"),
    document.querySelector(".home-container"),
  ].filter(Boolean);

  // Klik w tło (overlay poza kartą komunikatu) zamyka modal, tak jak przycisk X.
  let pointerDownTarget = null;

  const handleOverlayPointerDown = (event) => {
    pointerDownTarget = event.target;
  };

  const handleOverlayClick = (event) => {
    // Zamykamy tylko wtedy, gdy klik zaczął się i skończył na tle — zaznaczanie
    // tekstu rozpoczęte wewnątrz karty i puszczone poza nią nie zamyka modala.
    if (pointerDownTarget !== overlay || event.target !== overlay) return;
    closeNotice();
  };

  const closeNotice = () => {
    if (overlay.hidden) return;

    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("holiday-notice-open");
    backgroundElements.forEach((element) => {
      element.removeAttribute("aria-hidden");
    });
    document.removeEventListener("keydown", handleDialogKeydown);
    overlay.removeEventListener("pointerdown", handleOverlayPointerDown);
    overlay.removeEventListener("click", handleOverlayClick);
  };

  const handleDialogKeydown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeNotice();
      return;
    }

    if (event.key === "Tab") {
      // Komunikat ma tylko jeden element interaktywny — przycisk zamknięcia.
      event.preventDefault();
      closeButton.focus({ preventScroll: true });
    }
  };

  overlay.hidden = false;
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("holiday-notice-open");
  backgroundElements.forEach((element) => {
    element.setAttribute("aria-hidden", "true");
  });
  closeButton.addEventListener("click", closeNotice);
  overlay.addEventListener("pointerdown", handleOverlayPointerDown);
  overlay.addEventListener("click", handleOverlayClick);
  document.addEventListener("keydown", handleDialogKeydown);
  dialog.focus({ preventScroll: true });
}

function setupHamburgerMenu() {
  const menuButton = document.querySelector(".menu-button");
  const header = document.querySelector(".header");
  if (!menuButton || !header) return;

  const currentPage =
    window.location.pathname.replace(/index\.html$/i, "").replace(/\/+$/, "") ||
    "/";

  let menuOverlay = document.getElementById("mobileMenuOverlay");
  if (!menuOverlay) {
    menuOverlay = document.createElement("aside");
    menuOverlay.id = "mobileMenuOverlay";
    menuOverlay.className = "mobile-menu-overlay";
    menuOverlay.setAttribute("aria-hidden", "true");
    menuOverlay.inert = true;
    menuOverlay.innerHTML = `
      <nav class="mobile-menu-panel" aria-label="Menu główne">
        <a href="${toSitePath("modele/")}" class="mobile-menu-link">DOSTĘPNE MODELE</a>
        <a href="${toSitePath("o-marce/")}" class="mobile-menu-link">O MARCE</a>
        <a href="${toSitePath("kontakt/")}" class="mobile-menu-link">KONTAKT</a>
        <button type="button" class="mobile-menu-link mobile-menu-cookie-button" data-cookie-settings>USTAWIENIA COOKIES</button>
      </nav>
    `;
    document.body.appendChild(menuOverlay);
  }

  const closeMenu = () => {
    menuOverlay.classList.remove("is-open");
    menuOverlay.setAttribute("aria-hidden", "true");
    menuOverlay.inert = true;
    menuButton.classList.remove("is-active");
    menuButton.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
    header.classList.remove("is-fixed-on-menu-open");
  };

  const openMenu = () => {
    menuOverlay.classList.add("is-open");
    menuOverlay.setAttribute("aria-hidden", "false");
    menuOverlay.inert = false;
    menuButton.classList.add("is-active");
    menuButton.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    header.classList.add("is-fixed-on-menu-open");
  };

  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-controls", "mobileMenuOverlay");

  menuOverlay.querySelectorAll("a.mobile-menu-link").forEach((link) => {
    const href = link.getAttribute("href") || "";
    const targetPage =
      href.replace(/index\.html$/i, "").replace(/\/+$/, "") || "/";
    const isCurrent = targetPage === currentPage;

    link.classList.toggle("is-current", isCurrent);
    if (isCurrent) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  menuButton.addEventListener("click", (event) => {
    event.preventDefault();

    const isOpen = menuOverlay.classList.contains("is-open");
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  menuOverlay.addEventListener("click", (event) => {
    if (event.target === menuOverlay) {
      closeMenu();
    }
  });

  menuOverlay.querySelectorAll("a, [data-cookie-settings]").forEach((link) => {
    link.addEventListener("click", () => {
      closeMenu();
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuOverlay.classList.contains("is-open")) {
      closeMenu();
    }
  });
}

function setupBackButtonNavigation() {
  const backButton = document.querySelector(".back-button");
  if (!backButton) {
    return;
  }

  const parentPageUrl = getParentPageUrl();
  if (!parentPageUrl) {
    backButton.classList.add("hidden");
    return;
  }

  backButton.classList.remove("hidden");
  backButton.addEventListener("click", function (event) {
    event.preventDefault();
    navigateWithPageTransition(parentPageUrl);
  });
}

function markSafariBrowser() {
  const userAgent = navigator.userAgent;
  const isSafari =
    /Safari/i.test(userAgent) &&
    !/Chrome|Chromium|Edg|OPR|CriOS|FxiOS|Firefox/i.test(userAgent);

  if (isSafari) {
    document.documentElement.classList.add("is-safari");
  }
}

// LastItems

function isProductLastItems(product) {
  return isProductAvailable(product) && product.isLastItems === true;
}

// Polepsz nawigację wstecz
document.addEventListener("DOMContentLoaded", function () {
  markSafariBrowser();
  resetPageTransitionState();

  const currentPath = window.location.pathname.toLowerCase();
  if (currentPath.includes("/pralinki")) {
    markPralinkiInviteAccess();
    setProductEntrySource("pralinki");
  } else if (currentPath.includes("/modele")) {
    setProductEntrySource("modele");
  }

  setupHamburgerMenu();
  setupHolidayNotice();
  setupBackButtonNavigation();

  // Uruchomienie renderowania po załadowaniu DOM
  if (document.getElementById("productContainer")) {
    renderProductDetail();
  }

  if (document.getElementById("orderFormContainer")) {
    renderOrderForm();
  }

  if (document.getElementById("modelsContainer")) {
    renderModels();
  }

  document.addEventListener(
    "click",
    function (clickEvent) {
      const buyLink =
        clickEvent.target instanceof Element
          ? clickEvent.target.closest(".buy-button[data-buy-slug]")
          : null;
      if (!buyLink) return;

      const buySlug = buyLink.getAttribute("data-buy-slug");
      if (buySlug && canUseSessionStorage()) {
        try {
          window.sessionStorage.setItem(
            ORDER_FORM_FRESH_SEED_STORAGE_KEY,
            buySlug,
          );
        } catch {
          // Ignorujemy błąd zapisu w sessionStorage.
        }
      }
    },
    { capture: true },
  );

  window.addEventListener("resize", syncDesktopGalleryArrowOffsets);

  window.addEventListener("pageshow", function (event) {
    if (!event.persisted) return;

    resetPageTransitionState();
    if (document.getElementById("productContainer")) renderProductDetail();
    if (document.getElementById("orderFormContainer")) renderOrderForm();
    if (document.getElementById("modelsContainer")) renderModels();
  });
});