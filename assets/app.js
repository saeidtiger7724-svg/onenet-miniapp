(() => {
  "use strict";
  const cfg = window.ONENET_CONFIG || {};
  const API = String(cfg.API_BASE || "").replace(/\/$/, "");
  const tg = window.Telegram?.WebApp;
  const state = {token:null,user:null,products:[],filter:"all",views:["home","catalog","services","orders","wallet","support","profile","admin"]};
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => Number(n || 0).toLocaleString("fa-IR");
  const unwrap = x => Array.isArray(x) ? x : (x?.items || x?.products || x?.orders || x?.services || x?.transactions || x?.data || []);
  function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2800)}
  function show(view){
    if(!state.views.includes(view)) return;
    document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===view+"View"));
    document.querySelectorAll(".nav-item").forEach(v=>v.classList.toggle("active",v.dataset.go===view));
    if(view==="catalog") loadCatalog();
    if(view==="services") loadServices();
    if(view==="orders") loadOrders();
    if(view==="wallet") loadWallet();
    if(view==="admin") loadAdmin();
    if(view==="support") loadSupport();
    window.scrollTo({top:0,behavior:"smooth"});
  }
  async function api(path, options={}){
    if(!API) throw new Error("نشانی عمومی API هنوز در تنظیمات پروژه ثبت نشده است.");
    if(!state.token && !path.startsWith("/auth/")) throw new Error("ابتدا Mini App را از داخل ربات OneNet باز کنید.");
    const headers={...(options.headers||{})};
    if(state.token) headers.Authorization="Bearer "+state.token;
    if(options.body) headers["Content-Type"]="application/json";
    const res=await fetch(API+path,{...options,headers});
    const data=await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(data.detail || data.message || "خطا در ارتباط با سرور");
    return data;
  }
  function setText(id,val){if($(id)) $(id).textContent=val ?? "—"}
  function applyUser(user){
    state.user=user||{};
    const name=user?.first_name || user?.name || user?.username || "کاربر عزیز";
    setText("userName",name);setText("profileName",name);
    const letter=(name.trim()[0]||"U").toUpperCase();
    setText("avatarLetter",letter);setText("profileLetter",letter);
    setText("telegramId",user?.telegram_id ? "شناسه تلگرام: "+user.telegram_id : "شناسه تلگرام");
    setText("profileUsername",user?.username ? "@"+user.username : "—");
    setText("userRole",user?.role || "customer");
  }
  async function authenticate(){
    if(!tg){toast("این برنامه باید از داخل ربات تلگرام OneNet باز شود.");return}
    tg.ready();tg.expand();
    const initData=tg.initData;
    if(!initData){toast("اطلاعات ورود تلگرام دریافت نشد؛ Mini App را دوباره باز کنید.");return}
    try{
      const data=await api("/auth/telegram",{method:"POST",headers:{"X-Telegram-Init-Data":initData}});
      state.token=data.access_token || data.token;
      applyUser(data.user || data.profile || {});
      await Promise.all([loadDashboard(),loadCatalog()]);
      if(["owner","admin"].includes(state.user?.role)) {
        const nav=document.createElement("button");nav.className="nav-item";nav.dataset.go="admin";nav.innerHTML="<span>⌘</span><small>مدیریت</small>";document.querySelector(".bottom-nav").append(nav);
      }
    }catch(e){toast(e.message)}
  }
  async function loadDashboard(){
    try{
      const d=await api("/me/dashboard");
      const balance=d.wallet_balance ?? d.balance ?? d.wallet?.balance;
      if(balance!==undefined){setText("walletBalance",money(balance));setText("walletPageBalance",money(balance)+" تومان")}
      const orders=unwrap(d.recent_orders || d.orders || []);
      renderOrders(orders.slice(0,3),"recentOrders");
    }catch(e){if(API)toast(e.message)}
  }
  function renderProducts(items){
    const root=$("productList");
    const filtered=items.filter(p=>state.filter==="all" || String(p.category||"").toLowerCase().includes(state.filter));
    if(!filtered.length){root.innerHTML='<div class="empty-state">در حال حاضر محصول فعالی برای نمایش وجود ندارد.</div>';return}
    root.innerHTML=filtered.map(p=>'<article class="product-card"><div class="product-top"><div><div class="product-title">'+esc(p.name||"سرویس OneNet")+'</div><div class="product-desc">'+esc(p.description||p.category||"سرویس اتصال امن")+'</div></div><div class="product-price">'+money(p.effective_price ?? p.price ?? p.retail_price)+' <small>تومان</small></div></div><div class="product-meta"><span>'+esc(p.duration_days ? p.duration_days+" روز" : p.delivery_type || "تحویل آنلاین")+'</span><button class="small-btn" data-product="'+esc(p.id)+'">جزئیات و خرید</button></div></article>').join("");
    root.querySelectorAll("[data-product]").forEach(b=>b.addEventListener("click",()=>toast("فرآیند ثبت سفارش هنوز در API فعال نشده است.")));
  }
  async function loadCatalog(){
    if(!API){$("productList").innerHTML='<div class="empty-state">اتصال API پس از آماده‌شدن نشانی عمومی امن فعال می‌شود.</div>';return}
    try{const d=await api("/catalog/products");state.products=unwrap(d);renderProducts(state.products)}catch(e){$("productList").innerHTML='<div class="empty-state">'+esc(e.message)+'</div>'}
  }
  function renderOrders(items,target="ordersList"){
    const root=$(target);if(!root)return;
    if(!items?.length){root.innerHTML='<div class="empty-state">هنوز سفارشی برای نمایش وجود ندارد.</div>';return}
    root.innerHTML=items.map(o=>'<article class="list-card"><div><b>'+esc(o.product_name||o.product||("سفارش "+(o.public_id||o.id||"")))+'</b><small>'+esc(o.created_at||o.date||"")+' · '+money(o.total_amount||o.amount||0)+' تومان</small></div><span class="state-tag">'+esc(o.status||"ثبت‌شده")+'</span></article>').join("");
  }
  async function loadOrders(){if(!API)return;try{const d=await api("/me/orders");renderOrders(unwrap(d))}catch(e){$("ordersList").innerHTML='<div class="empty-state">'+esc(e.message)+'</div>'}}
  async function loadServices(){
    if(!API)return;
    try{const d=await api("/me/services"),items=unwrap(d),root=$("servicesList");
      if(!items.length){root.innerHTML='<div class="empty-state">سرویس فعالی ثبت نشده است.</div>';return}
      root.innerHTML=items.map(s=>'<article class="list-card"><div><b>'+esc(s.product_name_snapshot||s.product_name||"سرویس OneNet")+'</b><small>'+esc(s.expires_at||s.subscription_url||"اطلاعات اتصال")+'</small></div><span class="state-tag">'+esc(s.status||"active")+'</span></article>').join("");
    }catch(e){$("servicesList").innerHTML='<div class="empty-state">'+esc(e.message)+'</div>'}
  }
  async function loadWallet(){
    if(!API)return;
    try{const d=await api("/me/wallet");const balance=d.balance ?? d.wallet?.balance;if(balance!==undefined){setText("walletBalance",money(balance));setText("walletPageBalance",money(balance)+" تومان")}
      const items=unwrap(d),root=$("transactionsList");
      if(!items.length){root.innerHTML='<div class="empty-state">تراکنشی برای نمایش وجود ندارد.</div>';return}
      root.innerHTML=items.map(t=>'<article class="list-card"><div><b>'+esc(t.description||t.transaction_type||"تراکنش")+'</b><small>'+esc(t.created_at||"")+'</small></div><b>'+money(t.amount)+' تومان</b></article>').join("");
    }catch(e){$("transactionsList").innerHTML='<div class="empty-state">'+esc(e.message)+'</div>'}
  }
  async function loadSupport(){
    if(!API)return;
    try{await api("/me/support/threads");}catch(e){toast(e.message)}
  }
  async function loadAdmin(){
    if(!API)return;
    try{const d=await api("/admin/dashboard");const root=$("adminStats");const vals=[["کاربران",d.users_count??d.total_users],["سفارش‌ها",d.orders_count??d.total_orders],["در انتظار بررسی",d.pending_orders??d.pending_count]];
      root.innerHTML=vals.map(([label,val])=>'<div class="stat-card"><small>'+esc(label)+'</small><strong>'+esc(val??"—")+'</strong></div>').join("");
    }catch(e){toast(e.message)}
  }
  document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b)show(b.dataset.go)});
  document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{state.filter=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("selected",x===b));renderProducts(state.products)}));
  $("profileBtn").addEventListener("click",()=>show("profile"));
  $("supportStart").addEventListener("click",()=>toast("بخش گفت‌وگوی پشتیبانی در مرحله بعد تکمیل می‌شود."));
  if(tg){tg.setHeaderColor("#071426");tg.setBackgroundColor("#071426");}
  if(API) authenticate(); else {if(tg){tg.ready();tg.expand()} $("productList").innerHTML='<div class="empty-state">رابط کاربری آماده است. برای اتصال زنده، نشانی API اختصاصی OneNet باید تنظیم شود.</div>';}
})();