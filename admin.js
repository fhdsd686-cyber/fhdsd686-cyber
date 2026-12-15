// ==========================================
// ملف admin.js الكامل - لوحة التحكم وجلب المنتجات المباشر
// ==========================================

// 1. فتح وإغلاق لوحة التحكم
window.openAdminPanel = function() {
  const adminWrapper = document.getElementById("admin-wrapper");
  if (adminWrapper) {
    adminWrapper.classList.remove("hidden");
  }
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
  }
};

// تعبئة قائمة اختيار القسم في تبويب جلب المنتجات من المورد
function populateTargetCategoriesSelect() {
  const select = document.getElementById("supplier-target-category");
  if (!select || select.options.length > 0) return;

  const cats = [
    { id: "1", name: "قسم الاشتراكات" },
    { id: "2", name: "قسم خدمات الرصيد السوري" },
    { id: "3", name: "خدمات السوشيال ميديا" },
    { id: "4", name: "قسم الإعلانات الممولة" },
    { id: "5", name: "قسم الرقام" },
    { id: "6", name: "قسم شحن التطبيقات" },
    { id: "7", name: "قسم شحن الألعاب" }
  ];

  select.innerHTML = cats.map(c => `<option value="${c.id}">${c.name}</option>`).join("");
}

setInterval(populateTargetCategoriesSelect, 500);

// عرض قائمة المنتجات داخل حاوية النتائج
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

// 3. البحث وجلب الخدمات من المورد (محاولة الـ Worker ثم المسار المباشر)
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

  // أولاً: محاولة عبر Worker
  try {
    const response = await fetch(workerProxy, { method: "GET" });
    const rawText = await response.text();
    const parsed = JSON.parse(rawText);
    if (response.ok && parsed && !parsed.error) {
      data = parsed;
      fetchedSuccessfully = true;
    }
  } catch (e) {}

  // ثانياً: محاولة مباشرة إذا لم ينجح الـ Worker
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

  if (!Array.isArray(products)) {
    products = [];
  }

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
    const categoryId = (catSelect && catSelect.value) || "1";
    const categoryName = (catSelect && catSelect.options[catSelect.selectedIndex] && catSelect.options[catSelect.selectedIndex].text) || "قسم عام";
    const priceVal = parseFloat(prod.price || prod.rate || prod.cost || 1);

    const localProducts = typeof getDB === "function" ? (getDB("products", []) || []) : [];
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

// 5. تحميل وعرض الأقسام الحالية في جدول الإدارة
window.loadAdminCategories = function() {
  const tableBody = document.getElementById("admin-categories-table");
  if (!tableBody) return;

  const defaultCategories = [
    { id: "1", name: "قسم الاشتراكات", type: "قسم رئيسي" },
    { id: "2", name: "قسم خدمات الرصيد السوري", type: "قسم رئيسي" },
    { id: "3", name: "خدمات السوشيال ميديا", type: "قسم رئيسي" },
    { id: "4", name: "قسم الإعلانات الممولة", type: "قسم رئيسي" },
    { id: "5", name: "قسم الرقام", type: "قسم رئيسي" },
    { id: "6", name: "قسم شحن التطبيقات", type: "قسم رئيسي" },
    { id: "7", name: "قسم شحن الألعاب", type: "قسم رئيسي" }
  ];

  tableBody.innerHTML = defaultCategories.map(cat => `
    <tr>
      <td style="padding: 10px; color: #fff; border-bottom: 1px solid rgba(255,255,255,0.1);">${cat.name}</td>
      <td style="padding: 10px; color: #38bdf8; border-bottom: 1px solid rgba(255,255,255,0.1);">${cat.type}</td>
      <td style="padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.1);">
        <button onclick="alert('قسم أساسي')" style="background: #ef4444; color: #fff; border: none; padding: 5px 10px; border-radius: 6px; cursor: pointer;">حذف</button>
      </td>
    </tr>
  `).join("");
};

// 6. البحث في التخزين المحلي عن المنتجات والمستخدمين وعرضهم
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

  let products = typeof getDB === "function" ? (getDB("products", []) || []) : [];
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
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:16px; color:#94a3b8;">لا توجد منتجات في التخزين حالياً. جرّب إضافة منتج أو جلبه من المورد ثم افتح هذا التبويب.</td></tr>`;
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

  let products = typeof getDB === "function" ? (getDB("products", []) || []) : [];
  if (!Array.isArray(products) || !products.length) {
    products = findStorageItems(["product", "prod", "item", "service", "catalog"]);
  }

  if (products.length) {
    products = products.filter((p, i) => !(String(p.id || "") === String(prodId) && prodId !== "") && i !== idx);
    if (typeof setDB === "function") setDB("products", products);
    localStorage.setItem("products", JSON.stringify(products));
  }

  if (typeof firebase !== "undefined" && firebase.firestore && prodId) {
    try {
      await firebase.firestore().collection("products").doc(String(prodId)).delete();
    } catch (e) {}
  }

  window.loadAdminProductsTable();
};

window.loadAdminUsers = async function() {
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

// 7. نافذة عرض الحساب (الرصيد، كلمة السر، تاريخ الإنشاء، الحظر، الحذف)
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
        <h4 style="margin:0; font-size:1.05rem; color:#38bdf8;"><i class="fa-solid fa-user-gear"></i> تفاصيل وتعديل رصيد الحساب</h4>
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
        <button type="button" onclick="saveUpdatedUserBalance(${userIndex})" style="flex:1; background:#10b981; color:#fff; border:none; padding:11px; border-radius:12px; font-weight:bold; cursor:pointer;">
          <i class="fa-solid fa-check"></i> حفظ الرصيد
        </button>
        <button type="button" onclick="document.getElementById('admin-user-balance-modal').remove()" style="background:#1e293b; color:#e2e8f0; border:none; padding:11px 14px; border-radius:12px; font-weight:bold; cursor:pointer;">
          إلغاء
        </button>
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
  if (typeof window.loadAdminUsers === "function") {
    window.loadAdminUsers();
  }
};

window.deleteAdminUserAccount = async function(userIndex) {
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
  if (typeof window.loadAdminUsers === "function") {
    window.loadAdminUsers();
  }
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
  if (typeof window.loadAdminUsers === "function") {
    window.loadAdminUsers();
  }
};

// 8. منع تكرار أزرار "عرض الحساب" وربطها بنافذة تعديل الرصيد
function syncViewAccountButtons() {
  const usersList = document.getElementById("admin-users-list");
  if (!usersList) return;

  const cards = usersList.children;
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    if (!card) continue;

    const existingBtns = card.querySelectorAll(".view-acc-btn");
    if (existingBtns.length > 1) {
      for (let b = 1; b < existingBtns.length; b++) {
        existingBtns[b].remove();
      }
    }

    if (existingBtns.length === 0) {
      card.style.display = "flex";
      card.style.justifyContent = "space-between";
      card.style.alignItems = "center";
      card.style.gap = "10px";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "view-acc-btn";
      btn.innerText = "عرض الحساب";
      btn.style.cssText = "background:#0284c7; color:#fff; border:none; padding:7px 12px; border-radius:8px; font-size:0.8rem; font-weight:bold; cursor:pointer; flex-shrink:0;";
      card.appendChild(btn);
    }

    const activeBtn = card.querySelector(".view-acc-btn");
    if (activeBtn) {
      activeBtn.onclick = function(e) {
        e.stopPropagation();
        window.openUserBalanceModal(i);
      };
    }
  }
}

const usersObserverTarget = document.getElementById("admin-users-list");
if (usersObserverTarget && typeof MutationObserver !== "undefined") {
  const observer = new MutationObserver(() => syncViewAccountButtons());
  observer.observe(usersObserverTarget, { childList: true, subtree: true });
}

setInterval(syncViewAccountButtons, 500);

// 9. مراقبة إنشاء أي حساب جديد في localStorage وتحديث قائمة المستخدمين فوراً
const _origLocalSetItem = localStorage.setItem.bind(localStorage);
localStorage.setItem = function(k, v) {
  _origLocalSetItem(k, v);
  const usersSection = document.getElementById("sec-users");
  if (usersSection && !usersSection.classList.contains("hidden")) {
    clearTimeout(window._usersAutoSyncTimer);
    window._usersAutoSyncTimer = setTimeout(() => {
      if (typeof window.loadAdminUsers === "function") {
        window.loadAdminUsers();
      }
    }, 200);
  }
};

// 10. تفعيل الأزرار والتبويبات عند النقر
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

  if (text.includes("المنتجات") && !text.includes("جلب") && !text.includes("إضافة")) {
    setTimeout(() => window.loadAdminProductsTable(), 50);
  }

  if (text.includes("المستخدمين")) {
    setTimeout(() => window.loadAdminUsers(), 50);
  }
});

// 11. ضمان وجود حساب الأدمن وتوحيد كلمة المرور (Mohannad / 123456)
(function ensureAdminAccountAndOverride() {
  const ADMIN_USER = "Mohannad";
  const ADMIN_PASS = "123456";
  const ADMIN_NAMES = ["mohannad", "admin", "mohannad kard"];

  function seedAdminUser() {
    let users = [];
    if (typeof getDB === "function") {
      users = getDB("users", []) || [];
    }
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

  function forceAdminCredsInStorage() {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);

        const patchUserObj = (obj) => {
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
            if (patchUserObj(item)) changed = true;
          });
        } else if (parsed && typeof parsed === "object") {
          if (patchUserObj(parsed)) changed = true;
          if (Array.isArray(parsed.users)) {
            parsed.users.forEach(item => {
              if (patchUserObj(item)) changed = true;
            });
          }
        }

        if (changed) {
          _origLocalSetItem(key, JSON.stringify(parsed));
        }
      } catch (e) {}
    }
  }

  seedAdminUser();
  forceAdminCredsInStorage();
  setInterval(() => {
    seedAdminUser();
    forceAdminCredsInStorage();
  }, 1500);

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
        forceAdminCredsInStorage();
        if (typeof window.openAdminPanel === "function") {
          window.openAdminPanel();
        }
        return;
      }
    }
    return origAlert(msg);
  };
})();

// 12. منع الحساب المحظور من الشراء والإيداع واستخدام الموقع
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

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || "";
      try {
        const parsed = JSON.parse(localStorage.getItem(key));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          if (parsed.currentUser && (parsed.currentUser.banned || parsed.currentUser.isBanned || parsed.currentUser.status === "banned")) {
            return true;
          }
          if ((parsed.banned || parsed.isBanned || parsed.status === "banned") && (parsed.name || parsed.username || parsed.email)) {
            if (currentName && String(parsed.name || parsed.username || parsed.email || "").trim().toLowerCase() === currentName) {
              return true;
            }
          }
        }
      } catch (e) {}
    }

    return false;
  }

  function showBannedNotice() {
    alert("🚫 هذا الحساب محظور ولا يمكنه إتمام العمليات أو استخدام هذه الميزة. يرجى التواصل مع الإدارة.");
  }

  const origOpenDeposit = window.openDepositModal;
  if (typeof origOpenDeposit === "function") {
    window.openDepositModal = function(...args) {
      if (isCurrentUserBanned()) {
        showBannedNotice();
        return;
      }
      return origOpenDeposit.apply(this, args);
    };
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
      if (
        txt.includes("شراء") ||
        txt.includes("طلب") ||
        txt.includes("إيداع") ||
        txt.includes("شحن") ||
        clickable.id === "btn-submit-dep"
      ) {
        e.preventDefault();
        e.stopPropagation();
        showBannedNotice();
      }
    }
  }, true);
})();
// ==========================================
// قوائم كميات الرصيد (MTN و Syriatel) مع ضبط الفواصل العشرية
// ==========================================

// تنسيق الأرقام العشرية وإزالة الأصفار الزائدة في النهاية (مثال: 62.50 -> 62.5 ، 10.00 -> 10)
window.formatCleanNumber = function(val, maxDecimals = 2) {
  const num = parseFloat(val);
  if (isNaN(num)) return "0";
  return Number(num.toFixed(maxDecimals)).toString();
};

// تنسيق السعر أو الرصيد بعدد خانات عشرية ثابت (الافتراضي خانتان)
window.formatFixedDecimal = function(val, decimals = 2) {
  const num = parseFloat(val);
  if (isNaN(num)) return (0).toFixed(decimals);
  return num.toFixed(decimals);
};

// بيانات الباقات والكميات الافتراضية (عدّل الأسعار والكميات حسب جدولك)
window.BALANCE_TIERS = {
  mtn: [10, 12, 15, 20, 25, 30, 4500, 4800, 5000, 5500, 6000, 7200],
  syriatel: [1.92, 2.88, 3.84, 4.8, 5.76, 9.61, 20.19, 62.5, 192.3, 432.69, 480.76, 576.92, 721.15, 769.23, 951.92]
};

// تعبئة قائمة اختيار الكمية لعنصر <select> حسب الشبكة ("mtn" أو "syriatel")
window.populateBalanceAmountsSelect = function(selectId, network = "syriatel", unitRate = 1, sypRate = 1) {
  const selectEl = document.getElementById(selectId);
  if (!selectEl) return;

  const netKey = String(network || "").toLowerCase().includes("mtn") ? "mtn" : "syriatel";
  const amounts = window.BALANCE_TIERS[netKey] || window.BALANCE_TIERS.syriatel;

  selectEl.innerHTML = amounts.map(amt => {
    const cleanAmt = window.formatCleanNumber(amt, 2);
    const usdVal = window.formatFixedDecimal((parseFloat(amt) || 0) * (parseFloat(unitRate) || 0), 2);
    const sypVal = window.formatFixedDecimal((parseFloat(amt) || 0) * (parseFloat(sypRate) || 0), 2);
    return `<option value="${cleanAmt}" data-usd="${usdVal}" data-syp="${sypVal}">${cleanAmt}</option>`;
  }).join("");
};
// ==========================================
// نافذة شحن الرصيد (MTN / Syriatel) مع الفواصل العشرية والملاحظات
// ==========================================

window.RECHARGE_CONFIG = {
  mtn: {
    title: "رصيد MTN",
    placeholder: "ادخل رقم هاتفك",
    serviceNoteTitle: "الخدمة وحدات MTN مسبق الدفع",
    prefixNote: "أرقام MTN تبدأ بـ 094، 095، 096.",
    amounts: [10, 12, 15, 20, 25, 30, 4500, 4800, 5000, 5500, 6000, 7200],
    usdPerUnit: 0.0067,
    sypPerUnit: 1.0756,
    usdDecimals: 3,
    sypDecimals: 3
  },
  syriatel: {
    title: "رصيد Syriatel",
    placeholder: "أدخل الرقم بدون النداء",
    serviceNoteTitle: "الخدمة وحدات Syriatel",
    prefixNote: "أرقام سيريتل تبدأ بـ 094، 095، 096.",
    amounts: [1.92, 2.88, 3.84, 4.8, 5.76, 9.61, 20.19, 62.5, 192.3, 432.69, 480.76, 576.92, 721.15, 769.23, 951.92],
    usdPerUnit: 0.00677,
    sypPerUnit: 1.0755,
    usdDecimals: 3,
    sypDecimals: 3
  }
};

window.formatRechargeAmount = function(val, maxDecimals = 2) {
  const num = parseFloat(val);
  if (isNaN(num)) return "0";
  return Number(num.toFixed(maxDecimals)).toString();
};

window.openBalanceRechargeModal = function(networkKey = "mtn") {
  const key = String(networkKey || "mtn").toLowerCase().includes("syria") ? "syriatel" : "mtn";
  const cfg = window.RECHARGE_CONFIG[key];

  const oldModal = document.getElementById("recharge-shams-modal");
  if (oldModal) oldModal.remove();

  const overlay = document.createElement("div");
  overlay.id = "recharge-shams-modal";
  overlay.style.cssText = `
    position: fixed; inset: 0; width: 100vw; height: 100vh;
    background: rgba(0, 0, 0, 0.78); backdrop-filter: blur(4px);
    display: flex; align-items: center; justify-content: center;
    z-index: 100000; padding: 14px; overflow-y: auto;
  `;

  const optionsHtml = cfg.amounts.map(amt => {
    const clean = window.formatRechargeAmount(amt, 2);
    return `<option value="${clean}">${clean}</option>`;
  }).join("");

  overlay.innerHTML = `
    <div style="width:100%; max-width:380px; background:#09090b; border:1px solid rgba(250,204,21,0.35); border-radius:18px; padding:20px; color:#f4f4f5; text-align:right; box-shadow:0 20px 50px rgba(0,0,0,0.8);">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px;">
        <div style="background:#eab308; color:#09090b; border-radius:14px; padding:10px 14px; font-weight:800; line-height:1.35; min-width:96px; text-align:center;">
          <div id="recharge-usd-val" style="font-size:0.95rem;">$ 0.000</div>
          <div id="recharge-syp-val" style="font-size:0.85rem; margin-top:2px;">0.000</div>
          <div style="font-size:0.75rem; font-weight:700;">SYP</div>
        </div>
        <div style="font-size:1.1rem; font-weight:800; color:#fff; display:flex; align-items:center; gap:8px;">
          <span>${cfg.title}</span>
          <span style="color:#a1a1aa;">♥</span>
        </div>
      </div>

      <input id="recharge-phone-input" type="tel" placeholder="${cfg.placeholder}" style="width:100%; background:#18181b; border:1px solid #27272a; border-radius:12px; padding:12px 14px; color:#fff; font-size:0.95rem; outline:none; box-sizing:border-box; margin-bottom:14px; text-align:right;">

      <div style="background:#18181b; border:1px solid #27272a; border-radius:12px; padding:10px 14px; margin-bottom:16px;">
        <div style="font-size:0.75rem; color:#a1a1aa; margin-bottom:4px;">الكمية</div>
        <select id="recharge-amount-select" style="width:100%; background:transparent; border:none; color:#fff; font-size:1rem; font-weight:700; outline:none;">
          ${optionsHtml}
        </select>
      </div>

      <div style="display:flex; gap:12px; margin-bottom:18px;">
        <button type="button" id="recharge-cancel-btn" style="flex:1; background:transparent; border:1.5px solid #ef4444; color:#f87171; padding:10px 14px; border-radius:999px; font-weight:700; cursor:pointer;">إلغاء</button>
        <button type="button" id="recharge-buy-btn" style="flex:1; background:#eab308; border:none; color:#09090b; padding:10px 14px; border-radius:999px; font-weight:800; cursor:pointer;">شراء</button>
      </div>

      <div style="border-right:3px solid #e4e4e7; padding-right:12px; font-size:0.84rem; line-height:1.75; color:#e4e4e7;">
        <div style="color:#60a5fa; font-weight:700; margin-bottom:4px;">${cfg.serviceNoteTitle}</div>
        <div>* التحويل يعمل تلقائياً بواسطة روبوت 🤖. مدة التنفيذ سريعة.</div>
        <div style="color:#f87171; font-weight:700; margin-top:4px;">ملاحظة: - عدم وضع رمز النداء +963 -</div>
        <div style="font-weight:700;">${cfg.prefixNote}</div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const selectEl = document.getElementById("recharge-amount-select");
  const usdEl = document.getElementById("recharge-usd-val");
  const sypEl = document.getElementById("recharge-syp-val");
  const phoneEl = document.getElementById("recharge-phone-input");

  function refreshPrice() {
    const qty = parseFloat(selectEl.value) || 0;
    usdEl.textContent = `$ ${(qty * cfg.usdPerUnit).toFixed(cfg.usdDecimals)}`;
    sypEl.textContent = `${(qty * cfg.sypPerUnit).toFixed(cfg.sypDecimals)}`;
  }

  refreshPrice();
  selectEl.addEventListener("change", refreshPrice);

  document.getElementById("recharge-cancel-btn").addEventListener("click", () => overlay.remove());

  document.getElementById("recharge-buy-btn").addEventListener("click", () => {
    const phone = (phoneEl.value || "").trim();
    const qty = window.formatRechargeAmount(selectEl.value, 2);
    if (!phone) {
      alert("⚠️ يرجى إدخال رقم الهاتف أولاً.");
      return;
    }
    alert(`✅ تم تسجيل طلب ${cfg.title}\nالرقم: ${phone}\nالكمية: ${qty}\nالسعر: ${sypEl.textContent} SYP (${usdEl.textContent})`);
    overlay.remove();
  });
};
// ==========================================
// جعل كميات رصيد MTN أرقام صحيحة بدون فواصل عشرية
// ==========================================

(function enforceIntegerMtnAmounts() {
  function cleanMtnDisplay() {
    const bodyText = document.body ? document.body.innerText : "";
    const isMtn = bodyText.includes("رصيد MTN") || bodyText.toLowerCase().includes("mtn");
    if (!isMtn) return;

    const selects = Array.from(document.querySelectorAll("select"));
    selects.forEach(sel => {
      Array.from(sel.options).forEach(opt => {
        const rawVal = parseFloat(opt.value);
        if (!isNaN(rawVal)) {
          const intVal = Math.trunc(rawVal);
          opt.value = String(intVal);
          if (opt.text.includes("ل.س")) {
            const parts = opt.text.split("—");
            if (parts.length > 1) {
              opt.text = `${intVal} —${parts.slice(1).join("—")}`;
            } else {
              opt.text = String(intVal);
            }
          } else {
            opt.text = String(intVal);
          }
        }
      });
    });
  }

  setInterval(cleanMtnDisplay, 500);
  document.addEventListener("DOMContentLoaded", cleanMtnDisplay);
})();
