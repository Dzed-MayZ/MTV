/* ===== PENGATURAN TOKO (ubah di sini) ===== */
const CONFIG = {
  name: "Warung Contoh",
  tagline: "Masakan rumahan, siap diantar ke meja.",
  open: true,                    // tampilkan label Buka / Tutup
  qrisImage: "Assets/qris.png",  // taruh gambar QRIS tokomu di sini
  qrisFallback: "Assets/qris-placeholder.svg",
  wa: "",                        // nomor WhatsApp toko, format 62812xxxx (kosong = tombol WA disembunyikan)
  askTable: true                 // tanyakan nomor meja / nama
};

/* ===== DATA MENU (nanti diganti dari Supabase lewat loadMenu) ===== */
const MENU = [
  {id:"m1", cat:"Makanan", name:"Nasi Ayam Goreng", desc:"Ayam goreng, nasi, lalapan, sambal.", price:22000, emoji:"🍗"},
  {id:"m2", cat:"Makanan", name:"Nasi Rames", desc:"Nasi dengan tiga lauk pilihan hari ini.", price:18000, emoji:"🍛"},
  {id:"m3", cat:"Makanan", name:"Mie Goreng Jawa", desc:"Mie bakso, sayur, telur, acar.", price:17000, emoji:"🍜"},
  {id:"m4", cat:"Makanan", name:"Soto Ayam", desc:"Kuah bening, suwiran ayam, koya.", price:16000, emoji:"🥣"},
  {id:"m5", cat:"Makanan", name:"Nasi Goreng Telur", desc:"Nasi goreng bumbu rumahan, telur mata sapi.", price:16000, emoji:"🍳", habis:true},
  {id:"d1", cat:"Minuman", name:"Es Teh Manis", desc:"Teh seduh, gula, es batu.", price:5000, emoji:"🧋"},
  {id:"d2", cat:"Minuman", name:"Es Jeruk", desc:"Jeruk peras segar.", price:8000, emoji:"🍊"},
  {id:"d3", cat:"Minuman", name:"Kopi Susu Gula Aren", desc:"Espresso, susu, gula aren.", price:15000, emoji:"☕"},
  {id:"d4", cat:"Minuman", name:"Air Mineral", desc:"Botol 600 ml.", price:4000, emoji:"💧"},
  {id:"s1", cat:"Camilan", name:"Pisang Goreng", desc:"Pisang kepok, 5 potong.", price:10000, emoji:"🍌"},
  {id:"s2", cat:"Camilan", name:"Tahu Crispy", desc:"Tahu goreng tepung, cabai rawit.", price:8000, emoji:"🥟"},
  {id:"s3", cat:"Camilan", name:"Kentang Goreng", desc:"Kentang goreng, saus sambal.", price:12000, emoji:"🍟"}
];

/* ===== LAPISAN DATA: ganti isi fungsi ini saat Supabase siap ===== */
async function loadMenu(){
  // Nanti: const {data} = await supabase.from("menu_items").select("*").order("sort"); return data;
  return MENU;
}
async function submitOrder(order){
  // Nanti: await supabase.from("orders").insert(order); lalu kembalikan kode dari server.
  return {ok:true, code:order.code};
}

/* ===== ALAT BANTU ===== */
const $ = s => document.querySelector(s);
const rp = n => "Rp " + Number(n).toLocaleString("id-ID");
function mk(tag, cls, text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function btn(label, cls, fn, aria){const b=mk("button",cls,label);b.type="button";if(aria)b.setAttribute("aria-label",aria);b.addEventListener("click",fn);return b;}
let toastT;
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2200);}

/* ===== STATE ===== */
let items = [];
const cart = {};      // id -> jumlah
const form = {who:"", note:""};
let order = null;     // dibuat saat masuk halaman bayar
try{const s=JSON.parse(localStorage.getItem("cart")||"{}");if(s&&typeof s==="object")Object.assign(cart,s);}catch(e){}
function saveCart(){try{localStorage.setItem("cart",JSON.stringify(cart));}catch(e){}}
const byId = id => items.find(x=>x.id===id);
function lines(){return Object.keys(cart).map(id=>({it:byId(id),qty:cart[id]})).filter(l=>l.it&&l.qty>0&&!l.it.habis);}
const count = () => lines().reduce((a,l)=>a+l.qty,0);
const total = () => lines().reduce((a,l)=>a+l.qty*l.it.price,0);
function setQty(id,q){if(q<=0)delete cart[id];else cart[id]=Math.min(q,99);saveCart();refresh();}

/* ===== MENU ===== */
function renderMenu(){
  const main=$("#menu"), cats=$("#cats");
  main.replaceChildren();cats.replaceChildren();
  const groups=[];items.forEach(it=>{let g=groups.find(x=>x.name===it.cat);if(!g)groups.push(g={name:it.cat,list:[]});g.list.push(it);});
  groups.forEach((g,i)=>{
    const id="cat-"+i;
    const c=btn(g.name,"cat",()=>{document.getElementById(id).scrollIntoView({behavior:"smooth",block:"start"});});
    c.dataset.target=id;cats.appendChild(c);
    const sec=mk("section","sec");sec.id=id;sec.appendChild(mk("h2","",g.name));
    const wrap=mk("div","items");
    g.list.forEach(it=>{
      const card=mk("article","item"+(it.habis?" out":""));card.dataset.id=it.id;
      const th=mk("div","thumb");
      if(it.img){const im=document.createElement("img");im.src=it.img;im.alt="";im.loading="lazy";th.appendChild(im);}else th.textContent=it.emoji||"🍽️";
      const info=mk("div","info");info.append(mk("b","",it.name));if(it.desc)info.append(mk("small","",it.desc));info.append(mk("span","price",rp(it.price)));
      card.append(th,info);
      wrap.appendChild(card);
    });
    sec.appendChild(wrap);main.appendChild(sec);
  });
  observeCats();refresh();
}
function stepper(id,qty){
  const s=mk("div","step");
  s.append(btn("−","",()=>setQty(id,(cart[id]||0)-1),"Kurangi"),mk("span","",String(qty)),btn("+","",()=>setQty(id,(cart[id]||0)+1),"Tambah"));
  return s;
}
function refreshCards(){
  document.querySelectorAll(".item").forEach(card=>{
    const id=card.dataset.id,it=byId(id),q=cart[id]||0;
    const old=card.querySelector(".add,.step");if(old)old.remove();
    card.appendChild(it.habis?Object.assign(mk("button","add","Habis"),{disabled:true}):q>0?stepper(id,q):btn("Tambah","add",()=>setQty(id,1),"Tambah "+it.name));
  });
}
let io;
function observeCats(){
  if(io)io.disconnect();
  const chips=[...document.querySelectorAll(".cat")];
  io=new IntersectionObserver(es=>{
    es.forEach(e=>{if(e.isIntersecting){chips.forEach(c=>c.setAttribute("aria-current",c.dataset.target===e.target.id?"true":"false"));
      const a=chips.find(c=>c.dataset.target===e.target.id);if(a)a.scrollIntoView({inline:"center",block:"nearest"});}});
  },{rootMargin:"-130px 0px -60% 0px"});
  document.querySelectorAll(".sec").forEach(s=>io.observe(s));
  if(chips[0])chips[0].setAttribute("aria-current","true");
}

/* ===== BAR KERANJANG ===== */
function refreshBar(){
  const n=count();$("#bar").hidden=n===0;
  $("#barCount").textContent=n+" item";$("#barTotal").textContent=rp(total());
}
function refresh(){refreshCards();refreshBar();if($("#sheet").open&&view==="cart")renderCart();}

/* ===== SHEET: keranjang -> bayar -> selesai ===== */
let view="cart";
const sheet=$("#sheet"),body=$("#sheetBody");
function openSheet(v){view=v;if(!sheet.open)sheet.showModal();render();}
function render(){({cart:renderCart,pay:renderPay,done:renderDone})[view]();}
function setTitle(t){$("#sheetTitle").textContent=t;}

function renderCart(){
  setTitle("Pesanan kamu");body.replaceChildren();
  const ls=lines();
  if(!ls.length){body.append(mk("p","empty","Belum ada pesanan."),btn("Kembali ke menu","cta ghost",()=>sheet.close()));return;}
  ls.forEach(({it,qty})=>{
    const row=mk("div","line");row.append(mk("b","",it.name),stepper(it.id,qty),mk("span","sub",qty+" × "+rp(it.price)+" = "+rp(qty*it.price)));
    body.appendChild(row);
  });
  if(CONFIG.askTable){
    const f=mk("label","field");f.append(mk("span","","Nomor meja atau nama"));
    const i=document.createElement("input");i.type="text";i.maxLength=40;i.placeholder="Contoh: Meja 5 / Budi";i.value=form.who;i.autocomplete="name";
    i.addEventListener("input",()=>form.who=i.value);f.appendChild(i);body.appendChild(f);
  }
  const f2=mk("label","field");f2.append(mk("span","","Catatan (opsional)"));
  const t=document.createElement("textarea");t.maxLength=200;t.placeholder="Contoh: tanpa pedas, es dipisah";t.value=form.note;
  t.addEventListener("input",()=>form.note=t.value);f2.appendChild(t);body.appendChild(f2);
  const tot=mk("div","total");tot.append(mk("span","","Total"),mk("strong","",rp(total())));body.appendChild(tot);
  body.appendChild(btn("Lanjut bayar","cta",()=>{
    if(CONFIG.askTable&&!form.who.trim()){toast("Isi nomor meja atau nama dulu.");const i=body.querySelector("input");if(i)i.focus();return;}
    order={code:newCode(),who:form.who.trim(),note:form.note.trim(),total:total(),lines:lines().map(l=>({id:l.it.id,name:l.it.name,qty:l.qty,price:l.it.price}))};
    openSheet("pay");
  }));
}
function newCode(){const d=new Date();return "A"+String(d.getDate()).padStart(2,"0")+"-"+String(Math.floor(Math.random()*900)+100);}

function renderPay(){
  setTitle("Bayar");body.replaceChildren();
  const p=mk("div","pay");
  p.append(mk("span","code","Pesanan "+order.code),mk("div","big",rp(order.total)),mk("p","note","Scan QRIS di bawah, lalu masukkan nominal sesuai total."));
  const qr=mk("div","qr");const im=document.createElement("img");im.alt="QRIS pembayaran";im.src=CONFIG.qrisImage;
  im.onerror=()=>{im.onerror=null;im.src=CONFIG.qrisFallback;};qr.appendChild(im);p.appendChild(qr);
  p.append(btn("Salin nominal","cta ghost",async()=>{try{await navigator.clipboard.writeText(String(order.total));toast("Nominal disalin.");}catch(e){toast("Ketik manual: "+order.total);}}));
  const ol=mk("ol","steps");["Buka e-wallet atau m-banking, pilih Scan / Bayar QR.","Masukkan nominal "+rp(order.total)+" lalu konfirmasi.","Tekan \"Saya sudah bayar\" di bawah."].forEach(s=>ol.appendChild(mk("li","",s)));
  p.appendChild(ol);
  const done=btn("Saya sudah bayar","cta",async()=>{done.disabled=true;done.textContent="Mengirim…";
    try{const r=await submitOrder(order);if(!r.ok)throw 0;view="done";render();}catch(e){done.disabled=false;done.textContent="Saya sudah bayar";toast("Gagal mengirim, coba lagi.");}});
  p.append(done,btn("Kembali ke pesanan","cta ghost",()=>openSheet("cart")));
  body.appendChild(p);
}

function renderDone(){
  setTitle("Pesanan diterima");body.replaceChildren();
  const p=mk("div","pay");p.append(mk("div","ok","✓"),mk("span","code","Pesanan "+order.code),mk("p","note","Tunjukkan layar ini ke kasir atau tunggu pesananmu diantar."));
  const rc=mk("div","recap");
  order.lines.forEach(l=>{const d=mk("div");d.append(mk("span","",l.qty+" × "+l.name),mk("span","",rp(l.qty*l.price)));rc.appendChild(d);});
  const t=mk("div");t.append(mk("span","","Total dibayar"),mk("span","",rp(order.total)));rc.appendChild(t);p.appendChild(rc);
  if(CONFIG.wa){
    const txt="Pesanan "+order.code+(order.who?" ("+order.who+")":"")+"\n"+order.lines.map(l=>l.qty+"x "+l.name).join("\n")+"\nTotal "+rp(order.total)+(order.note?"\nCatatan: "+order.note:"");
    const a=mk("a","cta ghost","Kirim ke WhatsApp toko");a.href="https://wa.me/"+CONFIG.wa+"?text="+encodeURIComponent(txt);a.target="_blank";a.rel="noopener";a.style.textAlign="center";a.style.textDecoration="none";p.appendChild(a);
  }
  p.appendChild(btn("Pesan lagi","cta",()=>{Object.keys(cart).forEach(k=>delete cart[k]);form.note="";saveCart();order=null;sheet.close();refresh();}));
  body.appendChild(p);
}

/* ===== MULAI ===== */
$("#barBtn").addEventListener("click",()=>openSheet("cart"));
$("#sheetClose").addEventListener("click",()=>sheet.close());
sheet.addEventListener("click",e=>{if(e.target===sheet)sheet.close();});
(async function init(){
  $("#shopName").textContent=CONFIG.name;$("#shopTag").textContent=CONFIG.tagline;document.title=CONFIG.name+" - Menu";
  const o=$("#shopOpen");o.textContent=CONFIG.open?"Buka":"Tutup";o.classList.toggle("closed",!CONFIG.open);
  try{items=await loadMenu();}catch(e){$("#loading").textContent="Menu belum bisa dimuat. Coba muat ulang.";return;}
  Object.keys(cart).forEach(id=>{if(!byId(id))delete cart[id];});
  renderMenu();
})();
