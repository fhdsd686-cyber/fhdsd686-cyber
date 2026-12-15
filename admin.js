// ==========================================
// ملف admin.js الكامل والمصحح - لوحة التحكم والأقسام والمنتجات والرصيد
// ==========================================

(function () {
  const ADMIN_USER = "Mohannad";
  const ADMIN_PASS = "123456";
  const ADMIN_NAMES = ["mohannad", "admin", "mohannad kard"];

  const origLocalSetItem = localStorage.setItem.bind(localStorage);

  function safeParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function findAdminWrapper() {
    return (
      document.getElementById("admin-wrapper") ||
      document.querySelector("[id*='admin-panel'], [id*='adminModal'], [class*='admin-wrapper'], [class*='admin-panel']")
    );
  }

  // 1. فتح وإغلاق لوحة التحكم
  window.openAdminPanel = function () {
    const wrapper = findAdminWrapper();
    if (!wrapper) return;
    wrapper.classList.remove("hidden", "hide", "d-none");
    wrapper.style.setProperty("display", "block", "important");
    wrapper.style.setProperty("visibility", "visible", "important");
    wrapper.style.setProperty("opacity", "1", "important");
    wrapper.style.setProperty("z-index", "999999", "important");

    if (typeof window.populateCategoryTypeSelect === "function") {
      window.populateCategoryTypeSelect();
    }
    if (typeof window.populateTargetCategoriesSelect === "function") {
      window.populateTargetCategoriesSelect();
    }
  };

  window.closeAdminPanel = function () {
    const wrapper = findAdminWrapper();
    if (!wrapper) return;
    wrapper.classList.add("hidden");
    wrapper.style.setProperty("display", "none", "important");
  };

  // 2. التنقل بين أقسام لوحة التحكم
  window.switchAdminSection = function (sectionId, evt) {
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
      window.populateCategoryTypeSelect();
    } else if (sectionId === "products") {
      window.loadAdminProductsTable();
    } else if (sectionId === "users") {
      window.loadAdminUsers();
    } else if (sectionId === "import-supplier") {
      window.populateTargetCategoriesSelect();
    }
  };

  // 3. تجميع الأقسام (الافتراضية + المضافة من الإدارة)
  window.getAllStoreCategories = function () {
    const defaults = [
      { id: "1", name: "قسم الاشتراكات", type: "main", typeLabel: "قسم رئيسي", image: "" },
      { id: "2", name: "قسم خدمات الرصيد السوري", type: "main", typeLabel: "قسم رئيسي", image: "" },
      { id: "3", name: "خدمات السوشيال ميديا", type: "main", typeLabel: "قسم رئيسي", image: "" },
      { id: "4", name: "قسم الإعلانات الممولة", type: "main", typeLabel: "قسم رئيسي", image: "" },
      { id: "5", name: "قسم الرقام", type: "main", typeLabel: "قسم رئيسي", image: "" },
      { id: "6", name: "قسم شحن التطبيقات", type: "main", typeLabel: "قسم رئيسي", image: "" },
      { id: "7", name: "قسم شحن الألعاب", type: "main", typeLabel: "قسم رئيسي", image: "" }
    ];

    const customRaw = safeParse(localStorage.getItem("custom_categories"), []);
    const customList = Array.isArray(customRaw)
      ? customRaw.map((c, i) => ({
          id: String(c.id || "custom_cat_" + i),
          name: String(c.name || "قسم جديد"),
          type: String(c.type || "main"),
          typeLabel: String(c.typeLabel || c.type || "قسم رئيسي"),
          image: String(c.image || "")
        }))
      : [];

    return [...defaults, ...customList];
  };

  // 4. تعبئة قائمة "النوع" في قسم إضافة قسم
  window.populateCategoryTypeSelect = function () {
    const TYPES = [
      { value: "main", label: "قسم رئيسي" },
      { value: "sub", label: "قسم فرعي" },
      { value: "balance", label: "خدمات الرصيد والوحدات" },
      { value: "digital", label: "خدمات رقمية واشتراكات" }
    ];

    const selects = Array.from(document.querySelectorAll("select"));
    selects.forEach(sel => {
      if (!sel || sel.id === "supplier-target-category") return;

      const labelText = (
        (sel.previousElementSibling && sel.previousElementSibling.textContent) ||
        (sel.parentElement && sel.parentElement.textContent) ||
        ""
      ).trim();

      const hasReal = Array.from(sel.options).some(
        o => (o.value || "").trim() !== "" && (o.textContent || "").trim() !== ""
      );

      if (!hasReal || (labelText.includes("النوع") && sel.options.length <= 1)) {
        const prevVal = sel.value;
        sel.innerHTML = TYPES.map(
          (t, idx) => `<option value="${t.value}" ${idx === 0 ? "selected" : ""}>${t.label}</option>`
        ).join("");
        if (prevVal && Array.from(sel.options).some(o => o.value === prevVal)) {
          sel.value = prevVal;
        }
      }
    });
  };

  // تعبئة قائمة الأقسام المستهدفة عند جلب المنتجات من المورد
  window.populateTargetCategoriesSelect = function () {
    const select = document.getElementById("supplier-target-category");
    if (!select) return;
    const cats = window.getAllStoreCategories();
    const prev = select.value;
    select.innerHTML = cats.map(c => `<option value="${c.id}" data-name="${c.name}">${c.name}</option>`).join("");
    if (prev && Array.from(select.options).some(o => o.value === prev)) {
      select.value = prev;
    }
  };

  // 5. حفظ قسم جديد وإظهاره في الجداول والواجهة
  function saveNewCategoryFromForm(sourceBtn) {
    const scope = (sourceBtn && sourceBtn.closest("section, form, .card, .panel, #sec-categories")) || document.body;
    const textInputs = Array.from(scope.querySelectorAll("input[type='text'], input[type='url'], input:not([type])"));
    const typeSelect = Array.from(scope.querySelectorAll("select")).find(s => s.id !== "supplier-target-category");

    const nameInput = textInputs[0] || null;
    const imgInput = textInputs[1] || null;

    const catName = nameInput && nameInput.value ? nameInput.value.trim() : "";
    const catImg = imgInput && imgInput.value ? imgInput.value.trim() : "";
    const catType = (typeSelect && typeSelect.value) || "main";
    const catTypeLabel =
      (typeSelect && typeSelect.options && typeSelect.options[typeSelect.selectedIndex]
        ? typeSelect.options[typeSelect.selectedIndex].text
        : "") || "قسم رئيسي";

    if (!catName) return false;

    const current = safeParse(localStorage.getItem("custom_categories"), []);
    const list = Array.isArray(current) ? current : [];
    list.push({
      id: "cat_" + Date.now(),
      name: catName,
      type: catType,
      typeLabel: catTypeLabel,
      image: catImg
    });

    origLocalSetItem("custom_categories", JSON.stringify(list));
    if (typeof setDB === "function") {
      try {
        setDB("custom_categories", list);
      } catch (e) {}
    }

    if (nameInput) nameInput.value = "";
    if (imgInput) imgInput.value = "";

    window.populateTargetCategoriesSelect();
    window.loadAdminCategories();
    window.syncAddedItemsToStorefront();
    alert(`✅ تم إضافة القسم "${catName}" (${catTypeLabel}) وسيظهر في المتجر.`);
    return true;
  }

  // 6. عرض منتجات المورد وإضافتها للمتجر
  function renderSupplierProductsList(container, products) {
    container.innerHTML = products
      .map(prod => {
        const title = prod.name || prod.title || "خدمة بدون اسم";
        const price = prod.price || prod.rate || prod.cost || "0.00";
        return `
          <div style="background:#0c1527; padding:12px; border-radius:10px; margin-bottom:10px; border:1px solid rgba(56,189,248,0.2); display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:bold; color:#fff; margin-bottom:4px;">${title}</div>
              <div style="font-size:0.8rem; color:#38bdf8;">السعر: $${price}</div>
            </div>
            <button type="button" onclick="importSingleProductToStore('${encodeURIComponent(JSON.stringify(prod))}')" style="background:#10b981; color:#fff; border:none; padding:6px 12px; border-radius:6px; font-weight:bold; cursor:pointer;">
              إضافة للمتجر
            </button>
          </div>
        `;
      })
      .join("");
  }

  window.searchSupplierCatalog = async function () {
    window.populateTargetCategoriesSelect();
    const container = document.getElementById("supplier-results-container");
    if (!container) return;

    container.innerHTML = `<div style="color:#38bdf8; text-align:center; padding:15px;">⏳ جاري جلب الخدمات من المورد...</div>`;

    const urlInput = document.getElementById("supplier-api-url") || document.getElementById("gateway-api-endpoint");
    const tokenInput = document.getElementById("supplier-api-key") || document.getElementById("gateway-secret-token");
    const searchInput = document.getElementById("supplier-search-input") || document.querySelector("input[placeholder*='اسم التطبيق']");

    let apiUrl =
      urlInput && urlInput.value.trim()
        ? urlInput.value.trim()
        : localStorage.getItem("supplier_api_url") || "https://api.shams4store.com/client/api/products";

    if (apiUrl.endsWith("/api-docs")) {
      apiUrl = "https://api.shams4store.com/client/api/products";
    }

    const apiToken =
      tokenInput && tokenInput.value.trim()
        ? tokenInput.value.trim()
        : localStorage.getItem("supplier_api_key") || "";
    const keyword = searchInput ? searchInput.value.trim().toLowerCase() : "";

    origLocalSetItem("supplier_api_url", apiUrl);
    origLocalSetItem("supplier_api_key", apiToken);

    const workerProxy = `https://rapid-dew-4b71.fhdsd686.workers.dev?url=${encodeURIComponent(apiUrl)}&token=${encodeURIComponent(apiToken)}`;

    let data = null;
    let okFetched = false;

    try {
      const res = await fetch(workerProxy, { method: "GET" });
      const txt = await res.text();
      const parsed = safeParse(txt, null);
      if (res.ok && parsed && !parsed.error) {
        data = parsed;
        okFetched = true;
      }
    } catch (e) {}

    if (!okFetched) {
      try {
        const directUrl = apiToken
          ? `${apiUrl}${apiUrl.includes("?") ? "&" : "?"}token=${encodeURIComponent(apiToken)}`
          : apiUrl;
        const directRes = await fetch(directUrl, { method: "GET" });
        if (directRes.ok) {
          const directParsed = await directRes.json();
          if (directParsed && !directParsed.error) {
            data = directParsed;
            okFetched = true;
          }
        }
      } catch (e) {}
    }

    if (!okFetched || !data) {
      container.innerHTML = `
        <div style="color:#ef4444; text-align:center; padding:15px; background:#0c1527; border-radius:12px; border:1px solid rgba(239,68,68,0.3);">
          ❌ تعذر جلب الخدمات حالياً من المورد (تأكد من التوكن أو رابط API أو أضف منتجاً يدوياً).
        </div>`;
      return;
    }

    let products = Array.isArray(data)
      ? data
      : data.products || data.data?.products || data.data || data.services || [];

    if (!Array.isArray(products)) products = [];
    if (keyword) {
      products = products.filter(p => String(p.name || p.title || "").toLowerCase().includes(keyword));
    }

    if (!products.length) {
      container.innerHTML = `<div style="color:#fbbf24; text-align:center; padding:15px;">⚠️ تم الاتصال بنجاح، لكن لا توجد منتجات مطابقة لبحثك.</div>`;
      return;
    }

    renderSupplierProductsList(container, products);
  };

  window.fetchFromExternalSupplierAPI = function () {
    const urlInput = document.getElementById("supplier-api-url");
    const tokenInput = document.getElementById("supplier-api-key");
    if (urlInput && urlInput.value.trim()) {
      origLocalSetItem("supplier_api_url", urlInput.value.trim());
    }
    if (tokenInput && tokenInput.value.trim()) {
      origLocalSetItem("supplier_api_key", tokenInput.value.trim());
    }
    window.searchSupplierCatalog();
  };

  window.importSingleProductToStore = function (encodedProd) {
    try {
      const prod = safeParse(decodeURIComponent(encodedProd), {});
      const catSelect = document.getElementById("supplier-target-category");
      const categoryId = (catSelect && catSelect.value) || "1";
      const categoryName =
        (catSelect && catSelect.options && catSelect.options[catSelect.selectedIndex]
          ? catSelect.options[catSelect.selectedIndex].text
          : "") || "قسم عام";
      const priceVal = parseFloat(prod.price || prod.rate || prod.cost || 1) || 1;

      const existing = typeof getDB === "function" ? getDB("products", []) : safeParse(localStorage.getItem("products"), []);
      const products = Array.isArray(existing) ? existing : [];

      const newProduct = {
        id: "prod_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        name: prod.name || prod.title || "منتج",
        categoryId: categoryId,
        categoryName: categoryName,
        priceUSD: priceVal,
        supplierPriceUSD: priceVal
      };

      products.push(newProduct);
      if (typeof setDB === "function") {
        try {
          setDB("products", products);
        } catch (e) {}
      }
      origLocalSetItem("products", JSON.stringify(products));
      window.loadAdminProductsTable();
      window.syncAddedItemsToStorefront();
      alert(`✅ تم إضافة "${newProduct.name}" إلى قسم "${categoryName}"!`);
    } catch (e) {
      alert("⚠️ حدث خطأ أثناء إضافة المنتج.");
    }
  };

  // 7. عرض الأقسام الحالية في الإدارة
  window.loadAdminCategories = function () {
    const tableBody = document.getElementById("admin-categories-table");
    if (!tableBody) return;

    const allCats = window.getAllStoreCategories();
    tableBody.innerHTML = allCats
      .map(
        cat => `
          <tr>
            <td style="padding: 10px; color: #fff; border-bottom: 1px solid rgba(255,255,255,0.1);">${cat.name}</td>
            <td style="padding: 10px; color: #38bdf8; border-bottom: 1px solid rgba(255,255,255,0.1);">${cat.typeLabel || cat.type}</td>
            <td style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.1);">
              <button type="button" onclick="alert('قسم محفوظ')" style="background: #ef4444; color: #fff; border: none; padding: 5px 10px; border-radius: 6px; cursor: pointer;">حذف</button>
            </td>
          </tr>
        `
      )
      .join("");
  };

  // 8. البحث في التخزين عن المنتجات والمستخدمين
  function findStorageItems(keywords) {
    const results = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || "";
      const lower = key.toLowerCase();
      if (keywords.some(k => lower.includes(k))) {
        const parsed = safeParse(localStorage.getItem(key), null);
        if (Array.isArray(parsed)) {
          results.push(...parsed);
        } else if (parsed && typeof parsed === "object") {
          Object.values(parsed).forEach(val => {
            if (Array.isArray(val)) results.push(...val);
          });
        }
      }
    }
    return results;
  }

  function collectAllStoredUsers() {
    const found = [];
    if (typeof getDB === "function") {
      const dbUsers = getDB("users", []);
      if (Array.isArray(dbUsers)) found.push(...dbUsers);
    }

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || "";
      const parsed = safeParse(localStorage.getItem(key), null);
      if (Array.isArray(parsed)) {
        parsed.forEach(item => {
          if (item && typeof item === "object" && !Array.isArray(item)) {
            const hasShape =
              ("password" in item ||
                "pass" in item ||
                "balance" in item ||
                "balanceUSD" in item ||
                "role" in item ||
                "rank" in item ||
                "vip" in item ||
                "email" in item) &&
              (item.name || item.fullname || item.username || item.email);
            if (hasShape) found.push(item);
          }
        });
      } else if (parsed && typeof parsed === "object") {
        if (Array.isArray(parsed.users)) found.push(...parsed.users);
        if (parsed.currentUser && typeof parsed.currentUser === "object") found.push(parsed.currentUser);
      }
    }
    return found;
  }

  window.loadAdminProductsTable = async function () {
    const tbody = document.getElementById("admin-products-table");
    if (!tbody) return;

    let products = typeof getDB === "function" ? getDB("products", []) : [];
    if (!Array.isArray(products) || !products.length) {
      products = findStorageItems(["product", "prod", "item", "service", "catalog"]);
    }

    if (!products.length && typeof firebase !== "undefined" && firebase.firestore) {
      try {
        const snap = await firebase.firestore().collection("products").get();
        snap.forEach(doc => products.push({ id: doc.id, ...doc.data() }));
      } catch (e) {}
    }

    if (!products.length) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:16px; color:#94a3b8;">لا توجد منتجات في التخزين حالياً.</td></tr>`;
      return;
    }

    tbody.innerHTML = products
      .map((p, idx) => {
        const sup = parseFloat(p.supplierPriceUSD || p.supplier_price || p.priceUSD || p.price || 0).toFixed(2);
        const fin = parseFloat(p.priceUSD || p.finalPrice || p.price || 0).toFixed(2);
        const cat = p.categoryName || p.category || p.categoryId || "-";
        return `
          <tr>
            <td style="padding:10px; color:#fff; border-bottom:1px solid rgba(255,255,255,0.1);">${p.name || p.title || "منتج"}</td>
            <td style="padding:10px; color:#cbd5e1; border-bottom:1px solid rgba(255,255,255,0.1);">${cat}</td>
            <td style="padding:10px; color:#38bdf8; border-bottom:1px solid rgba(255,255,255,0.1);">$${sup} / $${fin}</td>
            <td style="padding:10px; border-bottom:1px solid rgba(255,255,255,0.1);">
              <button type="button" onclick="deleteAdminProduct('${p.id || ""}', ${idx})" style="background:#ef4444; color:#fff; border:none; padding:5px 10px; border-radius:6px; cursor:pointer;">حذف</button>
            </td>
          </tr>
        `;
      })
      .join("");
  };

  window.deleteAdminProduct = async function (prodId, idx) {
    if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;

    let products = typeof getDB === "function" ? getDB("products", []) : [];
    if (!Array.isArray(products) || !products.length) {
      products = findStorageItems(["product", "prod", "item", "service", "catalog"]);
    }

    if (products.length) {
      products = products.filter((p, i) => !(String(p.id || "") === String(prodId) && prodId !== "") && i !== idx);
      if (typeof setDB === "function") {
        try {
          setDB("products", products);
        } catch (e) {}
      }
      origLocalSetItem("products", JSON.stringify(products));
    }

    if (typeof firebase !== "undefined" && firebase.firestore && prodId) {
      try {
        await firebase.firestore().collection("products").doc(String(prodId)).delete();
      } catch (e) {}
    }

    window.loadAdminProductsTable();
  };

  // 9. إدارة المستخدمين والرصيد والحظر والحذف
  window.loadAdminUsers = async function () {
    const usersList = document.getElementById("admin-users-list");
    if (!usersList) return;

    const allCollected = collectAllStoredUsers();
    if (typeof firebase !== "undefined" && firebase.firestore) {
      try {
        const snap = await firebase.firestore().collection("users").get();
        snap.forEach(doc => allCollected.push({ id: doc.id, ...doc.data() }));
      } catch (e) {}
    }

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

    usersList.innerHTML = users
      .map((u, idx) => {
        const isBanned = Boolean(u.banned || u.isBanned || u.status === "banned");
        return `
          <div style="background:#0c1527; padding:12px 14px; border-radius:12px; margin-bottom:10px; border:1px solid ${isBanned ? "rgba(239,68,68,0.45)" : "rgba(56,189,248,0.2)"}; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-weight:bold; color:#fff;">${u.name || u.fullname || u.username || u.email || "مستخدم"} ${isBanned ? '<span style="color:#ef4444; font-size:0.75rem;">(محظور)</span>' : ""}</div>
              <div style="font-size:0.8rem; color:#38bdf8; margin-top:4px;">المستوى: ${u.role || u.rank || u.vip || "عضو"} | الرصيد: $${parseFloat(u.balance || u.balanceUSD || 0).toFixed(2)}</div>
            </div>
            <button type="button" class="view-acc-btn" onclick="openUserBalanceModal(${idx})" style="background:#0284c7; color:#fff; border:none; padding:7px 12px; border-radius:8px; font-size:0.8rem; font-weight:bold; cursor:pointer; flex-shrink:0;">
              عرض الحساب
            </button>
          </div>
        `;
      })
      .join("");
  };

  function updateUserInStorages(targetUser, mutatorFn) {
    if (typeof getDB === "function" && typeof setDB === "function") {
      const dbUsers = getDB("users", []);
      if (Array.isArray(dbUsers) && dbUsers.length) {
        const idx = dbUsers.findIndex(
          item =>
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
      const parsed = safeParse(localStorage.getItem(key), null);
      if (Array.isArray(parsed)) {
        let changed = false;
        for (let j = parsed.length - 1; j >= 0; j--) {
          const item = parsed[j];
          if (
            item &&
            typeof item === "object" &&
            ((targetUser.id && item.id === targetUser.id) ||
              (targetUser.email && item.email === targetUser.email) ||
              (targetUser.username && item.username === targetUser.username) ||
              (targetUser.name && item.name === targetUser.name))
          ) {
            mutatorFn(parsed, j);
            changed = true;
          }
        }
        if (changed) origLocalSetItem(key, JSON.stringify(parsed));
      }
    }
  }

  window.openUserBalanceModal = function (userIndex) {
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
    const displayCreated = rawCreated ? new Date(rawCreated).toLocaleString("ar") || String(rawCreated) : "غير مسجل";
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
          <button type="button" onclick="toggleBanAdminUser(${userIndex})" style="flex:1; background:${isBanned ? "#0284c7" : "#d97706"}; color:#fff; border:none; padding:10px; border-radius:12px; font-weight:bold; cursor:pointer; font-size:0.85rem;">
            ${isBanned ? "فك الحظر" : "حظر الحساب"}
          </button>
          <button type="button" onclick="deleteAdminUserAccount(${userIndex})" style="flex:1; background:#dc2626; color:#fff; border:none; padding:10px; border-radius:12px; font-weight:bold; cursor:pointer; font-size:0.85rem;">
            حذف الحساب
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  };

  window.toggleBanAdminUser = async function (userIndex) {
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

    if (typeof firebase !== "undefined" && firebase.firestore && targetUser.id) {
      try {
        await firebase.firestore().collection("users").doc(String(targetUser.id)).update({
          banned: nextBanned,
          isBanned: nextBanned,
          status: nextBanned ? "banned" : "active"
        });
      } catch (e) {}
    }

    const modalEl = document.getElementById("admin-user-balance-modal");
    if (modalEl) modalEl.remove();

    alert(nextBanned ? "🚫 تم حظر الحساب." : "✅ تم فك الحظر عن الحساب.");
    window.loadAdminUsers();
  };

  window.deleteAdminUserAccount = async function (userIndex) {
    const users = window._loadedAdminUsers || [];
    const targetUser = users[userIndex];
    if (!targetUser) return;

    if (!confirm("هل أنت متأكد من حذف هذا الحساب نهائياً؟")) return;

    updateUserInStorages(targetUser, (arr, idx) => {
      arr.splice(idx, 1);
    });

    if (typeof firebase !== "undefined" && firebase.firestore && targetUser.id) {
      try {
        await firebase.firestore().collection("users").doc(String(targetUser.id)).delete();
      } catch (e) {}
    }

    const modalEl = document.getElementById("admin-user-balance-modal");
    if (modalEl) modalEl.remove();

    alert("🗑️ تم حذف الحساب.");
    window.loadAdminUsers();
  };

  window.saveUpdatedUserBalance = async function (userIndex) {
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

    if (typeof firebase !== "undefined" && firebase.firestore && targetUser.id) {
      try {
        await firebase.firestore().collection("users").doc(String(targetUser.id)).update({
          balance: newBalance,
          balanceUSD: newBalance
        });
      } catch (e) {}
    }

    const modalEl = document.getElementById("admin-user-balance-modal");
    if (modalEl) modalEl.remove();

    alert(`✅ تم تحديث رصيد الحساب إلى $${newBalance.toFixed(2)}`);
    window.loadAdminUsers();
  };

  function syncViewAccountButtons() {
    const usersList = document.getElementById("admin-users-list");
    if (!usersList) return;

    const cards = usersList.children;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      if (!card) continue;
      const btns = card.querySelectorAll(".view-acc-btn");
      for (let b = 1; b < btns.length; b++) {
        btns[b].remove();
      }
      if (btns.length === 0) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "view-acc-btn";
        btn.innerText = "عرض الحساب";
        btn.style.cssText = "background:#0284c7; color:#fff; border:none; padding:7px 12px; border-radius:8px; font-size:0.8rem; font-weight:bold; cursor:pointer; flex-shrink:0;";
        card.appendChild(btn);
      }
      const activeBtn = card.querySelector(".view-acc-btn");
      if (activeBtn) {
        activeBtn.onclick = function (e) {
          e.stopPropagation();
          window.openUserBalanceModal(i);
        };
      }
    }
  }

  // 10. إظهار الأقسام والمنتجات المضافة في واجهة المتجر
  window.syncAddedItemsToStorefront = function () {
    const bodyText = (document.body && document.body.innerText) || "";
    if (bodyText.includes("لوحة إدارة النظام")) return;

    const mtnCard = Array.from(document.querySelectorAll("div, a, button, li")).find(el => {
      const txt = (el.textContent || "").trim();
      return txt === "رصيد MTN" && el.offsetParent !== null && el.children.length <= 4;
    });
    const gridContainer = mtnCard ? mtnCard.parentElement : null;
    if (!gridContainer) return;

    // إظهار رصيد Syriatel داخل قسم خدمات الرصيد السوري
    if (
      bodyText.includes("قسم خدمات الرصيد السوري") &&
      bodyText.includes("رصيد MTN") &&
      !bodyText.includes("رصيد Syriatel") &&
      !gridContainer.querySelector("#syriatel-injected-card")
    ) {
      const syrCard = mtnCard.cloneNode(true);
      syrCard.id = "syriatel-injected-card";
      syrCard.style.cursor = "pointer";

      Array.from(syrCard.querySelectorAll("*")).forEach(node => {
        if (node.children.length === 0 && (node.textContent || "").includes("رصيد MTN")) {
          node.textContent = "رصيد Syriatel";
        }
      });

      syrCard.querySelectorAll("img").forEach(img => {
        const box = document.createElement("div");
        box.style.cssText = `
          width: 100%; aspect-ratio: 1 / 1; border-radius: 16px;
          background: linear-gradient(135deg, #7f1d1d 0%, #dc2626 55%, #450a0a 100%);
          border: 2px solid rgba(248, 113, 113, 0.7);
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          color: #fff; font-weight: 800; text-align: center; padding: 8px; box-sizing: border-box;
        `;
        box.innerHTML = `<div style="font-size:1.1rem;">Syriatel</div><div style="font-size:0.75rem; opacity:0.9; margin-top:4px;">رصيد وحدات</div>`;
        img.replaceWith(box);
      });

      syrCard.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window.openBalanceRechargeModal === "function") {
          window.openBalanceRechargeModal("syriatel");
        }
      });

      gridContainer.appendChild(syrCard);
    }

    // إظهار الأقسام الجديدة المضافة من الإدارة
    const customCats = safeParse(localStorage.getItem("custom_categories"), []);
    if (Array.isArray(customCats)) {
      customCats.forEach((cat, idx) => {
        if (!cat || !cat.name) return;
        const id = "injected-cat-" + (cat.id || idx);
        if (document.getElementById(id)) return;
        const exists = Array.from(gridContainer.children).some(ch => (ch.textContent || "").trim() === String(cat.name).trim());
        if (exists) return;

        const card = mtnCard.cloneNode(true);
        card.id = id;
        card.style.cursor = "pointer";
        Array.from(card.querySelectorAll("*")).forEach(node => {
          if (node.children.length === 0 && (node.textContent || "").trim() === "رصيد MTN") {
            node.textContent = cat.name;
          }
        });
        card.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          alert(`📂 القسم: ${cat.name}\nالنوع: ${cat.typeLabel || cat.type || "قسم مخصص"}`);
        });
        gridContainer.appendChild(card);
      });
    }

    // إظهار المنتجات المضافة من الإدارة داخل القسم المطابق
    const products = safeParse(localStorage.getItem("products"), []);
    if (Array.isArray(products)) {
      products.forEach((prod, idx) => {
        if (!prod || !prod.name) return;
        const matchesCat =
          !prod.categoryName ||
          bodyText.includes(String(prod.categoryName).trim()) ||
          String(prod.categoryId || "") === "2";
        if (!matchesCat) return;

        const prodCardId = "injected-prod-" + (prod.id || idx);
        if (document.getElementById(prodCardId)) return;
        const exists = Array.from(gridContainer.children).some(ch => (ch.textContent || "").trim() === String(prod.name).trim());
        if (exists) return;

        const pCard = mtnCard.cloneNode(true);
        pCard.id = prodCardId;
        pCard.style.cursor = "pointer";
        Array.from(pCard.querySelectorAll("*")).forEach(node => {
          if (node.children.length === 0 && (node.textContent || "").trim() === "رصيد MTN") {
            node.textContent = prod.name;
          }
        });
        pCard.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          alert(`🛍️ ${prod.name}\nالسعر: $${parseFloat(prod.priceUSD || prod.price || 0).toFixed(2)}`);
        });
        gridContainer.appendChild(pCard);
      });
    }
  };

  // 11. حصر الباقات (بدون حقل كمية إضافي) وأزرار الشراء/الإلغاء بقسم الرصيد فقط
  window.formatCleanNumber = function (val, maxDecimals = 2) {
    const num = parseFloat(val);
    if (isNaN(num)) return "0";
    return Number(num.toFixed(maxDecimals)).toString();
  };

  window.formatFixedDecimal = function (val, decimals = 2) {
    const num = parseFloat(val);
    if (isNaN(num)) return (0).toFixed(decimals);
    return num.toFixed(decimals);
  };

  function syncBalanceOnlyPackagesUI() {
    const bodyText = (document.body && document.body.innerText) || "";
    const lower = bodyText.toLowerCase();

    const nonBalanceKeywords = [
      "شحن الألعاب", "شحن التطبيقات", "الاشتراكات", "السوشيال ميديا",
      "الإعلانات الممولة", "الارقام", "الأرقام", "pubg", "free fire",
      "honkai", "jades", "vng", "tiktok", "instagram", "netflix", "spotify"
    ];
    if (nonBalanceKeywords.some(k => lower.includes(k))) return;

    const isBalancePage =
      bodyText.includes("رصيد MTN") ||
      bodyText.includes("رصيد Syriatel") ||
      bodyText.includes("خدمات الرصيد السوري") ||
      lower.includes("mtn balance") ||
      lower.includes("syriatel balance");

    if (!isBalancePage) return;

    const BALANCE_PACKAGES = {
      mtn: [
        { amt: 10, syp: 10.93 },
        { amt: 12, syp: 13.08 },
        { amt: 15, syp: 16.35 },
        { amt: 20, syp: 21.80 },
        { amt: 25, syp: 27.25 },
        { amt: 30, syp: 32.70 },
        { amt: 4500, syp: 4905.00 },
        { amt: 4800, syp: 5232.00 },
        { amt: 5000, syp: 5450.00 }
      ],
      syriatel: [
        { amt: 1.92, syp: 2.065 },
        { amt: 2.88, syp: 3.097 },
        { amt: 3.84, syp: 4.130 },
        { amt: 4.8, syp: 5.162 },
        { amt: 5.76, syp: 6.195 },
        { amt: 9.61, syp: 10.336 },
        { amt: 20.19, syp: 21.714 },
        { amt: 62.5, syp: 67.219 },
        { amt: 192.3, syp: 206.780 }
      ]
    };

    const isSyriatel = lower.includes("syriatel") || bodyText.includes("سيريتل");
    const isMtn = !isSyriatel;
    const pkgs = isSyriatel ? BALANCE_PACKAGES.syriatel : BALANCE_PACKAGES.mtn;

    document.querySelectorAll("input, label, div, span, p").forEach(el => {
      const txt = (el.textContent || "").trim();
      const isQtyLabel = txt.includes("الكمية المطلوبة");
      const isQtyInput =
        el.tagName === "INPUT" &&
        (el.type === "number" ||
          (el.id || "").toLowerCase().includes("qty") ||
          (el.name || "").toLowerCase().includes("qty") ||
          (el.placeholder || "").includes("كمية"));

      if (isQtyLabel || isQtyInput) {
        const box = el.closest(".form-group, .input-group, .field, .mb-3, .form-control-wrap") || el.parentElement;
        if (box && !box.querySelector("select")) {
          box.style.setProperty("display", "none", "important");
        } else if (el.tagName === "INPUT") {
          el.style.setProperty("display", "none", "important");
        }
      }
    });

    const selects = Array.from(document.querySelectorAll("select"));
    selects.forEach(sel => {
      if (sel.dataset.shamsBalanceReady === "1") return;
      const sample = Array.from(sel.options).map(o => o.text).join(" ");
      if (sample.includes("للوحدة") || sample.includes("MTN") || sample.includes("Syriatel") || sample.includes("باقة") || sel.options.length > 0) {
        sel.dataset.shamsBalanceReady = "1";
        sel.innerHTML = pkgs
          .map((p, i) => {
            const amtStr = isMtn ? String(Math.trunc(p.amt)) : window.formatCleanNumber(p.amt, 2);
            const priceStr = isSyriatel ? window.formatFixedDecimal(p.syp, 3) : window.formatFixedDecimal(p.syp, 2);
            return `<option value="${amtStr}" data-syp="${p.syp}" ${i === 0 ? "selected" : ""}>باقة ${amtStr} (${priceStr} ل.س)</option>`;
          })
          .join("");

        const syncPrice = () => {
          const opt = sel.options[sel.selectedIndex];
          if (!opt) return;
          const sypNum = parseFloat(opt.getAttribute("data-syp") || "0");
          const formatted = isSyriatel ? window.formatFixedDecimal(sypNum, 3) : window.formatFixedDecimal(sypNum, 2);
          Array.from(document.querySelectorAll("*")).forEach(node => {
            if (node.children.length === 0) {
              const t = (node.textContent || "").trim();
              if (/^\d+(\.\d+)?\s*ل\.س$/.test(t) && !t.includes("4346.98")) {
                node.textContent = `${formatted} ل.س`;
              }
            }
          });
        };

        sel.addEventListener("change", syncPrice);
        syncPrice();
      }
    });

    const btns = Array.from(document.querySelectorAll("button, input[type='submit']"));
    const buyBtn = btns.find(b => {
      const t = ((b.textContent || b.value || "")).trim();
      return t.includes("تأكيد الطلب") || t.includes("الشحن الفوري") || t === "شراء";
    });

    if (buyBtn && buyBtn.dataset.shamsBtnReady !== "1") {
      buyBtn.dataset.shamsBtnReady = "1";
      if (buyBtn.tagName === "INPUT") buyBtn.value = "شراء";
      else buyBtn.textContent = "شراء";

      buyBtn.style.setProperty("background", "#eab308", "important");
      buyBtn.style.setProperty("color", "#09090b", "important");
      buyBtn.style.setProperty("font-weight", "800", "important");

      if (!document.getElementById("shams-balance-cancel-btn")) {
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.id = "shams-balance-cancel-btn";
        cancelBtn.textContent = "إلغاء";
        cancelBtn.style.cssText = `
          display: block; width: 100%; margin-top: 10px; padding: 11px 16px;
          border-radius: 12px; background: transparent; border: 1.5px solid #ef4444;
          color: #f87171; font-weight: 800; font-size: 0.95rem; cursor: pointer;
        `;
        cancelBtn.addEventListener("click", () => {
          const backLink = Array.from(document.querySelectorAll("a, button")).find(el =>
            (el.textContent || "").includes("رجوع للأقسام") || (el.textContent || "").includes("رجوع")
          );
          if (backLink) backLink.click();
          else history.back();
        });
        buyBtn.insertAdjacentElement("afterend", cancelBtn);
      }
    }
  }

  // 12. ضمان حساب الأدمن وتوحيد كلمة السر (Mohannad / 123456)
  function seedAdminUser() {
    let users = typeof getDB === "function" ? getDB("users", []) : safeParse(localStorage.getItem("users"), []);
    if (!Array.isArray(users)) users = [];

    const exists = users.some(
      u =>
        u &&
        (String(u.username || "").toLowerCase() === ADMIN_USER.toLowerCase() ||
          String(u.name || "").toLowerCase() === ADMIN_USER.toLowerCase() ||
          u.role === "admin" ||
          u.isAdmin === true)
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
      if (typeof setDB === "function") {
        try {
          setDB("users", users);
        } catch (e) {}
      }
      origLocalSetItem("users", JSON.stringify(users));
    }
  }

  function forceAdminCredsInStorage() {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const parsed = safeParse(localStorage.getItem(key), null);
      if (!parsed) continue;

      const patchObj = obj => {
        if (!obj || typeof obj !== "object") return false;
        const uName = String(obj.username || obj.name || obj.fullname || obj.email || "").trim().toLowerCase();
        if (ADMIN_NAMES.includes(uName) || obj.role === "admin" || obj.isAdmin === true) {
          obj.password = ADMIN_PASS;
          obj.pass = ADMIN_PASS;
          obj.role = obj.role || "admin";
          obj.isAdmin = true;
          return true;
        }
        return false;
      };

      let changed = false;
      if (Array.isArray(parsed)) {
        parsed.forEach(item => {
          if (patchObj(item)) changed = true;
        });
      } else if (typeof parsed === "object") {
        if (patchObj(parsed)) changed = true;
        if (Array.isArray(parsed.users)) {
          parsed.users.forEach(item => {
            if (patchObj(item)) changed = true;
          });
        }
      }
      if (changed) origLocalSetItem(key, JSON.stringify(parsed));
    }
  }

  // 13. منع الحساب المحظور من العمليات
  function isCurrentUserBanned() {
    const users = Array.isArray(window._loadedAdminUsers) ? window._loadedAdminUsers : [];
    const currentName = (document.getElementById("side-user-name")?.innerText || "").trim().toLowerCase();

    if (currentName && currentName !== "زائر") {
      const matched = users.find(
        u =>
          u &&
          (String(u.name || "").trim().toLowerCase() === currentName ||
            String(u.username || "").trim().toLowerCase() === currentName ||
            String(u.email || "").trim().toLowerCase() === currentName)
      );
      if (matched && (matched.banned || matched.isBanned || matched.status === "banned")) return true;
    }

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || "";
      const parsed = safeParse(localStorage.getItem(key), null);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        if (parsed.currentUser && (parsed.currentUser.banned || parsed.currentUser.isBanned || parsed.currentUser.status === "banned")) {
          return true;
        }
      }
    }
    return false;
  }

  // 14. تفعيل النقرات والمراقبة الدورية
  document.addEventListener(
    "click",
    function (e) {
      const target = e.target;
      if (!target) return;

      const btn = target.closest("button, a, div, span, .admin-nav-item");
      const text = (((btn && btn.textContent) || target.textContent) || "").trim();
      const idOrClass = ((((btn && (btn.id || btn.className)) || target.id || target.className) || "") + "").toLowerCase();

      if (text === "admin" || text.includes("لوحة الإدارة") || text.includes("لوحة التحكم") || idOrClass.includes("open-admin") || idOrClass.includes("admin-btn")) {
        window.openAdminPanel();
      }

      if (text.includes("خروج من الإدارة") || (text === "إغلاق" && findAdminWrapper()?.contains(target))) {
        window.closeAdminPanel();
      }

      if (isCurrentUserBanned()) {
        const wrapper = findAdminWrapper();
        const inAdmin = wrapper && !wrapper.classList.contains("hidden") && wrapper.contains(target);
        if (!inAdmin && (text.includes("شراء") || text.includes("طلب") || text.includes("إيداع") || text.includes("شحن"))) {
          e.preventDefault();
          e.stopPropagation();
          alert("🚫 هذا الحساب محظور ولا يمكنه إتمام العمليات.");
          return;
        }
      }

      if (text === "إضافة قسم") {
        saveNewCategoryFromForm(btn || target);
        setTimeout(() => window.populateCategoryTypeSelect(), 60);
      }

      if (text.includes("حفظ المورد") || text.includes("جلب المنتجات")) {
        window.fetchFromExternalSupplierAPI();
      }

      if (text === "بحث" || target.id === "search-supplier-btn") {
        window.searchSupplierCatalog();
      }

      if (text.includes("الأقسام الحالية")) {
        setTimeout(() => window.loadAdminCategories(), 60);
      }

      if (text.includes("المنتجات") && !text.includes("جلب") && !text.includes("إضافة")) {
        setTimeout(() => window.loadAdminProductsTable(), 60);
      }

      if (text.includes("المستخدمين")) {
        setTimeout(() => window.loadAdminUsers(), 60);
      }
    },
    true
  );

  localStorage.setItem = function (k, v) {
    origLocalSetItem(k, v);
    const usersSec = document.getElementById("sec-users");
    if (usersSec && !usersSec.classList.contains("hidden")) {
      clearTimeout(window._usersAutoSyncTimer);
      window._usersAutoSyncTimer = setTimeout(() => window.loadAdminUsers(), 200);
    }
  };

  seedAdminUser();
  forceAdminCredsInStorage();

  setInterval(() => {
    window.populateCategoryTypeSelect();
    window.populateTargetCategoriesSelect();
    syncViewAccountButtons();
    window.syncAddedItemsToStorefront();
    syncBalanceOnlyPackagesUI();
  }, 600);

  setInterval(() => {
    seedAdminUser();
    forceAdminCredsInStorage();
  }, 1800);

  document.addEventListener("DOMContentLoaded", () => {
    window.populateCategoryTypeSelect();
    window.populateTargetCategoriesSelect();
    window.syncAddedItemsToStorefront();
    syncBalanceOnlyPackagesUI();
  });
})();
