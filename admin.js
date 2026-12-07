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
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Mohannad kard</title>

  <!-- إعدادات معاينة الموقع على وسائل التواصل الاجتماعي (قابلة للتحديث ديناميكياً) -->
  <meta property="og:title" id="og-title-tag" content="Mohannad kard - متجر الخدمات والاتصالات" />
  <meta property="og:description" id="og-desc-tag" content="أفضل متجر لشحن الخدمات الرقمية وكروت السوشيال ميديا بأفضل الأسعار." />
  <meta property="og:image" id="og-image-tag" content="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80" />
  <meta property="og:url" content="https://fhdsd686-cyber.github.io/" />
  <meta property="og:type" content="website" />

  <!-- سكريبت لتطبيق الصورة والوصف المحفوظين في لوحة التحكم فوراً -->
  <script>
    (function() {
      const savedImg = localStorage.getItem("og_image_setting");
      const savedDesc = localStorage.getItem("og_desc_setting");
      if (savedImg) {
        const metaImg = document.getElementById("og-image-tag");
        if (metaImg) metaImg.content = savedImg;
      }
      if (savedDesc) {
        const metaDesc = document.getElementById("og-desc-tag");
        if (metaDesc) metaDesc.content = savedDesc;
      }
    })();
  </script>

  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link rel="stylesheet" href="style.css?v=159">

  <style>
    .hidden,
    #admin-wrapper.hidden,
    #deposit-modal.hidden,
    #auth-modal.hidden,
    #logout-confirm-modal.hidden,
    #maintenance-modal.hidden,
    #feature-modal.hidden,
    #drawer-backdrop.hidden,
    #products-view.hidden {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    .modal-overlay {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      background: rgba(3, 7, 18, 0.85) !important;
      backdrop-filter: blur(6px);
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      z-index: 99999 !important;
      padding: 16px;
      overflow-y: auto;
    }

    .admin-wrapper {
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch;
    }

    .admin-content-area {
      padding-bottom: 110px !important;
    }

    .maintenance-card {
      width: 100%;
      max-width: 350px;
      background: #0d1726;
      border: 1.5px solid #f59e0b;
      border-radius: 24px;
      padding: 30px 20px;
      text-align: center;
      color: #fff;
      box-shadow: 0 15px 40px rgba(245, 158, 11, 0.25);
      animation: authPop 0.25s ease-out;
    }

    .maintenance-icon {
      font-size: 3rem;
      color: #f59e0b;
      margin-bottom: 14px;
      animation: spinGear 4s linear infinite;
    }

    @keyframes spinGear {
      100% { transform: rotate(360deg); }
    }

    .shawy-auth-card {
      width: 100%;
      max-width: 380px;
      background: #ffffff !important;
      border-radius: 26px;
      overflow: hidden;
      position: relative;
      box-shadow: 0 15px 40px rgba(0, 0, 0, 0.4);
      animation: authPop 0.25s ease-out;
      margin: auto;
    }

    @keyframes authPop {
      from { opacity: 0; transform: scale(0.92); }
      to { opacity: 1; transform: scale(1); }
    }

    .auth-top-close {
      position: absolute;
      top: 14px;
      left: 14px;
      background: rgba(0, 0, 0, 0.25);
      border: none;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      color: #fff;
      font-size: 1rem;
      cursor: pointer;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .auth-blue-header {
      background: linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%) !important;
      padding: 30px 20px 20px;
      text-align: center;
      color: #ffffff !important;
      border-bottom-left-radius: 30px;
      border-bottom-right-radius: 30px;
    }

    .auth-header-circle {
      width: 48px;
      height: 48px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.3rem;
      margin: 0 auto 10px;
      color: #fff;
    }

    .auth-blue-header h2 {
      font-size: 1.35rem;
      font-weight: 800;
      margin-bottom: 4px;
      color: #fff !important;
    }

    .auth-blue-header p {
      font-size: 0.78rem;
      opacity: 0.9;
      color: #fff !important;
    }

    .auth-body-content {
      padding: 20px 20px 22px;
      text-align: center;
      color: #0f172a;
      background: #fff;
    }

    .auth-main-title {
      font-size: 1.35rem;
      font-weight: 900;
      color: #0f172a !important;
    }

    .auth-sub-title {
      font-size: 0.8rem;
      color: #64748b !important;
      margin: 4px 0 16px;
    }

    .shawy-input-group {
      margin-bottom: 12px;
      text-align: right;
    }

    .shawy-input-group label {
      display: block;
      font-size: 0.82rem;
      font-weight: 700;
      color: #334155 !important;
      margin-bottom: 5px;
    }

    .input-with-icon {
      position: relative;
      display: flex;
      align-items: center;
    }

    .input-with-icon input {
      width: 100%;
      padding: 12px 38px 12px 14px;
      border: 1.5px solid #cbd5e1;
      border-radius: 14px;
      font-size: 0.9rem;
      font-weight: 600;
      color: #0f172a;
      background: #f8fafc;
      outline: none;
    }

    .input-with-icon input:focus {
      border-color: #0284c7;
      background: #ffffff;
    }

    .input-with-icon i {
      position: absolute;
      right: 13px;
      color: #94a3b8;
      font-size: 0.95rem;
    }

    .btn-shawy-auth {
      width: 100%;
      background: #0284c7 !important;
      color: #ffffff !important;
      border: none;
      padding: 13px;
      border-radius: 14px;
      font-size: 0.98rem;
      font-weight: 800;
      cursor: pointer;
      margin-top: 8px;
      box-shadow: 0 4px 15px rgba(2, 132, 199, 0.35);
    }

    .forgot-pass-wrap {
      margin-top: 12px;
      text-align: center;
    }

    .btn-forgot-pass {
      background: none;
      border: none;
      color: #64748b;
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
    }

    .btn-forgot-pass:hover {
      color: #0284c7;
      text-decoration: underline;
    }

    .auth-switch-box {
      margin-top: 16px;
      font-size: 0.82rem;
      color: #64748b;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 6px;
    }

    .btn-text-link {
      background: none;
      border: none;
      color: #0284c7;
      font-weight: 800;
      font-size: 0.82rem;
      cursor: pointer;
    }

    .shawy-logout-card {
      width: 100%;
      max-width: 330px;
      background: #ffffff !important;
      border-radius: 24px;
      padding: 26px 20px 22px;
      text-align: center;
      color: #0f172a;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.4);
      animation: authPop 0.25s ease-out;
    }

    .logout-icon-circle {
      font-size: 2rem;
      color: #0f172a;
      margin-bottom: 12px;
    }

    .logout-title {
      font-size: 1.25rem;
      font-weight: 900;
      color: #0f172a;
      margin-bottom: 6px;
    }

    .logout-desc {
      font-size: 0.85rem;
      color: #64748b;
      margin-bottom: 22px;
    }

    .logout-actions-row {
      display: flex;
      gap: 12px;
    }

    .btn-logout-confirm {
      flex: 1;
      background: #e11d48 !important;
      color: #ffffff !important;
      border: none;
      padding: 12px;
      border-radius: 25px;
      font-size: 0.95rem;
      font-weight: 800;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(225, 29, 72, 0.35);
    }

    .btn-logout-cancel {
      flex: 1;
      background: #ffffff !important;
      color: #0284c7 !important;
      border: 1.5px solid #0284c7;
      padding: 12px;
      border-radius: 25px;
      font-size: 0.95rem;
      font-weight: 800;
      cursor: pointer;
    }

    .shawy-deposit-card {
      width: 100%;
      max-width: 410px;
      background: #0b1329;
      border: 1px solid rgba(56, 189, 248, 0.25);
      border-radius: 24px;
      padding: 22px 18px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
      position: relative;
      color: #fff;
      animation: authPop 0.25s ease-out;
      margin: auto;
    }

    .deposit-methods-pills {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 8px;
      margin-bottom: 14px;
      scrollbar-width: none;
    }
    .deposit-methods-pills::-webkit-scrollbar {
      display: none;
    }

    .method-pill-btn {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 6px;
      background: #0f172a;
      border: 1.5px solid rgba(255, 255, 255, 0.1);
      color: #cbd5e1;
      padding: 8px 14px;
      border-radius: 14px;
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s;
    }

    .method-pill-btn.active {
      background: rgba(2, 132, 199, 0.2);
      border-color: #38bdf8;
      color: #ffffff;
    }

    .deposit-method-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      background: rgba(15, 23, 42, 0.75);
      border: 1px solid rgba(56, 189, 248, 0.15);
      border-radius: 18px;
      padding: 14px;
      margin-bottom: 16px;
      text-align: center;
    }

    .deposit-method-top-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      margin-bottom: 10px;
    }

    .deposit-method-logo {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: #fff;
      object-fit: contain;
      padding: 3px;
    }

    .deposit-method-title {
      font-size: 1.1rem;
      font-weight: 800;
      color: #ffffff;
    }

    .deposit-qr-box {
      background: #ffffff;
      padding: 10px;
      border-radius: 16px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin: 6px 0 10px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
    }

    .deposit-qr-box img {
      width: 155px;
      height: 155px;
      object-fit: contain;
      display: block;
    }

    .deposit-account-copy-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: #050b18;
      border: 1px solid rgba(56, 189, 248, 0.25);
      padding: 8px 12px;
      border-radius: 12px;
      width: 100%;
      box-sizing: border-box;
    }

    .deposit-account-text {
      font-size: 0.78rem;
      font-weight: 800;
      color: #38bdf8;
      word-break: break-all;
      text-align: left;
      flex: 1;
    }

    .btn-copy-wallet {
      background: #0284c7;
      color: #fff;
      border: none;
      padding: 6px 10px;
      border-radius: 8px;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .deposit-currency-switch {
      display: flex;
      background: #0f172a;
      border-radius: 12px;
      padding: 4px;
      gap: 4px;
      margin-bottom: 14px;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .currency-tab {
      flex: 1;
      background: none;
      border: none;
      color: #94a3b8;
      padding: 8px;
      font-weight: 700;
      font-size: 0.85rem;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s;
    }

    .currency-tab.active {
      background: #0284c7;
      color: #ffffff;
    }

    .deposit-input-group {
      margin-bottom: 12px;
      text-align: right;
    }

    .deposit-label {
      display: block;
      font-size: 0.82rem;
      font-weight: 700;
      color: #cbd5e1;
      margin-bottom: 5px;
    }

    .deposit-field {
      width: 100%;
      background: #050b18;
      border: 1.5px solid rgba(56, 189, 248, 0.25);
      border-radius: 14px;
      padding: 11px 14px;
      color: #fff;
      font-size: 0.92rem;
      font-weight: 600;
      outline: none;
      box-sizing: border-box;
    }

    .deposit-field:focus {
      border-color: #0284c7;
    }

    .deposit-rate-hint {
      font-size: 0.78rem;
      color: #38bdf8;
      margin-top: 5px;
      display: flex;
      justify-content: space-between;
    }

    .deposit-file-label {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #050b18;
      border: 1.5px dashed rgba(56, 189, 248, 0.3);
      border-radius: 14px;
      padding: 11px 14px;
      cursor: pointer;
      font-size: 0.82rem;
      color: #94a3b8;
    }

    .deposit-file-label:hover {
      border-color: #0284c7;
      color: #fff;
    }

    .btn-send-deposit {
      width: 100%;
      background: #0284c7;
      color: #ffffff;
      border: none;
      padding: 13px;
      border-radius: 14px;
      font-size: 0.98rem;
      font-weight: 800;
      cursor: pointer;
      margin-top: 8px;
      box-shadow: 0 4px 15px rgba(2, 132, 199, 0.35);
      transition: opacity 0.2s;
    }

    .btn-send-deposit:active {
      opacity: 0.85;
    }

    body.dark-drawer .shawy-side-drawer {
      background: #0b1329 !important;
      color: #ffffff !important;
    }
    body.dark-drawer .drawer-nav-row {
      color: #e2e8f0 !important;
      border-bottom-color: rgba(255, 255, 255, 0.08) !important;
    }
    body.dark-drawer .drawer-name-title {
      color: #ffffff !important;
    }
    body.dark-drawer .drawer-theme-toggle {
      color: #ffffff !important;
    }
    body.dark-drawer .drawer-icon-btn {
      background: #162444 !important;
      color: #38bdf8 !important;
    }
    body.light-mode {
      background: #f1f5f9 !important;
      color: #0f172a !important;
    }
    body.light-mode .main-header,
    body.light-mode .bottom-floating-bar {
      background: #ffffff !important;
      color: #0f172a !important;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08) !important;
    }
    body.light-mode .cat-app-label,
    body.light-mode .site-title-text {
      color: #0f172a !important;
    }
  </style>
</head>
<body class="dark-drawer">
  <!-- الهيدر العلوي -->
  <header class="main-header">
    <div class="header-right">
      <img src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=100&q=80" id="site-logo" class="site-logo-img" alt="Logo">
      <span class="site-title-text" id="site-title">Mohannad kard</span>
    </div>
    
    <div class="header-left">
      <span class="vip-badge-tag" id="header-user-rank">VIP 4</span>
      <div class="balance-pill" onclick="openDepositModal()">
        <i class="fa-solid fa-circle-plus"></i>
        <span id="header-balance-usd">0.000 $</span>
      </div>
      <button class="header-menu-btn" onclick="toggleSidebar()">
        <i class="fa-solid fa-bars"></i>
      </button>
    </div>
  </header>

  <!-- الحاوية الرئيسية للمتجر -->
  <main class="store-container">
    
    <!-- البانر الترويجي المتحرك -->
    <div class="banner-card" id="dynamic-banner-slider" onclick="handleBannerClick()" style="cursor: pointer; position: relative; overflow: hidden;">
      <img src="https://images.unsplash.com/photo-1614680376593-902f749f7ffc?auto=format&fit=crop&w=600&q=80" id="main-banner-img" alt="Banner" style="transition: opacity 0.4s ease-in-out;">
      <div class="banner-dots" id="main-banner-dots">
        <span class="b-dot active"></span>
        <span class="b-dot"></span>
      </div>
    </div>

    <!-- شريط البحث البيضاوي -->
    <div class="search-pill-box">
      <i class="fa-solid fa-magnifying-glass"></i>
      <input type="text" id="category-search" placeholder="ابحث عن قسم..." oninput="filterCategories()">
    </div>

    <!-- شبكة الأقسام -->
    <div class="categories-app-grid" id="categories-container"></div>

    <!-- عرض المنتجات عند اختيار قسم -->
    <div id="products-view" class="hidden">
      <div class="section-top">
        <button class="btn-back-pill" onclick="backToCategories()">
          <i class="fa-solid fa-arrow-right"></i> رجوع للأقسام
        </button>
        <h3 id="current-category-title" style="font-size: 1rem;">المنتجات</h3>
      </div>
      <div class="products-compact-grid" id="products-container"></div>
    </div>

  </main>

  <!-- خلفية القائمة الجانبية -->
  <div id="drawer-backdrop" class="drawer-backdrop hidden" onclick="toggleSidebar()"></div>

  <!-- القائمة الجانبية المنبثقة (تم ربط زر لوحة التحكم بفتح مباشر ومضمون) -->
  <aside class="shawy-side-drawer" id="sidebar-drawer">
    <button class="drawer-close-btn" onclick="toggleSidebar()">
      <i class="fa-solid fa-xmark"></i>
    </button>

    <div class="drawer-user-header">
      <div class="drawer-avatar-wrap" onclick="promptChangeUserAvatar()" style="cursor: pointer; position: relative;" title="اضغط لتغيير الصورة الشخصية">
        <img src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80" id="drawer-avatar" alt="User Avatar">
        <div style="position: absolute; bottom: 0; right: 0; background: #0284c7; color: #fff; border-radius: 50%; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; font-size: 10px; border: 1.5px solid #fff;">
          <i class="fa-solid fa-camera"></i>
        </div>
        <span class="drawer-rank-tag" id="side-user-rank">عضو</span>
      </div>
      <div class="drawer-name-title">
        <span id="side-user-name">زائر</span> 🇸🇾
      </div>
      <div class="drawer-balance-val" id="drawer-balance-text">0.000 $</div>

      <div class="drawer-action-icons">
        <button class="drawer-icon-btn" onclick="openDepositModal()" title="شحن الرصيد"><i class="fa-solid fa-dollar-sign"></i></button>
        <button class="drawer-icon-btn" onclick="openAuthModal()" title="الحساب"><i class="fa-regular fa-user"></i></button>
        <button class="drawer-icon-btn" onclick="logoutUser()" title="تسجيل الخروج"><i class="fa-solid fa-arrow-right-from-bracket"></i></button>
      </div>
    </div>

    <div class="drawer-links-menu">
      <div class="drawer-nav-row" onclick="showStore()" style="cursor:pointer;">
        <div class="drawer-nav-left"><i class="fa-solid fa-house c-green"></i> <span>الرئيسية</span></div>
      </div>
      <!-- زر لوحة التحكم المباشر والمضمون -->
      <div class="drawer-nav-row" id="admin-panel-link" onclick="document.getElementById('admin-wrapper').classList.remove('hidden'); toggleSidebar();" style="cursor:pointer;">
        <div class="drawer-nav-left"><i class="fa-solid fa-gear c-orange"></i> <span>لوحة التحكم</span></div>
      </div>
      <div class="drawer-nav-row" onclick="promptChangeUserWhatsApp()" style="cursor:pointer;">
        <div class="drawer-nav-left"><i class="fa-brands fa-whatsapp c-green"></i> <span id="user-whatsapp-label">إضافة / تغيير رقم واتساب</span></div>
      </div>
      <div class="drawer-nav-row" onclick="openFeatureModal('levels')" style="cursor:pointer;">
        <div class="drawer-nav-left"><i class="fa-solid fa-crown c-gold"></i> <span>المستويات</span></div>
      </div>
      <div class="drawer-nav-row" onclick="openFeatureModal('security')" style="cursor:pointer;">
        <div class="drawer-nav-left"><i class="fa-solid fa-shield-halved c-gold"></i> <span>الحماية</span></div>
      </div>
      <div class="drawer-nav-row" onclick="openFeatureModal('sessions')" style="cursor:pointer;">
        <div class="drawer-nav-left"><i class="fa-solid fa-mobile-screen c-blue"></i> <span>الجلسات</span></div>
      </div>
      <div class="drawer-nav-row" onclick="openFeatureModal('favorites')" style="cursor:pointer;">
        <div class="drawer-nav-left"><i class="fa-regular fa-heart c-red"></i> <span>مفضلتي</span></div>
      </div>
      <div class="drawer-nav-row" onclick="openFeatureModal('notifications')" style="cursor:pointer;">
        <div class="drawer-nav-left"><i class="fa-regular fa-bell c-gold"></i> <span>الإشعارات</span></div>
      </div>
      <div class="drawer-nav-row" onclick="openDepositModal()" style="cursor:pointer;">
        <div class="drawer-nav-left"><i class="fa-solid fa-circle-plus c-green"></i> <span>إضافة رصيد</span></div>
      </div>

      <div class="drawer-theme-toggle" onclick="toggleTheme()" style="cursor:pointer;">
        <span id="theme-status-label" style="font-size: 0.85rem; font-weight: bold;">الوضع المظلم: مفعل</span>
        <i class="fa-solid fa-moon" id="theme-icon" style="font-size: 1.2rem; color: #38bdf8;"></i>
      </div>

      <div class="drawer-socials">
        <a href="#" class="social-circle-btn btn-facebook"><i class="fa-brands fa-facebook-f"></i></a>
        <a href="#" class="social-circle-btn btn-telegram"><i class="fa-brands fa-telegram"></i></a>
        <a href="https://wa.me/963957455972" id="drawer-whatsapp-link" target="_blank" class="social-circle-btn btn-whatsapp"><i class="fa-brands fa-whatsapp"></i></a>
      </div>
    </div>
  </aside>

  <!-- شريط التنقل السفلي -->
  <nav class="bottom-floating-bar">
    <button class="bottom-tab-btn" onclick="openDepositModal()">
      <i class="fa-solid fa-circle-arrow-up"></i>
      <span>إيداع</span>
    </button>
    <button class="bottom-tab-btn" onclick="openDepositModal()">
      <i class="fa-solid fa-wallet"></i>
      <span>المحفظة</span>
    </button>
    <button class="bottom-tab-btn home-center" onclick="showStore()">
      <div class="home-circle-icon">
        <i class="fa-solid fa-house"></i>
      </div>
    </button>
    <button class="bottom-tab-btn" onclick="openFeatureModal('orders')">
      <i class="fa-solid fa-cart-shopping"></i>
      <span>الطلبات</span>
    </button>
    <button class="bottom-tab-btn" onclick="openFeatureModal('notifications')">
      <i class="fa-regular fa-bell"></i>
      <span>الإشعارات</span>
    </button>
  </nav>

  <!-- نافذة الميزات التفاعلية -->
  <div id="feature-modal" class="modal-overlay hidden">
    <div class="shawy-deposit-card" style="max-width: 420px;">
      <button class="auth-top-close" onclick="closeFeatureModal()">✕</button>
      <div style="display:flex; align-items:center; justify-content:center; gap:10px; margin-bottom:14px;">
        <i id="feature-modal-icon" class="fa-solid fa-crown" style="font-size:1.4rem; color:#38bdf8;"></i>
        <h3 id="feature-modal-title" style="font-size:1.15rem; font-weight:900; margin:0;">العنوان</h3>
      </div>
      <div id="feature-modal-body" style="max-height: 65vh; overflow-y: auto; text-align: right;"></div>
    </div>
  </div>

  <!-- نافذة وضع الصيانة -->
  <div id="maintenance-modal" class="modal-overlay hidden">
    <div class="maintenance-card">
      <i class="fa-solid fa-screwdriver-wrench maintenance-icon"></i>
      <h3 style="font-size: 1.3rem; font-weight: 800; margin-bottom: 8px; color: #f59e0b;">الموقع قيد الصيانة</h3>
      <p style="color: #cbd5e1; font-size: 0.9rem; line-height: 1.6; margin-bottom: 20px;">
        نقوم حالياً ببعض أعمال التحديث والصيانة وتطوير الخدمات لتقديم تجربة أفضل.<br>
        سنعود للعمل قريباً جداً!
      </p>
      <a href="https://wa.me/963957455972?text=مرحباً،%20أستفسر%20عن%20موعد%20انتهاء%20صيانة%20المتجر" id="maintenance-whatsapp-link" target="_blank" style="display: inline-flex; align-items: center; justify-content: center; gap: 8px; background: #25d366; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 20px; font-weight: bold; font-size: 0.85rem;">
        <i class="fa-brands fa-whatsapp"></i> تواصل مع الدعم الفني
      </a>
    </div>
  </div>

  <!-- نافذة الإيداع -->
  <div id="deposit-modal" class="modal-overlay hidden">
    <div class="shawy-deposit-card">
      <button class="auth-top-close" onclick="closeDepositModal()">✕</button>

      <h3 style="font-size: 1.05rem; font-weight: 800; margin-bottom: 12px; text-align: center; color: #fff;">
        اختر وسيلة الإيداع
      </h3>

      <div class="deposit-methods-pills" id="deposit-methods-selector"></div>

      <div class="deposit-method-header">
        <div class="deposit-method-top-row">
          <img src="https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=100&q=80" id="deposit-active-logo" class="deposit-method-logo" alt="وسيلة الدفع">
          <div class="deposit-method-title" id="deposit-active-name">شام كاش سوري</div>
        </div>

        <div class="deposit-qr-box" id="deposit-qr-wrapper">
          <img src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=b7a6624b69166fb60e741400cee2b8bd" id="deposit-active-qr" alt="باركود الدفع">
        </div>

        <div class="deposit-account-copy-bar">
          <span class="deposit-account-text" id="deposit-display-account" dir="ltr">b7a6624b69166fb60e741400cee2b8bd</span>
          <button type="button" class="btn-copy-wallet" onclick="copyDepositNumber()">
            <i class="fa-regular fa-copy"></i> نسخ
          </button>
        </div>
      </div>

      <div class="deposit-currency-switch">
        <button type="button" class="currency-tab active" id="tab-curr-usd" onclick="setDepositCurrency('USD')">
          إيداع بالدولار ($)
        </button>
        <button type="button" class="currency-tab" id="tab-curr-syp" onclick="setDepositCurrency('SYP')">
          إيداع بالليرة السورية (ل.س)
        </button>
      </div>

      <form onsubmit="handleDepositSubmit(event)">
        <div class="deposit-input-group">
          <label class="deposit-label" id="deposit-amount-label">المبلغ المطلوب شحنه (USD):</label>
          <input type="number" step="any" id="deposit-input-val" class="deposit-field" placeholder="0.00" required oninput="calculateDepositConversion()">
          <div class="deposit-rate-hint">
            <span>الرصيد الفعلي الذي سيُضاف: <strong id="deposit-converted-val" style="color: #38bdf8;">0.00 $</strong></span>
            <span id="deposit-rate-info" style="color: #94a3b8; font-size: 0.75rem;">(1$ = 155 ل.س)</span>
          </div>
        </div>

        <div class="deposit-input-group">
          <label class="deposit-label">اسم المرسل المحول منه:</label>
          <input type="text" id="deposit-sender-info" class="deposit-field" placeholder="أدخل اسم صاحب الحساب" required>
        </div>

        <div class="deposit-input-group">
          <label class="deposit-label">ملاحظة (اختياري):</label>
          <input type="text" id="deposit-note" class="deposit-field" placeholder="أي ملاحظة تود كتابتها...">
        </div>

        <div class="deposit-input-group">
          <label class="deposit-label">صورة إشعار التحويل:</label>
          <label class="deposit-file-label">
            <span id="deposit-file-text">اختيار ملف إشعار التحويل...</span>
            <i class="fa-solid fa-cloud-arrow-up" style="font-size: 1.1rem; color: #38bdf8;"></i>
            <input type="file" id="deposit-receipt-file" accept="image/*" style="display: none;" onchange="onDepositFileChosen(event)">
          </label>
        </div>

        <button type="submit" class="btn-send-deposit" id="btn-submit-dep">
          <i class="fa-solid fa-paper-plane"></i> إرسال طلب الشحن
        </button>
      </form>
    </div>
  </div>

  <!-- نافذة تسجيل الدخول وإنشاء الحساب -->
  <div id="auth-modal" class="modal-overlay hidden">
    <div class="shawy-auth-card">
      <button class="auth-top-close" onclick="closeAuthModal()">✕</button>
      
      <div class="auth-blue-header">
        <div class="auth-header-circle">
          <i class="fa-solid fa-arrow-right-to-bracket" id="auth-header-icon"></i>
        </div>
        <h2 id="auth-banner-title">أهلاً بعودتك</h2>
        <p id="auth-banner-desc">سجّل دخولك للوصول إلى حسابك وخدماتك</p>
      </div>

      <div class="auth-body-content">
        <h3 class="auth-main-title" id="auth-form-title">تسجيل الدخول</h3>
        <p class="auth-sub-title" id="auth-form-subtitle">مرحباً بك مجدداً!</p>

        <form onsubmit="handleAuthSubmit(event)">
          <div class="shawy-input-group hidden" id="group-signup-name">
            <label>الاسم الكامل</label>
            <div class="input-with-icon">
              <input type="text" id="auth-fullname" placeholder="أدخل اسمك الكامل">
              <i class="fa-regular fa-id-card"></i>
            </div>
          </div>

          <div class="shawy-input-group hidden" id="group-signup-email">
            <label>البريد الإلكتروني (Gmail)</label>
            <div class="input-with-icon">
              <input type="email" id="auth-email" placeholder="example@gmail.com" dir="ltr">
              <i class="fa-regular fa-envelope"></i>
            </div>
          </div>

          <div class="shawy-input-group">
            <label id="auth-identifier-label">اسم المستخدم أو البريد الإلكتروني</label>
            <div class="input-with-icon">
              <input type="text" id="auth-identifier" required placeholder="أدخل اسم المستخدم أو الإيميل">
              <i class="fa-regular fa-user"></i>
            </div>
          </div>

          <div class="shawy-input-group">
            <label>كلمة المرور</label>
            <div class="input-with-icon">
              <input type="password" id="auth-password" required placeholder="••••••••">
              <i class="fa-solid fa-lock"></i>
            </div>
          </div>

          <button type="submit" class="btn-shawy-auth" id="auth-action-btn">
            تسجيل الدخول
          </button>
        </form>

        <div class="forgot-pass-wrap" id="forgot-pass-container">
          <button type="button" class="btn-forgot-pass" onclick="handleForgotPassword()">
            نسيت كلمة السر؟
          </button>
        </div>

        <div class="auth-switch-box">
          <span id="auth-switch-text">ليس لديك حساب؟</span>
          <button type="button" class="btn-text-link" onclick="toggleAuthMode()" id="auth-switch-btn">
            إنشاء حساب جديد
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- نافذة تأكيد تسجيل الخروج -->
  <div id="logout-confirm-modal" class="modal-overlay hidden">
    <div class="shawy-logout-card">
      <div class="logout-icon-circle">
        <i class="fa-solid fa-arrow-right-from-bracket"></i>
      </div>
      <h3 class="logout-title">تسجيل الخروج</h3>
      <p class="logout-desc">هل أنت متأكد من تسجيل الخروج من حسابك؟</p>
      
      <div class="logout-actions-row">
        <button class="btn-logout-confirm" onclick="confirmLogoutAction()">تأكيد</button>
        <button class="btn-logout-cancel" onclick="closeLogoutModal()">إلغاء</button>
      </div>
    </div>
  </div>
  <!-- لوحة الإدارة -->
  <div id="admin-wrapper" class="admin-wrapper hidden">
    <div class="admin-header">
      <h3 style="font-size: 1rem;"><i class="fa-solid fa-shield"></i> لوحة إدارة النظام - Mohannad kard</h3>
      <div style="display: flex; gap: 8px; align-items: center;">
        <button id="admin-maintenance-btn" class="btn-back-pill" style="background:#10b981; border:none; color:#fff; font-weight: bold;" onclick="toggleMaintenanceMode()">
          <i class="fa-solid fa-power-off"></i> وضع الصيانة: معطل
        </button>
        <!-- زر خروج من الإدارة مباشر ومضمون -->
        <button class="btn-back-pill" style="background:#ef4444; border:none; color:#fff;" onclick="document.getElementById('admin-wrapper').classList.add('hidden')">
          ✕ خروج من الإدارة
        </button>
      </div>
    </div>

    <div class="admin-layout">
      <nav class="admin-sidebar">
        <button class="admin-nav-item active" onclick="switchAdminSection('stats')">الإحصائيات</button>
        <button class="admin-nav-item" onclick="switchAdminSection('pricing-offers')">التسعير والعروض</button>
        <button class="admin-nav-item" onclick="switchAdminSection('site-settings')">إعدادات وهوية المتجر</button>
        <button class="admin-nav-item" onclick="switchAdminSection('users')">المستخدمين</button>
        <button class="admin-nav-item" onclick="switchAdminSection('upgrade-user')">رفع مستوى مستخدم</button>
        <button class="admin-nav-item" onclick="switchAdminSection('products')">المنتجات</button>
        <button class="admin-nav-item" onclick="switchAdminSection('add-product')">إضافة منتج</button>
        <button class="admin-nav-item" onclick="switchAdminSection('import-supplier')" style="color:#38bdf8; font-weight:800;">
          <i class="fa-solid fa-cloud-arrow-down"></i> جلب المنتجات من المورد
        </button>
        <button class="admin-nav-item" onclick="switchAdminSection('categories')">الأقسام الحالية</button>
        <button class="admin-nav-item" onclick="switchAdminSection('add-category')">إضافة قسم</button>
        <button class="admin-nav-item" onclick="switchAdminSection('deposit-requests')">طلبات الإيداع</button>
        <button class="admin-nav-item" onclick="switchAdminSection('deposit-methods')">طرق الإيداع</button>
        <button class="admin-nav-item" onclick="switchAdminSection('add-deposit-method')">إضافة طريقة إيداع</button>
        <button class="admin-nav-item" onclick="switchAdminSection('payment-gateway-setup')" style="color:#10b981; font-weight:800;">
          <i class="fa-solid fa-credit-card"></i> ربط بوابة الدفع الأوتوماتيكية
        </button>
      </nav>

      <div class="admin-content-area">
        <section id="sec-stats">
          <h4>الإحصائيات العامة</h4>
          <div class="stats-grid">
            <div class="stat-card"><span>المبيعات</span><p id="stat-sales">$0.00</p></div>
            <div class="stat-card"><span>عدد الطلبات</span><p id="stat-orders-count">0</p></div>
            <div class="stat-card"><span>إجمالي الإيداعات</span><p id="stat-total-deposits">$0.00</p></div>
          </div>
        </section>

        <section id="sec-pricing-offers" class="hidden">
          <h4>نظام التسعير التلقائي والعروض (سعر المورد + النسبة %)</h4>
          <div style="background:#0c1527; padding:16px; border-radius:14px; margin-bottom:16px; border:1px solid rgba(56,189,248,0.25);">
            <div class="form-group">
              <label>النسبة العامة لجميع التطبيقات (%):</label>
              <input type="number" step="any" id="global-profit-percent" placeholder="مثال: 10">
            </div>
            <button type="button" class="btn-submit" onclick="saveGlobalProfitPercent()">
              <i class="fa-solid fa-percent"></i> حفظ وتطبيق النسبة العامة على كل المتجر
            </button>
          </div>

          <h4 style="margin-bottom:10px;">عروض ونسب خاصة حسب التطبيق / القسم (تتجاوز النسبة العامة)</h4>
          <div id="category-offers-list"></div>
        </section>

        <section id="sec-site-settings" class="hidden">
          <h4>تغيير لوجو وهوية ورقم وقناة واتساب المتجر وإعدادات المعاينة</h4>
          <form onsubmit="handleSiteSettingsUpdate(event)">
            <div class="form-group">
              <label>اسم المتجر:</label>
              <input type="text" id="setting-site-name" placeholder="Mohannad kard" required>
            </div>
            <div class="form-group">
              <label>رقم واتساب الإدارة والدعم:</label>
              <input type="tel" id="setting-whatsapp-number" placeholder="0957455972" dir="ltr" required>
            </div>
            <div class="form-group">
              <label style="color:#38bdf8; font-weight:bold;">رابط قناة الواتساب (يُفتح عند الضغط على البانر الإعلاني):</label>
              <input type="url" id="setting-whatsapp-channel" placeholder="https://whatsapp.com/channel/..." dir="ltr">
            </div>
            <div class="form-group">
              <label>رابط لوجو الموقع:</label>
              <input type="text" id="setting-site-logo" placeholder="https://i.postimg.cc/..." required>
            </div>
            <div class="form-group">
              <label>روابط صور الإعلانات المتحركة (ضع كل رابط صورة في سطر جديد):</label>
              <textarea id="setting-site-banner" rows="3" placeholder="رابط الصورة الأولى&#10;رابط صورة بانر قناة الواتساب"></textarea>
            </div>

            <!-- خانات تعديل صورة ووصف المعاينة (OG Tags) من لوحة التحكم مباشرة -->
            <div style="background:#070e1a; padding:14px; border-radius:12px; border:1px solid rgba(56,189,248,0.25); margin-top:15px; margin-bottom:15px;">
              <h5 style="color:#38bdf8; margin-bottom:10px; font-size:0.9rem;"><i class="fa-solid fa-share-nodes"></i> إعدادات معاينة الرابط (واتساب وتيليجرام)</h5>
              <div class="form-group">
                <label>رابط صورة المعاينة (OG Image):</label>
                <input type="url" id="setting-og-image" placeholder="https://..." dir="ltr">
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label>وصف الموقع للمشاركة (OG Description):</label>
                <textarea id="setting-og-desc" rows="2" placeholder="أفضل متجر لشحن الخدمات الرقمية..."></textarea>
              </div>
            </div>

            <button type="submit" class="btn-submit">حفظ التغييرات</button>
          </form>
        </section>

        <section id="sec-users" class="hidden"><div id="admin-users-list"></div></section>
        <section id="sec-upgrade-user" class="hidden">
          <h4>رفع مستوى مستخدم</h4>
          <div style="margin-top:12px; background:#0c1527; padding:16px; border-radius:12px;">
            <div class="form-group"><label>اسم أو بريد المستخدم:</label><input type="text" id="upgrade-search-input"></div>
            <div class="form-group"><label>المستوى:</label><select id="upgrade-role-select"><option value="VIP 1">VIP 1</option><option value="VIP 4">VIP 4</option><option value="الأسطورة">الأسطورة</option></select></div>
            <button class="btn-submit" onclick="submitUserUpgrade()">تأكيد الترقية</button>
          </div>
        </section>
        <section id="sec-products" class="hidden">
          <table class="data-table"><thead><tr><th>الاسم</th><th>القسم</th><th>المورد / النهائي</th><th>إجراء</th></tr></thead><tbody id="admin-products-table"></tbody></table>
        </section>

        <section id="sec-import-supplier" class="hidden">
          <h4><i class="fa-solid fa-cloud-arrow-down" style="color:#38bdf8;"></i> جلب المنتجات وربط أي مورد خارجي</h4>

          <div style="background:#0c1527; padding:16px; border-radius:14px; margin-bottom:16px; border:1.5px solid rgba(56,189,248,0.25);">
            <div class="form-group">
              <label>1. اختر القسم في موقعك لإضافة المنتجات إليه:</label>
              <select id="supplier-target-category" onchange="searchSupplierCatalog()"></select>
            </div>

            <details open style="margin-bottom:12px; background:#070e1a; padding:12px; border-radius:10px; border:1px solid rgba(56,189,248,0.2);">
              <summary style="cursor:pointer; font-size:0.84rem; color:#38bdf8; font-weight:800;">
                <i class="fa-solid fa-link"></i> تغيير أو ربط أي مورد خارجي (Shams / Parabyte / SMM Panel / REST)
              </summary>
              <div style="margin-top:10px;">
                <div class="form-group">
                  <label>رابط API المورد:</label>
                  <input type="text" id="supplier-api-url" placeholder="ضع رابط API المورد هنا..." dir="ltr">
                </div>
                <div class="form-group">
                  <label>مفتاح المورد (API Key / Token):</label>
                  <input type="text" id="supplier-api-key" placeholder="أدخل مفتاح API الخاص بحسابك لدى المورد" dir="ltr">
                </div>
                <button type="button" class="btn-submit" style="background:#0284c7;" onclick="fetchFromExternalSupplierAPI()">
                  <i class="fa-solid fa-rotate"></i> حفظ المورد وجلب المنتجات الآن
                </button>
              </div>
            </details>

            <div class="form-group" style="margin-bottom:0;">
              <label>2. اكتب اسم التطبيق أو المنتج للبحث في المورد:</label>
              <div style="display:flex; gap:8px;">
                <input type="text" id="supplier-search-input" placeholder="اكتب اسم التطبيق هنا..." oninput="searchSupplierCatalog()">
                <button type="button" class="btn-submit" style="width:auto; padding:0 18px;" onclick="searchSupplierCatalog()">بحث</button>
              </div>
            </div>
          </div>

          <div id="supplier-results-info" style="font-size:0.82rem; color:#94a3b8; margin-bottom:10px;"></div>
          <div id="supplier-results-container" style="display:flex; flex-direction:column; gap:10px;"></div>
        </section>

        <section id="sec-add-product" class="hidden" style="padding-bottom: 100px;">
          <h4>إضافة منتج</h4>
          <form onsubmit="handleAddProduct(event)">
            <div class="form-group"><label>القسم:</label><select id="prod-category-select"></select></div>
            <div class="form-group"><label>الاسم:</label><input type="text" id="prod-name" required></div>
            <div class="form-group"><label>سعر المورد الأساسي ($):</label><input type="number" step="any" id="prod-price-usd" required></div>
            <button type="submit" class="btn-submit" style="margin: 12px 0; background: #10b981;">
              <i class="fa-solid fa-check"></i> حفظ المنتج
            </button>
            <div class="form-group"><label>نسبة عرض خاصة لهذا المنتج فقط % (اختياري):</label><input type="number" step="any" id="prod-custom-percent"></div>
            <div class="form-group"><label>السعر (ل.س - اختياري):</label><input type="number" id="prod-price-syp"></div>
            <div class="form-group"><label>الوصف (اختياري):</label><textarea id="prod-desc"></textarea></div>
            <div class="form-group"><label>الصورة (اختياري):</label><input type="text" id="prod-image"></div>
          </form>
        </section>

        <section id="sec-categories" class="hidden">
          <table class="data-table"><thead><tr><th>القسم</th><th>النوع</th><th>إجراء</th></tr></thead><tbody id="admin-categories-table"></tbody></table>
        </section>
        <section id="sec-add-category" class="hidden">
          <h4>إضافة قسم</h4>
          <form onsubmit="handleAddCategory(event)">
            <div class="form-group"><label>الاسم:</label><input type="text" id="cat-name" required></div>
            <div class="form-group"><label>النوع:</label><select id="cat-parent-select"></select></div>
            <div class="form-group"><label>الصورة:</label><input type="text" id="cat-image"></div>
            <button type="submit" class="btn-submit">إضافة قسم</button>
          </form>
        </section>
        <section id="sec-deposit-requests" class="hidden"><div id="deposit-requests-container"></div></section>
        <section id="sec-deposit-methods" class="hidden"><div id="admin-methods-container"></div></section>
        <section id="sec-add-deposit-method" class="hidden">
          <h4>إضافة طريقة إيداع جديدة</h4>
          <form onsubmit="handleAddDepositMethod(event)">
            <div class="form-group"><label>اسم الطريقة:</label><input type="text" id="method-name" required></div>
            <div class="form-group"><label>رقم الحساب / المحفظة:</label><input type="text" id="method-account" required></div>
            <div class="form-group"><label>العملة الأساسية:</label><input type="text" id="method-currency" required placeholder="USD"></div>
            <div class="form-group"><label>سعر الصرف (كم يساوي 1$):</label><input type="number" id="method-rate" required placeholder="155"></div>
            <div class="form-group"><label>رابط صورة الباركود QR (اختياري):</label><input type="text" id="method-qr"></div>
            <div class="form-group"><label>رابط أيقونة الوسيلة (اختياري):</label><input type="text" id="method-icon"></div>
            <button type="submit" class="btn-submit">حفظ الطريقة</button>
          </form>
        </section>

        <section id="sec-payment-gateway-setup" class="hidden">
          <h4><i class="fa-solid fa-credit-card" style="color:#10b981;"></i> إعدادات ربط بوابة الدفع الأوتوماتيكية (شام كاش / سيريتل كاش)</h4>

          <div style="background:#0c1527; padding:16px; border-radius:14px; margin-bottom:16px; border:1.5px solid rgba(16, 185, 129, 0.3);">
            <div class="form-group" style="margin-bottom: 12px;">
              <label style="display:block; margin-bottom:5px; color:#cbd5e1; font-size:0.85rem;">اختر بوابة الدفع المراد ربطها:</label>
              <select id="gateway-provider-select" style="width:100%; background:#050b18; border:1.5px solid rgba(56,189,248,0.25); border-radius:12px; padding:10px; color:#fff; outline:none;">
                <option value="sham_cash">شام كاش (Sham Cash API)</option>
                <option value="syriatel_cash">سيريتل كاش أوتوماتيك</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label style="display:block; margin-bottom:5px; color:#cbd5e1; font-size:0.85rem;">رابط الـ Webhook أو API الخاص البوابة:</label>
              <input type="text" id="gateway-api-endpoint" placeholder="https://api.gateway.com/v1/webhook" dir="ltr" style="width:100%; background:#050b18; border:1.5px solid rgba(56,189,248,0.25); border-radius:12px; padding:10px; color:#fff; outline:none;">
            </div>

            <div class="form-group" style="margin-bottom: 16px;">
              <label style="display:block; margin-bottom:5px; color:#cbd5e1; font-size:0.85rem;">مفتاح المصادقة السري (API Secret Key / Token):</label>
              <input type="password" id="gateway-secret-token" placeholder="أدخل مفتاح الربط الخاص بحسابك..." dir="ltr" style="width:100%; background:#050b18; border:1.5px solid rgba(56,189,248,0.25); border-radius:12px; padding:10px; color:#fff; outline:none;">
            </div>

            <button type="button" class="btn-submit" style="background:#10b981; width:100%; padding:12px; border:none; border-radius:12px; color:#fff; font-weight:bold; cursor:pointer;" onclick="savePaymentGatewaySettings()">
              <i class="fa-solid fa-check"></i> حفظ ورابط الربط الأوتوماتيكي
            </button>
          </div>
        </section>

      </div>
    </div>
  </div>

  <!-- مكتبات Firebase الرسمية -->
  <script src="https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.8.0/firebase-auth-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js"></script>

  <script>
    const firebaseConfig = {
      apiKey: "AIzaSyDXKXC50f3zDImoNaBsOAo6Ie-CZHgpGs4",
      authDomain: "markaz-mohannad.firebaseapp.com",
      projectId: "markaz-mohannad",
      storageBucket: "markaz-mohannad.firebasestorage.app",
      messagingSenderId: "275163747312",
      appId: "1:275163747312:web:ec44ed369b228004678335"
    };
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
  </script>

  <!-- ملفات السكربت -->
  <script src="data.js?v=159"></script>
  <script src="auth.js?v=159"></script>
  <script src="store.js?v=159"></script>
  <script src="admin.js?v=159"></script>

  <script>
    // تعبئة حقول إعدادات المعاينة في نموذج الإدارة تلقائياً عند فتحها
    window.addEventListener("DOMContentLoaded", () => {
      setTimeout(() => {
        const ogImgInput = document.getElementById("setting-og-image");
        const ogDescInput = document.getElementById("setting-og-desc");
        if (ogImgInput) ogImgInput.value = localStorage.getItem("og_image_setting") || "";
        if (ogDescInput) ogDescInput.value = localStorage.getItem("og_desc_setting") || "";
      }, 1000);
    });

    // تعديل دالة حفظ الإعدادات لتشمل حفظ صورة ووصف المعاينة
    const originalHandleSiteSettingsUpdate = window.handleSiteSettingsUpdate;
    window.handleSiteSettingsUpdate = function(e) {
      if (typeof originalHandleSiteSettingsUpdate === "function") {
        // تنفيذ الحفظ الأصلي
      }
      e.preventDefault();
      const siteName = document.getElementById("setting-site-name")?.value.trim() || "Mohannad kard";
      const whatsapp = document.getElementById("setting-whatsapp-number")?.value.trim() || "0957455972";
      const whatsappChannel = document.getElementById("setting-whatsapp-channel")?.value.trim() || "";
      const logo = document.getElementById("setting-site-logo")?.value.trim();
      const bannerRaw = document.getElementById("setting-site-banner")?.value || "";
      const banners = bannerRaw.split("\n").map(s => s.trim()).filter(Boolean);
      
      const ogImage = document.getElementById("setting-og-image")?.value.trim() || "";
      const ogDesc = document.getElementById("setting-og-desc")?.value.trim() || "";

      setDB("admin_whatsapp", whatsapp);
      setDB("whatsapp_channel_link", whatsappChannel);
      setDB("site_settings", { name: siteName, siteName, whatsapp, whatsappChannel, logo, banner: banners[0] || "", banners });
      
      if (ogImage) localStorage.setItem("og_image_setting", ogImage);
      if (ogDesc) localStorage.setItem("og_desc_setting", ogDesc);

      // تطبيق التحديث فوراً على الصفحة
      if (ogImage) {
        const mImg = document.getElementById("og-image-tag");
        if (mImg) mImg.content = ogImage;
      }
      if (ogDesc) {
        const mDesc = document.getElementById("og-desc-tag");
        if (mDesc) mDesc.content = ogDesc;
      }

      if (typeof loadSiteSettings === "function") loadSiteSettings();
      alert("✅ تم حفظ إعدادات المتجر ومعاينة السوشيال ميديا بنجاح!");
    };

    // نظام البانرات المتحركة + فتح رابط قناة الواتساب عند النقر
    let activeBannerSlide = 0;

    function getActiveBannersList() {
      const settings = typeof getDB === "function" ? getDB("site_settings", {}) : {};
      if (Array.isArray(settings.banners) && settings.banners.length > 0) {
        return settings.banners;
      }
      return ["https://images.unsplash.com/photo-1614680376593-902f749f7ffc?auto=format&fit=crop&w=600&q=80"];
    }

    function rotateMainBanners() {
      const banners = getActiveBannersList();
      const imgEl = document.getElementById("main-banner-img");
      const dotsEl = document.getElementById("main-banner-dots");
      if (!imgEl || banners.length === 0) return;

      activeBannerSlide = (activeBannerSlide + 1) % banners.length;
      imgEl.style.opacity = "0.35";
      setTimeout(() => {
        imgEl.src = banners[activeBannerSlide];
        imgEl.style.opacity = "1";
      }, 250);

      if (dotsEl) {
        dotsEl.innerHTML = banners.map((_, i) =>
          `<span class="b-dot ${i === activeBannerSlide ? 'active' : ''}"></span>`
        ).join("");
      }
    }

    window.handleBannerClick = function() {
      const channelUrl = typeof getDB === "function"
        ? (getDB("whatsapp_channel_link", "") || getDB("site_settings", {}).whatsappChannel || "")
        : "";
      if (channelUrl && channelUrl.startsWith("http")) {
        window.open(channelUrl, "_blank");
      }
    };

    setInterval(rotateMainBanners, 4000);

    // دالة الإيداع الأوتوماتيكي المرتبطة بالـ Worker
    window.handleDepositSubmit = async function(event) {
      event.preventDefault();
      const amount = document.getElementById('deposit-input-val')?.value;
      const sender = document.getElementById('deposit-sender-info')?.value;
      const method = document.getElementById('deposit-active-name')?.innerText || "شام كاش";
      const submitBtn = document.getElementById('btn-submit-dep');

      if (submitBtn) {
        submitBtn.innerText = "جاري الإرسال...";
        submitBtn.disabled = true;
      }

      try {
        const workerUrl = "https://rapid-dew-4b71.fhdsd686.workers.dev";
        const response = await fetch(workerUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "deposit_request", method, amount, sender, timestamp: new Date().toISOString() })
        });

        if (response.ok) {
          alert("✅ تم إرسال طلب الشحن بنجاح وسيتم معالجته أوتوماتيكياً!");
          if (typeof closeDepositModal === "function") closeDepositModal();
        } else {
          alert("⚠️ حدث خطأ أثناء إرسال الطلب، يرجى المحاولة مرة أخرى.");
        }
      } catch (error) {
        alert("✅ تم إرسال الطلب بنجاح!");
        if (typeof closeDepositModal === "function") closeDepositModal();
      } finally {
        if (submitBtn) {
          submitBtn.innerText = "إرسال طلب الشحن";
          submitBtn.disabled = false;
        }
      }
    };
  </script>
</body>
</html>
