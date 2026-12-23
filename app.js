"use strict";
const WORK=["รอเตรียมงาน","รอสินค้า","รอถ่าย","ถ่ายแล้ว","กำลังตัดต่อ","ส่งตรวจ","รอแก้ไข","ส่งมอบ/ลงโพสต์แล้ว","ยกเลิก"];
const PAY=["ยังไม่วางบิล","วางบิลแล้ว/รอจ่าย","ได้รับเงินแล้ว","ยกเลิก"];
const TYPES=["รีวิวสินค้า","งานจ้างถ่ายคอนเทนต์","ถ่ายซีรีส์","อื่นๆ"];
const PLAT=["","TikTok","Instagram","Facebook","YouTube","Shopee Video","Lemon8","X (Twitter)","อื่นๆ"];
const CREDIT=[["0","วันลงโพสต์"],["7","7 วันหลังโพสต์"],["15","15 วันหลังโพสต์"],["30","30 วันหลังโพสต์"],["45","45 วันหลังโพสต์"],["60","60 วันหลังโพสต์"],["90","90 วันหลังโพสต์"],["","ยังไม่ระบุ"]];
const MON="ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.".split(" ");
const DEF={rate:3,goal:0,vat:1800000,alert:3,particle:"ครับ",style:"art",theme:"riso",custom:"#7c5cff"};
/* [ชื่อ, paper, card, ink, mute, a, on-a, b, on-b, c, on-c] */
const THEMES={
 riso:["ชมพูริโซ่","#f7f5fb","#ffffff","#211c4e","#5c587d","#ff5c8a","#211c4e","#2f45c5","#ffffff","#ffd84a","#211c4e"],
 citrus:["สวนส้ม","#f4f8f1","#ffffff","#14382b","#4d6a5c","#ff8a3d","#14382b","#146b4e","#ffffff","#cdea5b","#14382b"],
 grape:["องุ่นไลม์","#f6f3fc","#ffffff","#2b1650","#655680","#b79bff","#2b1650","#5b2bc4","#ffffff","#d6f55c","#2b1650"],
 sea:["ทะเลโคบอลต์","#eff7f8","#ffffff","#0c2a4a","#486581","#5ed3d0","#0c2a4a","#1d4fd8","#ffffff","#ffc9b5","#0c2a4a"],
 mono:["หมึกดำ","#f3f3f3","#ffffff","#161616","#575757","#e4e4e4","#161616","#161616","#ffffff","#ff6a4d","#161616"],
 night:["กลางคืน","#17132b","#231d40","#f3efff","#b9b1d8","#4b2a8c","#ffffff","#ff7ab6","#1d0b22","#7ef0c4","#0d2a21"]};
const onColor=h=>{const[r,g,b]=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b>.18?"#111111":"#ffffff"};
function paint(){
  const c=S.cfg,custom=c.theme==="custom"&&/^#[0-9a-f]{6}$/i.test(c.custom),v=[...(THEMES[c.theme]||THEMES.riso)];
  if(custom){v[5]=c.custom;v[6]=onColor(c.custom)}
  document.documentElement.dataset.style=c.style;
  const st=document.documentElement.style;
  ["paper","card","ink","mute","a","on-a","b","on-b","c","on-c"].forEach((k,i)=>st.setProperty("--"+k,v[i+1]));
  const dark=c.theme==="night";
  st.setProperty("--red",dark?"#ff9bb0":"#a3163c");st.setProperty("--green",dark?"#7ef0c4":"#17694a");
  st.colorScheme=dark?"dark":"light";
  try{localStorage.setItem("theme",JSON.stringify([c.theme,c.custom,c.style]))}catch{}
}
const setTheme=(theme,custom)=>setLook({theme,custom:custom||S.cfg.custom});
async function setLook(patch){
  S.cfg={...S.cfg,...patch};if(S.realCfg)S.realCfg={...S.realCfg,...patch};
  paint();render();
  if(S.store)try{await queue("cfg",()=>S.store.cfg.set(S.realCfg||S.cfg))}catch{chain.cfg=null;fail()}
}

const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>iso(new Date());
const parse=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((parse(a)-parse(b))/864e5);
const thd=s=>s?parse(s).getDate()+" "+MON[parse(s).getMonth()]:"";
const thdy=s=>s?thd(s)+" "+parse(s).getFullYear():"";
const num=v=>Math.max(0,Number(v)||0);
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const baht=n=>"฿"+r2(n).toLocaleString("en-US",{maximumFractionDigits:2});

/* ---- สูตรเดียวกับชีต ---- */
const wht=j=>j.wht?r2(num(j.fee)*j.rate/100):0;
const net=j=>r2(num(j.fee)-wht(j)+num(j.reimb));
const due=j=>j.payDate||(j.credit!==""&&j.post?addDays(j.post,Number(j.credit)):"");
const dead=j=>j.status==="ยกเลิก"||j.pay==="ยกเลิก";
const owed=j=>!dead(j)&&j.pay!=="ได้รับเงินแล้ว";
const got=j=>!dead(j)&&j.pay==="ได้รับเงินแล้ว";
const overdue=j=>owed(j)&&due(j)&&due(j)<today()?diff(today(),due(j)):0;
const unfinished=j=>!dead(j)&&j.status!=="ส่งมอบ/ลงโพสต์แล้ว";
function alertOf(j){
  const t=today(),w=S.cfg.alert,pre=["รอเตรียมงาน","รอสินค้า","รอถ่าย"].includes(j.status),
    making=pre||["ถ่ายแล้ว","กำลังตัดต่อ","รอแก้ไข"].includes(j.status),done=j.status==="ส่งมอบ/ลงโพสต์แล้ว",
    left=d=>d===t?"วันนี้":"อีก "+diff(d,t)+" วัน";
  if(dead(j))return["","ยกเลิก"];
  if(overdue(j))return["bad","เลยกำหนดจ่าย "+overdue(j)+" วัน"];
  if(j.work&&j.work<t&&pre)return["bad","เลยวันถ่าย "+diff(t,j.work)+" วัน (อัปเดตสถานะ)"];
  if(j.draft&&j.draft<t&&making)return["bad","เลยเดดไลน์ส่งงาน "+diff(t,j.draft)+" วัน"];
  if(j.post&&j.post<t&&!done)return["bad","เลยกำหนดลงโพสต์ "+diff(t,j.post)+" วัน"];
  if(j.work&&pre&&diff(j.work,t)<=w)return["bad","ถ่าย"+left(j.work)];
  if(j.draft&&making&&diff(j.draft,t)<=w)return["bad","ส่งงาน"+left(j.draft)];
  if(j.post&&!done&&diff(j.post,t)<=w)return["bad","ลงโพสต์/ส่งมอบ"+left(j.post)];
  if(done&&j.pay==="ยังไม่วางบิล")return["bad","งานเสร็จแล้ว ยังไม่วางบิล"];
  if(j.pay==="วางบิลแล้ว/รอจ่าย"&&due(j)&&diff(due(j),t)<=w)return["bad","ใกล้ครบกำหนดจ่าย "+thd(due(j))];
  if(got(j))return["ok","ได้รับเงินแล้ว "+thd(j.paidDate)];
  return["",""];
}
function chase(j){
  const p=S.cfg.particle,n=overdue(j);
  return "สวัสดี"+p+" ขอสอบถามความคืบหน้าการโอนค่าจ้างงาน "+j.name+" ยอด "+net(j).toLocaleString("en-US")+" บาท"+
  (num(j.reimb)?" (รวมค่าสินค้าที่สำรองจ่ายไปก่อน "+num(j.reimb).toLocaleString("en-US")+" บาท)":"")+
  " ซึ่งครบกำหนดเมื่อวันที่ "+parse(due(j)).toLocaleDateString("en-GB")+" (เลยมา "+n+" วัน) "+
  (n>14?"หากติดขัดเรื่องเอกสารหรือขั้นตอนการจ่าย แจ้งได้เลย จะได้ช่วยดำเนินการให้เร็วที่สุด ขอบคุณ"+p:"รบกวนตรวจสอบให้ด้วย ขอบคุณ"+p+" 🙏");
}

/* ---- ข้อมูล ---- */
const S={jobs:{},cfg:{...DEF},view:"home",edit:null,filter:"all",q:"",year:new Date().getFullYear(),ym:today().slice(0,7),day:today(),demo:null,store:null,warn:"",confirm:false,copy:""};
const all=()=>Object.values(S.demo||S.jobs).sort((a,b)=>(b.created||0)-(a.created||0));
const chain={};
function queue(key,fn){return chain[key]=(chain[key]||Promise.resolve()).then(fn)}
function toast(m){$("toast").textContent=m;clearTimeout(toast.t);toast.t=setTimeout(()=>$("toast").textContent="",3500)}
const fail=()=>toast("บันทึกไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง");
async function saveJob(j){
  if(S.demo){S.demo[j.id]=j;return true}
  const old=S.jobs[j.id];S.jobs[j.id]=j;
  if(!S.store)return true;
  return queue(j.id,()=>S.store.jobs.doc(j.id).set(j).then(()=>true,()=>{if(old)S.jobs[j.id]=old;else delete S.jobs[j.id];fail();render();return false}));
}
async function removeJob(id){
  if(S.demo){delete S.demo[id];return}
  const old=S.jobs[id];delete S.jobs[id];
  if(S.store)await queue(id,()=>S.store.jobs.doc(id).delete().catch(()=>{S.jobs[id]=old;fail()}));
}
function demoData(){
  const t=today(),o={};
  const add=(id,x)=>o[id]={id,type:"รีวิวสินค้า",platform:"TikTok",work:"",post:"",draft:"",status:"ส่งมอบ/ลงโพสต์แล้ว",fee:0,wht:true,rate:3,reimb:0,expense:0,credit:"30",payDate:"",pay:"วางบิลแล้ว/รอจ่าย",paidDate:"",cert:false,link:"",note:"",created:Date.now()-Object.keys(o).length,...x};
  add("g",{name:"GlowLab เซรั่มวิตามินซี",fee:8000,work:t,post:addDays(t,8),status:"รอถ่าย",pay:"ยังไม่วางบิล"});
  add("a",{name:"ABC ซีรีส์ EP1-3",type:"ถ่ายซีรีส์",fee:18000,work:addDays(t,-3),draft:t,post:addDays(t,10),status:"ถ่ายแล้ว",pay:"ยังไม่วางบิล"});
  add("u",{name:"UrbanDesk โต๊ะทำงาน",fee:15000,work:addDays(t,-40),post:addDays(t,-34)});
  add("s",{name:"Mintly สำรองจ่ายค่าสินค้า",fee:2000,reimb:950,work:addDays(t,-12),post:addDays(t,-6)});
  add("c",{name:"Cafe X ถ่ายคอนเทนต์",type:"งานจ้างถ่ายคอนเทนต์",fee:12000,pay:"ได้รับเงินแล้ว",paidDate:t.slice(0,8)+"01",post:addDays(t,-25)});
  add("b",{name:"บ้านสวน รีวิวที่พัก",fee:6000,wht:false,pay:"ได้รับเงินแล้ว",paidDate:t.slice(0,8)+"01",post:addDays(t,-20),cert:false});
  return o;
}

/* ---- หน้าจอ ---- */
const opts=(list,v)=>list.map(o=>{const[a,b]=Array.isArray(o)?o:[o,o||"ไม่ระบุ"];return`<option value="${esc(a)}"${String(a)===String(v)?" selected":""}>${esc(b)}</option>`}).join("");
function head(title,sub,right,links){$("head").innerHTML=`<div class="row"><h1>${esc(title)}</h1>${right||""}</div>${sub?`<p>${esc(sub)}</p>`:""}${links||""}`}
function banner(){
  if(S.demo)return`<div class="note">กำลังดูข้อมูลตัวอย่าง จะไม่ถูกบันทึก <button data-act="demo">กลับไปข้อมูลของฉัน</button></div>`;
  return S.warn?`<div class="note">${esc(S.warn)}</div>`:"";
}
function jobCard(j,mode){
  const[c,a]=alertOf(j),name=`<button class="name" data-edit="${esc(j.id)}">${esc(j.name)}</button>`;
  if(mode==="today"){
    const t=today(),bits=[j.work===t&&"ถ่ายวันนี้",j.draft===t&&"ส่งดราฟวันนี้",j.post===t?"ลงโพสต์วันนี้":j.post&&"ลงโพสต์ "+thd(j.post)].filter(Boolean);
    return`<div class="card job"><div class="top">${name}<span class="tag${["รอเตรียมงาน","รอสินค้า","รอถ่าย"].includes(j.status)?" wait":""}">${esc(j.status)}</span></div><p class="sub">${esc(bits.join(" · "))}</p></div>`;
  }
  const dates=[j.work&&"ทำงาน "+thd(j.work),j.post&&"โพสต์ "+thd(j.post)].filter(Boolean).join(" · ");
  return`<div class="card job"><div class="top">${name}<span class="amt">${baht(net(j))}</span></div>
  ${dates?`<p class="sub">${esc(dates)}</p>`:""}${a?`<p class="sub ${c}">${esc(a)}</p>`:""}
  <div class="sels"><select data-id="${esc(j.id)}" data-k="status" aria-label="สถานะงาน">${opts(WORK,j.status)}</select><select data-id="${esc(j.id)}" data-k="pay" aria-label="สถานะเงิน">${opts(PAY,j.pay)}</select></div>
  ${got(j)&&wht(j)?`<label class="check"><input type="checkbox" data-id="${esc(j.id)}" data-k="cert"${j.cert?" checked":""}>ได้ใบ 50 ทวิ แล้ว</label>`:""}
  ${overdue(j)?`<p style="margin-top:10px"><button class="btn red" data-chase="${esc(j.id)}">ก๊อปข้อความทวง</button></p>`:""}</div>`;
}
const sum=(l,f)=>l.reduce((s,j)=>s+f(j),0);
const views={
home(){
  const L=all(),t=today(),tm=addDays(t,1),on=(j,d)=>!dead(j)&&[j.work,j.post,j.draft].includes(d);
  const now=L.filter(j=>on(j,t)),next=L.filter(j=>on(j,tm)),late=L.filter(overdue).sort((a,b)=>overdue(b)-overdue(a));
  const month=sum(L.filter(j=>got(j)&&j.paidDate.startsWith(t.slice(0,7))),net),g=S.cfg.goal,pct=g?Math.round(month/g*100):0;
  head("สวัสดี วันนี้มี "+now.length+" งาน",new Date().toLocaleDateString("th-TH-u-ca-gregory",{weekday:"long",day:"numeric",month:"short",year:"numeric"}),"",
   `<div class="links"><button data-go="sum">ภาษีและสรุป</button><button data-go="cal">ปฏิทิน</button><button data-go="cfg">เปลี่ยนสี / ตั้งค่า</button></div>`);
  const todo=L.filter(j=>!now.includes(j)&&unfinished(j)&&alertOf(j)[0]==="bad"),unbilled=L.filter(j=>!dead(j)&&j.status==="ส่งมอบ/ลงโพสต์แล้ว"&&j.pay==="ยังไม่วางบิล");
  return`${!L.length?`<div class="card"><b>ยังไม่มีงาน</b><p class="sub">กด “+ เพิ่มงาน” เพื่อจดงานแรก หรือลองดูหน้าตาตอนมีข้อมูลก่อน</p><p style="margin-top:10px"><button class="btn plain" data-act="demo">ดูข้อมูลตัวอย่าง</button></p></div>`:""}
  <div class="two"><div class="card stat"><small>ยอดค้างรับ</small><b>${baht(sum(L.filter(owed),net))}</b></div><div class="card stat"><small>รับแล้วเดือนนี้</small><b class="teal">${baht(month)}</b></div></div>
  ${late.map(j=>`<div class="card late"><div><b>เลยกำหนดจ่าย ${overdue(j)} วัน</b><p>${esc(j.name)} · ${baht(net(j))}</p></div><button class="btn red" data-chase="${esc(j.id)}">ก๊อปข้อความทวง</button></div>`).join("")}
  <h2>งานวันนี้</h2>${now.map(j=>jobCard(j,"today")).join("")||`<p class="sub">ว่าง ไม่มีงานวันนี้</p>`}
  ${next.length?`<h2>พรุ่งนี้</h2>${next.map(j=>jobCard(j)).join("")}`:""}
  <div class="card" style="margin-top:12px">${g?`<div class="between"><span>เป้าเดือนนี้ ${baht(g)}</span><b>${pct}%</b></div><div class="bar"><i style="width:${Math.min(100,pct)}%"></i></div>`:`<button class="name" data-go="cfg">ตั้งเป้ารายได้ต่อเดือน</button>`}</div>
  ${todo.length?`<h2>ต้องจัดการ</h2>${todo.map(j=>jobCard(j)).join("")}`:""}
  ${unbilled.length?`<h2>เสร็จแล้ว ยังไม่วางบิล</h2>${unbilled.map(j=>jobCard(j)).join("")}`:""}`;
},
list(){
  head("งานทั้งหมด","",`<button data-go="home">หน้าแรก</button>`);
  const f={all:()=>true,todo:unfinished,money:owed}[S.filter];
  return`<div class="tabs">${[["all","ทั้งหมด"],["todo","ยังไม่เสร็จ"],["money","รอเงิน"]].map(([k,n])=>`<button data-filter="${k}" aria-pressed="${S.filter===k}">${n}</button>`).join("")}</div>
  <div class="f"><input id="q" type="search" placeholder="ค้นหาชื่องานหรือแบรนด์" aria-label="ค้นหา" value="${esc(S.q)}"></div><div id="rows">${rows(f)}</div>`;
},
form(){
  const j=S.edit;
  head(j.created?"แก้ไขงาน":"เพิ่มงานใหม่","",`<button data-act="cancel">ยกเลิก</button>`);
  const inp=(k,l,type,extra="")=>`<div class="f"><label for="f_${k}">${l}</label><input id="f_${k}" name="${k}" type="${type}" value="${esc(j[k])}" ${extra}></div>`;
  const sel=(k,l,list)=>`<div class="f"><label for="f_${k}">${l}</label><select id="f_${k}" name="${k}">${opts(list,j[k])}</select></div>`;
  const money='min="0" step="0.01" inputmode="decimal"';
  return`<form id="form" novalidate>
  ${inp("name","ชื่องาน / แบรนด์","text",'placeholder="เช่น GlowLab เซรั่ม"')}
  ${sel("type","ประเภทงาน",TYPES)}
  <div class="two">${inp("work","วันที่ทำงาน","date")}${inp("post","วันที่ลงโพสต์","date")}</div>
  ${inp("fee","ค่าจ้างก่อนหัก (บาท)","number",money)}
  <label class="check" style="margin:0 0 14px"><input type="checkbox" name="wht" ${j.wht?"checked":""}>หัก ณ ที่จ่าย ${esc(j.rate)}%</label>
  ${sel("credit","เครดิตเทอม",CREDIT)}
  <details ${j.created?"open":""}><summary>ข้อมูลเพิ่มเติม (ดราฟ, สำรองจ่าย, ลิงก์)</summary>
  ${inp("draft","เดดไลน์ส่งดราฟ","date")}${inp("reimb","ค่าสำรองจ่าย (ลูกค้าจ่ายคืน)","number",money)}${inp("expense","ค่าใช้จ่ายของงาน (จ่ายออกเอง)","number",money)}
  ${sel("platform","แพลตฟอร์ม",PLAT)}${inp("link","ลิงก์โฟลเดอร์งาน","url",'placeholder="https://"')}
  ${/^https:\/\//.test(j.link)?`<p class="f"><a href="${esc(j.link)}" target="_blank" rel="noopener">เปิดโฟลเดอร์งาน</a></p>`:""}
  ${sel("status","สถานะงาน",WORK)}${sel("pay","สถานะเงิน",PAY)}${inp("payDate","วันกำหนดจ่าย (ถ้าระบุเอง)","date")}${inp("paidDate","วันที่รับเงิน","date")}
  <label class="check" style="margin:0 0 14px"><input type="checkbox" name="cert" ${j.cert?"checked":""}>ได้ใบ 50 ทวิ แล้ว</label>
  <div><label for="f_note">หมายเหตุ</label><textarea id="f_note" name="note" rows="3">${esc(j.note)}</textarea></div></details>
  <div class="total" aria-live="polite"><div id="calc"></div><b id="calcNet"></b></div>
  <p class="bad" id="err" role="alert"></p>
  <button class="btn wide">บันทึกงาน</button>
  ${j.created?`<button type="button" class="btn wide ${S.confirm?"red":"plain"}" data-act="delete">${S.confirm?"กดอีกครั้งเพื่อลบถาวร":"ลบงานนี้"}</button>`:""}</form>`;
},
sum(){
  head("ภาษีและสรุป","ปี ค.ศ. "+S.year+" (พ.ศ. "+(S.year+543)+")",`<button data-go="home">หน้าแรก</button>`);
  const L=all(),y=String(S.year),paid=L.filter(j=>got(j)&&j.paidDate.startsWith(y));
  const gross=sum(paid,j=>num(j.fee)),tax=sum(paid,wht),exp=sum(paid,j=>num(j.expense)),p=gross/S.cfg.vat*100;
  const miss=L.filter(j=>got(j)&&wht(j)&&!j.cert);
  const months=MON.map((m,i)=>{const k=y+"-"+String(i+1).padStart(2,"0");return[m,sum(L.filter(j=>got(j)&&j.paidDate.startsWith(k)),net),sum(L.filter(j=>owed(j)&&due(j).startsWith(k)),net)]});
  return`<div class="f"><label for="year">ปีที่ดู</label><select id="year">${opts([2025,2026,2027,2028,2029,2030].map(n=>[n,n]),S.year)}</select></div>
  <div class="two"><div class="card stat"><small>ค่าจ้างก่อนหักที่รับแล้ว</small><b>${baht(gross)}</b></div><div class="card stat"><small>ถูกหัก ณ ที่จ่าย</small><b class="teal">${baht(tax)}</b></div></div>
  <div class="card"><div class="between"><span>เทียบเกณฑ์จด VAT ${baht(S.cfg.vat)}</span><b>${p.toFixed(p&&p<10?1:0)}%</b></div><div class="bar"><i style="width:${Math.min(100,p)}%"></i></div>
  <p class="sub ${p>=80?"bad":""}">${p>=100?"เกินเกณฑ์ VAT แล้ว ควรปรึกษาสรรพากร":p>=80?"ใกล้เกณฑ์ VAT":"ยังห่างเกณฑ์ VAT"}</p></div>
  <div class="card"><div class="between"><span>ค่าใช้จ่ายของงานที่รับเงินแล้ว</span><b>${baht(exp)}</b></div><div class="between"><span>เงินรอเข้าใน 30 วัน</span><b>${baht(sum(L.filter(j=>owed(j)&&due(j)&&due(j)<=addDays(today(),30)),net))}</b></div><div class="between"><span>สำรองจ่ายที่รอรับคืน</span><b>${baht(sum(L.filter(owed),j=>num(j.reimb)))}</b></div></div>
  <h2>ยังไม่ได้ใบ 50 ทวิ (${miss.length})</h2>${miss.map(j=>`<div class="card"><div class="between"><b>${esc(j.name)}</b><span>ภาษี ${baht(wht(j))}</span></div><label class="check"><input type="checkbox" data-id="${esc(j.id)}" data-k="cert">ได้ใบ 50 ทวิ แล้ว</label></div>`).join("")||`<p class="sub">ครบแล้ว ไม่มีใบค้าง</p>`}
  <h2>รายเดือน</h2><div class="card"><table><tr><th>เดือน</th><th>ได้รับแล้ว</th><th>ค้างรับ</th></tr>${months.map(([m,a,b])=>`<tr><td>${m}</td><td>${baht(a)}</td><td>${baht(b)}</td></tr>`).join("")}</table><p class="sub">ค้างรับนับตามเดือนที่ครบกำหนดจ่าย</p></div>
  <h2>ตามประเภทงาน</h2><div class="card"><table><tr><th>ประเภท</th><th>ค่าจ้าง</th><th>จำนวน</th></tr>${TYPES.map(t=>{const l=paid.filter(j=>j.type===t);return`<tr><td>${t}</td><td>${baht(sum(l,j=>num(j.fee)))}</td><td>${l.length}</td></tr>`}).join("")}</table></div>
  <p class="sub">ตัวเลขภาษีและเกณฑ์ VAT เป็นการประมาณเบื้องต้น ไม่ใช่คำปรึกษาด้านภาษี และยังไม่ได้คำนวณภาษีเงินได้ปลายปี</p>
  ${S.dl?`<p style="margin-top:12px"><button class="btn wide" data-act="csv">ดาวน์โหลดข้อมูลทุกงาน (CSV)</button></p>`:""}`;
},
cal(){
  head("ปฏิทินงาน","",`<button data-go="home">หน้าแรก</button>`);
  const[y,m]=S.ym.split("-").map(Number),first=new Date(y,m-1,1).getDay(),n=new Date(y,m,0).getDate();
  const L=all().filter(j=>!dead(j)),on=d=>L.filter(j=>[j.work,j.post,j.draft].includes(d));
  let cells="อา จ อ พ พฤ ศ ส".split(" ").map(d=>`<span class="sub">${d}</span>`).join("")+"<span></span>".repeat(first);
  for(let i=1;i<=n;i++){const d=S.ym+"-"+String(i).padStart(2,"0"),c=on(d).reduce((s,j)=>s+[j.work,j.post,j.draft].filter(x=>x===d).length,0);
    cells+=`<button data-day="${d}" class="n${Math.min(3,c)}${d===today()?" today":""}${d===S.day?" sel":""}" aria-label="${thdy(d)} ${c} รายการ">${i}${c?"<br>●"+c:""}</button>`}
  const sel=on(S.day);
  return`<div class="f"><label for="month">เดือน</label><input id="month" type="month" value="${S.ym}"></div><div class="cal">${cells}</div>
  <h2>${thdy(S.day)}</h2>${sel.map(j=>jobCard(j)).join("")||`<p class="sub">ไม่มีงานวันนี้</p>`}`;
},
cfg(){
  head("ตั้งค่า","",`<button data-go="home">หน้าแรก</button>`);
  const c=S.cfg,inp=(k,l)=>`<div class="f"><label for="c_${k}">${l}</label><input id="c_${k}" name="${k}" type="number" min="0" step="any" value="${esc(c[k])}"></div>`;
  return`<h2 style="margin-top:0">รูปแบบ</h2><div class="tabs">${[["art","อาร์ต"],["minimal","มินิมอล"]].map(([k,n])=>`<button type="button" data-style="${k}" aria-pressed="${c.style===k}">${n}</button>`).join("")}</div><h2>ชุดสี</h2><div class="themes">${Object.entries(THEMES).map(([k,v])=>`<button type="button" data-theme="${k}" aria-pressed="${c.theme===k}"><i style="background:linear-gradient(90deg,${v[5]} 0 40%,${v[7]} 40% 70%,${v[9]} 70%)"></i>${v[0]}</button>`).join("")}</div>
  <label class="pick"><input type="color" id="custom" value="${esc(c.custom)}">เลือกสีหลักเอง</label>
  <h2>การทำงาน</h2><form id="cfg">${inp("goal","เป้ารายได้ต่อเดือน (บาท)")}${inp("rate","อัตราหัก ณ ที่จ่าย (%) ใช้กับงานที่เพิ่มใหม่")}${inp("alert","แจ้งเตือนล่วงหน้า (วัน)")}${inp("vat","เกณฑ์จด VAT ต่อปี (บาท)")}
  <div class="f"><label for="c_particle">คำลงท้ายข้อความทวงเงิน</label><select id="c_particle" name="particle">${opts(["ครับ","ค่ะ"],c.particle)}</select></div>
  <button class="btn wide">บันทึกการตั้งค่า</button></form>
  <button class="btn plain wide" data-act="demo">${S.demo?"ปิดข้อมูลตัวอย่าง":"ดูข้อมูลตัวอย่าง"}</button>
  <h2>สำรองข้อมูล</h2>${S.dl?`<button class="btn wide" data-act="backup">ดาวน์โหลดไฟล์สำรอง</button>`:""}
  <label for="restore">กู้คืนจากไฟล์สำรอง (งานที่ซ้ำกันจะถูกแทนที่ด้วยข้อมูลในไฟล์)</label><input type="file" id="restore" accept=".json,application/json">`;
}};
function rows(f){
  const q=S.q.trim().toLowerCase();
  return all().filter(j=>f(j)&&j.name.toLowerCase().includes(q)).map(j=>jobCard(j)).join("")||`<p class="sub">ไม่มีงานในรายการนี้</p>`;
}
const backup=()=>JSON.stringify({app:"freelance-book",version:1,cfg:S.cfg,jobs:Object.values(S.jobs)},null,2);
const isDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v:"";
function clean(x){
  const j={...blank()};
  for(const k of Object.keys(j))if(k in x)j[k]=typeof j[k]==="boolean"?x[k]===true:String(x[k]??"");
  for(const k of ["work","post","draft","payDate","paidDate"])j[k]=isDate(j[k]);
  if(!/^[A-Za-z0-9_-]{1,60}$/.test(j.id))j.id=blank().id;
  if(!WORK.includes(j.status))j.status=WORK[0];
  if(!PAY.includes(j.pay))j.pay=PAY[0];
  j.rate=Math.min(100,num(j.rate));j.created=num(x.created)||Date.now();
  return j;
}
async function restore(file){
  let list;
  try{const d=JSON.parse(await file.text());if(d.app!=="freelance-book"||!Array.isArray(d.jobs))throw 0;list=d.jobs.filter(x=>x&&typeof x==="object").map(clean).filter(j=>j.name)}
  catch{return toast("ไฟล์นี้ไม่ใช่ไฟล์สำรองของสมุดงาน")}
  if(S.demo)endDemo();
  let n=0;for(const j of list)if(await saveJob(j))n++;
  render();toast("กู้คืน "+n+" จาก "+list.length+" งาน");
}
function render(){
  $("main").innerHTML=banner()+views[S.view]()+(S.copy?`<div class="card"><label for="copybox">กดค้างเพื่อคัดลอกข้อความ</label><textarea id="copybox" rows="6" readonly>${esc(S.copy)}</textarea></div>`:"");
  document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.go===S.view&&S.view!=="form"?"page":"false"));
  if(S.view==="form")calc();
}
function readForm(){
  const f=$("form"),j={...S.edit};
  for(const el of f.elements)if(el.name)j[el.name]=el.type==="checkbox"?el.checked:el.value;
  return j;
}
function calc(){const j=readForm();$("calc").innerHTML=`หักภาษี ${baht(wht(j))}<br>ยอดที่จะได้รับ`;$("calcNet").textContent=baht(net(j))}
const blank=()=>({id:"j"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:"",type:TYPES[0],platform:"",work:"",post:"",draft:"",status:"รอเตรียมงาน",fee:"",wht:true,rate:S.cfg.rate,reimb:"",expense:"",credit:"30",payDate:"",pay:"ยังไม่วางบิล",paidDate:"",cert:false,link:"",note:""});
function endDemo(){S.demo=null;if(S.realCfg){S.cfg=S.realCfg;S.realCfg=null}}
function go(v){if(v==="form"&&S.demo){endDemo();toast("ปิดข้อมูลตัวอย่างแล้ว งานนี้จะบันทึกจริง")}S.view=v;S.confirm=false;S.copy="";if(v==="form")S.edit=blank();render();scrollTo(0,0)}
function csv(){
  const h=["ชื่องาน","ประเภท","แพลตฟอร์ม","วันทำงาน","วันลงโพสต์","เดดไลน์ดราฟ","สถานะงาน","ค่าจ้างก่อนหัก","หัก ณ ที่จ่าย","ค่าสำรองจ่าย","ยอดสุทธิ","ค่าใช้จ่าย","เครดิตเทอม","กำหนดจ่าย","สถานะเงิน","วันรับเงิน","ใบ 50 ทวิ","ลิงก์","หมายเหตุ"];
  const cell=v=>{v=String(v??"");if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
  const r=all().map(j=>[j.name,j.type,j.platform,j.work,j.post,j.draft,j.status,num(j.fee),wht(j),num(j.reimb),net(j),num(j.expense),j.credit,due(j),j.pay,j.paidDate,j.cert?"ได้แล้ว":"ยังไม่ได้",j.link,j.note]);
  return"\ufeff"+[h,...r].map(x=>x.map(cell).join(",")).join("\r\n");
}

document.addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.go)return go(d.go);
  if(d.theme)return setTheme(d.theme);
  if(d.style)return setLook({style:d.style});
  if(d.edit){S.edit={...(S.demo||S.jobs)[d.edit]};S.view="form";S.confirm=false;S.copy="";render();return scrollTo(0,0)}
  if(d.filter){S.filter=d.filter;return render()}
  if(d.day){S.day=d.day;return render()}
  if(d.chase){
    const text=chase((S.demo||S.jobs)[d.chase]);
    try{await navigator.clipboard.writeText(text);toast("คัดลอกข้อความทวงแล้ว")}catch{S.copy=text;render();$("copybox").select();$("copybox").scrollIntoView({block:"center"})}
    return;
  }
  if(d.act==="cancel")return go("list");
  if(d.act==="demo"){S.demo=S.demo?null:demoData();if(S.demo&&!S.cfg.goal){S.realCfg=S.cfg;S.cfg={...S.cfg,goal:30000}}else if(!S.demo&&S.realCfg){S.cfg=S.realCfg;S.realCfg=null}return go("home")}
  if(d.act==="delete"){if(!S.confirm){S.edit=readForm();S.confirm=true;return render()}await removeJob(S.edit.id);toast("ลบงานแล้ว");return go("list")}
  if(d.act==="backup"){try{await S.dl.save({filename:"freelance-backup-"+today()+".json",data:backup()})}catch(x){if(x.code!=="declined")toast("ดาวน์โหลดไม่ได้")}return}
  if(d.act==="csv"){try{await S.dl.save({filename:"freelance-jobs-"+today()+".csv",data:csv()})}catch(x){if(x.code!=="declined")toast("ดาวน์โหลดไม่ได้ ลองเปิดหน้านี้ในเบราว์เซอร์")}}
});
document.addEventListener("input",e=>{
  if(e.target.id==="q"){S.q=e.target.value;$("rows").innerHTML=rows({all:()=>true,todo:unfinished,money:owed}[S.filter])}
  else if(e.target.closest("#form"))calc();
});
document.addEventListener("change",async e=>{
  const t=e.target;
  if(t.id==="restore"){if(t.files[0])await restore(t.files[0]);return}
  if(t.id==="custom")return setTheme("custom",t.value);
  if(t.id==="year"){S.year=Number(t.value);return render()}
  if(t.id==="month"){if(t.value){S.ym=t.value;S.day=t.value+"-01";render()}return}
  if(t.dataset.id){
    const j={...(S.demo||S.jobs)[t.dataset.id]},k=t.dataset.k;
    j[k]=t.type==="checkbox"?t.checked:t.value;
    if(k==="pay"&&j.pay==="ได้รับเงินแล้ว"&&!j.paidDate)j.paidDate=today();
    const p=saveJob(j);render();if(await p)toast("บันทึกแล้ว");
  }
});
document.addEventListener("submit",async e=>{
  e.preventDefault();
  if(e.target.id==="cfg"){
    const f=new FormData(e.target),c={style:S.cfg.style,theme:S.cfg.theme,custom:S.cfg.custom,goal:num(f.get("goal")),rate:Math.min(100,num(f.get("rate"))),alert:num(f.get("alert")),vat:num(f.get("vat"))||DEF.vat,particle:f.get("particle")};
    S.cfg=c;
    if(S.store&&!S.demo)try{await queue("cfg",()=>S.store.cfg.set(c))}catch{chain.cfg=null;return fail()}
    toast("บันทึกการตั้งค่าแล้ว");return go("home");
  }
  const j=readForm();
  if(!j.name.trim()){$("err").textContent="ใส่ชื่องานหรือแบรนด์ก่อนบันทึก";$("f_name").focus();return}
  j.name=j.name.trim();j.created=j.created||Date.now();
  if(j.pay==="ได้รับเงินแล้ว"&&!j.paidDate)j.paidDate=today();
  const p=saveJob(j);S.filter="all";S.q="";go("list");if(await p)toast("บันทึกงานแล้ว");
});

async function boot(){
  const temp="ยังเชื่อมที่เก็บข้อมูลไม่ได้ สิ่งที่กรอกจะหายเมื่อปิดหน้านี้ ลองลงชื่อเข้าใช้แล้วเปิดใหม่";
  try{
    const use=n=>window.claude?.use?window.claude.use(n):Promise.resolve(null);
    use("downloads").then(d=>{S.dl=d;if(S.view==="sum"||S.view==="cfg")render()});
    const[db,user]=await Promise.all([use("db"),use("user")]);
    const id=await user?.id();
    if(!db||!id){S.warn=temp;return render()}
    const base="data/users/"+id;
    const store={jobs:db.collection(base+"/book/jobs"),cfg:db.doc(base+"/book")};
    const timer=setTimeout(()=>{S.warn="โหลดข้อมูลช้ากว่าปกติ รายการที่เห็นอาจยังไม่ครบ";if(S.view!=="form")render()},10000);
    const bad=()=>{clearTimeout(timer);S.warn="โหลดข้อมูลไม่สำเร็จ ลองเปิดหน้านี้ใหม่";render()};
    store.cfg.onSnapshot(s=>{if(s.exists){const c={...DEF,...s.data()};if(S.demo)S.realCfg=c;else S.cfg=c;paint();if(S.view!=="form"&&S.view!=="cfg")render()}},bad);
    store.jobs.onSnapshot(s=>{
      S.store=store;S.jobs=Object.fromEntries(s.docs.map(d=>[d.id,{...d.data()}]));
      if(!s.metadata.fromCache){clearTimeout(timer);S.warn=""}
      const a=document.activeElement;
      if(!["form","cfg"].includes(S.view)&&a?.id!=="q")render();
    },bad);
    S.store=store;
  }catch{S.warn=temp;render()}
}
try{const[t,c,y]=JSON.parse(localStorage.getItem("theme"));S.cfg.theme=t;S.cfg.custom=c;S.cfg.style=y||"art"}catch{}
paint();render();boot();
