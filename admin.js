const SUPABASE_URL="https://pbesagueevzmypgrisry.supabase.co";
const SUPABASE_KEY="sb_publishable_KD8AgqCeySDrb7oxVWBi6w_2CxO_fFL";
const sb=window.supabase?window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,storageKey:"umkm-admin"}}):null;
const $=s=>document.querySelector(s);
const rp=n=>"Rp "+Number(n).toLocaleString("id-ID");
function mk(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function btn(l,c,f){const b=mk("button",c,l);b.type="button";b.addEventListener("click",f);return b;}
let tt;function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("on"),2400);}
const ARTS=["","lele","ayam","tempe","tahu","terong","sambel","nasi","teh","jeruk"];
let timer;

function isAdmin(u){return !!u&&u.app_metadata&&u.app_metadata.role==="admin";}
async function enter(user){
  if(!isAdmin(user)){$("#loginMsg").textContent="Akun ini bukan admin.";await sb.auth.signOut();return;}
  $("#login").hidden=true;$("#app").hidden=false;$("#logout").hidden=false;
  loadOrders();loadMenu();loadShop();clearInterval(timer);timer=setInterval(()=>{if(!$("#t-orders").hidden)loadOrders(true);},20000);
}
$("#go").addEventListener("click",async()=>{
  if(!sb){$("#loginMsg").textContent="Supabase belum termuat.";return;}
  $("#loginMsg").textContent="";
  const {data,error}=await sb.auth.signInWithPassword({email:$("#em").value.trim(),password:$("#pw").value});
  if(error){$("#loginMsg").textContent="Email atau kata sandi salah.";return;}
  $("#pw").value="";enter(data.user);
});
$("#logout").addEventListener("click",async()=>{await sb.auth.signOut();clearInterval(timer);location.reload();});
(async()=>{if(!sb)return;const {data}=await sb.auth.getSession();if(data&&data.session)enter(data.session.user);})();

$("#tabs").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  document.querySelectorAll("#tabs button").forEach(x=>x.setAttribute("aria-current",x===b?"true":"false"));
  ["orders","menu","shop"].forEach(k=>$("#t-"+k).hidden=k!==b.dataset.t);});

/* ===== PESANAN ===== */
const STATUS=[["dibayar","Tandai dibayar","blue"],["diproses","Diproses","blue"],["selesai","Selesai",""],["batal","Batal","red"]];
async function loadOrders(quiet){
  let q=sb.from("orders").select("id,code,customer_name,note,total,status,created_at,order_items(name,qty,price)").order("created_at",{ascending:false}).limit(100);
  const f=$("#stFilter").value;if(f)q=q.eq("status",f);
  const {data,error}=await q;if(error){if(!quiet)toast("Gagal memuat: "+error.message);return;}
  const box=$("#orders");box.replaceChildren();
  if(!data.length){box.appendChild(mk("p","msg","Belum ada pesanan."));return;}
  data.forEach(o=>{
    const c=mk("article","ord"),h=mk("div","ord-h");
    h.append(mk("b","",o.code+" · "+o.customer_name),mk("span","badge "+o.status,o.status));c.appendChild(h);
    c.appendChild(mk("div","meta",new Date(o.created_at).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"})));
    const ul=mk("ul");(o.order_items||[]).forEach(i=>ul.appendChild(mk("li","",i.qty+" × "+i.name+" — "+rp(i.qty*i.price))));c.appendChild(ul);
    if(o.note)c.appendChild(mk("div","meta","Catatan: "+o.note));
    c.appendChild(mk("div","",""));c.lastChild.append(mk("b","","Total "+rp(o.total)));
    const a=mk("div","acts");
    STATUS.forEach(([s,l,k])=>{if(s!==o.status)a.appendChild(btn(l,"mini "+k,async()=>{const r=await sb.from("orders").update({status:s}).eq("id",o.id);if(r.error)return toast("Gagal: "+r.error.message);toast("Status diubah.");loadOrders();}));});
    c.appendChild(a);box.appendChild(c);
  });
}
$("#stFilter").addEventListener("change",()=>loadOrders());$("#reload").addEventListener("click",()=>loadOrders());

/* ===== MENU ===== */
async function loadMenu(){
  const {data,error}=await sb.from("menu_items").select("*").order("sort");if(error)return toast("Gagal memuat menu: "+error.message);
  const box=$("#menuList");box.replaceChildren();
  data.forEach(m=>{
    const panel=mk("div","panel mrow");
    const nm=mk("div","nm",m.name);nm.appendChild(mk("small","",m.cat));
    const price=document.createElement("input");price.type="number";price.min="0";price.step="500";price.value=m.price;price.setAttribute("aria-label","Harga "+m.name);
    const habis=document.createElement("input");habis.type="checkbox";habis.checked=m.sold_out;
    const aktif=document.createElement("input");aktif.type="checkbox";aktif.checked=m.active;
    const fl=mk("div","flags");const l1=mk("label");l1.append(habis,document.createTextNode("Habis"));const l2=mk("label");l2.append(aktif,document.createTextNode("Tampil di menu"));fl.append(l1,l2);
    const save=btn("Simpan","mini blue",async()=>{const p=parseInt(price.value,10);if(!(p>=0))return toast("Harga tidak valid.");
      const r=await sb.from("menu_items").update({price:p,sold_out:habis.checked,active:aktif.checked}).eq("id",m.id);toast(r.error?"Gagal: "+r.error.message:"Tersimpan.");});
    const del=btn("Hapus","mini red",async()=>{if(!confirm("Hapus "+m.name+"?"))return;const r=await sb.from("menu_items").delete().eq("id",m.id);if(r.error)return toast("Gagal: "+r.error.message);loadMenu();});
    panel.append(nm,price,save,fl,del);box.appendChild(panel);
  });
  const ab=$("#addBox");ab.replaceChildren(mk("h2","","Tambah menu"));
  const g=mk("div","addgrid");
  const f=(lbl,inp,full)=>{const w=mk("label","field"+(full?" full":""));w.append(mk("span","",lbl),inp);return w;};
  const cat=document.createElement("input");cat.type="text";cat.placeholder="Lauk";cat.maxLength=30;
  const name=document.createElement("input");name.type="text";name.maxLength=80;
  const descr=document.createElement("input");descr.type="text";descr.maxLength=160;
  const price=document.createElement("input");price.type="number";price.min="0";price.step="500";
  const art=document.createElement("select");ARTS.forEach(a=>{const o=mk("option","",a||"(tanpa gambar)");o.value=a;art.appendChild(o);});
  g.append(f("Kategori",cat),f("Nama",name),f("Deskripsi",descr,true),f("Harga",price),f("Gambar",art));ab.appendChild(g);
  ab.appendChild(btn("Tambah","cta",async()=>{
    const p=parseInt(price.value,10);if(!name.value.trim()||!cat.value.trim()||!(p>=0))return toast("Isi kategori, nama, dan harga.");
    const r=await sb.from("menu_items").insert({cat:cat.value.trim(),name:name.value.trim(),descr:descr.value.trim(),price:p,art:art.value||null,sort:(data.reduce((a,x)=>Math.max(a,x.sort),0)+1)});
    if(r.error)return toast("Gagal: "+r.error.message);toast("Menu ditambahkan.");loadMenu();}));
}

/* ===== TOKO ===== */
async function loadShop(){
  const {data}=await sb.from("shop_settings").select("value").eq("key","shop").maybeSingle();const v=(data&&data.value)||{};
  const box=$("#shopBox");box.replaceChildren(mk("h2","","Pengaturan toko"));
  const fld=(l,i)=>{const w=mk("label","field");w.append(mk("span","",l),i);return w;};
  const nm=document.createElement("input");nm.type="text";nm.value=v.name||"";nm.maxLength=60;
  const tg=document.createElement("input");tg.type="text";tg.value=v.tagline||"";tg.maxLength=140;
  const wa=document.createElement("input");wa.type="text";wa.value=v.wa||"";wa.placeholder="6281234567890";
  const qr=document.createElement("input");qr.type="text";qr.value=v.qris_image||"";qr.placeholder="Assets/qris.png atau alamat gambar";
  const op=document.createElement("input");op.type="checkbox";op.checked=v.open!==false;
  const ol=mk("label","field");ol.style.display="flex";ol.style.gap="8px";ol.append(op,document.createTextNode("Toko buka"));
  box.append(fld("Nama toko",nm),fld("Tagline",tg),fld("Nomor WhatsApp (tanpa +)",wa),fld("Gambar QRIS",qr),ol);
  box.appendChild(btn("Simpan","cta",async()=>{
    const val={name:nm.value.trim(),tagline:tg.value.trim(),wa:wa.value.replace(/\D/g,""),qris_image:qr.value.trim(),open:op.checked};
    const r=await sb.from("shop_settings").upsert({key:"shop",value:val});toast(r.error?"Gagal: "+r.error.message:"Tersimpan.");}));
}
