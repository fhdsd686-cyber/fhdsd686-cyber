// admin.js - لوحة تحكم متجر Mohannad kard

window.searchSupplierCatalog = async function() {
  const container = document.getElementById("supplier-results-container");
  if (!container) return;

  container.innerHTML = `<div style="color:#38bdf8; text-align:center; padding:15px;">⏳ جاري البحث وجلب الخدمات...</div>`;

  const urlInput = document.getElementById("gateway-api-endpoint");
  const tokenInput = document.getElementById("gateway-secret-token");
  const searchInput = document.querySelector("input[placeholder*='اسم التطبيق']") || document.querySelector("input[type='text']");

  const apiUrl = (urlInput && urlInput.value.trim()) ? urlInput.value.trim() : (localStorage.getItem("supplier_api_url") || "https://api.shams4store.com/client/api/products");
  const apiToken = (tokenInput && tokenInput.value.trim()) ? tokenInput.value.trim() : (localStorage.getItem("supplier_api_key") || "fd7769b4023103836b0ae5fcbc13f9df6f5ac6a7c519a427");
  const keyword = searchInput ? searchInput.value.trim().toLowerCase() : "";

  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Authorization": "Bearer " + apiToken,
        "Accept": "application/json",
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) throw new Error("فشل الاتصال");

    const data = await response.json();
    let products = Array.isArray(data) ? data : (data.products || data.data || []);

    if (keyword) {
      products = products.filter(p => (p.name || "").toLowerCase().includes(keyword));
    }

    if (!products.length) {
      container.innerHTML = `<div style="color:#ef4444; text-align:center; padding:15px;">⚠️ لم يتم العثور على خدمات.</div>`;
      return;
    }

    container.innerHTML = products.map(prod => `
      <div style="background:#0c1527; padding:12px; border-radius:10px; margin-bottom:10px; border:1px solid rgba(56,189,248,0.2); display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div style="font-weight:bold; color:#fff; margin-bottom:4px;">${prod.name || "خدمة"}</div>
          <div style="font-size:0.8rem; color:#38bdf8;">السعر: $${prod.price || prod.rate || "0.00"}</div>
        </div>
        <button type="button" onclick="importSingleProductToStore('${encodeURIComponent(JSON.stringify(prod))}')" style="background:#10b981; color:#fff; border:none; padding:6px 12px; border-radius:6px; font-weight:bold; cursor:pointer;">
          إضافة للمتجر
        </button>
      </div>
    `).join("");

  } catch (err) {
    container.innerHTML = `<div style="color:#ef4444; text-align:center; padding:15px;">❌ حدث خطأ في جلب الخدمات.</div>`;
  }
};

window.importSingleProductToStore = function(encodedProd) {
  try {
    const prod = JSON.parse(decodeURIComponent(encodedProd));
    const localProducts = typeof getDB === "function" ? getDB("products", []) : [];
    const newProduct = {
      id: "prod_" + Date.now(),
      name: prod.name || "منتج",
      categoryId: "1",
      priceUSD: parseFloat(prod.price || prod.rate || 1),
      supplierPriceUSD: parseFloat(prod.price || prod.rate || 1)
    };
    localProducts.push(newProduct);
    if (typeof setDB === "function") setDB("products", localProducts);
    alert("✅ تم إضافة المنتج للمتجر بنجاح!");
  } catch (e) {
    alert("⚠️ حدث خطأ أثناء الإضافة.");
  }
};

// تفعيل استماع الأزرار العامة في لوحة التحكم
document.addEventListener("click", function(e) {
  const target = e.target;
  if (!target) return;
  const text = (target.innerText || "").trim();
  if (text.includes("حفظ المورد") || text.includes("بحث")) {
    searchSupplierCatalog();
  }
});
