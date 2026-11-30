import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendEmailVerification,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collectionGroup,collection,onSnapshot,doc,updateDoc,writeBatch} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig,adminEmails} from "./firebase-config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let Q=[],POLI=[],unsub=[];
let isSignUp=false;
const allowedAdminEmails=new Set(adminEmails.map(email=>email.toLowerCase()));
const num=s=>parseInt(String(s).split("-")[1])||0,pre=s=>String(s).split("-")[0];
const code=(p,n)=>`${p}-${String(n).padStart(3,"0")}`;
const phaseOf=r=>r<=0?"DIPANGGIL":r<=3?"PERINGATAN_DEKAT":"MENUNGGU";
const PL={MENUNGGU:"Menunggu",PERINGATAN_DEKAT:"Giliran dekat",DIPANGGIL:"Dipanggil",DIJEDA:"Dijeda"};
function toast(t){const e=$("#toast");e.textContent=t;e.classList.remove("hidden");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.add("hidden"),2600)}

// ---------- Autentikasi ----------
function showAuthMessage(text,success=false){
  const er=$("#loginErr");
  er.textContent=text;er.classList.toggle("success",success);er.classList.remove("hidden");
}
function setAuthMode(signUp){
  isSignUp=signUp;
  $("#authDescription").textContent=isSignUp?"Daftar menggunakan email admin yang diizinkan":"Masuk untuk mengatur antrean dan loket";
  $("#loginBtn").textContent=isSignUp?"Daftar":"Login";
  $("#authToggle").textContent=isSignUp?"Sudah punya akun? Masuk":"Belum punya akun? Daftar";
  $("#pass").autocomplete=isSignUp?"new-password":"current-password";
  $("#loginErr").classList.add("hidden");
}
$("#authToggle").onclick=()=>setAuthMode(!isSignUp);
$("#loginForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const b=$("#loginBtn"),er=$("#loginErr");er.classList.add("hidden");$$("#login input").forEach(i=>i.classList.remove("err"));
  const em=$("#email").value.trim(),pw=$("#pass").value;
  if(!em||!pw){er.textContent="Email dan kata sandi wajib diisi";er.classList.remove("hidden");return}
  if(isSignUp&&!allowedAdminEmails.has(em.toLowerCase())){showAuthMessage("Pendaftaran hanya tersedia untuk email admin yang diizinkan");$("#email").classList.add("err");return}
  if(isSignUp&&pw.length<6){showAuthMessage("Kata sandi harus terdiri dari minimal 6 karakter");$("#pass").classList.add("err");return}
  b.disabled=true;$("#authToggle").disabled=true;b.textContent="Memproses...";
  try{
    if(isSignUp){
      const credential=await createUserWithEmailAndPassword(auth,em,pw);
      await sendEmailVerification(credential.user);
      await signOut(auth);
      setAuthMode(false);
      showAuthMessage(`Tautan verifikasi telah dikirim ke ${em}. Verifikasi email, lalu masuk kembali.`,true);
    }else{
      const credential=await signInWithEmailAndPassword(auth,em,pw);
      if(!allowedAdminEmails.has((credential.user.email||"").toLowerCase())){
        await signOut(auth);showAuthMessage("Akun ini tidak memiliki akses admin");return;
      }
      if(!credential.user.emailVerified){
        await sendEmailVerification(credential.user);
        await signOut(auth);
        showAuthMessage(`Email belum diverifikasi. Tautan verifikasi telah dikirim ke ${em}.`,true);
      }
    }
  }catch(e){
    const messages={
      "auth/email-already-in-use":"Email ini sudah terdaftar. Silakan masuk.",
      "auth/weak-password":"Kata sandi terlalu lemah. Gunakan minimal 6 karakter.",
      "auth/invalid-email":"Format email tidak valid.",
      "auth/operation-not-allowed":"Pendaftaran email dan kata sandi belum diaktifkan.",
      "auth/too-many-requests":"Terlalu banyak percobaan. Coba lagi nanti.",
      "auth/network-request-failed":"Tidak dapat terhubung ke Firebase. Periksa koneksi internet.",
      "auth/unauthorized-domain":"Domain web ini belum diizinkan di Firebase Authentication.",
      "auth/invalid-api-key":"Konfigurasi Firebase tidak valid. Periksa API key dan appId.",
      "auth/api-key-not-valid.-please-pass-a-valid-api-key.":"API key Firebase tidak valid. Gunakan konfigurasi dari aplikasi Web di Firebase Console.",
      "auth/app-not-authorized":"Aplikasi web belum diizinkan untuk menggunakan Firebase Authentication.",
      "auth/configuration-not-found":"Penyedia Email/Password belum diaktifkan di Firebase Authentication.",
      "auth/invalid-credential":"Email atau kata sandi salah."
    };
    showAuthMessage(messages[e.code]||(e.code?`Firebase gagal (${e.code}). Periksa konfigurasi dan pengaturan Authentication.`:(isSignUp?"Pendaftaran gagal. Periksa koneksi dan pengaturan Firebase.":"Gagal masuk. Periksa koneksi dan konfigurasi Firebase.")));
    $("#pass").classList.add("err");
  }finally{b.disabled=false;$("#authToggle").disabled=false;b.textContent=isSignUp?"Daftar":"Login"}});
$("#logout").onclick=()=>signOut(auth);
onAuthStateChanged(auth,async u=>{
  unsub.forEach(f=>f());unsub=[];
  if(!u){$("#app").classList.add("hidden");$("#login").classList.remove("hidden");return}
  if(!allowedAdminEmails.has((u.email||"").toLowerCase())){await signOut(auth);showAuthMessage("Akun ini tidak memiliki akses admin");return}
  if(!u.emailVerified){showAuthMessage("Verifikasi email Anda sebelum masuk");return}
  $("#login").classList.add("hidden");$("#app").classList.remove("hidden");
  $("#who").textContent=u.email;$("#av").textContent=(u.email||"AD").slice(0,2).toUpperCase();start()});

function start(){
  unsub.push(onSnapshot(collectionGroup(db,"queues"),s=>{
    Q=s.docs.map(d=>({ref:d.ref,uid:d.ref.parent.parent.id,...d.data()}));render()},e=>toast("Gagal memuat antrean: "+e.code)));
  unsub.push(onSnapshot(collection(db,"poli"),s=>{POLI=s.docs.map(d=>({_id:d.id,...d.data()}));renderSetting()}));
}
$$(".tab").forEach(t=>t.onclick=()=>{$$(".tab").forEach(x=>x.classList.toggle("on",x===t));["loket","antrean","setting"].forEach(v=>$("#v-"+v).classList.toggle("hidden",v!==t.dataset.v))});
["#fRs","#q","#fSt"].forEach(s=>$(s).addEventListener("input",render));

// ---------- Aksi (mengikuti logika state machine di aplikasi mobile) ----------
const live=q=>q.status==="ACTIVE"||q.status==="PAUSED";
const gkey=q=>[q.hospital_name,q.poli_name,q.doctor_name,q.schedule_date_time].join("|");
function patch(q,served){const u=num(q.user_queue_number),p=pre(q.user_queue_number),rem=Math.max(u-served,0);
  return {current_served_number:code(p,Math.min(served,u)),remaining_queues:rem,progress:Math.min(Math.max((5-rem)/5,.25),1),phase:phaseOf(rem),status:"ACTIVE",
    upcoming_sequence:rem===0?[q.user_queue_number]:Array.from({length:u-served},(_,i)=>code(p,served+1+i))}}
function notif(b,q,title,body){const now=Date.now(),id="notif-"+now+"-"+num(q.user_queue_number);
  b.set(doc(db,"patients",q.uid,"notifications",id),{id,title,body,time_ago:"Baru saja",category:"ANTREAN",is_unread:true,day_group:"Hari ini",created_at:now})}
async function run(fn,msg){try{const b=writeBatch(db);fn(b);await b.commit();toast(msg)}catch(e){toast("Gagal: "+e.code)}}
const callNext=key=>{const g=Q.filter(q=>gkey(q)===key&&live(q));
  if(g.some(q=>q.status==="PAUSED"))return toast("Loket sedang dijeda. Lanjutkan dulu.");
  const served=Math.max(...g.map(q=>num(q.current_served_number)))+1;
  run(b=>g.forEach(q=>{if(num(q.user_queue_number)<served)return;const p=patch(q,served);b.update(q.ref,p);
    if(p.remaining_queues===2)notif(b,q,"Giliran Anda Sudah Dekat!",`Sisa 2 antrean sebelum nomor ${q.user_queue_number}. Segera bersiap di ruang tunggu ${q.poli_name}.`);
    if(p.remaining_queues===0)notif(b,q,`Nomor ${q.user_queue_number} Dipanggil!`,`Silakan masuk ke ruang periksa ${q.poli_name} dan tunjukkan QR Tiket Anda kepada petugas.`)}),"Nomor berikutnya dipanggil")};
const callOne=i=>{const q=Q[i];run(b=>{b.update(q.ref,{current_served_number:q.user_queue_number,remaining_queues:0,progress:1,phase:"DIPANGGIL",status:"ACTIVE",upcoming_sequence:[q.user_queue_number]});
  notif(b,q,`Giliran Anda Dipanggil (${q.user_queue_number})`,`Silakan masuk ke ruang periksa ${q.poli_name} dan tunjukkan QR Tiket Anda.`)},"Nomor "+q.user_queue_number+" dipanggil")};
const pause=key=>run(b=>Q.filter(q=>gkey(q)===key&&q.status==="ACTIVE").forEach(q=>{b.update(q.ref,{phase:"DIJEDA",status:"PAUSED"});
  notif(b,q,"Antrean Anda dijeda sementara",`Dokter sedang menangani keadaan mendadak (visite/tindakan darurat). Nomor ${q.user_queue_number} tetap aman.`)}),"Loket dijeda");
const resume=key=>run(b=>Q.filter(q=>gkey(q)===key&&q.status==="PAUSED").forEach(q=>b.update(q.ref,patch(q,num(q.current_served_number)))),"Loket dilanjutkan");
const finish=i=>{const q=Q[i];run(b=>{b.update(q.ref,{status:"COMPLETED",progress:1});
  notif(b,q,`Pemeriksaan Selesai (${q.user_queue_number})`,`Terima kasih telah berobat di ${q.hospital_name}. Silakan berikan penilaian untuk ${q.doctor_name}.`)},"Pemeriksaan selesai")};
const cancel=i=>{const q=Q[i],r=prompt("Alasan pembatalan antrean "+q.user_queue_number+":","Dibatalkan oleh petugas");if(!r)return;
  run(b=>{b.update(q.ref,{status:"CANCELLED",progress:0,cancel_reason:r});
    notif(b,q,`Antrean ${q.user_queue_number} Dibatalkan`,`Alasan: ${r}. Kuota jadwal telah dikembalikan ke sistem rumah sakit.`)},"Antrean dibatalkan")};
const A={callNext,pause,resume,callOne,finish,cancel};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a;a in A&&A[a](b.dataset.k!==undefined?b.dataset.k:+b.dataset.i)});

// ---------- Render ----------
const badge=q=>q.status==="COMPLETED"?'<span class="badge b-COMPLETED">Selesai</span>':q.status==="CANCELLED"?'<span class="badge b-CANCELLED">Dibatalkan</span>':`<span class="badge b-${esc(q.phase)}">${PL[q.phase]||esc(q.phase)}</span>`;
function render(){
  const act=Q.filter(live);
  $("#stats").innerHTML=[["Antrean aktif",act.filter(q=>q.status==="ACTIVE").length],["Sedang dipanggil",act.filter(q=>q.phase==="DIPANGGIL").length],["Dijeda",act.filter(q=>q.status==="PAUSED").length],["Selesai",Q.filter(q=>q.status==="COMPLETED").length]].map(([l,n])=>`<div class="card stat"><b>${n}</b><span>${l}</span></div>`).join("");
  const rs=[...new Set(Q.map(q=>q.hospital_name))],cur=$("#fRs").value;
  $("#fRs").innerHTML='<option value="">Semua rumah sakit</option>'+rs.map(r=>`<option ${r===cur?"selected":""}>${esc(r)}</option>`).join("");
  const groups={};act.filter(q=>!cur||q.hospital_name===cur).forEach(q=>(groups[gkey(q)]??=[]).push(q));
  $("#lokets").innerHTML=Object.entries(groups).map(([k,g])=>{g.sort((a,b)=>num(a.user_queue_number)-num(b.user_queue_number));
    const f=g[0],paused=g.some(q=>q.status==="PAUSED"),served=Math.max(...g.map(q=>num(q.current_served_number))),sc=code(pre(f.user_queue_number),served);
    return `<div class="card loket"><h3>${esc(f.poli_name)}</h3><div class="sub">${esc(f.hospital_name)} · ${esc(f.doctor_name)} · ${esc(f.schedule_date_time)}</div>
    <div class="now"><div><small>Sedang dilayani</small><b>${sc}</b></div><div class="sp"></div>${paused?'<span class="badge b-DIJEDA">Dijeda</span>':`<span class="badge b-MENUNGGU">${g.length} antrean</span>`}</div>
    <div class="acts" style="margin-bottom:10px"><button class="btn sm" data-a="callNext" data-k="${esc(k)}">Panggil Berikutnya</button>
    ${paused?`<button class="btn sm ghost" data-a="resume" data-k="${esc(k)}">Lanjutkan</button>`:`<button class="btn sm warn" data-a="pause" data-k="${esc(k)}">Jeda Loket</button>`}</div>
    ${g.map(q=>{const i=Q.indexOf(q);return `<div class="tk"><b>${esc(q.user_queue_number)}</b><div class="info">${badge(q)} Sisa ${+q.remaining_queues||0}<div class="prog"><i style="width:${Math.round((+q.progress||0)*100)}%"></i></div></div>
    ${q.phase==="DIPANGGIL"?`<button class="btn sm" data-a="finish" data-i="${i}">Selesai</button>`:`<button class="btn sm ghost" data-a="callOne" data-i="${i}">Panggil</button>`}<button class="btn sm red" data-a="cancel" data-i="${i}">Batal</button></div>`}).join("")}</div>`}).join("")||'<div class="card empty" style="grid-column:1/-1">Belum ada antrean aktif</div>';
  const t=$("#q").value.toLowerCase(),st=$("#fSt").value;
  const rows=Q.map((q,i)=>({q,i})).filter(({q})=>(!st||q.status===st)&&(!t||[q.user_queue_number,q.hospital_name,q.poli_name,q.doctor_name].join(" ").toLowerCase().includes(t))).sort((a,b)=>(b.q.created_at||0)-(a.q.created_at||0));
  $("#tbl").innerHTML=rows.length?`<table><tr><th>Nomor</th><th>Rumah sakit</th><th>Poli / Dokter</th><th>Jadwal</th><th>Status</th><th>Aksi</th></tr>${rows.map(({q,i})=>`<tr><td><b>${esc(q.user_queue_number)}</b></td><td>${esc(q.hospital_name)}</td><td>${esc(q.poli_name)}<br><small style="color:var(--slate)">${esc(q.doctor_name)}</small></td><td>${esc(q.schedule_date_time)}</td><td>${badge(q)}</td><td>${live(q)?`<button class="btn sm ghost" data-a="callOne" data-i="${i}">Panggil</button> <button class="btn sm" data-a="finish" data-i="${i}">Selesai</button> <button class="btn sm red" data-a="cancel" data-i="${i}">Batal</button>`:"–"}</td></tr>`).join("")}</table>`:'<div class="empty">Tidak ada data antrean</div>'}
function renderSetting(){
  $("#poliTbl").innerHTML=POLI.length?`<table><tr><th>Poli</th><th>Jam mulai</th><th>Rata-rata konsultasi (menit)</th><th></th></tr>${POLI.map((p,i)=>`<tr><td><b>${esc(p.name)}</b></td><td><input id="sh${i}" value="${esc(p.start_hour)}"></td><td><input id="am${i}" type="number" min="1" value="${+p.avg_consult_minutes||5}"></td><td><button class="btn sm" data-a="savePoli" data-i="${i}">Simpan</button></td></tr>`).join("")}</table>`:'<div class="empty">Data poli belum tersedia</div>'}
A.savePoli=async i=>{try{await updateDoc(doc(db,"poli",POLI[i]._id),{start_hour:$("#sh"+i).value.trim(),avg_consult_minutes:Math.max(1,+$("#am"+i).value||5)});toast("Pengaturan poli disimpan")}catch(e){toast("Gagal: "+e.code)}};
