// ==========================================
// ملف admin.js الكامل - لوحة التحكم وخدمات المورد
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

// 3. البحث وجلب الخدمات من المورد الخارجي (مع تجاوز CORS)
window.searchSupplierCatalog = async function() {
  populateTargetCategoriesSelect();
  const container = document.getElementById("supplier-results-container");
  if (!container) return;

  container.innerHTML = `<div style="color:#38bdf8; text-align:center; padding:15px;">⏳ جاري البحث وجلب الخدمات من المورد...</div>`;

  const urlInput = document.getElementById("supplier-api-url") || document.getElementById("gateway-api-endpoint");
  const tokenInput = document.getElementById("supplier-api-key") || document.getElementById("gateway-secret-token");
  const searchInput = document.getElementById("supplier-search-input") || document.querySelector("input[placeholder*='اسم التطبيق']");

  let apiUrl = (urlInput && urlInput.value.trim())
    ? urlInput.value.trim()
    : (localStorage.getItem("supplier_api_url") || "https://api.shams4store.com/client/api/products");
  const apiToken = (tokenInput && tokenInput.value.trim())
    ? tokenInput.value.trim()
    : (localStorage.getItem("supplier_api_key") || "");
  const keyword = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const baseUrls = [apiUrl];
  if (apiUrl.endsWith("/produc")) {
    baseUrls.push(apiUrl + "ts");
  }

  const fetchUrls = [];
  baseUrls.forEach(u => {
    fetchUrls.push(u);
    fetchUrls.push("https://corsproxy.io/?" + encodeURIComponent(u));
    fetchUrls.push("https://api.allorigins.win/raw?url=" + encodeURIComponent(u));
  });

  localStorage.setItem("supplier_api_url", apiUrl);
  localStorage.setItem("supplier_api_key", apiToken);

  const headerAttempts = [
    { "Authorization": "Bearer " + apiToken, "Accept": "application/json" },
    { "Authorization": apiToken, "Accept": "application/json" },
    { "api-key": apiToken, "Accept": "application/json" },
    { "X-API-Key": apiToken, "Accept": "application/json" },
    { "Accept": "application/json" }
  ];

  let data = null;
  let lastError = "";

  for (const targetUrl of fetchUrls) {
    for (const hdrs of headerAttempts) {
      try {
        const response = await fetch(targetUrl, { method: "GET", headers: hdrs });
        if (response.ok) {
          const text = await response.text();
          data = JSON.parse(text);
          break;
        } else {
          lastError = "رمز الحالة: " + response.status;
        }
      } catch (err) {
        lastError = "تم حجب الطلب من المتصفح (CORS) أو الاتصال مقطوع";
      }
    }
    if (data) break;
  }

  if (!data) {
    container.innerHTML = `
      <div style="color:#ef4444; text-align:center; padding:15px; background:#0c1527; border-radius:12px; border:1px solid rgba(239,68,68,0.3);">
        ❌ تعذر جلب الخدمات: ${lastError || "تحقق من الرابط أو التوكن"}.
      </div>`;
    return;
  }

  let products = Array.isArray(data) ? data : (data.products || data.data || data.services || []);
  if (keyword) {
    products = products.filter(p => (p.name || p.title || "").toLowerCase().includes(keyword));
  }

  if (!products.length) {
    container.innerHTML = `<div style="color:#ef4444; text-align:center; padding:15px;">⚠️ لم يتم العثور على خدمات أو منتجات مطابقة.</div>`;
    return;
  }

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

  let users = typeof getDB === "function" ? (getDB("users", []) || []) : [];
  if (!Array.isArray(users) || !users.length) {
    users = findStorageItems(["user", "account", "member", "client"]);
  }

  if (!users.length && typeof firebase !== "undefined" && firebase.firestore) {
    try {
      const snap = await firebase.firestore().collection("users").get();
      snap.forEach(doc => users.push({ id: doc.id, ...doc.data() }));
    } catch (e) {}
  }

  window._loadedAdminUsers = users;

  if (!users.length) {
    usersList.innerHTML = `<div style="color:#94a3b8; text-align:center; padding:16px; background:#0c1527; border-radius:12px;">لا يوجد مستخدمون محفوظون في التخزين حالياً.</div>`;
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

// مساعد لتحديث بيانات المستخدم في قاعدة البيانات والتخزين المحلي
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
    const lowerKey = key.toLowerCase();
    if (lowerKey.includes("user") || lowerKey.includes("account") || lowerKey.includes("member") || lowerKey.includes("client")) {
      try {
        const parsed = JSON.parse(localStorage.getItem(key));
        if (Array.isArray(parsed)) {
          let changed = false;
          for (let j = parsed.length - 1; j >= 0; j--) {
            const item = parsed[j];
            if (
              (targetUser.id && item.id === targetUser.id) ||
              (targetUser.email && item.email === targetUser.email) ||
              (targetUser.username && item.username === targetUser.username) ||
              (targetUser.name && item.name === targetUser.name)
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

// 9. تفعيل الأزرار والتبويبات عند النقر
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
// ==========================================
// تحديث قائمة المستخدمين تلقائياً عند إنشاء حساب جديد
// ==========================================

(function enableAutoSyncNewUsers() {
  const originalLoadUsers = window.loadAdminUsers;

  window.loadAdminUsers = async function() {
    if (typeof originalLoadUsers === "function") {
      await originalLoadUsers();
    }

    const usersList = document.getElementById("admin-users-list");
    if (!usersList) return;

    // جمع أي مستخدمين إضافيين من مفاتيح localStorage غير المغطاة
    const extraUsers = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || "";
      const lower = key.toLowerCase();
      if (
        lower.includes("user") ||
        lower.includes("account") ||
        lower.includes("member") ||
        lower.includes("client") ||
        lower.includes("auth") ||
        lower.includes("register") ||
        lower.includes("profile")
      ) {
        try {
          const val = JSON.parse(localStorage.getItem(key));
          if (Array.isArray(val)) {
            val.forEach(item => {
              if (item && typeof item === "object" && (item.name || item.fullname || item.username || item.email || item.phone || item.whatsapp)) {
                extraUsers.push(item);
              }
            });
          } else if (val && typeof val === "object") {
            if (val.user && typeof val.user === "object") extraUsers.push(val.user);
            if (val.currentUser && typeof val.currentUser === "object") extraUsers.push(val.currentUser);
            if (val.name || val.fullname || val.username || val.email) {
              extraUsers.push(val);
            }
          }
        } catch (e) {}
      }
    }

    const currentLoaded = Array.isArray(window._loadedAdminUsers) ? window._loadedAdminUsers : [];
    const mergedMap = new Map();

    const makeKey = (u) => {
      const idPart = (u.id || u.uid || "").toString().trim().toLowerCase();
      const mailPart = (u.email || "").toString().trim().toLowerCase();
      const userPart = (u.username || "").toString().trim().toLowerCase();
      const namePart = (u.name || u.fullname || "").toString().trim().toLowerCase();
      return idPart || mailPart || userPart || namePart || JSON.stringify(u);
    };

    currentLoaded.forEach(u => mergedMap.set(makeKey(u), u));
    extraUsers.forEach(u => {
      const k = makeKey(u);
      if (!mergedMap.has(k)) {
        mergedMap.set(k, u);
      }
    });

    const mergedUsers = Array.from(mergedMap.values());
    window._loadedAdminUsers = mergedUsers;

    if (mergedUsers.length) {
      usersList.innerHTML = mergedUsers.map((u, idx) => {
        const isBanned = Boolean(u.banned || u.isBanned || u.status === "banned");
        const nameTxt = u.name || u.fullname || u.username || u.email || "مستخدم";
        const roleTxt = u.role || u.rank || u.vip || "عضو";
        const balNum = parseFloat(u.balance ?? u.balanceUSD ?? 0);
        const balTxt = isNaN(balNum) ? "0.00" : balNum.toFixed(2);

        return `
          <div style="background:#0c1527; padding:12px 14px; border-radius:12px; margin-bottom:10px; border:1px solid ${isBanned ? "rgba(239,68,68,0.45)" : "rgba(56,189,248,0.2)"}; display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <div>
              <div style="font-weight:bold; color:#fff;">${nameTxt} ${isBanned ? '<span style="color:#ef4444; font-size:0.75rem;">(محظور)</span>' : ""}</div>
              <div style="font-size:0.8rem; color:#38bdf8; margin-top:4px;">المستوى: ${roleTxt} | الرصيد: $${balTxt}</div>
            </div>
            <button type="button" class="view-acc-btn" onclick="openUserBalanceModal(${idx})" style="background:#0284c7; color:#fff; border:none; padding:7px 12px; border-radius:8px; font-size:0.8rem; font-weight:bold; cursor:pointer; flex-shrink:0;">
              عرض الحساب
            </button>
          </div>
        `;
      }).join("");
    }
  };

  // مراقبة أي تعديل على localStorage لتحديث القائمة إذا كانت لوحة الأدمن مفتوحة
  const origSetItem = localStorage.setItem.bind(localStorage);
  localStorage.setItem = function(k, v) {
    origSetItem(k, v);
    const adminWrapper = document.getElementById("admin-wrapper");
    if (adminWrapper && !adminWrapper.classList.contains("hidden")) {
      clearTimeout(window._adminUsersRefreshTimer);
      window._adminUsersRefreshTimer = setTimeout(() => {
        if (typeof window.loadAdminUsers === "function") {
          window.loadAdminUsers();
        }
      }, 200);
    }
  };
})();
// ==========================================
// ضمان وجود وتفعيل حساب الأدمن تلقائياً
// ==========================================

(function ensureAdminAccountExists() {
  const ADMIN_USER = "Mohannad"; // اسم مستخدم الأدمن
  const ADMIN_PASS = "123456";   // غيّر كلمة المرور هنا إلى كلمة السر التي تريدها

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
      const adminObj = {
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
      };
      users.unshift(adminObj);
      if (typeof setDB === "function") setDB("users", users);
      localStorage.setItem("users", JSON.stringify(users));
    }
  }

  seedAdminUser();
  setInterval(seedAdminUser, 1500);
})();
// ==========================================
// توحيد كلمة مرور حساب الإدارة (Mohannad / 123456)
// ==========================================

(function syncAdminLoginOverride() {
  const ADMIN_NAMES = ["mohannad", "admin", "mohannad kard"];
  const ADMIN_PASS = "123456";

  function forceAdminCredsInStorage() {
    const keysToCheck = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) keysToCheck.push(k);
    }

    keysToCheck.forEach(key => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return;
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
          localStorage.setItem(key, JSON.stringify(parsed));
        }
      } catch (e) {}
    });
  }

  forceAdminCredsInStorage();
  setInterval(forceAdminCredsInStorage, 1000);

  // اعتراض نافذة التنبيه إذا ظهرت رسالة خطأ كلمة مرور الإدارة عند إدخال 123456
  const origAlert = window.alert.bind(window);
  window.alert = function(msg) {
    const text = String(msg || "");
    if (text.includes("كلمة المرور غير صحيحة لحساب الإدارة")) {
      const inputs = Array.from(document.querySelectorAll("input"));
      const passInput = inputs.find(inp => inp.type === "password");
      const userInput = inputs.find(inp => inp.type !== "password" && (inp.placeholder || "").includes("المستخدم") || (inp.type === "text"));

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
// ==========================================
// منع الحساب المحظور من الشراء والإيداع واستخدام الموقع
// ==========================================

(function enforceBannedAccountLock() {
  function isCurrentUserBanned() {
    const users = Array.isArray(window._loadedAdminUsers) ? window._loadedAdminUsers : [];
    const currentName = (document.getElementById("side-user-name")?.innerText || "").trim().toLowerCase();

    // التحقق من المستخدم الحالي إن وُجد في القائمة المحملة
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

    // التحقق من وجود أي علامة حظر في التخزين المحلي للحساب النشط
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

  // منع فتح نافذة الإيداع إذا كان الحساب محظوراً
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

  // منع إرسال طلبات الإيداع أو النقر على أزرار الشراء/الطلب للحساب المحظور
  document.addEventListener("click", function(e) {
    if (!isCurrentUserBanned()) return;

    const target = e.target;
    if (!target) return;

    // السماح للأدمن بالعمل داخل لوحة التحكم إذا كانت مفتوحة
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
