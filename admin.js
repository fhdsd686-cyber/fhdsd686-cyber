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

// 13. تصميم شمس وقائمة باقات Syriatel الكاملة + MTN على صفحات الرصيد فقط
(function applyShamsRechargeDesign() {
  const SYRIATEL_AMOUNTS = [
    1.92, 2.88, 3.84, 4.8, 5.76, 9.61, 20.19, 23.07, 24.03, 25.96,
    30.76, 40.38, 45.19, 48.07, 52.88, 62.5, 68.26, 72.11, 77.88, 81.73,
    86.53, 96.15, 100.96, 105.76, 115.38, 130.76, 144.23, 160.57, 163.46,
    173.07, 183.65, 192.3, 211.53, 240.38, 288.46, 317.3, 370.19, 432.69,
    480.76, 576.92, 721.15, 769.23, 951.92
  ];

  const MTN_AMOUNTS = [10, 12, 15, 20, 25, 30, 4500, 4800, 5000, 5500, 6000, 7200];

  const RATES = {
    syriatel: {
      usdPerUnit: 0.00677,
      sypPerUnit: 1.06875,
      usdDecimals: 3,
      sypDecimals: 3
    },
    mtn: {
      usdPerUnit: 0.0067,
      sypPerUnit: 1.093,
      usdDecimals: 3,
      sypDecimals: 2
    }
  };

  function formatSyriatelNum(val) {
    const n = parseFloat(val);
    if (isNaN(n)) return "0";
    return Number(n.toFixed(2)).toString();
  }

  function formatMtnNum(val) {
    const n = parseFloat(val);
    if (isNaN(n)) return "0";
    return String(Math.trunc(n));
  }

  function isExcludedNonBalance() {
    const txt = ((document.body && document.body.innerText) || "").toLowerCase();
    const blocked = [
      "شحن الألعاب", "شحن التطبيقات", "الاشتراكات", "السوشيال ميديا",
      "الإعلانات الممولة", "الارقام", "الأرقام", "pubg", "free fire",
      "honkai", "jades", "vng", "tiktok", "instagram", "netflix", "spotify"
    ];
    return blocked.some(w => txt.includes(w));
  }

  function buildOrEnhanceShamsCard() {
    try {
      if (isExcludedNonBalance()) return;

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
        bodyText.includes("شراء") ||
        bodyText.includes("أدخل الرقم بدون النداء");

      if (!hasFormContext) return;

      const netKey = isSyriatel ? "syriatel" : "mtn";
      const cfg = RATES[netKey];
      const rawList = isSyriatel ? SYRIATEL_AMOUNTS : MTN_AMOUNTS;

      // إخفاء أي حقل كمية رقمي منفصل
      document.querySelectorAll("input, label, div, span, p").forEach(el => {
        const t = (el.textContent || "").trim();
        const isQtyLbl = t.includes("الكمية المطلوبة");
        const isQtyInp =
          el.tagName === "INPUT" &&
          (el.type === "number" ||
            (el.id || "").toLowerCase().includes("qty") ||
            (el.name || "").toLowerCase().includes("qty") ||
            (el.placeholder || "").includes("كمية"));

        if (isQtyLbl || isQtyInp) {
          const wrap = el.closest(".form-group, .input-group, .field, .mb-3, .form-control-wrap") || el.parentElement;
          if (wrap && !wrap.querySelector("select")) {
            wrap.style.setProperty("display", "none", "important");
          } else if (el.tagName === "INPUT") {
            el.style.setProperty("display", "none", "important");
          }
        }
      });

      // تحديث القوائم المنسدلة بباقات Syriatel الكاملة أو MTN الصحيحة
      const selects = Array.from(document.querySelectorAll("select")).filter(
        s => s.id !== "supplier-target-category" && !s.closest("#admin-wrapper")
      );

      selects.forEach(sel => {
        if (sel.dataset.shamsFullListApplied === "1") return;
        sel.dataset.shamsFullListApplied = "1";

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

          Array.from(document.querySelectorAll("*")).forEach(node => {
            if (node.children.length === 0) {
              const txt = (node.textContent || "").trim();
              if (/^\d+(\.\d+)?\s*ل\.س$/.test(txt) && !txt.includes("4292.41")) {
                node.textContent = `${sypStr} ل.س`;
              }
            }
          });
        };

        sel.addEventListener("change", refreshTotals);
        refreshTotals();
      });

      // إضافة شارة السعر الصفراء بأسلوب شمس
      const anchorSelect = selects[0];
      const cardContainer = anchorSelect ? anchorSelect.closest("form, section, .card, .box, .panel") || anchorSelect.parentElement : null;

      if (cardContainer && !cardContainer.querySelector("#shams-header-badge")) {
        const firstVal = parseFloat((anchorSelect && anchorSelect.value) || rawList[0] || 0) || 0;
        const initUsd = (firstVal * cfg.usdPerUnit).toFixed(cfg.usdDecimals);
        const initSyp = (firstVal * cfg.sypPerUnit).toFixed(cfg.sypDecimals);

        const headerRow = document.createElement("div");
        headerRow.id = "shams-header-badge";
        headerRow.style.cssText = `
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 14px;
          gap: 12px;
        `;

        const titleSide = document.createElement("div");
        titleSide.style.cssText = `
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 1.05rem;
          font-weight: 800;
          color: #ffffff;
        `;
        titleSide.innerHTML = isSyriatel
          ? `<span>رصيد Syriatel</span><span style="color:#a1a1aa;">♥</span>`
          : `<span>رصيد MTN</span><span style="color:#facc15;">♥</span>`;

        const priceBadge = document.createElement("div");
        priceBadge.style.cssText = `
          background: #eab308;
          color: #09090b;
          border-radius: 14px;
          padding: 8px 14px;
          font-weight: 800;
          text-align: center;
          line-height: 1.3;
          min-width: 84px;
        `;
        priceBadge.innerHTML = `
          <div id="shams-live-usd" style="font-size:0.95rem;">$ ${initUsd}</div>
          <div id="shams-live-syp" style="font-size:0.85rem;">${initSyp}</div>
          <div style="font-size:0.72rem; font-weight:800;">SYP</div>
        `;

        headerRow.appendChild(titleSide);
        headerRow.appendChild(priceBadge);
        cardContainer.insertBefore(headerRow, cardContainer.firstChild);
      }

      // ضبط أزرار شراء وإلغاء وصندوق الملاحظات بأسلوب شمس
      const allBtns = Array.from(document.querySelectorAll("button, input[type='submit']"));
      const buyBtn = allBtns.find(b => {
        const t = ((b.textContent || b.value || "")).trim();
        return t === "شراء" || t.includes("تأكيد الطلب") || t.includes("الشحن الفوري");
      });

      if (buyBtn && buyBtn.dataset.shamsStyled !== "1") {
        buyBtn.dataset.shamsStyled = "1";
        if (buyBtn.tagName === "INPUT") buyBtn.value = "شراء";
        else buyBtn.textContent = "شراء";

        buyBtn.style.setProperty("background", "#eab308", "important");
        buyBtn.style.setProperty("color", "#09090b", "important");
        buyBtn.style.setProperty("font-weight", "800", "important");
        buyBtn.style.setProperty("border-radius", "999px", "important");

        if (!document.getElementById("shams-cancel-action-btn")) {
          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.id = "shams-cancel-action-btn";
          cancelBtn.textContent = "إلغاء";
          cancelBtn.style.cssText = `
            display: block;
            width: 100%;
            margin-top: 10px;
            padding: 10px 16px;
            border-radius: 999px;
            background: transparent;
            border: 1.5px solid #ef4444;
            color: #f87171;
            font-weight: 800;
            font-size: 0.95rem;
            cursor: pointer;
          `;
          cancelBtn.addEventListener("click", () => {
            const backEl = Array.from(document.querySelectorAll("a, button")).find(el =>
              (el.textContent || "").includes("رجوع للأقسام") || (el.textContent || "").includes("رجوع")
            );
            if (backEl) backEl.click();
            else history.back();
          });
          buyBtn.insertAdjacentElement("afterend", cancelBtn);
        }

        const notesParent = buyBtn.parentElement;
        if (notesParent && !document.getElementById("shams-notes-box")) {
          const notesBox = document.createElement("div");
          notesBox.id = "shams-notes-box";
          notesBox.style.cssText = `
            margin-top: 16px;
            padding-right: 12px;
            border-right: 3px solid #e4e4e7;
            font-size: 0.84rem;
            line-height: 1.75;
            color: #e4e4e7;
            text-align: right;
          `;

          if (isSyriatel) {
            notesBox.innerHTML = `
              <div style="color:#60a5fa; font-weight:700; margin-bottom:4px;">الخدمة وحدات سيريتل لاحق الدفع</div>
              <div>* التحويل يعمل تلقائياً بواسطة روبوت 🤖. مدة التنفيذ سريعة.</div>
              <div style="color:#f87171; font-weight:700; margin-top:4px;">ملاحظة: - عدم وضع رمز النداء +963 -</div>
              <div style="font-weight:700;">أرقام سيريتل تبدأ بـ 094، 095، 096.</div>
            `;
          } else {
            notesBox.innerHTML = `
              <div style="color:#60a5fa; font-weight:700; margin-bottom:4px;">الخدمة وحدات MTN مسبق الدفع</div>
              <div>* التحويل يعمل تلقائياً بواسطة روبوت 🤖. مدة التنفيذ سريعة.</div>
              <div style="color:#f87171; font-weight:700; margin-top:4px;">ملاحظة: - عدم وضع رمز النداء +963 -</div>
              <div style="font-weight:700;">أرقام MTN تبدأ بـ 094، 095، 096.</div>
            `;
          }

          const afterCancel = document.getElementById("shams-cancel-action-btn") || buyBtn;
          afterCancel.insertAdjacentElement("afterend", notesBox);
        }
      }
    } catch (e) {}
  }

  setInterval(buildOrEnhanceShamsCard, 650);
  document.addEventListener("DOMContentLoaded", buildOrEnhanceShamsCard);
})();
// ==========================================
// تعبئة قائمة "النوع" داخل تبويب "إضافة قسم"
// ==========================================

(function fixAddCategoryTypeDropdown() {
  const OPTIONS = [
    { value: "main", label: "قسم رئيسي" },
    { value: "sub", label: "قسم فرعي" },
    { value: "balance", label: "خدمات الرصيد والوحدات" },
    { value: "digital", label: "خدمات رقمية واشتراكات" }
  ];

  function populateTypeSelect() {
    try {
      const adminBox = document.getElementById("admin-wrapper") || document.body;
      const selects = Array.from(adminBox.querySelectorAll("select")).filter(
        s => s && s.id !== "supplier-target-category"
      );

      selects.forEach(sel => {
        const hasValidOptions = Array.from(sel.options).some(
          o => (o.value || "").trim() !== "" && (o.textContent || "").trim() !== ""
        );

        if (!hasValidOptions) {
          sel.innerHTML = OPTIONS.map(
            (opt, idx) =>
              `<option value="${opt.value}" ${idx === 0 ? "selected" : ""} style="background:#0c1527;color:#ffffff;">${opt.label}</option>`
          ).join("");
        }

        sel.style.setProperty("color", "#ffffff", "important");
        sel.style.setProperty("background-color", "#0c1527", "important");
        sel.style.setProperty("opacity", "1", "important");
      });
    } catch (e) {}
  }

  document.addEventListener("click", function(e) {
    const t = e.target;
    if (!t) return;
    const txt = ((t.closest("button, a, div, span")?.textContent) || t.textContent || "").trim();
    if (txt.includes("إضافة قسم") || txt === "admin" || txt.includes("لوحة الإدارة")) {
      setTimeout(populateTypeSelect, 50);
      setTimeout(populateTypeSelect, 250);
    }
  }, true);

  setInterval(populateTypeSelect, 600);
  document.addEventListener("DOMContentLoaded", populateTypeSelect);
})();
// ==========================================
// تفعيل الحذف الفعلي للأقسام داخل جدول "الأقسام الحالية"
// ==========================================

(function enableRealCategoryDelete() {
  window.deleteAdminCategoryRow = function(catId, catName, isCustom) {
    if (!confirm(`هل أنت متأكد من حذف "${catName}"؟`)) return;

    if (isCustom) {
      try {
        const list = JSON.parse(localStorage.getItem("custom_categories") || "[]");
        if (Array.isArray(list)) {
          const filtered = list.filter(c => {
            if (!c) return false;
            if (catId && String(c.id) === String(catId)) return false;
            if (!catId && String(c.name || "").trim() === String(catName || "").trim()) return false;
            return true;
          });
          localStorage.setItem("custom_categories", JSON.stringify(filtered));
          if (typeof setDB === "function") {
            try { setDB("custom_categories", filtered); } catch (e) {}
          }
        }
      } catch (e) {}
    }

    // إخفاء السطر من جدول الأقسام الحالية فوراً
    const tableBody = document.getElementById("admin-categories-table");
    if (tableBody) {
      Array.from(tableBody.querySelectorAll("tr")).forEach(tr => {
        const firstTd = tr.querySelector("td");
        if (firstTd && (firstTd.textContent || "").trim() === String(catName || "").trim()) {
          tr.remove();
        }
      });
    }

    // إزالة أي بطاقة مطابقة في واجهة المتجر إن وجدت
    document.querySelectorAll("[data-admin-added='1'], [id^='injected-']").forEach(card => {
      if ((card.textContent || "").trim() === String(catName || "").trim()) {
        card.remove();
      }
    });

    if (typeof window.populateTargetCategoriesSelect === "function") {
      try { window.populateTargetCategoriesSelect(); } catch (e) {}
    }

    alert(`🗑️ تم حذف "${catName}".`);
  };

  function patchCategoryDeleteButtons() {
    try {
      const tableBody = document.getElementById("admin-categories-table");
      if (!tableBody) return;

      Array.from(tableBody.querySelectorAll("tr")).forEach(tr => {
        const cells = tr.querySelectorAll("td");
        if (cells.length < 3) return;
        const catName = (cells[0].textContent || "").trim();
        const delBtn = cells[2].querySelector("button");
        if (!delBtn || delBtn.dataset.realDelBound === "1") return;

        delBtn.dataset.realDelBound = "1";
        delBtn.removeAttribute("onclick");
        delBtn.addEventListener("click", function(e) {
          e.preventDefault();
          e.stopPropagation();

          let isCustom = false;
          let matchedId = "";
          try {
            const list = JSON.parse(localStorage.getItem("custom_categories") || "[]");
            if (Array.isArray(list)) {
              const found = list.find(c => c && String(c.name || "").trim() === catName);
              if (found) {
                isCustom = true;
                matchedId = found.id || "";
              }
            }
          } catch (err) {}

          window.deleteAdminCategoryRow(matchedId, catName, isCustom);
        });
      });
    } catch (e) {}
  }

  setInterval(patchCategoryDeleteButtons, 500);
  document.addEventListener("DOMContentLoaded", patchCategoryDeleteButtons);
})();
// ==========================================
// حذف "خدمات الرصيد والوحدات" من الأقسام والواجهة وخيارات النوع
// ==========================================

(function deleteBalanceAndUnitsTarget() {
  const TARGET_LABEL = "خدمات الرصيد والوحدات";
  const REMOVED_KEY = "removed_balance_and_units";

  function markAsRemoved() {
    try {
      localStorage.setItem(REMOVED_KEY, "1");

      // إزالة أي قسم أو نوع يحمل هذا الاسم من custom_categories
      const custom = JSON.parse(localStorage.getItem("custom_categories") || "[]");
      if (Array.isArray(custom)) {
        const cleaned = custom.filter(c => {
          if (!c) return false;
          const n = String(c.name || "").trim();
          const t = String(c.typeLabel || c.type || "").trim();
          return n !== TARGET_LABEL && t !== TARGET_LABEL;
        });
        localStorage.setItem("custom_categories", JSON.stringify(cleaned));
      }

      // إضافته إلى قائمة الأقسام المحذوفة حتى لا يعود بعد إعادة التحميل
      const hidden = JSON.parse(localStorage.getItem("hidden_admin_categories") || "[]");
      if (Array.isArray(hidden) && !hidden.includes(TARGET_LABEL)) {
        hidden.push(TARGET_LABEL);
        localStorage.setItem("hidden_admin_categories", JSON.stringify(hidden));
      }
    } catch (e) {}
  }

  function removeFromDom() {
    try {
      if (localStorage.getItem(REMOVED_KEY) !== "1") return;

      // 1. حذف أي صف في جدول الأقسام الحالية يحمل هذا الاسم أو النوع
      const tableBody = document.getElementById("admin-categories-table");
      if (tableBody) {
        Array.from(tableBody.querySelectorAll("tr")).forEach(tr => {
          const txt = (tr.textContent || "");
          if (txt.includes(TARGET_LABEL)) {
            tr.remove();
          }
        });
      }

      // 2. إزالة خيار "خدمات الرصيد والوحدات" من قوائم الاختيار إن رغبت
      document.querySelectorAll("select option").forEach(opt => {
        if ((opt.textContent || "").trim() === TARGET_LABEL) {
          opt.remove();
        }
      });

      // 3. إخفاء أي بطاقة أو عنصر في واجهة المتجر يحمل هذا النص تحديداً
      document.querySelectorAll("div, a, button, li, span").forEach(el => {
        if (!el || el.id === "admin-wrapper") return;
        if (el.children.length <= 3 && (el.textContent || "").trim() === TARGET_LABEL) {
          const card = el.closest("[data-mohannad-custom-item='1'], [data-admin-added='1']") || el;
          if (card && card.id !== "admin-wrapper") {
            card.style.setProperty("display", "none", "important");
          }
        }
      });
    } catch (e) {}
  }

  // تنفيذ الحذف فوراً عند تحميل الكود أو عند الضغط على زر حذف مرتبط به
  markAsRemoved();
  removeFromDom();

  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn) return;
    const row = btn.closest("tr");
    if (row && (row.textContent || "").includes(TARGET_LABEL) && (btn.textContent || "").includes("حذف")) {
      markAsRemoved();
      removeFromDom();
    }
  }, true);

  setInterval(removeFromDom, 500);
  document.addEventListener("DOMContentLoaded", () => {
    markAsRemoved();
    removeFromDom();
  });
})();
// ==========================================
// حذف القسم المحذوف من جدول الإدارة ومن واجهة المتجر معاً
// ==========================================

(function syncDeletedCategoriesToStorefront() {
  const DELETED_CATS_KEY = "hidden_admin_categories";

  function getDeletedList() {
    try {
      const arr = JSON.parse(localStorage.getItem(DELETED_CATS_KEY) || "[]");
      return Array.isArray(arr) ? arr.map(s => String(s || "").trim()).filter(Boolean) : [];
    } catch (e) {
      return [];
    }
  }

  function addDeletedCategory(name) {
    const clean = String(name || "").trim();
    if (!clean) return;
    const list = getDeletedList();
    if (!list.includes(clean)) {
      list.push(clean);
      localStorage.setItem(DELETED_CATS_KEY, JSON.stringify(list));
    }
  }

  function hideDeletedFromStorefront() {
    try {
      const deleted = getDeletedList();
      if (!deleted.length) return;

      const adminWrapper = document.getElementById("admin-wrapper");

      // 1. إخفاء بطاقات الأقسام المطابقة في واجهة المتجر
      document.querySelectorAll("div, a, button, li, article").forEach(el => {
        if (!el || (adminWrapper && adminWrapper.contains(el))) return;
        const txt = (el.textContent || "").trim();
        if (!deleted.includes(txt)) return;

        // نتأكد أنه عنصر بطاقة قسم وليس حاوية المتجر الكاملة
        if (el.children.length <= 5 && txt.length < 80) {
          const card = el.closest("[class*='card'], [class*='cat'], [class*='box'], [class*='item']") || el;
          if (card && (!adminWrapper || !adminWrapper.contains(card)) && card !== document.body && card !== document.documentElement) {
            card.style.setProperty("display", "none", "important");
          }
        }
      });

      // 2. إزالتها أيضاً من جدول الأقسام الحالية إذا أعيد تحميله
      const tableBody = document.getElementById("admin-categories-table");
      if (tableBody) {
        Array.from(tableBody.querySelectorAll("tr")).forEach(tr => {
          const firstTd = tr.querySelector("td");
          const name = firstTd ? (firstTd.textContent || "").trim() : "";
          if (name && deleted.includes(name)) {
            tr.remove();
          }
        });
      }
    } catch (e) {}
  }

  // التقاط اسم القسم عند الضغط على زر "حذف" داخل جدول الإدارة
  document.addEventListener("click", function(e) {
    const btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn) return;
    const tableBody = document.getElementById("admin-categories-table");
    if (!tableBody || !tableBody.contains(btn)) return;

    if ((btn.textContent || "").trim().includes("حذف")) {
      const row = btn.closest("tr");
      const firstTd = row ? row.querySelector("td") : null;
      const catName = firstTd ? (firstTd.textContent || "").trim() : "";
      if (catName) {
        addDeletedCategory(catName);
        setTimeout(hideDeletedFromStorefront, 60);
      }
    }
  }, true);

  setInterval(hideDeletedFromStorefront, 500);
  document.addEventListener("DOMContentLoaded", hideDeletedFromStorefront);
})();
// ==========================================
// عرض نفس الأقسام الموجودة في "الأقسام الحالية" داخل قائمة "إضافة قسم"
// ==========================================

(function syncCurrentCategoriesToAddSectionDropdown() {
  function getActiveCategoriesFromTableOrStorage() {
    let hidden = [];
    try {
      const h = JSON.parse(localStorage.getItem("hidden_admin_categories") || "[]");
      if (Array.isArray(h)) hidden = h.map(x => String(x || "").trim());
    } catch (e) {}

    // 1. محاولة قراءة الأقسام الظاهرة حالياً في جدول "الأقسام الحالية"
    const tableBody = document.getElementById("admin-categories-table");
    if (tableBody) {
      const rows = Array.from(tableBody.querySelectorAll("tr"));
      const fromTable = rows
        .map(tr => {
          const td = tr.querySelector("td");
          return td ? (td.textContent || "").trim() : "";
        })
        .filter(name => name && !hidden.includes(name));

      if (fromTable.length > 0) {
        return fromTable;
      }
    }

    // 2. كخيار بديل إذا لم يفتح الجدول بعد: قراءة الأقسام الافتراضية + المضافة مع استبعاد المحذوفة
    const defaults = [
      "قسم الاشتراكات",
      "قسم خدمات الرصيد السوري",
      "خدمات السوشيال ميديا",
      "قسم الإعلانات الممولة",
      "قسم الرقام",
      "قسم شحن التطبيقات",
      "قسم شحن الألعاب"
    ];

    let customNames = [];
    try {
      const custom = JSON.parse(localStorage.getItem("custom_categories") || "[]");
      if (Array.isArray(custom)) {
        customNames = custom.map(c => String((c && c.name) || "").trim()).filter(Boolean);
      }
    } catch (e) {}

    const all = Array.from(new Set([...defaults, ...customNames]));
    return all.filter(name => !hidden.includes(name));
  }

  function populateAddCategorySelect() {
    try {
      const adminBox = document.getElementById("admin-wrapper");
      if (!adminBox) return;

      const catNames = getActiveCategoriesFromTableOrStorage();
      if (!catNames.length) return;

      const selects = Array.from(adminBox.querySelectorAll("select")).filter(
        s => s && s.id !== "supplier-target-category"
      );

      selects.forEach(sel => {
        const currentOptions = Array.from(sel.options).map(o => (o.textContent || "").trim());
        const isSame =
          currentOptions.length === catNames.length &&
          currentOptions.every((val, idx) => val === catNames[idx]);

        if (!isSame) {
          const prevVal = sel.value;
          sel.innerHTML = catNames
            .map(
              (name, idx) =>
                `<option value="${name}" ${idx === 0 ? "selected" : ""} style="background:#0c1527;color:#ffffff;">${name}</option>`
            )
            .join("");

          if (prevVal && catNames.includes(prevVal)) {
            sel.value = prevVal;
          }
        }

        sel.style.setProperty("color", "#ffffff", "important");
        sel.style.setProperty("background-color", "#0c1527", "important");
      });
    } catch (e) {}
  }

  document.addEventListener("click", function(e) {
    const t = e.target;
    if (!t) return;
    const txt = ((t.closest("button, a, div, span")?.textContent) || t.textContent || "").trim();
    if (txt.includes("إضافة قسم") || txt.includes("الأقسام الحالية") || txt === "admin") {
      setTimeout(populateAddCategorySelect, 50);
      setTimeout(populateAddCategorySelect, 250);
    }
  }, true);

  populateAddCategorySelect();
  setInterval(populateAddCategorySelect, 500);
  document.addEventListener("DOMContentLoaded", populateAddCategorySelect);
})();
// ==========================================
// تحديث باقات "رصيد MTN" بالقائمة الكاملة (10 إلى 7200)
// ==========================================

(function updateMtnRechargePackages() {
  const MTN_PACKAGES = [
    10, 12, 15, 20, 25, 30, 35, 40, 50, 60, 70, 85, 90, 100, 110, 150, 170,
    190, 200, 230, 260, 280, 300, 320, 340, 360, 400, 420, 440, 460, 480,
    500, 550, 600, 650, 700, 750, 1000, 1500, 2000, 2500, 3000, 3500, 3600,
    4500, 4800, 5000, 5500, 6000, 7200
  ];

  // معامل التحويل المطابق لسعر باقة 10 (10 -> 10.93 ل.س و 0.067 $)
  const SYP_PER_UNIT = 1.093;
  const USD_PER_UNIT = 0.0067;

  function formatPrices(pkgValue) {
    const val = parseFloat(pkgValue) || 10;
    const syp = (val * SYP_PER_UNIT).toFixed(2);
    const usd = (val * USD_PER_UNIT).toFixed(3);
    return { syp, usd };
  }

  function applyMtnPackages() {
    try {
      const bodyText = (document.body && document.body.innerText) || "";
      if (!bodyText.includes("رصيد MTN")) return;

      const adminWrapper = document.getElementById("admin-wrapper");
      const selects = Array.from(document.querySelectorAll("select")).filter(
        s => s && (!adminWrapper || !adminWrapper.contains(s)) && s.offsetParent !== null
      );

      selects.forEach(sel => {
        const currentVals = Array.from(sel.options).map(o => String(o.value || "").trim());
        const targetVals = MTN_PACKAGES.map(String);

        const isAlreadyUpdated =
          currentVals.length === targetVals.length &&
          currentVals.every((v, i) => v === targetVals[i]);

        if (!isAlreadyUpdated) {
          const prevVal = sel.value;
          sel.innerHTML = MTN_PACKAGES.map(
            (pkg, idx) =>
              `<option value="${pkg}" ${idx === 0 ? "selected" : ""} style="background:#0c1527;color:#ffffff;">${pkg}</option>`
          ).join("");

          if (prevVal && targetVals.includes(prevVal)) {
            sel.value = prevVal;
          }
        }

        if (sel.dataset.mtnBound !== "1") {
          sel.dataset.mtnBound = "1";
          sel.addEventListener("change", function() {
            syncPriceDisplay(sel.value);
          });
        }

        syncPriceDisplay(sel.value || 10);
      });
    } catch (e) {}
  }

  function syncPriceDisplay(selectedPkg) {
    const { syp, usd } = formatPrices(selectedPkg);

    // تحديث البطاقة الصفراء للسعر
    document.querySelectorAll("div, span, p, b, strong").forEach(el => {
      if (el.children.length > 0) return;
      const t = (el.textContent || "").trim();
      if (/^\d+(\.\d+)?\s*\$$/.test(t)) {
        el.textContent = `${usd} $`;
      } else if (/^\d+(\.\d+)?$/.test(t) && el.parentElement && (el.parentElement.textContent || "").includes("SYP")) {
        el.textContent = `${syp}`;
      } else if (/^\d+(\.\d+)?\s*ل\.س$/.test(t) && el.closest("div") && (el.closest("div").textContent || "").includes("السعر المطلوب")) {
        el.textContent = `${syp} ل.س`;
      }
    });
  }

  applyMtnPackages();
  setInterval(applyMtnPackages, 500);
  document.addEventListener("DOMContentLoaded", applyMtnPackages);
})();
// ==========================================
// إعادة "قسم رئيسي" و"قسم فرعي" إلى قائمة "إضافة قسم" مع بقاء الأقسام الحالية
// ==========================================

(function restoreMainAndSubTypeOptions() {
  const BASE_TYPES = ["قسم رئيسي", "قسم فرعي"];

  function injectBaseTypesIntoDropdowns() {
    try {
      const adminBox = document.getElementById("admin-wrapper");
      if (!adminBox) return;

      const selects = Array.from(adminBox.querySelectorAll("select")).filter(
        s => s && s.id !== "supplier-target-category"
      );

      selects.forEach(sel => {
        const existingTexts = Array.from(sel.options).map(o => (o.textContent || "").trim());
        const missingBase = BASE_TYPES.filter(t => !existingTexts.includes(t));

        if (missingBase.length > 0) {
          const prevVal = sel.value;
          const currentItems = Array.from(sel.options).map(o => ({
            value: o.value,
            text: (o.textContent || "").trim()
          }));

          const merged = [
            ...BASE_TYPES.map(t => ({ value: t === "قسم رئيسي" ? "main" : "sub", text: t })),
            ...currentItems.filter(it => !BASE_TYPES.includes(it.text))
          ];

          sel.innerHTML = merged
            .map(
              (item, idx) =>
                `<option value="${item.value}" ${idx === 0 ? "selected" : ""} style="background:#0c1527;color:#ffffff;">${item.text}</option>`
            )
            .join("");

          if (prevVal) {
            const matchOpt = Array.from(sel.options).find(
              o => o.value === prevVal || (o.textContent || "").trim() === prevVal
            );
            if (matchOpt) sel.value = matchOpt.value;
          }
        }
      });
    } catch (e) {}
  }

  injectBaseTypesIntoDropdowns();
  setInterval(injectBaseTypesIntoDropdowns, 500);
  document.addEventListener("DOMContentLoaded", injectBaseTypesIntoDropdowns);
})();
// ==========================================
// منع تعليق قائمة "النوع" أثناء الفتح والاختيار
// ==========================================

(function fixSelectFreezeWhileSelecting() {
  const DESIRED_TOP = [
    { value: "main", text: "قسم رئيسي" },
    { value: "sub", text: "قسم فرعي" }
  ];

  function getCurrentCategoriesList() {
    let hidden = [];
    try {
      const h = JSON.parse(localStorage.getItem("hidden_admin_categories") || "[]");
      if (Array.isArray(h)) hidden = h.map(x => String(x || "").trim());
    } catch (e) {}

    const tableBody = document.getElementById("admin-categories-table");
    if (tableBody) {
      const fromTable = Array.from(tableBody.querySelectorAll("tr"))
        .map(tr => {
          const td = tr.querySelector("td");
          return td ? (td.textContent || "").trim() : "";
        })
        .filter(name => name && !hidden.includes(name));
      if (fromTable.length > 0) return fromTable;
    }

    return [
      "قسم الاشتراكات",
      "خدمات السوشيال ميديا",
      "قسم الإعلانات الممولة",
      "قسم الرقام",
      "قسم شحن التطبيقات",
      "قسم شحن الألعاب"
    ].filter(name => !hidden.includes(name));
  }

  function syncTypeSelectSafely() {
    try {
      const adminBox = document.getElementById("admin-wrapper");
      if (!adminBox) return;

      const selects = Array.from(adminBox.querySelectorAll("select")).filter(
        s => s && s.id !== "supplier-target-category"
      );

      const cats = getCurrentCategoriesList();
      const expectedItems = [
        ...DESIRED_TOP,
        ...cats.map(c => ({ value: c, text: c }))
      ];

      selects.forEach(sel => {
        // لا نلمس القائمة أبداً إذا كانت مركّزة أو مفتوحة بيد المستخدم
        if (document.activeElement === sel || sel.matches(":focus, :active")) return;

        const currentTexts = Array.from(sel.options).map(o => (o.textContent || "").trim());
        const expectedTexts = expectedItems.map(i => i.text);

        const sameOptions =
          currentTexts.length === expectedTexts.length &&
          currentTexts.every((t, idx) => t === expectedTexts[idx]);

        if (!sameOptions) {
          const prevVal = sel.value;
          sel.innerHTML = expectedItems
            .map(
              item =>
                `<option value="${item.value}" style="background:#0c1527;color:#ffffff;">${item.text}</option>`
            )
            .join("");

          if (prevVal) {
            const found = Array.from(sel.options).find(
              o => o.value === prevVal || (o.textContent || "").trim() === prevVal
            );
            if (found) sel.value = found.value;
          }
        }
      });
    } catch (e) {}
  }

  // تأجيل أي مزامنة أثناء الضغط أو التغيير داخل القائمة
  document.addEventListener("pointerdown", function(e) {
    if (e.target && e.target.tagName === "SELECT") {
      e.target.dataset.userInteracting = "1";
    }
  }, true);

  document.addEventListener("change", function(e) {
    if (e.target && e.target.tagName === "SELECT") {
      setTimeout(() => {
        delete e.target.dataset.userInteracting;
      }, 400);
    }
  }, true);

  setInterval(function() {
    const interacting = document.querySelector("select[data-user-interacting='1']");
    if (interacting) return;
    syncTypeSelectSafely();
  }, 1200);
})();
