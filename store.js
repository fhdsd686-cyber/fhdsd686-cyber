// ============================================================================
// ملف واجهة متجر العملاء الكامل (store.js)
// يدعم عرض خانات إدخال البيانات المطلوبة للمنتجات والخدمات
// ============================================================================

// تهيئة التخزين المحلي والبيانات الأساسية
function getDB(key, defaultVal) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : defaultVal;
  } catch (e) {
    return defaultVal;
  }
}

function setDB(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {}
}

// عرض الأقسام في المتجر
function renderCategories() {
  const container = document.getElementById("categories-container");
  if (!container) return;

  const categories = getDB("categories", typeof initialCategories !== "undefined" ? initialCategories : []);
  if (!categories.length) {
    container.innerHTML = `<p style="color:#94a3b8; text-align:center;">لا توجد أقسام مضافة حالياً.</p>`;
    return;
  }

  container.innerHTML = categories.map(cat => `
    <div onclick="selectCategory('${cat.id}')" style="background:#0c1527; border:1px solid rgba(56,189,248,0.2); padding:15px; border-radius:14px; text-align:center; cursor:pointer; transition:0.3s;">
      <img src="${cat.image || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&q=80'}" alt="${cat.name}" style="width:50px; height:50px; border-radius:10px; object-fit:cover; margin-bottom:8px;">
      <h3 style="color:#fff; font-size:0.9rem; margin:0;">${cat.name}</h3>
    </div>
  `).join("");
}

window.selectCategory = function(catId) {
  setDB("current_category_id", catId);
  renderProductsForCategory(catId);
};

// عرض المنتجات الخاصة بالقسم مع دعم خانات الطلب الخاصة (يوزر، كلمة مرور، رابط)
function renderProductsForCategory(catId) {
  const container = document.getElementById("products-container");
  if (!container) return;

  const products = getDB("products", []);
  const filtered = products.filter(p => p.categoryId === catId);

  if (!filtered.length) {
    container.innerHTML = `<p style="color:#94a3b8; text-align:center; padding:20px;">لا توجد منتجات مضافة في هذا القسم حالياً.</p>`;
    return;
  }

  container.innerHTML = filtered.map(p => {
    const price = parseFloat(p.priceUSD || 0).toFixed(2);
    return `
      <div style="background:#0c1527; border:1px solid rgba(56,189,248,0.2); padding:15px; border-radius:14px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
        <div>
          <h4 style="color:#fff; margin:0 0 5px 0; font-size:0.95rem;">${p.name}</h4>
          <span style="color:#38bdf8; font-weight:bold;">$${price}</span>
        </div>
        <button type="button" onclick="openProductOrderModal('${p.id}')" style="background:#10b981; color:#fff; border:none; padding:8px 16px; border-radius:8px; font-weight:bold; cursor:pointer;">
          شراء الآن
        </button>
      </div>
    `;
  }).join("");
}

// نافذة طلب المنتج مع إظهار حقول البيانات المطلوبة (يوزر، باسورد، رابط)
window.openProductOrderModal = function(prodId) {
  const products = getDB("products", []);
  const prod = products.find(p => p.id === prodId);
  if (!prod) return;

  const modalContainer = document.getElementById("dynamic-modal-container") || createModalContainer();
  
  modalContainer.innerHTML = `
    <div style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); display:flex; justify-content:center; align-items:center; z-index:9999; padding:15px;">
      <div style="background:#0c1527; border:1px solid #38bdf8; width:100%; max-width:400px; padding:20px; border-radius:16px; box-shadow:0 10px 25px rgba(0,0,0,0.5);">
        <h3 style="color:#fff; margin-top:0; font-size:1.1rem; text-align:center;">🛒 شراء: ${prod.name}</h3>
        <p style="color:#38bdf8; text-align:center; font-weight:bold; margin-bottom:15px;">السعر: $${parseFloat(prod.priceUSD || 0).toFixed(2)}</p>
        
        <form onsubmit="submitStoreOrder(event, '${prod.id}')">
          <div style="margin-bottom:12px;">
            <label style="color:#cbd5e1; font-size:0.8rem; display:block; margin-bottom:4px;">رابط الحساب أو الصفحة / أو معرف اللاعب:</label>
            <input type="text" id="order-target-link" required placeholder="https://... أو الـ ID" style="width:100%; padding:10px; border-radius:8px; background:#050b18; border:1px solid #38bdf8; color:#fff; box-sizing:border-box;">
          </div>

          <div style="margin-bottom:12px;">
            <label style="color:#cbd5e1; font-size:0.8rem; display:block; margin-bottom:4px;">اسم المستخدم / البريد الإلكتروني (إن وجد):</label>
            <input type="text" id="order-username" placeholder="اسم المستخدم أو الإيميل" style="width:100%; padding:10px; border-radius:8px; background:#050b18; border:1px solid #38bdf8; color:#fff; box-sizing:border-box;">
          </div>

          <div style="margin-bottom:15px;">
            <label style="color:#cbd5e1; font-size:0.8rem; display:block; margin-bottom:4px;">كلمة المرور (للخدمات التي تتطلب تسجيل دخول):</label>
            <input type="password" id="order-password" placeholder="كلمة المرور (اختياري حسب الخدمة)" style="width:100%; padding:10px; border-radius:8px; background:#050b18; border:1px solid #38bdf8; color:#fff; box-sizing:border-box;">
          </div>

          <div style="display:flex; gap:10px;">
            <button type="button" onclick="closeProductOrderModal()" style="flex:1; background:#ef4444; color:#fff; border:none; padding:10px; border-radius:8px; font-weight:bold; cursor:pointer;">إلغاء</button>
            <button type="submit" style="flex:1; background:#10b981; color:#fff; border:none; padding:10px; border-radius:8px; font-weight:bold; cursor:pointer;">تأكيد والشحن الفوري</button>
          </div>
        </form>
      </div>
    </div>
  `;
};

function createModalContainer() {
  const div = document.createElement("div");
  div.id = "dynamic-modal-container";
  document.body.appendChild(div);
  return div;
}

window.closeProductOrderModal = function() {
  const modal = document.getElementById("dynamic-modal-container");
  if (modal) modal.innerHTML = "";
};

window.submitStoreOrder = function(e, prodId) {
  e.preventDefault();
  const targetLink = document.getElementById("order-target-link")?.value.trim();
  const username = document.getElementById("order-username")?.value.trim();
  const password = document.getElementById("order-password")?.value.trim();

  const products = getDB("products", []);
  const prod = products.find(p => p.id === prodId);
  if (!prod) return;

  const orders = getDB("orders", []);
  const newOrder = {
    id: "ord_" + Date.now(),
    packageName: prod.name,
    priceUSD: parseFloat(prod.priceUSD || 0),
    targetLink: targetLink,
    username: username || "",
    password: password || "",
    timestamp: Date.now(),
    status: "قيد التنفيذ"
  };

  orders.push(newOrder);
  setDB("orders", orders);

  alert("✅ تم إرسال طلبك بنجاح وسيتم تنفيذه والشحن الفوري قريباً!");
  closeProductOrderModal();
};

// تحميل أولي عند فتح المتجر
document.addEventListener("DOMContentLoaded", () => {
  renderCategories();
  const currentCat = getDB("current_category_id", null);
  if (currentCat) {
    renderProductsForCategory(currentCat);
  }
});
