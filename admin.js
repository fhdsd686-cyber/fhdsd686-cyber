// ==========================================
// ملف admin.js - لوحة التحكم وخدمات المورد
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
window.switchAdminSection = function(sectionId) {
  const sections = document.querySelectorAll(".admin-content-area section");
  sections.forEach(sec => sec.classList.add("hidden"));

  const targetSec = document.getElementById("sec-" + sectionId);
  if (targetSec) {
    targetSec.classList.remove("hidden");
  }

  const navItems = document.querySelectorAll(".admin-sidebar .admin-nav-item");
  navItems.forEach(item => item.classList.remove("active"));
  if (event && event.target) {
    event.target.classList.add("active");
  }
};

// 3. البحث وجلب الخدمات من المورد الخارجي
window.searchSupplierCatalog = async function() {
  const container = document.getElementById("supplier-results-container");
  if (!container) return;

  container.innerHTML = `<div style="color:#38bdf8; text-align:center; padding:15px;">⏳ جاري البحث وجلب الخدمات من المورد...</div>`;

  const urlInput = document.getElementById("gateway-api-endpoint");
  const tokenInput = document.getElementById("gateway-secret-token");
  const searchInput = document.querySelector("input[placeholder*='اسم التطبيق']") || document.querySelector("input[type='text']");

  const apiUrl = (urlInput && urlInput.value.trim()) ? urlInput.value.trim() : (localStorage.getItem("supplier_api_url") || "https://api.shams4store.com/client/api/products");
  const apiToken = (tokenInput && tokenInput.value.trim()) ? tokenInput.value.trim() : (localStorage.getItem("supplier_api_key") || "fd7769b4023103836b0ae5fcbc13f9df6f5ac6a7c519a427");
  const keyword = searchInput ? searchInput.value.trim().toLowerCase() : "";

  localStorage.setItem("supplier_api_url", apiUrl);
  localStorage.setItem("supplier_api_key", apiToken);

  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Authorization": "Bearer " + apiToken,
        "Accept": "application/json",
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      throw new Error("فشل الاتصال بخادم المورد (رمز الخطأ: " + response.status + ")");
    }

    const data = await response.json();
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

  } catch (err) {
    console.error(err);
    container.innerHTML = `<div style="color:#ef4444; text-align:center; padding:15px;">❌ حدث خطأ أثناء جلب الخدمات: تحقق من الرابط أو التوكن.</div>`;
  }
};

// 4. إضافة منتج منفرد للمتجر
window.importSingleProductToStore = function(encodedProd) {
  try {
    const prod = JSON.parse(decodeURIComponent(encodedProd));
    const localProducts = typeof getDB === "function" ? getDB("products", []) : [];
    const newProduct = {
      id: "prod_" + Date.now(),
      name: prod.name || prod.title || "منتج",
      categoryId: document.getElementById("supplier-target-category")?.value || "1",
      priceUSD: parseFloat(prod.price || prod.rate || prod.cost || 1),
      supplierPriceUSD: parseFloat(prod.price || prod.rate || prod.cost || 1)
    };
    localProducts.push(newProduct);
    if (typeof setDB === "function") setDB("products", localProducts);
    alert("✅ تم إضافة المنتج للمتجر بنجاح!");
  } catch (e) {
    console.error(e);
    alert("⚠️ حدث خطأ أثناء إضافة المنتج.");
  }
};

// 5. تفعيل الأزرار والبحث التلقائي
document.addEventListener("click", function(e) {
  const target = e.target;
  if (!target) return;
  const text = (target.innerText || "").trim();

  if (text.includes("حفظ المورد") || text.includes("جلب المنتجات")) {
    const urlInput = document.getElementById("gateway-api-endpoint");
    const tokenInput = document.getElementById("gateway-secret-token");
    if (urlInput && urlInput.value) localStorage.setItem("supplier_api_url", urlInput.value.trim());
    if (tokenInput && tokenInput.value) localStorage.setItem("supplier_api_key", tokenInput.value.trim());
    searchSupplierCatalog();
  }

  if (text === "بحث" || target.id === "search-supplier-btn" || target.getAttribute("onclick")?.includes("search")) {
    searchSupplierCatalog();
  }
});
window.loadAdminCategories = function() {
  const tableBody = document.getElementById("admin-categories-table");
  if (!tableBody) return;

  // الأقسام الموجودة في المتجر الرئيسي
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

// استدعاء الدالة تلقائياً عند فتح قسم الأقسام في لوحة التحكم
document.addEventListener("click", function(e) {
  if (e.target && e.target.innerText.includes("الأقسام الحالية")) {
    window.loadAdminCategories();
  }
});
