// ==========================================
// admin.js الكامل - الجزء 1/2
// ==========================================

const FRESH_RESET_FLAG = "mohannad_fresh_reset_v2";
const HIDDEN_CATS_KEY = "hidden_admin_categories";
const CUSTOM_CATS_KEY = "custom_categories";
const SUB_ITEMS_KEY = "mohannad_sub_category_items";

const BLOCKED_CATEGORIES = [
  "خدمات السوشيال ميديا",
  "خدمات شركات الاتصالات السورية",
  "قسم الاشتراكات",
  "قسم خدمات الرصيد السوري",
  "قسم الرصيد السوري",
  "قسم الإعلانات الممولة",
  "قسم الرقام",
  "قسم شحن التطبيقات",
  "قسم شحن الألعاب",
  "قسم شحن جميع الألعاب",
  "قسم شحن عملات لمنصات البثوث",
  "رصيد MTN",
  "رصيد Syriatel",
  "رصيد ام تي ان MTN"
];

function normalizeText(str) {
  return String(str || "")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function getHiddenCategories() {
  try {
    const arr = JSON.parse(localStorage.getItem(HIDDEN_CATS_KEY) || "[]");
    return Array.isArray(arr) ? arr.map(s => String(s || "").trim()).filter(Boolean) : [];
  } catch (e) {
    return [];
  }
}

function getCustomCategories() {
  try {
    const arr = JSON.parse(localStorage.getItem(CUSTOM_CATS_KEY) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function getSubItems() {
  try {
    const arr = JSON.parse(localStorage.getItem(SUB_ITEMS_KEY) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function isBlockedCategoryName(name) {
  const n = normalizeText(name);
  if (!n) return false;
  return BLOCKED_CATEGORIES.some(b => normalizeText(b) === n);
}

(function initCleanStorageOnce() {
  try {
    const hidden = getHiddenCategories();
    BLOCKED_CATEGORIES.forEach(b => {
      if (!hidden.some(h => normalizeText(h) === normalizeText(b))) {
        hidden.push(b);
      }
    });
    localStorage.setItem(HIDDEN_CATS_KEY, JSON.stringify(hidden));

    const cleanedCustom = getCustomCategories().filter(c => c && !isBlockedCategoryName(c.name));
    localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(cleanedCustom));

    if (localStorage.getItem(FRESH_RESET_FLAG) !== "1") {
      localStorage.setItem(SUB_ITEMS_KEY, JSON.stringify([]));
      localStorage.setItem("products", JSON.stringify([]));
      if (typeof setDB === "function") {
        try { setDB("products", []); } catch (e) {}
        try { setDB("custom_categories", cleanedCustom); } catch (e) {}
      }
      localStorage.setItem(FRESH_RESET_FLAG, "1");
    }
  } catch (e) {}
})();

function isSubOrChildRecord(rec) {
  if (!rec) return false;
  if (isBlockedCategoryName(rec.name)) return true;

  const typeVal = normalizeText(rec.type);
  const typeLbl = normalizeText(rec.typeLabel);
  const name = normalizeText(rec.name);

  const isMain =
    typeVal === "main" ||
    typeVal === "قسم رئيسي" ||
    typeLbl === "قسم رئيسي";

  if (!isMain) return true;

  return (
    name.includes("رصيد") ||
    name.includes("وحدات") ||
    name.includes("mtn") ||
    name.includes("syriatel") ||
    name.includes("سيريتل")
  );
}

function getActiveCategories() {
  const hidden = getHiddenCategories();
  const custom = getCustomCategories();
  const map = new Map();

  custom.forEach(c => {
    const name = String((c && c.name) || "").trim();
    const isHidden = hidden.some(h => normalizeText(h) === normalizeText(name));
    if (name && !isHidden && !isBlockedCategoryName(name) && !isSubOrChildRecord(c)) {
      map.set(name, {
        id: c.id || "cat_" + Date.now(),
        name: name,
        type: c.typeLabel || c.type || "قسم رئيسي",
        image: c.image || ""
      });
    }
  });

  return Array.from(map.values());
}

window.openAdminPanel = function() {
  const adminWrapper = document.getElementById("admin-wrapper");
  if (adminWrapper) {
    adminWrapper.classList.remove("hidden");
  }
  syncAddCategoryTypeSelect(true);
};

window.closeAdminPanel = function() {
  const adminWrapper = document.getElementById("admin-wrapper");
  if (adminWrapper) {
    adminWrapper.classList.add("hidden");
  }
};

window.switchAdminSection = function(sectionId, evt) {
  const sections = document.querySelectorAll(".admin-content-area section");
  sections.forEach(sec => sec.classList.add("hidden"));

  const targetSec = document.getElementById("sec-" + sectionId);
  if (targetSec) {
    targetSec.classList.remove("hidden");
  }

  const navItems = document.querySelectorAll(".admin-sidebar .admin-nav-item");
  navItems.forEach(item => item.classList.remove("active"));

  const activeEvt = evt || (typeof window.event !== "undefined" ? window.event : null);
  if (activeEvt && activeEvt.target) {
    const btn = activeEvt.target.closest(".admin-nav-item") || activeEvt.target;
    if (btn && btn.classList) btn.classList.add("active");
  }

  if (sectionId === "categories") {
    window.loadAdminCategories();
  } else if (sectionId === "products") {
    window.loadAdminProductsTable();
  } else if (sectionId === "users") {
    window.loadAdminUsers();
  } else if (sectionId === "import-supplier") {
    populateTargetCategoriesSelect();
  } else {
    syncAddCategoryTypeSelect(true);
  }
};

function populateTargetCategoriesSelect() {
  const select = document.getElementById("supplier-target-category");
  if (!select) return;

  const cats = getActiveCategories();
  const prevVal = select.value;
  select.innerHTML = cats.length
    ? cats.map(c => `<option value="${c.id}">${c.name}</option>`).join("")
    : `<option value="">أضف قسماً أولاً</option>`;

  if (prevVal && Array.from(select.options).some(o => o.value === prevVal)) {
    select.value = prevVal;
  }
}

function syncAddCategoryTypeSelect(force = false) {
  const adminBox = document.getElementById("admin-wrapper");
  if (!adminBox) return;

  const selects = Array.from(adminBox.querySelectorAll("select")).filter(
    s => s && s.id !== "supplier-target-category"
  );

  const activeCats = getActiveCategories();
  const expectedItems = [
    { value: "main", text: "قسم رئيسي" },
    { value: "sub", text: "قسم فرعي" },
    ...activeCats.map(c => ({ value: c.name, text: c.name }))
  ];

  selects.forEach(sel => {
    if (document.activeElement === sel || sel.matches(":focus, :active")) return;

    const currentTexts = Array.from(sel.options).map(o => (o.textContent || "").trim());
    const expectedTexts = expectedItems.map(i => i.text);
    const isSame =
      currentTexts.length === expectedTexts.length &&
      currentTexts.every((t, idx) => t === expectedTexts[idx]);

    if (!force && isSame) return;
    if (isSame && sel.options.length > 0) return;

    const prevVal = sel.value;
    sel.innerHTML = expectedItems
      .map(item => `<option value="${item.value}" style="background:#0c1527;color:#ffffff;">${item.text}</option>`)
      .join("");

    if (prevVal) {
      const found = Array.from(sel.options).find(
        o => o.value === prevVal || (o.textContent || "").trim() === prevVal
      );
      if (found) sel.value = found.value;
    }

    sel.style.setProperty("color", "#ffffff", "important");
    sel.style.setProperty("background-color", "#0c1527", "important");
  });
}

function renderSupplierProductsList(container, products) {
  container.innerHTML = products.map(prod => `
    <div style="background:#0c1527; padding:12px; border-radius:10px; margin-bottom:10px; border:1px solid rgba(56,189,248,0.2); display:flex; justify-content:space-between; align-items:center;">
      <div>
        <div style="font-weight:bold; color:#fff; margin-bottom:4px;">${prod.name || prod.title || "خدمة بدون اسم"}</div>
        <div style="font-size:0.8rem; color:#38bdf8;">السعر: $${prod.price || prod.rate || prod.cost || "0.00"}</div>
      </div>
      <button type="button" onclick="importSingleProductToStore('${encodeURIComponent(JSON.stringify(prod))}')" style="background:#10b981; color:#fff; border:none; padding:6px 12px; border-radius:6px; font-weight:bold; cursor:pointer;">
        إضافة للمتجر
      </button>
    </div>
  `).join("");
}

window.searchSupplierCatalog = async function() {
  populateTargetCategoriesSelect();
  const container = document.getElementById("supplier-results-container");
  if (!container) return;

  container.innerHTML = `<div style="color:#38bdf8; text-align:center; padding:15px;">⏳ جاري جلب الخدمات من المورد...</div>`;

  const urlInput = document.getElementById("supplier-api-url") || document.getElementById("gateway-api-endpoint");
  const tokenInput = document.getElementById("supplier-api-key") || document.getElementById("gateway-secret-token");
  const searchInput = document.getElementById("supplier-search-input") || document.querySelector("input[placeholder*='اسم التطبيق']");

  let apiUrl = (urlInput && urlInput.value.trim())
    ? urlInput.value.trim()
    : (localStorage.getItem("supplier_api_url") || "https://api.shams4store.com/client/api/products");

  if (apiUrl.endsWith("/api-docs")) {
    apiUrl = "https://api.shams4store.com/client/api/products";
  }

  const apiToken = (tokenInput && tokenInput.value.trim())
    ? tokenInput.value.trim()
    : (localStorage.getItem("supplier_api_key") || "");
  const keyword = searchInput ? searchInput.value.trim().toLowerCase() : "";

  localStorage.setItem("supplier_api_url", apiUrl);
  localStorage.setItem("supplier_api_key", apiToken);

  const workerProxy = `https://rapid-dew-4b71.fhdsd686.workers.dev?url=${encodeURIComponent(apiUrl)}&token=${encodeURIComponent(apiToken)}`;

  let data = null;
  let fetchedSuccessfully = false;

  try {
    const response = await fetch(workerProxy, { method: "GET" });
    const rawText = await response.text();
    const parsed = JSON.parse(rawText);
    if (response.ok && parsed && !parsed.error) {
      data = parsed;
      fetchedSuccessfully = true;
    }
  } catch (e) {}

  if (!fetchedSuccessfully) {
    try {
      const directUrl = apiToken
        ? `${apiUrl}${apiUrl.includes("?") ? "&" : "?"}token=${encodeURIComponent(apiToken)}`
        : apiUrl;
      const directRes = await fetch(directUrl, { method: "GET" });
      if (directRes.ok) {
        const directParsed = await directRes.json();
        if (directParsed && !directParsed.error) {
          data = directParsed;
          fetchedSuccessfully = true;
        }
      }
    } catch (e) {}
  }

  if (!fetchedSuccessfully || !data) {
    container.innerHTML = `
      <div style="color:#ef4444; text-align:center; padding:15px; background:#0c1527; border-radius:12px; border:1px solid rgba(239,68,68,0.3);">
        ❌ تعذر جلب الخدمات حالياً من المورد.
      </div>`;
    return;
  }

  let products = Array.isArray(data)
    ? data
    : (data.products || data.data?.products || data.data || data.services || []);

  if (!Array.isArray(products)) products = [];

  if (keyword) {
    products = products.filter(p => (p.name || p.title || "").toLowerCase().includes(keyword));
  }

  if (!products.length) {
    container.innerHTML = `<div style="color:#fbbf24; text-align:center; padding:15px;">⚠️ لا توجد منتجات مطابقة لبحثك.</div>`;
    return;
  }

  renderSupplierProductsList(container, products);
};

window.fetchFromExternalSupplierAPI = function() {
  const urlInput = document.getElementById("supplier-api-url");
  const tokenInput = document.getElementById("supplier-api-key");
  if (urlInput && urlInput.value.trim()) {
    localStorage.setItem("supplier_api_url", urlInput.value.trim());
  }
  if (tokenInput && tokenInput.value.trim()) {
    localStorage.setItem("supplier_api_key", tokenInput.value.trim());
  }
  window.searchSupplierCatalog();
};

window.importSingleProductToStore = function(encodedProd) {
  try {
    const prod = JSON.parse(decodeURIComponent(encodedProd));
    const catSelect = document.getElementById("supplier-target-category");
    const categoryId = (catSelect && catSelect.value) || "";
    const categoryName = (catSelect && catSelect.options[catSelect.selectedIndex] && catSelect.options[catSelect.selectedIndex].text) || "قسم عام";
    const priceVal = parseFloat(prod.price || prod.rate || prod.cost || 1);

    const localProducts = typeof getDB === "function" ? (getDB("products", []) || []) : JSON.parse(localStorage.getItem("products") || "[]");
    const newProduct = {
      id: "prod_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      name: prod.name || prod.title || "منتج",
      categoryId: categoryId,
      categoryName: categoryName,
      priceUSD: priceVal,
      supplierPriceUSD: priceVal
    };

    localProducts.push(newProduct);
    if (typeof setDB === "function") setDB("products", localProducts);
    localStorage.setItem("products", JSON.stringify(localProducts));
    alert("✅ تم إضافة المنتج للمتجر بنجاح!");
  } catch (e) {
    alert("⚠️ حدث خطأ أثناء إضافة المنتج.");
  }
};

window.deleteAdminCategoryRow = function(catName) {
  const cleanName = String(catName || "").trim();
  if (!cleanName) return;
  if (!confirm(`هل أنت متأكد من حذف "${cleanName}"؟`)) return;

  const hidden = getHiddenCategories();
  if (!hidden.some(h => normalizeText(h) === normalizeText(cleanName))) {
    hidden.push(cleanName);
    localStorage.setItem(HIDDEN_CATS_KEY, JSON.stringify(hidden));
  }

  const custom = getCustomCategories().filter(c => c && normalizeText(c.name) !== normalizeText(cleanName));
  localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(custom));

  const addedCard = document.getElementById("mohannad-cat-card-" + encodeURIComponent(cleanName));
  if (addedCard) addedCard.remove();

  window.loadAdminCategories();
  populateTargetCategoriesSelect();
  syncAddCategoryTypeSelect(true);
};

window.loadAdminCategories = function() {
  const tableBody = document.getElementById("admin-categories-table");
  if (!tableBody) return;

  const categories = getActiveCategories();
  if (!categories.length) {
    tableBody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:16px; color:#94a3b8;">لا توجد أقسام نشطة حالياً. أضف قسماً جديداً من تبويب «إضافة قسم».</td></tr>`;
    return;
  }

  tableBody.innerHTML = categories.map(cat => `
    <tr>
      <td style="padding: 10px; color: #fff; border-bottom: 1px solid rgba(255,255,255,0.1);">${cat.name}</td>
      <td style="padding: 10px; color: #38bdf8; border-bottom: 1px solid rgba(255,255,255,0.1);">${cat.type}</td>
      <td style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.1);">
        <button type="button" onclick="window.deleteAdminCategoryRow('${cat.name.replace(/'/g, "\\'")}')" style="background: #ef4444; color: #fff; border: none; padding: 5px 10px; border-radius: 6px; cursor: pointer;">حذف</button>
      </td>
    </tr>
  `).join("");
};
// ==========================================
// admin.js الكامل - الجزء 2/2
// ==========================================

function collectAllStoredUsers() {
  const found = [];

  if (typeof getDB === "function") {
    const dbUsers = getDB("users", []);
    if (Array.isArray(dbUsers)) found.push(...dbUsers);
  }

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i) || "";
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(parsed)) {
        parsed.forEach(item => {
          if (item && typeof item === "object" && !Array.isArray(item)) {
            const hasUserShape =
              ("password" in item || "pass" in item || "balance" in item || "balanceUSD" in item || "role" in item || "rank" in item || "vip" in item || "email" in item) &&
              (item.name || item.fullname || item.username || item.email);
            if (hasUserShape) found.push(item);
          }
        });
      } else if (parsed && typeof parsed === "object") {
        if (Array.isArray(parsed.users)) found.push(...parsed.users);
        if (parsed.currentUser && typeof parsed.currentUser === "object") found.push(parsed.currentUser);
      }
    } catch (e) {}
  }

  return found;
}

window.loadAdminProductsTable = async function() {
  const tbody = document.getElementById("admin-products-table");
  if (!tbody) return;

  let products = typeof getDB === "function" ? (getDB("products", []) || []) : JSON.parse(localStorage.getItem("products") || "[]");
  if (!Array.isArray(products)) products = [];

  if (!products.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:16px; color:#94a3b8;">لا توجد منتجات حالياً.</td></tr>`;
    return;
  }

  tbody.innerHTML = products.map((p, idx) => {
    const sup = parseFloat(p.supplierPriceUSD || p.supplier_price || p.priceUSD || p.price || 0).toFixed(2);
    const fin = parseFloat(p.priceUSD || p.finalPrice || p.price || 0).toFixed(2);
    const cat = p.categoryName || p.category || p.categoryId || "-";
    return `
      <tr>
        <td style="padding:10px; color:#fff; border-bottom:1px solid rgba(255,255,255,0.1);">${p.name || p.title || "منتج"}</td>
        <td style="padding:10px; color:#cbd5e1; border-bottom:1px solid rgba(255,255,255,0.1);">${cat}</td>
        <td style="padding:10px; color:#38bdf8; border-bottom:1px solid rgba(255,255,255,0.1);">$${sup} / $${fin}</td>
        <td style="padding:10px; border-bottom:1px solid rgba(255,255,255,0.1);">
          <button onclick="deleteAdminProduct('${p.id || ""}', ${idx})" style="background:#ef4444; color:#fff; border:none; padding:5px 10px; border-radius:6px; cursor:pointer;">حذف</button>
        </td>
      </tr>
    `;
  }).join("");
};

window.deleteAdminProduct = async function(prodId, idx) {
  if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;

  let products = typeof getDB === "function" ? (getDB("products", []) || []) : JSON.parse(localStorage.getItem("products") || "[]");
  if (Array.isArray(products) && products.length) {
    products = products.filter((p, i) => !(String(p.id || "") === String(prodId) && prodId !== "") && i !== idx);
    if (typeof setDB === "function") setDB("products", products);
    localStorage.setItem("products", JSON.stringify(products));
  }

  window.loadAdminProductsTable();
};

window.loadAdminUsers = async function() {
  const usersList = document.getElementById("admin-users-list");
  if (!usersList) return;

  const allCollected = collectAllStoredUsers();
  const map = new Map();
  allCollected.forEach(u => {
    const k = String(u.id || u.uid || u.email || u.username || u.name || u.fullname || "").trim().toLowerCase();
    if (k) {
      map.set(k, { ...(map.get(k) || {}), ...u });
    }
  });

  const users = Array.from(map.values());
  window._loadedAdminUsers = users;

  if (!users.length) {
    usersList.innerHTML = `<div style="color:#94a3b8; text-align:center; padding:16px; background:#0c1527; border-radius:12px;">لا يوجد مستخدمون محفوظون حالياً.</div>`;
    return;
  }

  usersList.innerHTML = users.map((u, idx) => {
    const isBanned = Boolean(u.banned || u.isBanned || u.status === "banned");
    return `
      <div style="background:#0c1527; padding:12px 14px; border-radius:12px; margin-bottom:10px; border:1px solid ${isBanned ? "rgba(239,68,68,0.45)" : "rgba(56,189,248,0.2)"}; display:flex; justify-content:space-between; align-items:center; gap:10px;">
        <div>
          <div style="font-weight:bold; color:#fff;">${u.name || u.fullname || u.username || u.email || "مستخدم"} ${isBanned ? '<span style="color:#ef4444; font-size:0.75rem;">(محظور)</span>' : ""}</div>
          <div style="font-size:0.8rem; color:#38bdf8; margin-top:4px;">المستوى: ${u.role || u.rank || u.vip || "عضو"} | الرصيد: $${parseFloat(u.balance || u.balanceUSD || 0).toFixed(2)}</div>
        </div>
        <button type="button" onclick="openUserBalanceModal(${idx})" style="background:#0284c7; color:#fff; border:none; padding:7px 12px; border-radius:8px; font-size:0.8rem; font-weight:bold; cursor:pointer; flex-shrink:0;">
          عرض الحساب
        </button>
      </div>
    `;
  }).join("");
};

function updateUserInStorages(targetUser, mutatorFn) {
  if (typeof getDB === "function" && typeof setDB === "function") {
    const dbUsers = getDB("users", []);
    if (Array.isArray(dbUsers) && dbUsers.length) {
      const idx = dbUsers.findIndex(item =>
        (targetUser.id && item.id === targetUser.id) ||
        (targetUser.email && item.email === targetUser.email) ||
        (targetUser.username && item.username === targetUser.username) ||
        (targetUser.name && item.name === targetUser.name)
      );
      if (idx !== -1) {
        mutatorFn(dbUsers, idx);
        setDB("users", dbUsers);
      }
    }
  }

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i) || "";
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(parsed)) {
        let changed = false;
        for (let j = parsed.length - 1; j >= 0; j--) {
          const item = parsed[j];
          if (
            item && typeof item === "object" &&
            ((targetUser.id && item.id === targetUser.id) ||
            (targetUser.email && item.email === targetUser.email) ||
            (targetUser.username && item.username === targetUser.username) ||
            (targetUser.name && item.name === targetUser.name))
          ) {
            mutatorFn(parsed, j);
            changed = true;
          }
        }
        if (changed) localStorage.setItem(key, JSON.stringify(parsed));
      }
    } catch (e) {}
  }
}

window.openUserBalanceModal = function(userIndex) {
  const users = window._loadedAdminUsers || [];
  const u = users[userIndex];
  if (!u) return;

  const oldModal = document.getElementById("admin-user-balance-modal");
  if (oldModal) oldModal.remove();

  const currentBal = parseFloat(u.balance ?? u.balanceUSD ?? 0);
  const displayName = u.name || u.fullname || u.username || u.email || "مستخدم";
  const displayRank = u.role || u.rank || u.vip || "عضو";
  const displayEmail = u.email || u.username || u.id || "غير متوفر";
  const displayPhone = u.whatsapp || u.phone || "غير مضاف";
  const displayPassword = u.password || u.pass || u.pwd || "غير متوفرة";
  const rawCreated = u.createdAt || u.created_at || u.date || u.joinDate || u.registeredAt || "";
  const displayCreated = rawCreated ? (new Date(rawCreated).toLocaleString("ar") || String(rawCreated)) : "غير مسجل";
  const isBanned = Boolean(u.banned || u.isBanned || u.status === "banned");

  const modal = document.createElement("div");
  modal.id = "admin-user-balance-modal";
  modal.style.cssText = `
    position: fixed; inset: 0; width: 100vw; height: 100vh;
    background: rgba(3, 7, 18, 0.85); backdrop-filter: blur(6px);
    display: flex; align-items: center; justify-content: center;
    z-index: 100000; padding: 16px;
  `;

  modal.innerHTML = `
    <div style="width:100%; max-width:360px; background:#0b1329; border:1.5px solid rgba(56,189,248,0.35); border-radius:20px; padding:20px; color:#fff; text-align:right; box-shadow:0 20px 50px rgba(0,0,0,0.6);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <h4 style="margin:0; font-size:1.05rem; color:#38bdf8;">تفاصيل وتعديل رصيد الحساب</h4>
        <button type="button" onclick="document.getElementById('admin-user-balance-modal').remove()" style="background:#ef4444; color:#fff; border:none; width:28px; height:28px; border-radius:50%; cursor:pointer; font-weight:bold;">✕</button>
      </div>
      <div style="background:#070e1a; padding:12px; border-radius:12px; font-size:0.84rem; line-height:1.8; margin-bottom:14px; border:1px solid rgba(255,255,255,0.08);">
        <div><strong>الاسم:</strong> ${displayName}</div>
        <div><strong>المعرف / البريد:</strong> ${displayEmail}</div>
        <div><strong>كلمة السر:</strong> <span style="color:#fbbf24;">${displayPassword}</span></div>
        <div><strong>تاريخ إنشاء الحساب:</strong> ${displayCreated}</div>
        <div><strong>المستوى:</strong> ${displayRank}</div>
        <div><strong>واتساب:</strong> ${displayPhone}</div>
        <div><strong>الحالة:</strong> ${isBanned ? '<span style="color:#ef4444; font-weight:bold;">محظور</span>' : '<span style="color:#10b981; font-weight:bold;">نشط</span>'}</div>
        <div><strong>الرصيد الحالي:</strong> <span style="color:#10b981; font-weight:bold;">$${currentBal.toFixed(2)}</span></div>
      </div>
      <label style="display:block; font-size:0.82rem; font-weight:bold; margin-bottom:6px; color:#cbd5e1;">الرصيد الجديد بالدولار ($):</label>
      <input type="number" step="any" id="new-user-balance-input" value="${currentBal.toFixed(2)}" style="width:100%; background:#050b18; border:1.5px solid rgba(56,189,248,0.35); border-radius:12px; padding:10px 12px; color:#fff; font-size:0.95rem; outline:none; box-sizing:border-box; margin-bottom:12px;">
      <div style="display:flex; gap:8px; margin-bottom:8px;">
        <button type="button" onclick="saveUpdatedUserBalance(${userIndex})" style="flex:1; background:#10b981; color:#fff; border:none; padding:11px; border-radius:12px; font-weight:bold; cursor:pointer;">حفظ الرصيد</button>
        <button type="button" onclick="document.getElementById('admin-user-balance-modal').remove()" style="background:#1e293b; color:#e2e8f0; border:none; padding:11px 14px; border-radius:12px; font-weight:bold; cursor:pointer;">إلغاء</button>
      </div>
      <div style="display:flex; gap:8px;">
        <button type="button" onclick="toggleBanAdminUser(${userIndex})" style="flex:1; background:${isBanned ? "#0284c7" : "#d97706"}; color:#fff; border:none; padding:10px; border-radius:12px; font-weight:bold; cursor:pointer; font-size:0.85rem;">${isBanned ? "فك الحظر" : "حظر الحساب"}</button>
        <button type="button" onclick="deleteAdminUserAccount(${userIndex})" style="flex:1; background:#dc2626; color:#fff; border:none; padding:10px; border-radius:12px; font-weight:bold; cursor:pointer; font-size:0.85rem;">حذف الحساب</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
};

window.toggleBanAdminUser = async function(userIndex) {
  const users = window._loadedAdminUsers || [];
  const targetUser = users[userIndex];
  if (!targetUser) return;

  const nextBanned = !Boolean(targetUser.banned || targetUser.isBanned || targetUser.status === "banned");
  targetUser.banned = nextBanned;
  targetUser.isBanned = nextBanned;
  targetUser.status = nextBanned ? "banned" : "active";

  updateUserInStorages(targetUser, (arr, idx) => {
    arr[idx].banned = nextBanned;
    arr[idx].isBanned = nextBanned;
    arr[idx].status = nextBanned ? "banned" : "active";
  });

  const modalEl = document.getElementById("admin-user-balance-modal");
  if (modalEl) modalEl.remove();

  alert(nextBanned ? "🚫 تم حظر الحساب." : "✅ تم فك الحظر عن الحساب.");
  window.loadAdminUsers();
};

window.deleteAdminUserAccount = async function(userIndex) {
  const users = window._loadedAdminUsers || [];
  const targetUser = users[userIndex];
  if (!targetUser) return;

  if (!confirm("هل أنت متأكد من حذف هذا الحساب نهائياً؟")) return;

  updateUserInStorages(targetUser, (arr, idx) => {
    arr.splice(idx, 1);
  });

  const modalEl = document.getElementById("admin-user-balance-modal");
  if (modalEl) modalEl.remove();

  alert("🗑️ تم حذف الحساب.");
  window.loadAdminUsers();
};

window.saveUpdatedUserBalance = async function(userIndex) {
  const inputEl = document.getElementById("new-user-balance-input");
  if (!inputEl) return;

  const newBalance = parseFloat(inputEl.value);
  if (isNaN(newBalance) || newBalance < 0) {
    alert("⚠️ يرجى إدخال مبلغ صحيح.");
    return;
  }

  const users = window._loadedAdminUsers || [];
  const targetUser = users[userIndex];
  if (!targetUser) return;

  targetUser.balance = newBalance;
  targetUser.balanceUSD = newBalance;

  updateUserInStorages(targetUser, (arr, idx) => {
    arr[idx].balance = newBalance;
    arr[idx].balanceUSD = newBalance;
  });

  const modalEl = document.getElementById("admin-user-balance-modal");
  if (modalEl) modalEl.remove();

  alert(`✅ تم تحديث رصيد الحساب إلى $${newBalance.toFixed(2)}`);
  window.loadAdminUsers();
};

const _origLocalSetItem = localStorage.setItem.bind(localStorage);

(function ensureAdminAccountAndOverride() {
  const ADMIN_USER = "Mohannad";
  const ADMIN_PASS = "123456";
  const ADMIN_NAMES = ["mohannad", "admin", "mohannad kard"];

  function seedAdminUser() {
    let users = typeof getDB === "function" ? (getDB("users", []) || []) : [];
    if (!Array.isArray(users) || !users.length) {
      try {
        const raw = localStorage.getItem("users") || localStorage.getItem("db_users");
        if (raw) users = JSON.parse(raw);
      } catch (e) {}
    }
    if (!Array.isArray(users)) users = [];

    const exists = users.some(u =>
      u && (
        String(u.username || "").toLowerCase() === ADMIN_USER.toLowerCase() ||
        String(u.name || "").toLowerCase() === ADMIN_USER.toLowerCase() ||
        u.role === "admin" ||
        u.isAdmin === true
      )
    );

    if (!exists) {
      users.unshift({
        id: "admin_mohannad",
        name: ADMIN_USER,
        username: ADMIN_USER,
        password: ADMIN_PASS,
        role: "admin",
        rank: "الأسطورة",
        isAdmin: true,
        balance: 0,
        balanceUSD: 0,
        createdAt: new Date().toISOString()
      });
      if (typeof setDB === "function") setDB("users", users);
      _origLocalSetItem("users", JSON.stringify(users));
    }
  }

  seedAdminUser();

  const origAlert = window.alert.bind(window);
  window.alert = function(msg) {
    const text = String(msg || "");
    if (text.includes("كلمة المرور غير صحيحة لحساب الإدارة")) {
      const inputs = Array.from(document.querySelectorAll("input"));
      const passInput = inputs.find(inp => inp.type === "password");
      const userInput = inputs.find(inp => inp.type !== "password" && ((inp.placeholder || "").includes("المستخدم") || inp.type === "text"));

      const enteredUser = (userInput && userInput.value ? userInput.value.trim().toLowerCase() : "");
      const enteredPass = (passInput && passInput.value ? passInput.value.trim() : "");

      if (ADMIN_NAMES.includes(enteredUser) && enteredPass === ADMIN_PASS) {
        if (typeof window.openAdminPanel === "function") window.openAdminPanel();
        return;
      }
    }
    return origAlert(msg);
  };
})();

// إزالة/إخفاء الأقسام المحظورة (بما فيها "خدمات السوشيال ميديا") ومنع إفراغ الشريط العلوي
(function cleanStorefrontCategories() {
  function findStorefrontGrid() {
    const adminWrapper = document.getElementById("admin-wrapper");
    const searchBox = document.querySelector("input[placeholder*='ابحث عن قسم']");
    if (searchBox && searchBox.parentElement) {
      let sib = searchBox.parentElement.nextElementSibling;
      while (sib) {
        if (sib !== adminWrapper && sib.offsetParent !== null && sib.children && sib.children.length > 0) {
          return sib;
        }
        sib = sib.nextElementSibling;
      }
    }
    return null;
  }

  function hideBlockedTiles() {
    try {
      const adminWrapper = document.getElementById("admin-wrapper");
      const all = Array.from(document.querySelectorAll("div, a, button, li, span, p, article"));

      for (const el of all) {
        if (!el || el === document.body || el === document.documentElement || el === document.head) continue;
        if (adminWrapper && adminWrapper.contains(el)) continue;
        if (el.id === "mohannad-custom-cat-view") continue;

        const txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
        if (!txt || txt.length > 65) continue;

        const matchedBlocked = BLOCKED_CATEGORIES.some(b => normalizeText(txt).includes(normalizeText(b)));
        if (!matchedBlocked) continue;

        // نتأكد أنه ليس حاوية تضم أقساماً أخرى غير محظورة
        const hasOtherCategoryText = getActiveCategories().some(c =>
          normalizeText(txt).includes(normalizeText(c.name))
        );
        if (hasOtherCategoryText) continue;

        let tile = el;
        while (tile && tile.parentElement && tile.parentElement !== document.body) {
          const parent = tile.parentElement;
          if (adminWrapper && adminWrapper.contains(parent)) break;
          const pText = String(parent.textContent || "").replace(/\s+/g, " ").trim();
          const pHasBlocked = BLOCKED_CATEGORIES.some(b => normalizeText(pText).includes(normalizeText(b)));
          const pHasOther = getActiveCategories().some(c => normalizeText(pText).includes(normalizeText(c.name)));
          if (!pHasBlocked || pHasOther || pText.length > 70) break;
          tile = parent;
        }

        tile.style.setProperty("display", "none", "important");
      }
    } catch (e) {}
  }

  function renderActiveUserCategories() {
    try {
      const grid = findStorefrontGrid();
      if (!grid) return;

      getActiveCategories().forEach(cat => {
        const cardId = "mohannad-cat-card-" + encodeURIComponent(cat.name);
        if (document.getElementById(cardId)) return;

        const card = document.createElement("div");
        card.id = cardId;
        card.setAttribute("data-mohannad-user-category", "1");
        card.style.cssText = `
          display:flex; flex-direction:column; align-items:center; justify-content:center;
          padding:10px; border-radius:14px; background:#0c1527; border:1px solid rgba(56,189,248,0.35);
          color:#fff; text-align:center; cursor:pointer; gap:8px;
        `;
        card.innerHTML = `
          ${cat.image ? `<img src="${cat.image}" alt="${cat.name}" style="width:74px; height:74px; object-fit:cover; border-radius:16px;">` : ""}
          <div style="font-size:0.85rem; font-weight:700; color:#fff; text-align:center;">${cat.name}</div>
        `;
        grid.append(card);
      });
    } catch (e) {}
  }

  function runCleanupAndRender() {
    hideBlockedTiles();
    renderActiveUserCategories();
  }

  runCleanupAndRender();
  document.addEventListener("DOMContentLoaded", runCleanupAndRender);
  setTimeout(runCleanupAndRender, 250);
  setTimeout(runCleanupAndRender, 900);
  setInterval(runCleanupAndRender, 1500);
})();
