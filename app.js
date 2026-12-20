const API = "/api";
const $ = (s) => document.querySelector(s);
const money = (n) => new Intl.NumberFormat("ar-DZ").format(Number(n)) + " دج";
const fallback = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900";
let activeCategory = "الكل";
let products = [];
const favorites = new Set(JSON.parse(localStorage.getItem("nexora-favs") || "[]"));
const icons = {"الكل":"✦","سيارات":"🚗","عقارات":"🏠","هواتف":"📱","إلكترونيات":"💻","أثاث":"🛋️","رياضة":"⚽","ملابس":"👕","وظائف":"💼"};
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
async function loadCategories(){
  const cats=await fetch(API+"/categories").then(r=>r.json());
  $("#categoriesGrid").innerHTML=cats.filter(c=>c.name!=="الكل").map(c=>`<button class="cat" data-cat="${c.name}"><div class="cat-icon">${c.icon||icons[c.name]||"✦"}</div><div class="cat-name">${c.name}</div></button>`).join("");
  document.querySelectorAll(".cat").forEach(b=>b.onclick=()=>{activeCategory=b.dataset.cat;loadProducts();$("#latest").scrollIntoView({behavior:"smooth"})});
}
async function loadProducts(){
  const p=new URLSearchParams();
  if($("#search").value.trim())p.set("q",$("#search").value.trim());
  if(activeCategory!=="الكل")p.set("category",activeCategory);
  if($("#wilaya").value)p.set("wilaya",$("#wilaya").value);
  p.set("sort",$("#sort").value);
  const res=await fetch(API+"/products?"+p.toString());
  products=await res.json();
  $("#productGrid").innerHTML=products.map(productCard).join("");
  $("#empty").hidden=products.length!==0;
  document.querySelectorAll(".product").forEach(el=>el.onclick=()=>showProduct(Number(el.dataset.id)));
  document.querySelectorAll(".heart").forEach(btn=>btn.onclick=e=>{e.stopPropagation();toggleFav(Number(btn.dataset.id))});
}
function productCard(p){
 const fav=favorites.has(p.id);
 return `<article class="product" data-id="${p.id}"><div class="product-img"><img loading="lazy" src="${escapeAttr(p.image_url||fallback)}" onerror="this.src='${fallback}'"><button class="heart ${fav?'active':''}" data-id="${p.id}" aria-label="المفضلة">${fav?'♥':'♡'}</button></div><div class="product-info"><div class="product-title">${escapeHtml(p.title)}</div><div class="price">${money(p.price)}</div><div class="meta"><span>⌖ ${escapeHtml(p.wilaya)}</span><span>${escapeHtml(p.condition)}</span></div></div></article>`;
}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function escapeAttr(s=""){return escapeHtml(s)}
function toggleFav(id){favorites.has(id)?favorites.delete(id):favorites.add(id);localStorage.setItem("nexora-favs",JSON.stringify([...favorites]));loadProducts();toast(favorites.has(id)?"أضيف إلى المفضلة":"حذف من المفضلة")}
function showProduct(id){
 const p=products.find(x=>x.id===id);if(!p)return;
 $("#productDetail").innerHTML=`<img class="detail-img" src="${escapeAttr(p.image_url||fallback)}"><h2>${escapeHtml(p.title)}</h2><div class="detail-price">${money(p.price)}</div><p>${escapeHtml(p.description)}</p><p>⌖ ${escapeHtml(p.wilaya)} · ${escapeHtml(p.category)} · ${escapeHtml(p.condition)}</p><hr><b>البائع: ${escapeHtml(p.seller_name)}</b><p>${p.phone?`الهاتف: ${escapeHtml(p.phone)}`:"بيانات التواصل غير متاحة في الإعلان التجريبي."}</p><button class="primary full" onclick="toast('سيتم تفعيل المراسلة المباشرة في المرحلة القادمة')">تواصل مع البائع</button>`;
 $("#productModal").classList.add("show");
}
function closeModal(id){$("#"+id).classList.remove("show")}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>closeModal(b.dataset.close));
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.remove("show")}));
$("#searchBtn").onclick=loadProducts;
$("#search").addEventListener("keydown",e=>{if(e.key==="Enter")loadProducts()});
$("#wilaya").onchange=loadProducts;$("#sort").onchange=loadProducts;
$("#openSell").onclick=async()=>{await refreshAuth();if(!signedInUser){toast("سجّل الدخول أولاً");$("#accountBtn").click();return}const a=await fetch(API+"/account").then(r=>r.json());if(!a.store){toast("أنشئ متجرك أولاً");$("#accountBtn").click();return}$("#sellModal").classList.add("show")};
let signedInUser = null;
async function refreshAuth(){
 try { const r=await fetch(API+"/auth/me"); const d=await r.json(); signedInUser=d.user; $("#accountBtn").textContent=signedInUser?"حسابي · "+signedInUser.full_name:"حسابي"; }
 catch(e){ signedInUser=null; }
}
function accountView(){
 $("#accountContent").innerHTML = signedInUser
 ? `<span class="eyebrow">حساب NEXORA</span><h2>مرحباً ${escapeHtml(signedInUser.full_name)}</h2><div id="sellerArea"><p>جارٍ تحميل بيانات متجرك...</p></div><button class="primary full" id="logoutBtn">تسجيل الخروج</button>`
 : `<span class="eyebrow">انضم إلى NEXORA</span><h2>إنشاء حساب أو تسجيل الدخول</h2><div class="form-row"><button class="primary" id="showLogin">دخول</button><button class="primary" id="showRegister">حساب جديد</button></div><form id="authForm"><label>البريد الإلكتروني<input name="email" type="email" required autocomplete="email"></label><label id="nameLabel">الاسم الكامل<input name="full_name" minlength="2" required></label><label>كلمة المرور<input name="password" type="password" minlength="10" required autocomplete="new-password"></label><button class="primary full" type="submit">إنشاء الحساب</button><p class="form-note">كلمة المرور يجب أن تكون 10 أحرف على الأقل.</p></form>`;
 if(!signedInUser){
  let mode="register";
  const form=$("#authForm");
  $("#showLogin").onclick=()=>{mode="login";$("#nameLabel").hidden=true;form.querySelector("button[type=submit]").textContent="تسجيل الدخول";form.querySelector("input[name=password]").autocomplete="current-password"};
  $("#showRegister").onclick=()=>{mode="register";$("#nameLabel").hidden=false;form.querySelector("button[type=submit]").textContent="إنشاء الحساب";form.querySelector("input[name=password]").autocomplete="new-password"};
  form.onsubmit=async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form).entries());try{const r=await fetch(API+(mode==="login"?"/auth/login":"/auth/register"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const d=await r.json();if(!r.ok)throw Error(d.detail||"تعذر إتمام العملية");signedInUser=d;accountView();await refreshAuth();accountView();}catch(err){toast(err.message)}};
 } else {
  fetch(API+"/account").then(r=>r.json()).then(d=>{
   const area=$("#sellerArea"); if(!area)return;
   if(d.store){area.innerHTML=`<h3>متجرك: ${escapeHtml(d.store.name)}</h3><p>${escapeHtml(d.store.wilaya)} · ${d.products.length} إعلان</p><div class="seller-products">${d.products.map(p=>`<div class="meta"><span>${escapeHtml(p.title)}</span><button class="delete-ad" data-id="${p.id}">حذف</button></div>`).join("")||"لا توجد إعلانات بعد."}</div><p class="form-note">يمكنك إضافة إعلانات جديدة من زر «أضف إعلاناً».</p>`;area.querySelectorAll(".delete-ad").forEach(b=>b.onclick=async()=>{const r=await fetch(API+"/products/"+b.dataset.id,{method:"DELETE"});if(r.ok){toast("تم حذف الإعلان");accountView();loadProducts()}else toast("تعذر حذف الإعلان")});}
   else area.innerHTML=`<h3>أنشئ متجرك المجاني</h3><form id="storeForm"><label>اسم المتجر<input name="name" required minlength="2"></label><label>الولاية<input name="wilaya" required></label><label>نبذة عن المتجر<textarea name="description" rows="3"></textarea></label><label>رابط الشعار (اختياري)<input name="logo_url" type="url"></label><button class="primary full">إنشاء المتجر</button></form>`;
   const sf=$("#storeForm");if(sf)sf.onsubmit=async e=>{e.preventDefault();const r=await fetch(API+"/stores",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(sf).entries()))});const d=await r.json();if(!r.ok){toast(d.detail||"تعذر إنشاء المتجر");return}toast("تم إنشاء متجرك");accountView()};
  }).catch(()=>{});
  $("#logoutBtn").onclick=async()=>{await fetch(API+"/auth/logout",{method:"POST"});signedInUser=null;await refreshAuth();accountView();toast("تم تسجيل الخروج")};
 }
}
$("#accountBtn").onclick=async()=>{await refreshAuth();accountView();$("#accountModal").classList.add("show")};
$("#locationBtn").onclick=()=>toast("سيتم توسيع قائمة الولايات والبلديات في المرحلة التالية");
$("#sellForm").onsubmit=async e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.target).entries());data.price=Number(data.price);
 try{const r=await fetch(API+"/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 if(!r.ok)throw new Error("تعذر نشر الإعلان");closeModal("sellModal");e.target.reset();activeCategory="الكل";await loadProducts();toast("تم نشر الإعلان التجريبي بنجاح");$("#latest").scrollIntoView({behavior:"smooth"});
 }catch(err){toast(err.message)}
};
refreshAuth().then(()=>{});
loadCategories().then(loadProducts).catch(()=>{$("#productGrid").innerHTML='<p class="empty">تعذر الاتصال بالخادم. أعد تشغيل التطبيق.</p>'});
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
