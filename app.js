/* ===== PENGATURAN (cadangan; nilai toko diambil dari tabel shop_settings jika Supabase tersambung) ===== */
const CONFIG = {
  name: "Pecel Lele Contoh",
  tagline: "Lele, ayam, tempe, tahu, terong, dan sambel yang bikin nambah.",
  open: true,
  qrisImage: "Assets/qris.png",
  qrisFallback: "Assets/qris-placeholder.svg",
  wa: ""                          // nomor WhatsApp toko, format 62812xxxx
};
const SUPABASE_URL = "https://pbesagueevzmypgrisry.supabase.co";
const SUPABASE_KEY = "sb_publishable_KD8AgqCeySDrb7oxVWBi6w_2CxO_fFL";   // kunci publik (publishable), aman di frontend

/* ===== MENU CADANGAN (dipakai kalau Supabase tidak tersambung) ===== */
const MENU = [
  {id:"m1",cat:"Lauk",name:"Lele Goreng",desc:"Lele segar goreng garing, kriuk sampai tulang.",price:15000,art:"lele"},
  {id:"m2",cat:"Lauk",name:"Ayam Goreng",desc:"Ayam kampung goreng bumbu kuning.",price:18000,art:"ayam"},
  {id:"m3",cat:"Lauk",name:"Tempe Goreng",desc:"Tempe tipis goreng renyah.",price:3000,art:"tempe"},
  {id:"m4",cat:"Lauk",name:"Tahu Goreng",desc:"Tahu goreng isi, hangat dari wajan.",price:3000,art:"tahu"},
  {id:"m5",cat:"Lauk",name:"Terong Goreng",desc:"Terong goreng, bisa dipenyet dengan sambel.",price:5000,art:"terong",habis:true},
  {id:"m6",cat:"Pelengkap",name:"Sambel Terasi",desc:"Sambel terasi pedas segar, porsi tambahan.",price:2000,art:"sambel"},
  {id:"m7",cat:"Pelengkap",name:"Nasi Putih",desc:"Nasi hangat satu porsi.",price:5000,art:"nasi"},
  {id:"m8",cat:"Minuman",name:"Es Teh Manis",desc:"Teh seduh, gula, es batu.",price:4000,art:"teh"},
  {id:"m9",cat:"Minuman",name:"Es Jeruk",desc:"Jeruk peras segar.",price:7000,art:"jeruk"}
];

/* ===== LAPISAN DATA ===== */
let sb = null;
try{ if(window.supabase) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:false}}); }catch(e){}
let online = false;

async function loadMenu(){
  if(!sb) return MENU;
  try{
    const [m,s] = await Promise.all([
      sb.from("menu_items").select("id,cat,name,descr,price,art,emoji,img,sold_out,sort").eq("active",true).order("sort"),
      sb.from("shop_settings").select("value").eq("key","shop").maybeSingle()
    ]);
    if(m.error) throw m.error;
    if(s.data && s.data.value){const v=s.data.value;
      if(v.name)CONFIG.name=v.name;if(v.tagline!=null)CONFIG.tagline=v.tagline;if(typeof v.open==="boolean")CONFIG.open=v.open;
      if(v.wa)CONFIG.wa=String(v.wa).replace(/\D/g,"");if(v.qris_image)CONFIG.qrisImage=v.qris_image;}
    online = true;
    return m.data.map(r=>({id:r.id,cat:r.cat,name:r.name,desc:r.descr,price:r.price,art:r.art,emoji:r.emoji,img:r.img,habis:r.sold_out}));
  }catch(e){ return MENU; }
}
async function submitOrder(o){
  if(!sb || !online){ return {ok:true, code:"A"+String(new Date().getDate()).padStart(2,"0")+"-"+(Math.floor(Math.random()*900)+100), total:o.total, demo:true}; }
  const {data,error} = await sb.rpc("place_order",{p_name:o.who,p_note:o.note,p_items:o.lines.map(l=>({id:l.id,qty:l.qty}))});
  if(error) return {ok:false, message:error.message};
  return {ok:true, code:data.code, total:data.total};
}

/* ===== ALAT BANTU ===== */
const $ = s => document.querySelector(s);
const rp = n => "Rp " + Number(n).toLocaleString("id-ID");
function mk(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function btn(label,cls,fn,aria){const b=mk("button",cls,label);b.type="button";if(aria)b.setAttribute("aria-label",aria);b.addEventListener("click",fn);return b;}
const NS="http://www.w3.org/2000/svg", ARTS=["lele","ayam","tempe","tahu","terong","sambel","nasi","teh","jeruk"];
function art(key){
  if(!ARTS.includes(key))return null;
  const s=document.createElementNS(NS,"svg"),u=document.createElementNS(NS,"use");
  u.setAttribute("href","#art-"+key);s.appendChild(u);s.setAttribute("aria-hidden","true");return s;
}
let toastT;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2400);}

/* ===== STATE ===== */
let items=[];const cart={};const form={who:"",note:""};let order=null;
try{const s=JSON.parse(localStorage.getItem("cart")||"{}");if(s&&typeof s==="object")Object.assign(cart,s);const f=JSON.parse(localStorage.getItem("who")||"null");if(typeof f==="string")form.who=f;}catch(e){}
function saveCart(){try{localStorage.setItem("cart",JSON.stringify(cart));localStorage.setItem("who",JSON.stringify(form.who));}catch(e){}}
const byId=id=>items.find(x=>x.id===id);
function lines(){return Object.keys(cart).map(id=>({it:byId(id),qty:cart[id]})).filter(l=>l.it&&l.qty>0&&!l.it.habis);}
const count=()=>lines().reduce((a,l)=>a+l.qty,0), total=()=>lines().reduce((a,l)=>a+l.qty*l.it.price,0);
function setQty(id,q){if(q<=0)delete cart[id];else cart[id]=Math.min(q,50);saveCart();refresh();}

/* ===== MENU ===== */
function renderMenu(){
  const main=$("#menu"),cats=$("#cats");main.replaceChildren();cats.replaceChildren();
  const groups=[];items.forEach(it=>{let g=groups.find(x=>x.name===it.cat);if(!g)groups.push(g={name:it.cat,list:[]});g.list.push(it);});
  if(!groups.length){main.appendChild(mk("p","loading","Menu belum tersedia."));return;}
  groups.forEach((g,i)=>{
    const id="cat-"+i;
    const c=btn(g.name,"cat",()=>document.getElementById(id).scrollIntoView({behavior:"smooth",block:"start"}));c.dataset.target=id;cats.appendChild(c);
    const sec=mk("section","sec");sec.id=id;
    const h=mk("h2");const ic=art(g.list[0].art);if(ic)h.appendChild(ic);h.appendChild(document.createTextNode(g.name));sec.appendChild(h);
    const wrap=mk("div","items");
    g.list.forEach(it=>{
      const card=mk("article","item"+(it.habis?" out":""));card.dataset.id=it.id;
      const th=mk("div","thumb");
      if(it.img){const im=document.createElement("img");im.src=it.img;im.alt="";im.loading="lazy";th.appendChild(im);}
      else{const a=art(it.art);if(a)th.appendChild(a);else th.textContent=it.emoji||"🍽️";}
      const info=mk("div","info");info.append(mk("b","",it.name));if(it.desc)info.append(mk("small","",it.desc));info.append(mk("span","price",it.habis?"Habis":rp(it.price)));
      card.append(th,info);wrap.appendChild(card);
    });
    sec.appendChild(wrap);main.appendChild(sec);
  });
  observeCats();refresh();
}
function stepper(id,qty){
  const s=mk("div","step");
  s.append(btn("−","",()=>setQty(id,(cart[id]||0)-1),"Kurangi"),mk("span","",String(qty)),btn("+","",()=>setQty(id,(cart[id]||0)+1),"Tambah"));return s;
}
function refreshCards(){
  document.querySelectorAll(".item").forEach(card=>{
    const id=card.dataset.id,it=byId(id),q=cart[id]||0;
    const old=card.querySelector(".add,.step");if(old)old.remove();
    card.appendChild(it.habis||!CONFIG.open?Object.assign(mk("button","add",it.habis?"Habis":"Tutup"),{disabled:true}):q>0?stepper(id,q):btn("Tambah","add",()=>setQty(id,1),"Tambah "+it.name));
  });
}
let io;
function observeCats(){
  if(io)io.disconnect();const chips=[...document.querySelectorAll(".cat")];
  io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){chips.forEach(c=>c.setAttribute("aria-current",c.dataset.target===e.target.id?"true":"false"));
    const a=chips.find(c=>c.dataset.target===e.target.id);if(a)a.scrollIntoView({inline:"center",block:"nearest"});}});},{rootMargin:"-80px 0px -65% 0px"});
  document.querySelectorAll(".sec").forEach(s=>io.observe(s));if(chips[0])chips[0].setAttribute("aria-current","true");
}

/* ===== BAR KERANJANG ===== */
function refreshBar(){const n=count();$("#bar").hidden=n===0;$("#barCount").textContent=String(n);$("#barTotal").textContent=rp(total());}
function refresh(){refreshCards();refreshBar();if($("#sheet").open&&view==="cart")renderCart();}

/* ===== SHEET: pesanan -> bayar -> selesai ===== */
let view="cart";const sheet=$("#sheet"),body=$("#sheetBody");
function openSheet(v){view=v;if(!sheet.open)sheet.showModal();render();}
function render(){({cart:renderCart,pay:renderPay,done:renderDone})[view]();}
function setTitle(t){$("#sheetTitle").textContent=t;}

function renderCart(){
  setTitle("Pesanan kamu");body.replaceChildren();const ls=lines();
  if(!ls.length){body.append(mk("p","empty","Belum ada pesanan."),btn("Kembali ke menu","cta ghost",()=>sheet.close()));return;}
  ls.forEach(({it,qty})=>{const row=mk("div","line");row.append(mk("b","",it.name),stepper(it.id,qty),mk("span","sub",qty+" × "+rp(it.price)+" = "+rp(qty*it.price)));body.appendChild(row);});
  const f=mk("label","field");f.append(mk("span","","Nama kamu"));
  const i=document.createElement("input");i.type="text";i.maxLength=40;i.placeholder="Contoh: Budi";i.value=form.who;i.autocomplete="name";
  i.addEventListener("input",()=>{form.who=i.value;saveCart();});f.appendChild(i);body.appendChild(f);
  const f2=mk("label","field");f2.append(mk("span","","Catatan (opsional)"));
  const t=document.createElement("textarea");t.maxLength=200;t.placeholder="Contoh: sambel dipisah, tanpa pedas";t.value=form.note;t.addEventListener("input",()=>form.note=t.value);f2.appendChild(t);body.appendChild(f2);
  const tot=mk("div","total");tot.append(mk("span","","Total"),mk("strong","",rp(total())));body.appendChild(tot);
  body.appendChild(btn("Lanjut bayar","cta",()=>{
    if(!form.who.trim()){toast("Isi namamu dulu.");const i=body.querySelector("input");if(i)i.focus();return;}
    order={who:form.who.trim(),note:form.note.trim(),total:total(),lines:lines().map(l=>({id:l.it.id,name:l.it.name,qty:l.qty,price:l.it.price}))};
    openSheet("pay");
  }));
}

function renderPay(){
  setTitle("Bayar");body.replaceChildren();const p=mk("div","pay");
  p.append(mk("p","note","Total yang harus dibayar"),mk("div","big",rp(order.total)),mk("p","note","Scan QRIS di bawah, lalu masukkan nominal sesuai total."));
  const qr=mk("div","qr");const im=document.createElement("img");im.alt="QRIS pembayaran";im.src=CONFIG.qrisImage;
  im.onerror=()=>{im.onerror=null;im.src=CONFIG.qrisFallback;};qr.appendChild(im);p.appendChild(qr);
  p.append(btn("Salin nominal","cta ghost",async()=>{try{await navigator.clipboard.writeText(String(order.total));toast("Nominal disalin.");}catch(e){toast("Ketik manual: "+order.total);}}));
  const ol=mk("ol","steps");["Buka e-wallet atau m-banking, pilih Scan / Bayar QR.","Masukkan nominal "+rp(order.total)+" lalu konfirmasi.","Setelah berhasil, tekan \"Saya sudah bayar\"."].forEach(s=>ol.appendChild(mk("li","",s)));p.appendChild(ol);
  const done=btn("Saya sudah bayar","cta",async()=>{
    done.disabled=true;done.textContent="Mengirim…";
    try{const r=await submitOrder(order);if(!r.ok)throw new Error(r.message||"gagal");
      order.code=r.code;order.serverTotal=r.total;order.demo=!!r.demo;view="done";render();}
    catch(e){done.disabled=false;done.textContent="Saya sudah bayar";toast(/tersedia/i.test(e.message||"")?"Ada menu yang habis. Periksa pesananmu.":"Gagal mengirim, coba lagi.");}
  });
  p.append(done,btn("Kembali ke pesanan","cta ghost",()=>openSheet("cart")));body.appendChild(p);
}

function renderDone(){
  setTitle("Pesanan diterima");body.replaceChildren();const p=mk("div","pay");
  p.append(mk("div","ok","✓"),mk("span","code","Pesanan "+order.code),mk("p","note","Tunjukkan layar ini ke penjual. Pesananmu sedang disiapkan."));
  const rc=mk("div","recap");
  order.lines.forEach(l=>{const d=mk("div");d.append(mk("span","",l.qty+" × "+l.name),mk("span","",rp(l.qty*l.price)));rc.appendChild(d);});
  const t=mk("div");t.append(mk("span","","Total"),mk("span","",rp(order.serverTotal!=null?order.serverTotal:order.total)));rc.appendChild(t);p.appendChild(rc);
  if(order.serverTotal!=null&&order.serverTotal!==order.total)p.appendChild(mk("p","warn","Harga menu berubah. Total yang benar "+rp(order.serverTotal)+". Hubungi penjual kalau nominal yang kamu bayar berbeda."));
  if(order.demo)p.appendChild(mk("p","warn","Mode contoh: pesanan belum tersimpan di server."));
  if(CONFIG.wa){
    const txt="Pesanan "+order.code+" ("+order.who+")\n"+order.lines.map(l=>l.qty+"x "+l.name).join("\n")+"\nTotal "+rp(order.serverTotal!=null?order.serverTotal:order.total)+(order.note?"\nCatatan: "+order.note:"");
    const a=mk("a","cta ghost","Kirim ke WhatsApp penjual");a.href="https://wa.me/"+CONFIG.wa+"?text="+encodeURIComponent(txt);a.target="_blank";a.rel="noopener";p.appendChild(a);
  }
  p.appendChild(btn("Pesan lagi","cta",()=>{Object.keys(cart).forEach(k=>delete cart[k]);form.note="";saveCart();order=null;sheet.close();refresh();}));
  body.appendChild(p);
}

/* ===== MULAI ===== */
$("#barBtn").addEventListener("click",()=>openSheet("cart"));
$("#sheetClose").addEventListener("click",()=>sheet.close());
sheet.addEventListener("click",e=>{if(e.target===sheet)sheet.close();});
function applyShop(){
  $("#shopName").textContent=CONFIG.name;$("#shopTag").textContent=CONFIG.tagline;document.title=CONFIG.name+" - Menu";
  const o=$("#shopOpen");o.textContent=CONFIG.open?"Buka":"Tutup";o.classList.toggle("closed",!CONFIG.open);
}
(async function init(){
  applyShop();
  try{items=await loadMenu();}catch(e){$("#loading").textContent="Menu belum bisa dimuat. Coba muat ulang.";return;}
  applyShop();Object.keys(cart).forEach(id=>{if(!byId(id))delete cart[id];});renderMenu();
})();
