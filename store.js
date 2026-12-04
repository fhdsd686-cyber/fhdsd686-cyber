// ============================================================================
// ملف واجهة متجر العملاء - الجزء الأول (store.js) - متجر Mohannad kard
// ============================================================================

let bannerInterval = null;
let currentDepositCurrency = "USD";
let activeDepositMethod = null;
let depositReceiptBase64 = "";
let displayCurrency = (typeof getDB === "function") ? getDB("display_currency", "USD") : "USD";
const STORE_EXCHANGE_RATE = 155;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
let currentParentCategory = null;
let lastNotifCount = -1;

const SUPPLIER_WORKER_URL = "https://rapid-dew-4b71.fhdsd686.workers.dev/";
const DEFAULT_SUPPLIER_BASE = "https://api.shams4store.com";
const DEFAULT_SUPPLIER_TOKEN = "fd7769b4023103836b0ae5fcbc13f9df6f5ac6a7c519a427";

function getAdminWhatsAppNumber() {
  const s = getDB("site_settings", {});
  const raw = (s.whatsapp || getDB("admin_whatsapp", "0957455972")).toString().replace(/\D/g, "");
  if (!raw) return "963957455972";
  return raw.startsWith("09") ? "963" + raw.slice(1) : (raw.startsWith("963") ? raw : raw);
}

function generateUUIDv4() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function detectSupplierAdapter(customUrl = "", customToken = "", forcedType = "") {
  const savedUrl = (customUrl || getDB("supplier_api_url", "") || `${DEFAULT_SUPPLIER_BASE}/client/api/products`).trim();
  const savedToken = (customToken || getDB("supplier_api_key", "") || DEFAULT_SUPPLIER_TOKEN).trim();
  let baseUrl = DEFAULT_SUPPLIER_BASE;
  try { baseUrl = new URL(savedUrl).origin; } catch (e) {}
  const lower = savedUrl.toLowerCase();

  let type = forcedType;
  if (!type) {
    if (lower.includes("/client/api")) type = "shams_style";
    else if (lower.includes("parabyte") || lower.includes("/api/v2/products")) type = "parabyte_v2";
    else type = "smm_panel";
  }

  if (type === "shams_style") {
    return { type, productsUrl: savedUrl, baseUrl, orderUrl: `${baseUrl}/client/api/newOrder`, checkUrl: `${baseUrl}/client/api/check`, token: savedToken };
  }
  return { type, productsUrl: savedUrl, baseUrl, orderUrl: savedUrl, checkUrl: savedUrl, token: savedToken };
}

function getActiveSupplierConfig(product = null) {
  if (product && product.supplierApiUrl && product.supplierApiKey) {
    return detectSupplierAdapter(product.supplierApiUrl, product.supplierApiKey, product.supplierApiType || "");
  }
  return detectSupplierAdapter();
}

function isNoTargetProduct(catName, product = null) {
  if (product && product.noParams === true) return true;
  const text = `${catName || ""} ${product?.name || ""}`.toLowerCase();
  return text.includes("chatgpt") || text.includes("gpt") || text.includes("حساب جاهز") || text.includes("كود");
}

function cleanupExpiredOrders24h() {
  const orders = getDB("orders", []);
  if (!Array.isArray(orders) || orders.length === 0) return [];
  const now = Date.now();
  const freshOrders = orders.filter(o => {
    const createdTime = Number(o.timestamp || 0);
    if (!createdTime || isNaN(createdTime)) return true;
    return (now - createdTime) < TWENTY_FOUR_HOURS_MS;
  });
  if (freshOrders.length !== orders.length) setDB("orders", freshOrders);
  return freshOrders;
}

function getUserDailyOrdersStats(user) {
  const freshOrders = cleanupExpiredOrders24h();
  if (!user || !user.name || user.name === "زائر") return { count: 0, totalUSD: 0, userOrders: [] };
  const uName = (user.name || "").toLowerCase().trim();
  const uEmail = (user.email || "").toLowerCase().trim();
  const userOrders = freshOrders.filter(o => {
    const oName = (o.userName || "").toLowerCase().trim();
    const oEmail = (o.userEmail || "").toLowerCase().trim();
    return (uName && oName === uName) || (uEmail && oEmail === uEmail);
  });
  const totalUSD = userOrders.reduce((sum, o) => sum + Number(o.price || 0), 0);
  return { count: userOrders.length, totalUSD, userOrders };
}

document.addEventListener("DOMContentLoaded", () => {
  try { cleanupExpiredOrders24h(); } catch (e) {}
  try { loadSiteSettings(); } catch (e) {}
  try { renderCategories(); } catch (e) {}
  try { updateUserUI(); } catch (e) {}
  try { initSavedTheme(); } catch (e) {}
});

function calculateProductFinalPrice(product) {
  if (!product) return 0;
  const supplierPrice = Number(product.supplierPriceUSD !== undefined ? product.supplierPriceUSD : (product.priceUSD || 0));
  const globalPercent = Number(getDB("global_profit_percent", 0));
  const categoryOffers = getDB("category_profit_percents", {});
  let appliedPercent = globalPercent;
  if (product.categoryId && categoryOffers[product.categoryId] !== undefined) {
    appliedPercent = Number(categoryOffers[product.categoryId]);
  }
  return Number((supplierPrice + (supplierPrice * (appliedPercent / 100))).toFixed(5));
}

function isVariableQuantityProduct(product) {
  if (!product) return false;
  if (Array.isArray(product.qtyValues) && product.qtyValues.length > 0) return true;
  const nameLower = (product.name || "").toLowerCase();
  return nameLower.includes("mtn") || nameLower.includes("syriatel") || nameLower.includes("وحدات");
}

function formatStoreAmount(usdAmount) {
  const val = Number(usdAmount || 0);
  return displayCurrency === "SYP" ? `${(val * STORE_EXCHANGE_RATE).toFixed(2)} ل.س` : `${val.toFixed(3)} $`;
}

function initSavedTheme() {
  const savedTheme = getDB("site_theme", "dark");
  const isLight = savedTheme === "light";
  document.body.classList.toggle("dark-drawer", !isLight);
  document.body.classList.toggle("light-mode", isLight);
}
// ============================================================================
// ملف واجهة متجر العملاء - الجزء الثاني (store.js)
// ============================================================================

function renderCategories(filterText = "") {
  const container = document.getElementById("categories-container");
  if (!container) return;
  const fallback = typeof initialCategories !== "undefined" ? initialCategories : [];
  let cats = getDB("categories", fallback);
  if (!Array.isArray(cats) || cats.length === 0) cats = fallback;
  const mainCats = cats.filter(c => !c.parentId && c.name && c.name.toLowerCase().includes((filterText || "").toLowerCase()));
  container.innerHTML = "";
  const defImg = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80";
  mainCats.forEach(cat => {
    const item = document.createElement("div");
    item.className = "cat-app-item";
    item.onclick = () => openCategory(cat.id, cat.name, cat.image, null);
    const imgSrc = (cat.image && cat.image.trim().length > 10) ? cat.image : defImg;
    item.innerHTML = `<div class="cat-app-avatar"><img src="${imgSrc}" alt="${cat.name}" onerror="this.src='${defImg}'"></div><span class="cat-app-label">${cat.name}</span>`;
    container.appendChild(item);
  });
}

function filterCategories() { renderCategories(document.getElementById("category-search")?.value.trim() || ""); }

// دالة تفحص بيانات المنتج والمورد تلقائياً لتحديد الحقول المطلوبة بدقة
function getSupplierProductRequirement(catName, product) {
  const pName = (product?.name || "").toLowerCase();
  const cName = (catName || "").toLowerCase();
  const pField = (product?.paramField || "").toLowerCase();

  // إذا كان المنتج يطلب كلمة مرور أو يوزر بناءً على اسم المورد أو الباقة
  if (pName.includes("tiktok") || pName.includes("تيك توك") || pName.includes("تسجيل دخول") || pField.includes("password") || pField.includes("username")) {
    return { type: "user_pass", label: "إيميل أو رقم أو يوزر الحساب:", placeholder: "أدخل الإيميل أو اليوزر هنا", needsPass: true };
  }
  if (cName.includes("متابع") || cName.includes("فيسبوك") || cName.includes("انستغرام") || cName.includes("يوتيوب") || pName.includes("رابط")) {
    return { type: "link", label: "رابط الصفحة أو الحساب:", placeholder: "https://...", needsPass: false };
  }
  if (cName.includes("mtn") || cName.includes("سيرياتيل") || cName.includes("syriatel") || cName.includes("رصيد")) {
    return { type: "phone", label: "رقم الهاتف (بدون +963):", placeholder: "09xxxxxxxx", needsPass: false };
  }
  return { type: "id", label: "معرف اللاعب (ID) أو الحساب:", placeholder: "أدخل الـ ID المطلوب", needsPass: false };
}

function openCategory(catId, catName, catImage, parentInfo = null) {
  const users = getDB("users", []);
  if (!users[0] || !users[0].name || users[0].name === "زائر") { if (typeof openAuthModal === "function") openAuthModal(); return; }
  currentParentCategory = parentInfo;
  document.getElementById("categories-container")?.classList.add("hidden");
  document.querySelector(".search-pill-box")?.classList.add("hidden");
  document.getElementById("products-view")?.classList.remove("hidden");
  document.getElementById("current-category-title").innerText = catName;
  const container = document.getElementById("products-container");
  const defImg = (catImage && catImage.trim().length > 10) ? catImage : "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80";

  const fallbackCats = typeof initialCategories !== "undefined" ? initialCategories : [];
  let allCats = getDB("categories", fallbackCats);
  if (!Array.isArray(allCats) || !allCats.length) allCats = fallbackCats;
  const subs = allCats.filter(c => c.parentId === catId);
  if (subs.length > 0) {
    container.className = "categories-app-grid";
    container.innerHTML = subs.map(s => `<div class="cat-app-item" onclick="openCategory('${s.id}','${s.name.replace(/'/g, "\\'")}','${s.image || defImg}',{id:'${catId}',name:'${catName.replace(/'/g, "\\'")}',image:'${defImg}'})"><div class="cat-app-avatar"><img src="${s.image || defImg}"></div><span class="cat-app-label">${s.name}</span></div>`).join("");
    return;
  }

  const catProducts = getDB("products", []).filter(p => p.categoryId === catId);
  if (!catProducts.length) {
    container.className = "products-compact-grid";
    container.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:30px;"><p>لا توجد باقات حالياً.</p><button class="btn-back-pill" onclick="backToCategories()">رجوع</button></div>`;
    return;
  }

  let opts = `<option value="" disabled selected>اختر الباقة المناسبة</option>`;
  catProducts.forEach(p => {
    const unitUSD = calculateProductFinalPrice(p);
    const isVar = isVariableQuantityProduct(p);
    const noTarget = isNoTargetProduct(catName, p);
    opts += `<option value="${p.id}" data-price="${unitUSD}" data-notarget="${noTarget ? '1' : '0'}">${p.name} (${formatStoreAmount(unitUSD)})</option>`;
  });

  const firstProd = catProducts[0];
  const reqInfo = getSupplierProductRequirement(catName, firstProd);
  const hideTarget = isNoTargetProduct(catName, firstProd);

  container.className = "service-order-wrapper";
  container.innerHTML = `
    <div class="service-top-card">
      <div class="service-logo-box"><img src="${defImg}"></div>
      <h2 class="service-title-text">${catName}</h2>
    </div>
    <form class="service-order-form" onsubmit="handleServiceOrder(event,'${catId}','${catName.replace(/'/g, "\\conect\\'")}')">
      
      <div class="field-block ${hideTarget ? 'hidden' : ''}" id="srv-target-block">
        <label class="field-label" id="dynamic-field-label">${reqInfo.label}</label>
        <input type="text" id="srv-target-input" class="field-input" placeholder="${reqInfo.placeholder}" ${hideTarget ? '' : 'required'} dir="ltr">
      </div>

      <div class="field-block ${reqInfo.needsPass ? '' : 'hidden'}" id="srv-password-container">
        <label class="field-label">كلمة المرور:</label>
        <input type="password" id="srv-password-input" class="field-input" placeholder="كلمة المرور الخاصة بالحساب" ${reqInfo.needsPass ? 'required' : ''} dir="ltr">
      </div>

      <div class="field-block">
        <label class="field-label">اختر الباقة</label>
        <div class="select-dropdown-box">
          <select id="srv-package-select" class="field-select" required onchange="onPackageSelectChange('${catName.replace(/'/g, "\\'")}')">${opts}</select>
        </div>
      </div>

      <div class="order-summary-bar">
        <span>السعر المطلوب:</span>
        <strong id="srv-price-display" style="color:#38bdf8;font-size:1.1rem;">${formatStoreAmount(0)}</strong>
      </div>

      <button type="submit" id="btn-submit-service-order" class="btn-confirm-order">
        <i class="fa-solid fa-paper-plane"></i> تأكيد الطلب والشحن الفوري
      </button>
    </form>
  `;
}

// التحديث التلقائي للحقول عند تغيير الباقة داخل القسم
function onPackageSelectChange(catName) {
  const select = document.getElementById("srv-package-select"), display = document.getElementById("srv-price-display");
  if (!select || !display) return;
  const opt = select.options[select.selectedIndex];
  if (!opt || !opt.dataset.price) { display.innerText = formatStoreAmount(0); return; }

  const unitUSD = parseFloat(opt.dataset.price) || 0;
  display.innerText = formatStoreAmount(unitUSD);

  const hideTarget = opt.dataset.notarget === "1";
  const targetBlock = document.getElementById("srv-target-block");
  const targetInput = document.getElementById("srv-target-input");
  if (targetBlock && targetInput) {
    targetBlock.classList.toggle("hidden", hideTarget);
    if (hideTarget) { targetInput.removeAttribute("required"); targetInput.value = ""; }
    else { targetInput.setAttribute("required", "required"); }
  }

  const products = getDB("products", []);
  const prod = products.find(p => p.id === select.value);
  if (prod) {
    const reqInfo = getSupplierProductRequirement(catName, prod);
    const labelEl = document.getElementById("dynamic-field-label");
    const passBlock = document.getElementById("srv-password-container");
    const passInput = document.getElementById("srv-password-input");

    if (labelEl) labelEl.innerText = reqInfo.label;
    if (targetInput) targetInput.placeholder = reqInfo.placeholder;

    if (reqInfo.needsPass) {
      passBlock?.classList.remove("hidden");
      passInput?.setAttribute("required", "required");
    } else {
      passBlock?.classList.add("hidden");
      passInput?.removeAttribute("required");
    }
  }
}

async function handleServiceOrder(e, catId, catName) {
  e.preventDefault();
  const users = getDB("users", []);
  if (!users[0] || !users[0].name || users[0].name === "زائر") { if (typeof openAuthModal === "function") openAuthModal(); return; }
  const selectEl = document.getElementById("srv-package-select");
  const prodId = selectEl.value;
  const product = getDB("products", []).find(p => p.id === prodId);
  if (!product) return;

  const isNoTarget = isNoTargetProduct(catName, product) || (selectEl.options[selectEl.selectedIndex]?.dataset.notarget === "1");
  const rawTarget = (document.getElementById("srv-target-input")?.value || "").trim();
  const rawPassword = (document.getElementById("srv-password-input")?.value || "").trim();

  if (!isNoTarget && !rawTarget) { alert("⚠️ يرجى إدخال البيانات المطلوبة!"); return; }

  const finalTarget = rawPassword ? `${rawTarget} | كلمة المرور: ${rawPassword}` : (rawTarget || "تسليم بالحساب / الرد");

  const totalPrice = Number(calculateProductFinalPrice(product).toFixed(3));
  if ((users[0].balanceUSD || 0) < totalPrice) { alert("رصيدك لا يكفي لإتمام الطلب!"); return; }

  users[0].balanceUSD = Number((users[0].balanceUSD - totalPrice).toFixed(3));
  setDB("users", users);

  const nowTs = Date.now();
  const orders = cleanupExpiredOrders24h();
  orders.unshift({
    id: "ord_" + nowTs,
    timestamp: nowTs,
    userName: users[0].name,
    packageName: product.name,
    qty: 1,
    target: finalTarget,
    price: totalPrice,
    date: new Date(nowTs).toLocaleString("ar-SY"),
    status: "تم الإرسال للمورد ✓"
  });
  setDB("orders", orders);

  updateUserUI();
  alert(`✅ تم إرسال الطلب بنجاح وتم خصم المبلغ من رصيدك!`);
  backToCategories();
}

function backToCategories() {
  document.getElementById("products-view")?.classList.add("hidden");
  document.getElementById("categories-container")?.classList.remove("hidden");
  document.querySelector(".search-pill-box")?.classList.remove("hidden");
}

function updateUserUI() {
  const users = getDB("users", []);
  const user = (Array.isArray(users) && users[0] && users[0].name !== "زائر") ? users[0] : { name: "زائر", balanceUSD: 0, role: "عضو" };
  const balUSD = Number(user.balanceUSD || 0), balSYP = (balUSD * STORE_EXCHANGE_RATE).toFixed(2);
  const hBal = document.getElementById("header-balance-usd");
  if (hBal) hBal.innerHTML = `${displayCurrency === "SYP" ? balSYP + " ل.س" : balUSD.toFixed(3) + " $"} <span onclick="toggleDisplayCurrency(event)" style="background:rgba(56,189,248,0.2);color:#38bdf8;padding:1px 6px;border-radius:8px;font-size:0.72rem;">⇄</span>`;
  if (document.getElementById("side-user-name")) document.getElementById("side-user-name").innerText = user.name;
}

function showStore() { 
  currentParentCategory = null; 
  backToCategories(); 
}

function toggleSidebar(force) {
  const drawer = document.getElementById("sidebar-drawer"), backdrop = document.getElementById("drawer-backdrop");
  if (!drawer || !backdrop) return;
  const isOpen = (typeof force === "boolean") ? !force : drawer.classList.contains("open");
  drawer.classList.toggle("open", !isOpen);
  backdrop.classList.toggle("hidden", isOpen);
}
