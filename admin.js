// ==========================================
// ملف admin.js الكامل والمنظف - الجزء 2/2
// ==========================================

// منع الحساب المحظور من الشراء والإيداع
(function enforceBannedAccountLock() {
  function isCurrentUserBanned() {
    const users = Array.isArray(window._loadedAdminUsers) ? window._loadedAdminUsers : [];
    const currentName = (document.getElementById("side-user-name")?.innerText || "").trim().toLowerCase();

    if (currentName && currentName !== "زائر") {
      const matched = users.find(u =>
        u && (
          String(u.name || "").trim().toLowerCase() === currentName ||
          String(u.username || "").trim().toLowerCase() === currentName ||
          String(u.email || "").trim().toLowerCase() === currentName
        )
      );
      if (matched && (matched.banned || matched.isBanned || matched.status === "banned")) {
        return true;
      }
    }
    return false;
  }

  function showBannedNotice() {
    alert("🚫 هذا الحساب محظور ولا يمكنه إتمام العمليات أو استخدام هذه الميزة. يرجى التواصل مع الإدارة.");
  }

  document.addEventListener("click", function(e) {
    if (!isCurrentUserBanned()) return;
    const target = e.target;
    if (!target) return;

    const adminWrapper = document.getElementById("admin-wrapper");
    if (adminWrapper && !adminWrapper.classList.contains("hidden") && adminWrapper.contains(target)) {
      return;
    }

    const clickable = target.closest("button, a, .product-card, .btn-buy, .btn-shawy-auth");
    if (clickable) {
      const txt = (clickable.innerText || "").trim();
      if (txt.includes("شراء") || txt.includes("طلب") || txt.includes("إيداع") || txt.includes("شحن")) {
        e.preventDefault();
        e.stopPropagation();
        showBannedNotice();
      }
    }
  }, true);
})();

// تصميم شمس وباقات Syriatel + MTN
(function applyShamsRechargeDesign() {
  const SYRIATEL_AMOUNTS = [
    1.92, 2.88, 3.84, 4.8, 5.76, 9.61, 20.19, 23.07, 24.03, 25.96,
    30.76, 40.38, 45.19, 48.07, 52.88, 62.5, 68.26, 72.11, 77.88, 81.73,
    86.53, 96.15, 100.96, 105.76, 115.38, 130.76, 144.23, 160.57, 163.46,
    173.07, 183.65, 192.3, 211.53, 240.38, 288.46, 317.3, 370.19, 432.69,
    480.76, 576.92, 721.15, 769.23, 951.92
  ];

  const MTN_AMOUNTS = [
    10, 12, 15, 20, 25, 30, 35, 40, 50, 60, 70, 85, 90, 100, 110, 150, 170,
    190, 200, 230, 260, 280, 300, 320, 340, 360, 400, 420, 440, 460, 480,
    500, 550, 600, 650, 700, 750, 1000, 1500, 2000, 2500, 3000, 3500, 3600,
    4500, 4800, 5000, 5500, 6000, 7200
  ];

  const RATES = {
    syriatel: { usdPerUnit: 0.00677, sypPerUnit: 1.06875, usdDecimals: 3, sypDecimals: 3 },
    mtn: { usdPerUnit: 0.0067, sypPerUnit: 1.093, usdDecimals: 3, sypDecimals: 2 }
  };

  function formatSyriatelNum(val) {
    const n = parseFloat(val);
    return isNaN(n) ? "0" : Number(n.toFixed(2)).toString();
  }

  function formatMtnNum(val) {
    const n = parseFloat(val);
    return isNaN(n) ? "0" : String(Math.trunc(n));
  }

  function buildOrEnhanceShamsCard() {
    try {
      const bodyText = (document.body && document.body.innerText) || "";
      const lower = bodyText.toLowerCase();
      const isSyriatel = lower.includes("syriatel") || bodyText.includes("سيريتل");
      const isMtn = !isSyriatel && (bodyText.includes("رصيد MTN") || lower.includes("mtn"));
      if (!isSyriatel && !isMtn) return;

      const hasFormContext =
        bodyText.includes("رقم الهاتف") ||
        bodyText.includes("اختر الباقة") ||
        bodyText.includes("الكمية المطلوبة") ||
        bodyText.includes("تأكيد الطلب") ||
        bodyText.includes("شراء");
      if (!hasFormContext) return;

      const netKey = isSyriatel ? "syriatel" : "mtn";
      const cfg = RATES[netKey];
      const rawList = isSyriatel ? SYRIATEL_AMOUNTS : MTN_AMOUNTS;

      const selects = Array.from(document.querySelectorAll("select")).filter(
        s => s.id !== "supplier-target-category" && !s.closest("#admin-wrapper")
      );

      selects.forEach(sel => {
        if (sel.dataset.shamsFullListApplied === netKey) return;
        sel.dataset.shamsFullListApplied = netKey;

        sel.innerHTML = rawList
          .map((amt, idx) => {
            const label = isSyriatel ? formatSyriatelNum(amt) : formatMtnNum(amt);
            return `<option value="${label}" ${idx === 0 ? "selected" : ""}>${label}</option>`;
          })
          .join("");

        sel.style.setProperty("background-color", "#18181b", "important");
        sel.style.setProperty("color", "#ffffff", "important");
        sel.style.setProperty("font-weight", "700", "important");

        const refreshTotals = () => {
          const qty = parseFloat(sel.value) || 0;
          const usdStr = (qty * cfg.usdPerUnit).toFixed(cfg.usdDecimals);
          const sypStr = (qty * cfg.sypPerUnit).toFixed(cfg.sypDecimals);
          const usdBox = document.getElementById("shams-live-usd");
          const sypBox = document.getElementById("shams-live-syp");
          if (usdBox) usdBox.textContent = `$ ${usdStr}`;
          if (sypBox) sypBox.textContent = sypStr;
        };

        sel.addEventListener("change", refreshTotals);
        refreshTotals();
      });
    } catch (e) {}
  }

  document.addEventListener("DOMContentLoaded", buildOrEnhanceShamsCard);
  setInterval(buildOrEnhanceShamsCard, 1000);
})();

// تأكيد إضافة القسم (موافقة / إلغاء) + إبقاء الفروع داخل قسمها + زر "رجوع للأقسام"
(function manageCategoriesConfirmAndParenting() {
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

  function cleanStraySubCardsFromHome() {
    const subs = getSubItems();
    subs.forEach(sub => {
      if (!sub || !sub.name) return;
      const stray = document.getElementById("mohannad-cat-card-" + encodeURIComponent(String(sub.name).trim()));
      if (stray) stray.remove();
    });
  }

  window.openCustomCategoryView = function(catName) {
    const grid = findStorefrontGrid();
    if (!grid) return;

    const oldView = document.getElementById("mohannad-custom-cat-view");
    if (oldView) oldView.remove();

    grid.style.setProperty("display", "none", "important");

    const view = document.createElement("div");
    view.id = "mohannad-custom-cat-view";
    view.style.cssText = `
      width: 100%;
      padding: 14px 10px 24px;
      box-sizing: border-box;
    `;

    view.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:16px;">
        <h3 style="margin:0; font-size:1.05rem; color:#ffffff; font-weight:800;">${catName}</h3>
        <button type="button" id="mohannad-back-to-cats-btn" style="background:#27272a; color:#f4f4f5; border:1px solid rgba(255,255,255,0.18); padding:8px 16px; border-radius:999px; font-size:0.85rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:6px;">
          <span>→</span>
          <span>رجوع للأقسام</span>
        </button>
      </div>
      <div id="mohannad-custom-cat-products" style="color:#cbd5e1; text-align:center; padding:20px 12px; background:#0c1527; border:1px solid rgba(56,189,248,0.2); border-radius:14px;">
        لا توجد فروع أو منتجات مضافة داخل هذا القسم حالياً.
      </div>
    `;

    grid.parentElement.insertBefore(view, grid);

    const box = view.querySelector("#mohannad-custom-cat-products");
    const subList = getSubItems().filter(
      s => s && normalizeText(s.parentName) === normalizeText(catName)
    );

    if (box && subList.length > 0) {
      box.style.padding = "12px";
      box.innerHTML = subList.map(sub => `
        <div style="background:#070e1a; padding:12px; border-radius:12px; margin-bottom:10px; border:1px solid rgba(56,189,248,0.25); display:flex; align-items:center; gap:12px; text-align:right;">
          ${sub.image ? `<img src="${sub.image}" alt="${sub.name}" style="width:52px; height:52px; border-radius:10px; object-fit:cover;">` : ""}
          <div style="font-weight:800; color:#fff; font-size:0.95rem;">${sub.name}</div>
        </div>
      `).join("");
    }

    const backBtn = view.querySelector("#mohannad-back-to-cats-btn");
    if (backBtn) {
      backBtn.addEventListener("click", function() {
        view.remove();
        grid.style.removeProperty("display");
      });
    }
  };

  function renderMainCategoryCardOnHome(catRecord) {
    try {
      const name = String((catRecord && catRecord.name) || "").trim();
      if (!name || isSubOrChildRecord(catRecord)) return;

      const hidden = getHiddenCategories();
      if (hidden.includes(name)) return;

      const grid = findStorefrontGrid();
      if (!grid) return;

      const cardId = "mohannad-cat-card-" + encodeURIComponent(name);
      if (document.getElementById(cardId)) return;

      const card = document.createElement("div");
      card.id = cardId;
      card.setAttribute("data-mohannad-user-category", "1");
      card.style.cssText = `
        display:flex; flex-direction:column; align-items:center; justify-content:center;
        padding:10px; border-radius:14px; background:#0c1527; border:1px solid rgba(56,189,248,0.35);
        color:#fff; text-align:center; cursor:pointer; gap:8px;
      `;

      const imgSrc = (catRecord.image && catRecord.image.trim()) || "";
      card.innerHTML = `
        ${imgSrc ? `<img src="${imgSrc}" alt="${name}" style="width:74px; height:74px; object-fit:cover; border-radius:16px;">` : ""}
        <div style="font-size:0.85rem; font-weight:700; color:#fff; text-align:center;">${name}</div>
      `;

      card.addEventListener("click", function(e) {
        e.preventDefault();
        e.stopPropagation();
        window.openCustomCategoryView(name);
      });

      grid.append(card);
    } catch (e) {}
  }

  function syncAllMainCategoryCards() {
    cleanStraySubCardsFromHome();
    getCustomCategories().forEach(c => {
      if (!isSubOrChildRecord(c)) {
        renderMainCategoryCardOnHome(c);
      }
    });
  }

  function showConfirmAddCategoryModal(catData, onConfirm) {
    const oldModal = document.getElementById("confirm-add-category-modal");
    if (oldModal) oldModal.remove();

    const modal = document.createElement("div");
    modal.id = "confirm-add-category-modal";
    modal.style.cssText = `
      position: fixed; inset: 0; width: 100vw; height: 100vh;
      background: rgba(3, 7, 18, 0.85); backdrop-filter: blur(6px);
      display: flex; align-items: center; justify-content: center;
      z-index: 100001; padding: 16px; box-sizing: border-box;
    `;

    modal.innerHTML = `
      <div style="width:100%; max-width:340px; background:#0b1329; border:1.5px solid rgba(56,189,248,0.4); border-radius:18px; padding:20px; color:#fff; text-align:center; box-shadow:0 20px 50px rgba(0,0,0,0.65);">
        <h4 style="margin:0 0 10px; font-size:1.05rem; color:#38bdf8;">هل أنت موافق على إضافة القسم؟</h4>
        <div style="font-size:0.9rem; color:#cbd5e1; margin-bottom:18px;">
          الاسم: <strong style="color:#fff;">${catData.name}</strong><br>
          النوع: <strong style="color:#fbbf24;">${catData.typeLabel}</strong>
        </div>
        <div style="display:flex; gap:10px;">
          <button type="button" id="btn-confirm-add-cat-yes" style="flex:1; background:#10b981; color:#fff; border:none; padding:10px; border-radius:10px; font-weight:bold; cursor:pointer; font-size:0.95rem;">موافقة</button>
          <button type="button" id="btn-confirm-add-cat-no" style="flex:1; background:#ef4444; color:#fff; border:none; padding:10px; border-radius:10px; font-weight:bold; cursor:pointer; font-size:0.95rem;">إلغاء</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector("#btn-confirm-add-cat-yes").addEventListener("click", function() {
      modal.remove();
      onConfirm();
    });

    modal.querySelector("#btn-confirm-add-cat-no").addEventListener("click", function() {
      modal.remove();
    });
  }

  function saveNewCategoryFinal(catData) {
    const cleanName = String(catData.name || "").trim();
    if (!cleanName) return;

    const hidden = getHiddenCategories().filter(h => normalizeText(h) !== normalizeText(cleanName));
    localStorage.setItem(HIDDEN_CATS_KEY, JSON.stringify(hidden));

    const record = {
      id: "cat_" + Date.now(),
      name: cleanName,
      type: catData.type || "main",
      typeLabel: catData.typeLabel || "قسم رئيسي",
      image: catData.image || ""
    };

    if (isSubOrChildRecord(record)) {
      const parentName =
        record.typeLabel && normalizeText(record.typeLabel) !== "قسم فرعي"
          ? String(record.typeLabel).trim()
          : "قسم خدمات الرصيد السوري";

      const subs = getSubItems();
      const exists = subs.some(
        s => s && normalizeText(s.name) === normalizeText(cleanName) && normalizeText(s.parentName) === normalizeText(parentName)
      );
      if (!exists) {
        subs.push({
          id: record.id,
          name: cleanName,
          parentName: parentName,
          image: record.image
        });
        localStorage.setItem(SUB_ITEMS_KEY, JSON.stringify(subs));
      }
      cleanStraySubCardsFromHome();
    } else {
      const custom = getCustomCategories();
      const idx = custom.findIndex(c => c && normalizeText(c.name) === normalizeText(cleanName));
      if (idx !== -1) custom[idx] = { ...custom[idx], ...record };
      else custom.push(record);
      localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(custom));
      renderMainCategoryCardOnHome(record);
    }

    if (typeof window.loadAdminCategories === "function") window.loadAdminCategories();
    if (typeof populateTargetCategoriesSelect === "function") populateTargetCategoriesSelect();
    if (typeof syncAddCategoryTypeSelect === "function") syncAddCategoryTypeSelect(true);
  }

  document.addEventListener("click", function(e) {
    const adminWrapper = document.getElementById("admin-wrapper");
    if (!adminWrapper || !adminWrapper.contains(e.target)) return;

    const btn = e.target.closest ? e.target.closest("button, input[type='submit']") : null;
    if (!btn) return;
    if (btn.classList && btn.classList.contains("admin-nav-item")) return;

    const btnText = String(btn.textContent || btn.value || "").trim();
    if (btnText !== "إضافة قسم" && btnText !== "إضافة") return;

    const scope = btn.closest("section, form, .card, .panel") || adminWrapper;
    const textInputs = Array.from(scope.querySelectorAll("input")).filter(inp => {
      if (!inp || inp.offsetParent === null) return false;
      const t = (inp.type || "text").toLowerCase();
      return t === "text" || t === "url" || t === "";
    });

    const nameInput = textInputs[0];
    const imageInput = textInputs.length > 1 ? textInputs[1] : null;
    const typeSelect = Array.from(scope.querySelectorAll("select")).find(
      sel => sel && sel.id !== "supplier-target-category"
    );

    const catName = nameInput ? String(nameInput.value || "").trim() : "";
    if (!catName) {
      e.preventDefault();
      e.stopPropagation();
      alert("⚠️ يرجى كتابة اسم القسم أولاً.");
      return;
    }

    const catImage = imageInput ? String(imageInput.value || "").trim() : "";
    const typeVal = typeSelect ? String(typeSelect.value || "main").trim() : "main";
    const typeLbl =
      typeSelect && typeSelect.options && typeSelect.selectedIndex >= 0 && typeSelect.options[typeSelect.selectedIndex]
        ? String(typeSelect.options[typeSelect.selectedIndex].textContent || "").trim()
        : "قسم رئيسي";

    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();

    showConfirmAddCategoryModal(
      { name: catName, type: typeVal, typeLabel: typeLbl, image: catImage },
      function() {
        saveNewCategoryFinal({ name: catName, type: typeVal, typeLabel: typeLbl, image: catImage });
        if (nameInput) nameInput.value = "";
        if (imageInput) imageInput.value = "";
        alert(`✅ تم إضافة "${catName}" بنجاح.`);
      }
    );
  }, true);

  document.addEventListener("DOMContentLoaded", syncAllMainCategoryCards);
  setTimeout(syncAllMainCategoryCards, 400);
  setInterval(syncAllMainCategoryCards, 1500);
})();
// ==========================================
// ملف admin.js الكامل والمنظف - الجزء 1/2
// ==========================================

const FRESH_RESET_FLAG = "mohannad_fresh_reset_v1";
const HIDDEN_CATS_KEY = "hidden_admin_categories";
const CUSTOM_CATS_KEY = "custom_categories";
const SUB_ITEMS_KEY = "mohannad_sub_category_items";

// تصفير الأقسام القديمة والمنتجات القديمة مرة واحدة فقط لتبدأ من جديد
(function resetOldCategoriesAndProductsOnce() {
  try {
    if (localStorage.getItem(FRESH_RESET_FLAG) === "1") return;

    const oldDefaultNames = [
      "قسم الاشتراكات",
      "قسم خدمات الرصيد السوري",
      "قسم الرصيد السوري",
      "خدمات السوشيال ميديا",
      "قسم الإعلانات الممولة",
      "قسم الرقام",
      "قسم شحن التطبيقات",
      "قسم شحن الألعاب",
      "رصيد MTN",
      "رصيد Syriatel",
      "رصيد ام تي ان MTN"
    ];

    localStorage.setItem(HIDDEN_CATS_KEY, JSON.stringify(oldDefaultNames));
    localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify([]));
    localStorage.setItem(SUB_ITEMS_KEY, JSON.stringify([]));
    localStorage.setItem("products", JSON.stringify([]));

    if (typeof setDB === "function") {
      try { setDB("products", []); } catch (e) {}
      try { setDB("custom_categories", []); } catch (e) {}
    }

    localStorage.setItem(FRESH_RESET_FLAG, "1");
  } catch (e) {}
})();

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

function normalizeText(str) {
  return String(str || "")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim()
    .toLowerCase();
}

function isSubOrChildRecord(rec) {
  if (!rec) return false;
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
    if (name && !hidden.includes(name) && !isSubOrChildRecord(c)) {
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

// 1. فتح وإغلاق لوحة التحكم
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

// 2. التنقل بين أقسام لوحة التحكم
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

// تعبئة قائمة "النوع" داخل تبويب "إضافة قسم" بأمان بدون تعليق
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

// 3. البحث وجلب الخدمات من المورد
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
        ❌ تعذر جلب الخدمات حالياً من المورد (تأكد من طريقة إرسال التوكن في توثيق API المورد أو جرّب إضافة منتج يدوياً).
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
    container.innerHTML = `<div style="color:#fbbf24; text-align:center; padding:15px;">⚠️ تم الاتصال بنجاح، لكن لا توجد منتجات مطابقة لبحثك.</div>`;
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

// 4. إضافة منتج منفرد للمتجر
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
    console.error(e);
    alert("⚠️ حدث خطأ أثناء إضافة المنتج.");
  }
};

// 5. تحميل وعرض الأقسام الحالية + حذف متزامن
window.deleteAdminCategoryRow = function(catName) {
  const cleanName = String(catName || "").trim();
  if (!cleanName) return;
  if (!confirm(`هل أنت متأكد من حذف "${cleanName}"؟`)) return;

  const hidden = getHiddenCategories();
  if (!hidden.includes(cleanName)) {
    hidden.push(cleanName);
    localStorage.setItem(HIDDEN_CATS_KEY, JSON.stringify(hidden));
  }

  const custom = getCustomCategories().filter(c => c && String(c.name || "").trim() !== cleanName);
  localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(custom));

  const addedCard = document.getElementById("mohannad-cat-card-" + encodeURIComponent(cleanName));
  if (addedCard) addedCard.remove();

  window.loadAdminCategories();
  populateTargetCategoriesSelect();
  syncAddCategoryTypeSelect(true);

  alert(`🗑️ تم حذف "${cleanName}".`);
};

window.loadAdminCategories = function() {
  const tableBody = document.getElementById("admin-categories-table");
  if (!tableBody) return;

  const categories = getActiveCategories();
  if (!categories.length) {
    tableBody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:16px; color:#94a3b8;">تم حذف الأقسام القديمة. أضف قسماً جديداً من تبويب «إضافة قسم».</td></tr>`;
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

// 6. إدارة المنتجات والمستخدمين
function findStorageItems(keywords) {
  const results = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i) || "";
    const lowerKey = key.toLowerCase();
    if (keywords.some(k => lowerKey.includes(k))) {
      try {
        const parsed = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(parsed)) {
          results.push(...parsed);
        } else if (parsed && typeof parsed === "object") {
          Object.values(parsed).forEach(val => {
            if (Array.isArray(val)) results.push(...val);
          });
        }
      } catch (e) {}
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
        const hasSingleUserShape =
          ("password" in parsed || "pass" in parsed || "balance" in parsed || "balanceUSD" in parsed || "role" in parsed || "rank" in parsed) &&
          (parsed.name || parsed.fullname || parsed.username || parsed.email);
        if (hasSingleUserShape) found.push(parsed);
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
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:16px; color:#94a3b8;">لا توجد منتجات حالياً. أضف منتجاً جديداً أو اجلبه من المورد.</td></tr>`;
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
      const prev = map.get(k) || {};
      map.set(k, { ...prev, ...u });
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
        <button type="button" class="view-acc-btn" onclick="openUserBalanceModal(${idx})" style="background:#0284c7; color:#fff; border:none; padding:7px 12px; border-radius:8px; font-size:0.8rem; font-weight:bold; cursor:pointer; flex-shrink:0;">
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

document.addEventListener("click", function(e) {
  const target = e.target;
  if (!target) return;
  const btn = target.closest("button, .admin-nav-item");
  const text = ((btn && btn.innerText) || target.innerText || "").trim();

  if (text.includes("حفظ المورد") || text.includes("جلب المنتجات")) {
    window.fetchFromExternalSupplierAPI();
  }

  if (text === "بحث" || target.id === "search-supplier-btn" || (target.getAttribute && target.getAttribute("onclick")?.includes("search"))) {
    window.searchSupplierCatalog();
  }

  if (text.includes("الأقسام الحالية")) {
    setTimeout(() => window.loadAdminCategories(), 50);
  }

  if (text.includes("إضافة قسم")) {
    setTimeout(() => syncAddCategoryTypeSelect(true), 60);
  }

  if (text.includes("المنتجات") && !text.includes("جلب") && !text.includes("إضافة")) {
    setTimeout(() => window.loadAdminProductsTable(), 50);
  }

  if (text.includes("المستخدمين")) {
    setTimeout(() => window.loadAdminUsers(), 50);
  }
});

// ضمان وجود حساب الأدمن (Mohannad / 123456)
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
// ==========================================
// تثبيت ظهور الشريط العلوي وبقاء الأقسام ظاهرة
// ==========================================

(function lockHeaderAndKeepCategoriesVisible() {
  function ensureHeaderAndGrid() {
    try {
      const adminWrapper = document.getElementById("admin-wrapper");

      // 1. إزالة أي display:none عرضي عن عناصر الشريط العلوي واسم المستخدم والصورة
      const userNameEl = Array.from(document.querySelectorAll("div, span, a, p")).find(el => {
        if (!el || (adminWrapper && adminWrapper.contains(el))) return false;
        const txt = String(el.textContent || "").trim();
        return txt.includes("Mohannad kard") && txt.length < 40;
      });

      if (userNameEl) {
        let cur = userNameEl;
        for (let i = 0; i < 4 && cur && cur !== document.body; i++) {
          if (cur.style && cur.style.display === "none") {
            cur.style.removeProperty("display");
          }
          cur = cur.parentElement;
        }
      }

      // 2. إظهار الأقسام المحفوظة في custom_categories إذا كانت مخفية بالخطأ
      if (typeof getCustomCategories === "function" && typeof renderMainCategoryCardOnHome === "function") {
        const custom = getCustomCategories();
        if (Array.isArray(custom) && custom.length) {
          custom.forEach(cat => {
            if (cat && cat.name && (typeof isSubOrChildRecord !== "function" || !isSubOrChildRecord(cat))) {
              renderMainCategoryCardOnHome(cat);
            }
          });
        }
      }
    } catch (e) {}
  }

  ensureHeaderAndGrid();
  document.addEventListener("DOMContentLoaded", ensureHeaderAndGrid);
  setTimeout(ensureHeaderAndGrid, 300);
  setTimeout(ensureHeaderAndGrid, 1200);
})();
// ==========================================
// حذف/إخفاء الأقسام القديمة نهائياً من الواجهة الرئيسية
// ==========================================

(function removeOldCategoriesFromStorefront() {
  const OLD_CATEGORIES_TO_REMOVE = [
    "قسم الاشتراكات",
    "قسم خدمات الرصيد السوري",
    "قسم الرصيد السوري",
    "خدمات السوشيال ميديا",
    "قسم الإعلانات الممولة",
    "قسم الرقام",
    "قسم شحن التطبيقات",
    "قسم شحن الألعاب",
    "قسم شحن جميع الألعاب",
    "قسم شحن عملات لمنصات البثوث"
  ];

  function norm(s) {
    return String(s || "")
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .trim()
      .toLowerCase();
  }

  function hideOldCards() {
    try {
      const adminWrapper = document.getElementById("admin-wrapper");
      const custom = typeof getCustomCategories === "function" ? getCustomCategories() : [];
      const newlyAddedNorms = custom
        .filter(c => c && (typeof isSubOrChildRecord !== "function" || !isSubOrChildRecord(c)))
        .map(c => norm(c.name))
        .filter(Boolean);

      const oldNorms = OLD_CATEGORIES_TO_REMOVE.map(norm).filter(Boolean);

      document.querySelectorAll("div, a, button, li, article").forEach(el => {
        if (!el || (adminWrapper && adminWrapper.contains(el))) return;
        if (el === document.body || el === document.documentElement) return;
        if (el.id === "mohannad-custom-cat-view") return;

        // نتجنب لمس الشريط العلوي أو شريط التنقل السفلي
        const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (rect && (rect.top < 110 || rect.bottom > window.innerHeight - 85)) return;

        const txt = String(el.textContent || "").trim();
        const tNorm = norm(txt);
        if (!tNorm || txt.length > 75 || el.children.length > 5) return;

        const isOld = oldNorms.includes(tNorm) && !newlyAddedNorms.includes(tNorm);
        if (isOld) {
          const card = el.closest("[class*='card'], [class*='cat'], [class*='box'], [class*='item']") || el;
          if (
            card &&
            card !== document.body &&
            card !== document.documentElement &&
            (!adminWrapper || !adminWrapper.contains(card))
          ) {
            card.style.setProperty("display", "none", "important");
          }
        }
      });
    } catch (e) {}
  }

  hideOldCards();
  document.addEventListener("DOMContentLoaded", hideOldCards);
  setTimeout(hideOldCards, 300);
  setInterval(hideOldCards, 1200);
})();
// ==========================================
// حذف نهائي لـ "خدمات السوشيال ميديا" و"خدمات شركات الاتصالات السورية"
// ==========================================

(function removeThoseTwoCategoriesNow() {
  const TARGETS_TO_DELETE = [
    "خدمات السوشيال ميديا",
    "خدمات شركات الاتصالات السورية"
  ];

  function nClean(s) {
    return String(s || "")
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .trim()
      .toLowerCase();
  }

  function deleteThemCompletely() {
    try {
      const targetNorms = TARGETS_TO_DELETE.map(nClean);

      // 1. إضافتهما إلى قائمة المحذوفات
      const hidden = typeof getHiddenCategories === "function" ? getHiddenCategories() : [];
      TARGETS_TO_DELETE.forEach(tName => {
        if (!hidden.some(h => nClean(h) === nClean(tName))) {
          hidden.push(tName);
        }
      });
      if (typeof HIDDEN_CATS_KEY !== "undefined") {
        localStorage.setItem(HIDDEN_CATS_KEY, JSON.stringify(hidden));
      }

      // 2. إزالتهما من custom_categories
      if (typeof getCustomCategories === "function" && typeof CUSTOM_CATS_KEY !== "undefined") {
        const remaining = getCustomCategories().filter(c => {
          const cName = nClean(c && c.name);
          return !targetNorms.includes(cName);
        });
        localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(remaining));
      }

      // 3. إزالة/إخفاء بطاقاتهما في واجهة المتجر
      const adminWrapper = document.getElementById("admin-wrapper");
      document.querySelectorAll("div, a, button, li, article").forEach(el => {
        if (!el || (adminWrapper && adminWrapper.contains(el))) return;
        if (el === document.body || el === document.documentElement) return;
        if (el.id === "mohannad-custom-cat-view") return;

        const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (rect && (rect.top < 110 || rect.bottom > window.innerHeight - 85)) return;

        const txt = String(el.textContent || "").trim();
        if (!txt || txt.length > 75 || el.children.length > 5) return;

        if (targetNorms.includes(nClean(txt))) {
          const card = el.closest("[data-mohannad-user-category='1'], [data-admin-added='1'], [class*='card'], [class*='cat'], [class*='box'], [class*='item']") || el;
          if (card && card !== document.body && card !== document.documentElement && (!adminWrapper || !adminWrapper.contains(card))) {
            card.style.setProperty("display", "none", "important");
          }
        }
      });

      if (typeof window.loadAdminCategories === "function") {
        window.loadAdminCategories();
      }
    } catch (e) {}
  }

  deleteThemCompletely();
  document.addEventListener("DOMContentLoaded", deleteThemCompletely);
  setTimeout(deleteThemCompletely, 250);
  setInterval(deleteThemCompletely, 1200);
})();
// ==========================================
// حذف نهائي لـ "خدمات السوشيال ميديا"
// ==========================================

(function removeSocialMediaCategoryNow() {
  const TARGET_SOCIAL = "خدمات السوشيال ميديا";

  function normSocial(s) {
    return String(s || "")
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .trim()
      .toLowerCase();
  }

  function deleteSocialMediaCompletely() {
    try {
      const targetNorm = normSocial(TARGET_SOCIAL);

      // 1. إضافته إلى قائمة المحذوفات
      const hidden = typeof getHiddenCategories === "function" ? getHiddenCategories() : [];
      if (!hidden.some(h => normSocial(h) === targetNorm)) {
        hidden.push(TARGET_SOCIAL);
      }
      if (typeof HIDDEN_CATS_KEY !== "undefined") {
        localStorage.setItem(HIDDEN_CATS_KEY, JSON.stringify(hidden));
      }

      // 2. إزالته من custom_categories
      if (typeof getCustomCategories === "function" && typeof CUSTOM_CATS_KEY !== "undefined") {
        const remaining = getCustomCategories().filter(c => normSocial(c && c.name) !== targetNorm);
        localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(remaining));
      }

      // 3. إزالة/إخفاء بطاقته في واجهة المتجر
      const adminWrapper = document.getElementById("admin-wrapper");
      document.querySelectorAll("div, a, button, li, article").forEach(el => {
        if (!el || (adminWrapper && adminWrapper.contains(el))) return;
        if (el === document.body || el === document.documentElement) return;
        if (el.id === "mohannad-custom-cat-view") return;

        const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (rect && (rect.top < 110 || rect.bottom > window.innerHeight - 85)) return;

        const txt = String(el.textContent || "").trim();
        if (!txt || txt.length > 75 || el.children.length > 5) return;

        if (normSocial(txt) === targetNorm) {
          const card = el.closest("[data-mohannad-user-category='1'], [data-admin-added='1'], [class*='card'], [class*='cat'], [class*='box'], [class*='item']") || el;
          if (card && card !== document.body && card !== document.documentElement && (!adminWrapper || !adminWrapper.contains(card))) {
            card.style.setProperty("display", "none", "important");
          }
        }
      });

      if (typeof window.loadAdminCategories === "function") {
        window.loadAdminCategories();
      }
    } catch (e) {}
  }

  deleteSocialMediaCompletely();
  document.addEventListener("DOMContentLoaded", deleteSocialMediaCompletely);
  setTimeout(deleteSocialMediaCompletely, 250);
  setInterval(deleteSocialMediaCompletely, 1200);
})();
// ==========================================
// إخفاء وإزالة بطاقة "خدمات السوشيال ميديا" مباشرة من الواجهة
// ==========================================

(function forceHideSocialMediaCardNow() {
  function hideSocialCard() {
    try {
      const adminWrapper = document.getElementById("admin-wrapper");
      const allEls = Array.from(document.querySelectorAll("div, a, button, li, span, p"));

      allEls.forEach(el => {
        if (!el || (adminWrapper && adminWrapper.contains(el))) return;
        if (el === document.body || el === document.documentElement) return;
        if (el.id === "mohannad-custom-cat-view") return;

        const ownText = String(el.textContent || "").trim();
        if (!ownText.includes("خدمات السوشيال ميديا") || ownText.length > 60) return;

        // نتأكد أنه ليس حاوية الصفحة أو الشبكة الكاملة التي تضم عدة أقسام
        const textOccurrences = ownText.split("خدمات السوشيال ميديا").length - 1;
        if (textOccurrences !== 1) return;

        // نصعد خطوة أو خطوتين لأقرب عنصر يمثل البطاقة نفسها (مع الصورة والنص)
        let target = el;
        for (let step = 0; step < 3 && target && target.parentElement; step++) {
          const p = target.parentElement;
          const pText = String(p.textContent || "").trim();
          const pCount = (pText.split("خدمات السوشيال ميديا").length - 1);
          if (p === document.body || p === document.documentElement || (adminWrapper && adminWrapper.contains(p))) break;
          if (pCount === 1 && pText.length <= 70) {
            target = p;
          } else {
            break;
          }
        }

        target.style.setProperty("display", "none", "important");
        target.style.setProperty("visibility", "hidden", "important");
      });
    } catch (e) {}
  }

  hideSocialCard();
  document.addEventListener("DOMContentLoaded", hideSocialCard);
  setTimeout(hideSocialCard, 200);
  setTimeout(hideSocialCard, 800);
  setInterval(hideSocialCard, 1200);
})();
// ==========================================
// إزالة قسرية لبطاقة "خدمات السوشيال ميديا" من واجهة المتجر
// ==========================================

(function nukeSocialMediaTile() {
  function killSocialTile() {
    try {
      const adminWrapper = document.getElementById("admin-wrapper");
      const candidates = Array.from(document.querySelectorAll("div, a, button, li, article, section, span, p"));

      for (const el of candidates) {
        if (!el || el === document.body || el === document.documentElement) continue;
        if (adminWrapper && adminWrapper.contains(el)) continue;
        if (el.id === "mohannad-custom-cat-view") continue;

        const txt = String(el.textContent || "").trim();
        if (txt !== "خدمات السوشيال ميديا") continue;

        // نصعد لأقرب حاوية بطاقة تضم الصورة والنص معاً دون أن تكون شبكة كاملة
        let tile = el;
        while (tile && tile.parentElement && tile.parentElement !== document.body) {
          const parent = tile.parentElement;
          if (adminWrapper && adminWrapper.contains(parent)) break;
          const pText = String(parent.textContent || "").trim();
          // إذا أصبح الأب يحتوي على نصوص أقسام أخرى أو عناصر كثيرة نتوقف
          if (pText.length > 45 || parent.children.length > 4) break;
          tile = parent;
        }

        tile.style.setProperty("display", "none", "important");
        tile.style.setProperty("visibility", "hidden", "important");
        tile.style.setProperty("opacity", "0", "important");
        tile.style.setProperty("pointer-events", "none", "important");
        tile.style.setProperty("width", "0", "important");
        tile.style.setProperty("height", "0", "important");
        tile.style.setProperty("overflow", "hidden", "important");
      }
    } catch (e) {}
  }

  killSocialTile();
  document.addEventListener("DOMContentLoaded", killSocialTile);
  setTimeout(killSocialTile, 150);
  setTimeout(killSocialTile, 600);
  setInterval(killSocialTile, 1000);
})();
// ==========================================
// حذف نهائي لبطاقة "خدمات السوشيال ميديا" بدون أي عوائق
// ==========================================

(function eliminateSocialMediaCompletely() {
  const TARGET_LABEL = "خدمات السوشيال ميديا";

  function cleanStr(v) {
    return String(v || "").replace(/\s+/g, " ").trim();
  }

  function addToHiddenList() {
    try {
      const key = typeof HIDDEN_CATS_KEY !== "undefined" ? HIDDEN_CATS_KEY : "hidden_admin_categories";
      let arr = [];
      try {
        arr = JSON.parse(localStorage.getItem(key) || "[]");
        if (!Array.isArray(arr)) arr = [];
      } catch (e) {
        arr = [];
      }
      if (!arr.includes(TARGET_LABEL)) {
        arr.push(TARGET_LABEL);
        localStorage.setItem(key, JSON.stringify(arr));
      }
    } catch (e) {}
  }

  function hideSocialElements() {
    try {
      addToHiddenList();
      const adminWrapper = document.getElementById("admin-wrapper");
      const nodes = Array.from(document.querySelectorAll("*"));

      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (!el || el === document.body || el === document.documentElement || el === document.head) continue;
        if (adminWrapper && adminWrapper.contains(el)) continue;
        if (el.id === "mohannad-custom-cat-view") continue;

        const txt = cleanStr(el.textContent);
        if (txt !== TARGET_LABEL) continue;

        // نختار العنصر الأصغر الذي يحمل النص (أو بطاقته المباشرة) ونخفيه بقوة
        let target = el;
        const parent = el.parentElement;
        if (
          parent &&
          parent !== document.body &&
          (!adminWrapper || !adminWrapper.contains(parent)) &&
          cleanStr(parent.textContent) === TARGET_LABEL
        ) {
          target = parent;
        }

        target.style.setProperty("display", "none", "important");
        target.style.setProperty("visibility", "hidden", "important");
        target.style.setProperty("opacity", "0", "important");
        target.style.setProperty("pointer-events", "none", "important");
      }
    } catch (e) {}
  }

  hideSocialElements();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hideSocialElements);
  }
  setTimeout(hideSocialElements, 100);
  setTimeout(hideSocialElements, 500);
  setTimeout(hideSocialElements, 1500);
  setInterval(hideSocialElements, 1000);
})();
