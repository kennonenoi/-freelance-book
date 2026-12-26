"use strict";
const WORK=["รอเตรียมงาน","รอสินค้า","รอถ่าย","ถ่ายแล้ว","กำลังตัดต่อ","ส่งตรวจ","รอแก้ไข","ส่งมอบ/ลงโพสต์แล้ว","ยกเลิก"];
const PAY=["ยังไม่วางบิล","วางบิลแล้ว/รอจ่าย","ได้รับเงินแล้ว","ยกเลิก"];
const TYPES=["รีวิวสินค้า","งานจ้างถ่ายคอนเทนต์","ถ่ายซีรีส์","อื่นๆ"];
const PLAT=["","TikTok","Instagram","Facebook","YouTube","Shopee Video","Lemon8","X (Twitter)","อื่นๆ"];
const CREDIT=[["0","วันลงโพสต์"],["7","7 วันหลังโพสต์"],["15","15 วันหลังโพสต์"],["30","30 วันหลังโพสต์"],["45","45 วันหลังโพสต์"],["60","60 วันหลังโพสต์"],["90","90 วันหลังโพสต์"],["","ยังไม่ระบุ"]];
const MON="ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.".split(" ");
const DEF={rate:3,goal:0,vat:1800000,alert:3,particle:"ครับ",style:"art"};
function paint(){document.documentElement.dataset.style=S.cfg.style;try{localStorage.setItem("style",S.cfg.style)}catch{}}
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
const cash=j=>j.deal!=="barter",bart=j=>j.deal==="barter"||j.deal==="both";
const wht=j=>cash(j)&&j.wht?r2(num(j.fee)*j.rate/100):0;
const net=j=>cash(j)?r2(num(j.fee)-wht(j)+num(j.reimb)):0;
const due=j=>j.payDate||(j.credit!==""&&j.post?addDays(j.post,Number(j.credit)):"");
const dead=j=>j.status==="ยกเลิก"||j.pay==="ยกเลิก";
const owed=j=>cash(j)&&!dead(j)&&j.pay!=="ได้รับเงินแล้ว";
const got=j=>cash(j)&&!dead(j)&&j.pay==="ได้รับเงินแล้ว";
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
  if(done&&bart(j)&&!j.barterGot)return["bad","งานเสร็จแล้ว ยังไม่ได้ของ barter"];
  if(done&&cash(j)&&j.pay==="ยังไม่วางบิล")return["bad","งานเสร็จแล้ว ยังไม่วางบิล"];
  if(cash(j)&&j.pay==="วางบิลแล้ว/รอจ่าย"&&due(j)&&diff(due(j),t)<=w)return["bad","ใกล้ครบกำหนดจ่าย "+thd(due(j))];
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
const DEDUCT=[["life","เบี้ยประกันชีวิต"],["health","เบี้ยประกันสุขภาพ"],["social","ประกันสังคม"],["fund","กองทุน (RMF, ThaiESG, สำรองเลี้ยงชีพ)"],["donate","เงินบริจาค"],["other","ลดหย่อนอื่น ๆ"]];
const S={demoTax:{},taxYear:new Date().getMonth()<3?new Date().getFullYear()-1:new Date().getFullYear(),tasks:{},jobs:{},cfg:{...DEF},view:"home",edit:null,filter:"all",q:"",year:new Date().getFullYear(),ym:today().slice(0,7),day:today(),demo:null,store:null,warn:"",confirm:false,copy:""};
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
  S.demoTasks={e:{...blankTask("event",addDays(t,1)),id:"te",name:"งานเปิดตัวแบรนด์",time:"14:00",place:"สยาม",created:1},d:{...blankTask("todo",t),id:"td",name:"ส่งใบวางบิล",created:2}};
  S.demoTasks={te:S.demoTasks.e,td:S.demoTasks.d};
  const add=(id,x)=>o[id]={id,type:"รีวิวสินค้า",platform:"TikTok",work:"",post:"",draft:"",status:"ส่งมอบ/ลงโพสต์แล้ว",fee:0,wht:true,rate:3,reimb:0,expense:0,credit:"30",payDate:"",pay:"วางบิลแล้ว/รอจ่าย",paidDate:"",cert:false,link:"",note:"",created:Date.now()-Object.keys(o).length,...x};
  add("g",{name:"GlowLab เซรั่มวิตามินซี",fee:8000,work:t,post:addDays(t,8),status:"รอถ่าย",pay:"ยังไม่วางบิล"});
  add("a",{name:"ABC ซีรีส์ EP1-3",type:"ถ่ายซีรีส์",fee:18000,work:addDays(t,-3),draft:t,post:addDays(t,10),status:"ถ่ายแล้ว",pay:"ยังไม่วางบิล"});
  add("u",{name:"UrbanDesk โต๊ะทำงาน",fee:15000,work:addDays(t,-40),post:addDays(t,-34)});
  add("s",{name:"Mintly สำรองจ่ายค่าสินค้า",fee:2000,reimb:950,work:addDays(t,-12),post:addDays(t,-6)});
  add("c",{name:"Cafe X ถ่ายคอนเทนต์",type:"งานจ้างถ่ายคอนเทนต์",fee:12000,pay:"ได้รับเงินแล้ว",paidDate:t.slice(0,8)+"01",post:addDays(t,-25)});
  add("b",{name:"บ้านสวน รีวิวที่พัก",fee:6000,wht:false,pay:"ได้รับเงินแล้ว",paidDate:t.slice(0,8)+"01",post:addDays(t,-20),cert:false});
  return o;
}

/* ---- อีเวนต์และสิ่งที่ต้องทำ ---- */
const tasks=()=>Object.values(S.demo?S.demoTasks:S.tasks).sort((a,b)=>(a.date||"9").localeCompare(b.date||"9")||(a.time||"99").localeCompare(b.time||"99"));
const getTask=id=>(S.demo?S.demoTasks:S.tasks)[id];
async function saveTask(x){
  if(S.demo){S.demoTasks[x.id]=x;return true}
  const old=S.tasks[x.id];S.tasks[x.id]=x;
  if(!S.store)return true;
  return queue(x.id,()=>S.store.tasks.doc(x.id).set(x).then(()=>true,()=>{if(old)S.tasks[x.id]=old;else delete S.tasks[x.id];fail();render();return false}));
}
async function removeTask(id){
  if(S.demo){delete S.demoTasks[id];return}
  const old=S.tasks[id];delete S.tasks[id];
  if(S.store)await queue(id,()=>S.store.tasks.doc(id).delete().catch(()=>{S.tasks[id]=old;fail()}));
}
const blankTask=(kind,date)=>({id:"t"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kind,name:"",date:date||(kind==="event"?today():""),time:"",place:"",note:"",done:false});
function taskCard(x){
  const late=x.kind==="todo"&&!x.done&&x.date&&x.date<today();
  const bits=[x.kind==="event"?"อีเวนต์":"ต้องทำ",x.date&&thd(x.date),x.time,x.place].filter(Boolean).join(" · ");
  return`<div class="card job"><div class="top"><input type="checkbox" data-task="${esc(x.id)}"${x.done?" checked":""} aria-label="ทำแล้ว"><button class="name" style="flex:1${x.done?";text-decoration:line-through;opacity:.6":""}" data-tedit="${esc(x.id)}">${esc(x.name)}</button></div><p class="sub${late?" bad":""}">${esc(bits)}${late?" · เลยกำหนด":""}</p></div>`;
}
const kindTabs=k=>`<div class="tabs">${[["job","งาน"],["event","อีเวนต์"],["todo","ต้องทำ"]].map(([a,n])=>`<button type="button" data-kind="${a}" aria-pressed="${a===k}">${n}</button>`).join("")}</div>`;

/* ---- แฟ้มภาษี ---- */
const taxData=()=>(S.demo?S.demoTax:S.cfg.tax||{})[S.taxYear]||{};
async function saveTax(patch){
  const next={...taxData(),...patch};
  if(S.demo){S.demoTax={...S.demoTax,[S.taxYear]:next};return true}
  S.cfg={...S.cfg,tax:{...(S.cfg.tax||{}),[S.taxYear]:next}};
  if(S.store)try{await queue("cfg",()=>S.store.cfg.set(S.cfg))}catch{chain.cfg=null;fail();return false}
  return true;
}
const paidIn=y=>all().filter(j=>got(j)&&j.paidDate.startsWith(String(y))).sort((a,b)=>a.paidDate.localeCompare(b.paidDate));
const check=(j,k,label)=>`<label class="check"><input type="checkbox" data-id="${esc(j.id)}" data-k="${k}"${j[k]?" checked":""}>${label}</label>`;
function taxCsv(){
  const cell=v=>{v=String(v??"");if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'},t=taxData();
  const r=[["วันรับเงิน","งาน / แบรนด์","ค่าจ้างก่อนหัก","หัก ณ ที่จ่าย","ยอดสุทธิ","ใบ 50 ทวิ","หลักฐานรับเงิน"],
    ...paidIn(S.taxYear).map(j=>[j.paidDate,j.name,num(j.fee),wht(j),net(j),wht(j)?(j.cert?"มีแล้ว":"ยังไม่มี"):"ไม่ถูกหัก",j.proof?"มีแล้ว":"ยังไม่มี"]),
    [],["ค่าลดหย่อน","จำนวนเงิน"],...DEDUCT.map(([k,n])=>[n,num(t[k])])];
  return"\ufeff"+r.map(x=>x.map(cell).join(",")).join("\r\n");
}

/* ---- ไฟล์แนบ ---- */
const KINDS=[["slip","สลิปโอนเงิน"],["cert","ใบ 50 ทวิ"],["bill","ใบแจ้งหนี้"],["other","อื่น ๆ"]];
const isImg=f=>/\.(jpe?g|png|webp)$/i.test(f.name);
const fileUrl=async id=>await S.assets?.url?.(id)||"/_blob/"+encodeURIComponent(id);
const fileLink=f=>`<span>${esc((KINDS.find(k=>k[0]===f.kind)||KINDS[3])[1])}: ${esc(f.name)}${S.shown?.id===f.id?`<img src="${esc(S.shown.url)}" alt="${esc(f.name)}" style="display:block;max-width:100%;margin-top:8px">`:""}</span><span style="white-space:nowrap">${isImg(f)?`<button type="button" data-view="${esc(f.id)}">${S.shown?.id===f.id?"ปิด":"ดู"}</button> `:""}${S.dl?`<button type="button" data-save="${esc(f.id)}" data-name="${esc(f.name)}">บันทึก</button>`:""}</span>`;
async function viewFile(id){
  if(S.view==="form")S.edit=readForm();
  S.shown=S.shown?.id===id?null:{id,url:await fileUrl(id)};
  const open=[...document.querySelectorAll("details")].map(d=>d.open);render();
  document.querySelectorAll("details").forEach((d,i)=>d.open=open[i]);
}
async function saveFile(id,name){
  try{const r=await fetch(await fileUrl(id));if(!r.ok)throw 0;await S.dl.save({filename:name,data:await r.blob()})}
  catch(x){if(x?.code!=="declined")toast("บันทึกไฟล์ไม่ได้ ลองเปิดหน้านี้ในเบราว์เซอร์")}
}
function filesBox(j){
  if(!S.assets||S.demo)return S.demo?`<div class="card"><b>ไฟล์แนบ</b><p class="sub">ข้อมูลตัวอย่างแนบไฟล์ไม่ได้</p></div>`:"";
  if(!j.created)return`<div class="card"><b>ไฟล์แนบ</b><p class="sub">บันทึกงานก่อน แล้วเปิดงานนี้เพื่อแนบสลิปหรือใบ 50 ทวิ</p></div>`;
  return`<div class="card"><b>ไฟล์แนบ</b>${(j.files||[]).map(f=>`<div class="file">${fileLink(f)}<button type="button" data-unfile="${esc(f.id)}">${S.drop===f.id?"กดอีกครั้งเพื่อลบ":"ลบ"}</button></div>`).join("")||`<p class="sub">ยังไม่มีไฟล์</p>`}
  <div class="f" style="margin-top:12px"><label for="fileKind">ชนิดเอกสาร</label><select id="fileKind">${opts(KINDS,S.fileKind||"slip")}</select></div>
  <label for="attach">เลือกรูปหรือ PDF</label><input type="file" id="attach" accept="image/jpeg,image/png,image/webp,application/pdf"></div>`;
}
async function keepFiles(id,files,flags){
  const ok=await saveJob({...S.jobs[id],files,...flags});
  if(ok&&S.edit?.id===id){S.edit={...readForm(),files,...flags};render()}
  return ok;
}
async function attach(file){
  const id=S.edit.id,kind=$("fileKind").value;S.fileKind=kind;toast("กำลังอัปโหลด…");
  let a;try{a=await S.assets.upload(file)}catch(x){return toast(x.code==="unsupported_type"?x.message:"อัปโหลดไม่สำเร็จ ลองอีกครั้ง")}
  const files=[...(S.jobs[id]?.files||[]),{id:a.id,kind,name:file.name}];
  if(await keepFiles(id,files,kind==="cert"?{cert:true}:kind==="other"?{}:{proof:true}))toast("แนบไฟล์แล้ว");
}
async function unfile(fid){
  if(S.drop!==fid){S.edit=readForm();S.drop=fid;return render()}
  const id=S.edit.id;S.drop=null;
  if(await keepFiles(id,(S.jobs[id].files||[]).filter(f=>f.id!==fid),{})){S.assets.delete(fid).catch(()=>{});toast("ลบไฟล์แล้ว")}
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
  return`<div class="card job"><div class="top">${name}<span class="amt">${cash(j)?baht(net(j))+(bart(j)?" + barter":""):"barter"}</span></div>
  ${dates?`<p class="sub">${esc(dates)}</p>`:""}${a?`<p class="sub ${c}">${esc(a)}</p>`:""}
  <div class="sels"><select data-id="${esc(j.id)}" data-k="status" aria-label="สถานะงาน">${opts(WORK,j.status)}</select>${cash(j)?`<select data-id="${esc(j.id)}" data-k="pay" aria-label="สถานะเงิน">${opts(PAY,j.pay)}</select>`:""}</div>
  ${bart(j)?`<p class="sub">ได้เป็น ${esc(j.barterItem||"สินค้า/บริการ")}${num(j.barterValue)?" (มูลค่า "+baht(num(j.barterValue))+")":""}</p><label class="check"><input type="checkbox" data-id="${esc(j.id)}" data-k="barterGot"${j.barterGot?" checked":""}>ได้รับของแล้ว</label>`:""}
  ${got(j)&&wht(j)?`<label class="check"><input type="checkbox" data-id="${esc(j.id)}" data-k="cert"${j.cert?" checked":""}>ได้ใบ 50 ทวิ แล้ว</label>`:""}
  ${overdue(j)?`<p style="margin-top:10px"><button class="btn red" data-chase="${esc(j.id)}">ก๊อปข้อความทวง</button></p>`:""}</div>`;
}
const sum=(l,f)=>l.reduce((s,j)=>s+f(j),0);
const views={
tax(){
  const y=S.taxYear,L=paidIn(y),t=taxData();
  head("แฟ้มภาษี","รายได้ปี "+(y+543)+" ยื่นในปี "+(y+544),`<button data-go="home">หน้าแรก</button>`);
  const withTax=L.filter(j=>wht(j)),noCert=withTax.filter(j=>!j.cert),noProof=L.filter(j=>!j.proof);
  const barter=all().filter(j=>!dead(j)&&bart(j)&&j.barterGot&&(j.post||j.work||iso(new Date(j.created))).startsWith(String(y)));
  const months=[...new Set(L.map(j=>j.paidDate.slice(0,7)))];
  return`<div class="f"><label for="taxYear">ปีรายได้</label><select id="taxYear">${opts([2025,2026,2027,2028,2029,2030].map(n=>[n,n+543]),y)}</select></div>
  <div class="two"><div class="card stat"><small>รายได้ก่อนหัก</small><b>${baht(sum(L,j=>num(j.fee)))}</b></div><div class="card stat"><small>ถูกหักภาษีไว้แล้ว</small><b>${baht(sum(L,wht))}</b></div></div>
  <h2>1. รายได้ทุกแบรนด์</h2>${months.map(m=>{const l=L.filter(j=>j.paidDate.startsWith(m));return`<details><summary>${MON[Number(m.slice(5))-1]} · ${l.length} งาน · ${baht(sum(l,j=>num(j.fee)))}</summary><table>${l.map(j=>`<tr><td>${esc(j.name)}</td><td>${baht(num(j.fee))}</td></tr>`).join("")}</table></details>`}).join("")||`<p class="sub">ยังไม่มีงานที่รับเงินในปีนี้</p>`}
  ${barter.length?`<p class="sub">มีของจาก barter อีก ${barter.length} งาน มูลค่า ${baht(sum(barter,j=>num(j.barterValue)))} (ไม่รวมในยอดด้านบน)</p>`:""}
  ${L.some(j=>j.files?.length)&&!S.demo?`<details><summary>เอกสารที่แนบไว้ปีนี้</summary>${L.filter(j=>j.files?.length).map(j=>`<p style="margin-top:8px"><b>${esc(j.name)}</b></p>${j.files.map(f=>`<div class="file">${fileLink(f)}</div>`).join("")}`).join("")}</details>`:""}
  <h2>2. ใบ 50 ทวิ (${withTax.length-noCert.length}/${withTax.length})</h2>${noCert.map(j=>`<div class="card"><b>${esc(j.name)}</b><p class="sub">ถูกหัก ${baht(wht(j))}</p>${check(j,"cert","ได้ใบ 50 ทวิ แล้ว")}</div>`).join("")||`<p class="sub">ไม่มีใบค้าง</p>`}
  <h2>3. หลักฐานรับเงิน (${L.length-noProof.length}/${L.length})</h2><p class="sub">สลิปโอน, statement หรือใบแจ้งหนี้</p>${noProof.map(j=>`<div class="card"><b>${esc(j.name)}</b><p class="sub">${thdy(j.paidDate)} · ${baht(net(j))}</p>${check(j,"proof","เก็บหลักฐานแล้ว")}</div>`).join("")||`<p class="sub">ครบแล้ว</p>`}
  <h2>4. ค่าลดหย่อน</h2><div class="card"><p class="sub" style="margin:0 0 10px">ใส่ยอดที่จ่ายจริง สิทธิแต่ละรายการมีเพดาน ให้ตรวจกับสรรพากรก่อนยื่น</p>${DEDUCT.map(([k,n])=>`<div class="f"><label for="x_${k}">${n}</label><input id="x_${k}" data-tax="${k}" type="number" min="0" inputmode="decimal" value="${esc(t[k]||"")}"></div>`).join("")}</div>
  <h2>5. ยื่น ภ.ง.ด.90</h2><div class="card"><p>ช่วงยื่นตามปกติ 1 ม.ค. – 31 มี.ค. ${y+544}</p><p><a href="https://efiling.rd.go.th/rd-cms/" target="_blank" rel="noopener">ไปเว็บยื่นภาษีของกรมสรรพากร</a></p><label class="check"><input type="checkbox" data-tax="filed"${t.filed?" checked":""}>ยื่นแล้ว</label></div>
  ${S.dl?`<button class="btn wide" data-act="taxcsv">ดาวน์โหลดแฟ้มภาษีปีนี้ (CSV)</button>`:""}
  <p class="sub">หน้านี้ใช้รวบรวมข้อมูล ไม่ได้คำนวณภาษีที่ต้องจ่าย และไม่ใช่คำปรึกษาด้านภาษี ไฟล์เอกสารจริงให้เก็บแยกไว้</p>`;
},
home(){
  const L=all(),t=today(),tm=addDays(t,1),on=(j,d)=>!dead(j)&&[j.work,j.post,j.draft].includes(d);
  const now=L.filter(j=>on(j,t)),next=L.filter(j=>on(j,tm)),late=L.filter(overdue).sort((a,b)=>overdue(b)-overdue(a));
  const month=sum(L.filter(j=>got(j)&&j.paidDate.startsWith(t.slice(0,7))),net),g=S.cfg.goal,pct=g?Math.round(month/g*100):0;
  const X=tasks(),mine=X.filter(x=>x.date===t||x.kind==="todo"&&!x.done&&x.date&&x.date<t),tmr=X.filter(x=>x.date===tm),loose=X.filter(x=>x.kind==="todo"&&!x.done&&!x.date);
  head("สวัสดี วันนี้มี "+(now.length+mine.filter(x=>!x.done).length)+" อย่าง",new Date().toLocaleDateString("th-TH-u-ca-gregory",{weekday:"long",day:"numeric",month:"short",year:"numeric"}),"",
   `<div class="links"><button data-go="tax">แฟ้มภาษี</button><button data-go="sum">สรุปรายได้</button><button data-go="cfg">ตั้งค่า</button></div>`);
  const todo=L.filter(j=>!now.includes(j)&&unfinished(j)&&alertOf(j)[0]==="bad"),unbilled=L.filter(j=>cash(j)&&!dead(j)&&j.status==="ส่งมอบ/ลงโพสต์แล้ว"&&j.pay==="ยังไม่วางบิล");
  return`${!L.length?`<div class="card"><b>ยังไม่มีงาน</b><p class="sub">กด “+ เพิ่มงาน” เพื่อจดงานแรก หรือลองดูหน้าตาตอนมีข้อมูลก่อน</p><p style="margin-top:10px"><button class="btn plain" data-act="demo">ดูข้อมูลตัวอย่าง</button></p></div>`:""}
  <div class="two"><div class="card stat"><small>ยอดรอจ่าย</small><b>${baht(sum(L.filter(owed),net))}</b></div><div class="card stat"><small>ยอดที่ได้รับ</small><b class="teal">${baht(sum(L.filter(got),net))}</b></div></div>
  <div class="card between sum"><span>ยอดรวมทั้งหมด</span><b style="font-size:26px">${baht(sum(L.filter(j=>owed(j)||got(j)),net))}</b></div>
  ${late.map(j=>`<div class="card late"><div><b>เลยกำหนดจ่าย ${overdue(j)} วัน</b><p>${esc(j.name)} · ${baht(net(j))}</p></div><button class="btn red" data-chase="${esc(j.id)}">ก๊อปข้อความทวง</button></div>`).join("")}
  <h2>วันนี้</h2>${now.map(j=>jobCard(j,"today")).join("")+mine.map(taskCard).join("")||`<p class="sub">ว่าง ไม่มีงานหรือนัดวันนี้</p>`}
  ${next.length+tmr.length?`<h2>พรุ่งนี้</h2>${next.map(j=>jobCard(j)).join("")}${tmr.map(taskCard).join("")}`:""}
  ${loose.length?`<h2>ต้องทำ (ยังไม่กำหนดวัน)</h2>${loose.map(taskCard).join("")}`:""}
  <div class="card" style="margin-top:12px">${g?`<div class="between"><span>เป้าเดือนนี้ ${baht(g)}</span><b>${pct}%</b></div><p class="sub">รับแล้วเดือนนี้ ${baht(month)}</p><div class="bar"><i style="width:${Math.min(100,pct)}%"></i></div>`:`<button class="name" data-go="cfg">ตั้งเป้ารายได้ต่อเดือน</button>`}</div>
  ${todo.length?`<h2>ต้องจัดการ</h2>${todo.map(j=>jobCard(j)).join("")}`:""}
  ${unbilled.length?`<h2>เสร็จแล้ว ยังไม่วางบิล</h2>${unbilled.map(j=>jobCard(j)).join("")}`:""}`;
},
list(){
  head("งานทั้งหมด","",`<button data-go="home">หน้าแรก</button>`);
  const f={all:()=>true,todo:unfinished,money:owed}[S.filter];
  return`<div class="tabs">${[["all","ทั้งหมด"],["todo","ยังไม่เสร็จ"],["money","รอเงิน"]].map(([k,n])=>`<button data-filter="${k}" aria-pressed="${S.filter===k}">${n}</button>`).join("")}</div>
  <div class="f"><input id="q" type="search" placeholder="ค้นหาชื่องานหรือแบรนด์" aria-label="ค้นหา" value="${esc(S.q)}"></div><div id="rows">${rows(f)}</div>`;
},
task(){
  const x=S.task,ev=x.kind==="event";
  head(x.created?(ev?"แก้ไขอีเวนต์":"แก้ไขสิ่งที่ต้องทำ"):"เพิ่มใหม่","",`<button data-act="back">ยกเลิก</button>`);
  const inp=(k,l,type)=>`<div class="f"><label for="t_${k}">${l}</label><input id="t_${k}" name="${k}" type="${type}" value="${esc(x[k])}"></div>`;
  return`${x.created?"":kindTabs(x.kind)}<form id="tform" novalidate>${inp("name",ev?"ชื่ออีเวนต์":"สิ่งที่ต้องทำ","text")}
  <div class="two">${inp("date",ev?"วันที่":"ทำภายในวันที่","date")}${inp("time","เวลา","time")}</div>${ev?inp("place","สถานที่","text"):""}
  <div class="f"><label for="t_note">หมายเหตุ</label><textarea id="t_note" name="note" rows="3">${esc(x.note)}</textarea></div>
  <p class="bad" id="err" role="alert"></p><button class="btn wide">บันทึก</button>
  ${x.created?`<button type="button" class="btn wide ${S.confirm?"red":"plain"}" data-act="tdelete">${S.confirm?"กดอีกครั้งเพื่อลบถาวร":"ลบรายการนี้"}</button>`:""}</form>`;
},
form(){
  const j=S.edit;
  head(j.created?"แก้ไขงาน":"เพิ่มงานใหม่","",`<button data-act="cancel">ยกเลิก</button>`);
  const inp=(k,l,type,extra="")=>`<div class="f"><label for="f_${k}">${l}</label><input id="f_${k}" name="${k}" type="${type}" value="${esc(j[k])}" ${extra}></div>`;
  const sel=(k,l,list)=>`<div class="f"><label for="f_${k}">${l}</label><select id="f_${k}" name="${k}">${opts(list,j[k])}</select></div>`;
  const money='min="0" step="0.01" inputmode="decimal"';
  return`${j.created?"":kindTabs("job")}<form id="form" novalidate>
  ${inp("name","ชื่องาน / แบรนด์","text",'placeholder="เช่น GlowLab เซรั่ม"')}
  ${sel("type","ประเภทงาน",TYPES)}
  <div class="two">${inp("work","วันที่ทำงาน","date")}${inp("post","วันที่ลงโพสต์","date")}</div>
  ${sel("deal","รับค่าจ้างเป็น",[["money","เงิน"],["barter","barter (ของหรือบริการแทนเงิน)"],["both","เงิน + barter"]])}
  <div id="barterF">${inp("barterItem","ของหรือบริการที่ได้","text",'placeholder="เช่น เซรั่ม 3 ขวด, ที่พัก 1 คืน"')}${inp("barterValue","มูลค่าโดยประมาณ (บาท)","number",money)}<label class="check" style="margin:0 0 14px"><input type="checkbox" name="barterGot" ${j.barterGot?"checked":""}>ได้รับของแล้ว</label></div>
  <div id="moneyF">${inp("fee","ค่าจ้างก่อนหัก (บาท)","number",money)}
  <label class="check" style="margin:0 0 14px"><input type="checkbox" name="wht" ${j.wht?"checked":""}>หัก ณ ที่จ่าย ${esc(j.rate)}%</label>
  ${sel("credit","เครดิตเทอม",CREDIT)}</div>
  <details ${j.created?"open":""}><summary>ข้อมูลเพิ่มเติม (ดราฟ, สำรองจ่าย, ลิงก์)</summary>
  ${inp("draft","เดดไลน์ส่งดราฟ","date")}${inp("reimb","ค่าสำรองจ่าย (ลูกค้าจ่ายคืน)","number",money)}${inp("expense","ค่าใช้จ่ายของงาน (จ่ายออกเอง)","number",money)}
  ${sel("platform","แพลตฟอร์ม",PLAT)}${inp("link","ลิงก์โฟลเดอร์งาน","url",'placeholder="https://"')}
  ${/^https:\/\//.test(j.link)?`<p class="f"><a href="${esc(j.link)}" target="_blank" rel="noopener">เปิดโฟลเดอร์งาน</a></p>`:""}
  ${sel("status","สถานะงาน",WORK)}${sel("pay","สถานะเงิน",PAY)}${inp("payDate","วันกำหนดจ่าย (ถ้าระบุเอง)","date")}${inp("paidDate","วันที่รับเงิน","date")}
  <label class="check" style="margin:0 0 14px"><input type="checkbox" name="cert" ${j.cert?"checked":""}>ได้ใบ 50 ทวิ แล้ว</label>
  <div><label for="f_note">หมายเหตุ</label><textarea id="f_note" name="note" rows="3">${esc(j.note)}</textarea></div></details>
  <div class="total" aria-live="polite"><div id="calc"></div><b id="calcNet"></b></div>
  ${filesBox(j)}<p class="bad" id="err" role="alert"></p>
  <button class="btn wide">บันทึกงาน</button>
  ${j.created?`<button type="button" class="btn wide ${S.confirm?"red":"plain"}" data-act="delete">${S.confirm?"กดอีกครั้งเพื่อลบถาวร":"ลบงานนี้"}</button>`:""}</form>`;
},
sum(){
  head("สรุปรายได้","ปี ค.ศ. "+S.year+" (พ.ศ. "+(S.year+543)+")",`<button data-go="home">หน้าแรก</button>`);
  const L=all(),y=String(S.year),paid=L.filter(j=>got(j)&&j.paidDate.startsWith(y));
  const gross=sum(paid,j=>num(j.fee)),tax=sum(paid,wht),exp=sum(paid,j=>num(j.expense)),p=gross/S.cfg.vat*100;
  const miss=L.filter(j=>got(j)&&wht(j)&&!j.cert);
  const months=MON.map((m,i)=>{const k=y+"-"+String(i+1).padStart(2,"0");return[m,sum(L.filter(j=>got(j)&&j.paidDate.startsWith(k)),net),sum(L.filter(j=>owed(j)&&due(j).startsWith(k)),net)]});
  return`<div class="f"><label for="year">ปีที่ดู</label><select id="year">${opts([2025,2026,2027,2028,2029,2030].map(n=>[n,n]),S.year)}</select></div>
  <div class="two"><div class="card stat"><small>ค่าจ้างก่อนหักที่รับแล้ว</small><b>${baht(gross)}</b></div><div class="card stat"><small>ถูกหัก ณ ที่จ่าย</small><b class="teal">${baht(tax)}</b></div></div>
  <div class="card"><div class="between"><span>เทียบเกณฑ์จด VAT ${baht(S.cfg.vat)}</span><b>${p.toFixed(p&&p<10?1:0)}%</b></div><div class="bar"><i style="width:${Math.min(100,p)}%"></i></div>
  <p class="sub ${p>=80?"bad":""}">${p>=100?"เกินเกณฑ์ VAT แล้ว ควรปรึกษาสรรพากร":p>=80?"ใกล้เกณฑ์ VAT":"ยังห่างเกณฑ์ VAT"}</p></div>
  <div class="card"><div class="between"><span>ค่าใช้จ่ายของงานที่รับเงินแล้ว</span><b>${baht(exp)}</b></div><div class="between"><span>เงินรอเข้าใน 30 วัน</span><b>${baht(sum(L.filter(j=>owed(j)&&due(j)&&due(j)<=addDays(today(),30)),net))}</b></div><div class="between"><span>สำรองจ่ายที่รอรับคืน</span><b>${baht(sum(L.filter(owed),j=>num(j.reimb)))}</b></div></div>
  <div class="card"><div class="between"><span>มูลค่า barter ที่ได้รับ</span><b>${baht(sum(L.filter(j=>!dead(j)&&bart(j)&&j.barterGot&&(j.post||j.work||iso(new Date(j.created))).startsWith(y)),j=>num(j.barterValue)))}</b></div><p class="sub">ของที่ได้แทนเงินอาจนับเป็นเงินได้ที่ต้องเสียภาษี (ประมวลรัษฎากร มาตรา 39) ยอดนี้แยกไว้ ไม่รวมในยอดด้านบน</p></div>
  <h2>ยังไม่ได้ใบ 50 ทวิ (${miss.length})</h2>${miss.map(j=>`<div class="card"><div class="between"><b>${esc(j.name)}</b><span>ภาษี ${baht(wht(j))}</span></div><label class="check"><input type="checkbox" data-id="${esc(j.id)}" data-k="cert">ได้ใบ 50 ทวิ แล้ว</label></div>`).join("")||`<p class="sub">ครบแล้ว ไม่มีใบค้าง</p>`}
  <h2>รายเดือน</h2><div class="card"><table><tr><th>เดือน</th><th>ได้รับแล้ว</th><th>ค้างรับ</th></tr>${months.map(([m,a,b])=>`<tr><td>${m}</td><td>${baht(a)}</td><td>${baht(b)}</td></tr>`).join("")}</table><p class="sub">ค้างรับนับตามเดือนที่ครบกำหนดจ่าย</p></div>
  <h2>ตามประเภทงาน</h2><div class="card"><table><tr><th>ประเภท</th><th>ค่าจ้าง</th><th>จำนวน</th></tr>${TYPES.map(t=>{const l=paid.filter(j=>j.type===t);return`<tr><td>${t}</td><td>${baht(sum(l,j=>num(j.fee)))}</td><td>${l.length}</td></tr>`}).join("")}</table></div>
  <p class="sub">ตัวเลขภาษีและเกณฑ์ VAT เป็นการประมาณเบื้องต้น ไม่ใช่คำปรึกษาด้านภาษี และยังไม่ได้คำนวณภาษีเงินได้ปลายปี</p>
  ${S.dl?`<p style="margin-top:12px"><button class="btn wide" data-act="csv">ดาวน์โหลดข้อมูลทุกงาน (CSV)</button></p>`:""}`;
},
cal(){
  head("ตารางชีวิต","",`<button data-go="home">หน้าแรก</button>`);
  const[y,m]=S.ym.split("-").map(Number),first=new Date(y,m-1,1).getDay(),n=new Date(y,m,0).getDate();
  const L=all().filter(j=>!dead(j)),on=d=>L.filter(j=>[j.work,j.post,j.draft].includes(d)),X=tasks();
  let cells="อา จ อ พ พฤ ศ ส".split(" ").map(d=>`<span class="sub">${d}</span>`).join("")+"<span></span>".repeat(first);
  for(let i=1;i<=n;i++){const d=S.ym+"-"+String(i).padStart(2,"0"),c=on(d).reduce((s,j)=>s+[j.work,j.post,j.draft].filter(x=>x===d).length,0)+X.filter(x=>x.date===d).length;
    cells+=`<button data-day="${d}" class="n${Math.min(3,c)}${d===today()?" today":""}${d===S.day?" sel":""}" aria-label="${thdy(d)} ${c} รายการ">${i}${c?"<br>●"+c:""}</button>`}
  const sel=on(S.day),mine=X.filter(x=>x.date===S.day),soon=X.filter(x=>!x.done&&x.date>today()&&x.date<=addDays(today(),14)&&x.date!==S.day),loose=X.filter(x=>x.kind==="todo"&&!x.done&&!x.date);
  return`<div class="f"><label for="month">เดือน</label><input id="month" type="month" value="${S.ym}"></div><div class="cal">${cells}</div>
  <h2>${thdy(S.day)}</h2>${mine.map(taskCard).join("")+sel.map(j=>jobCard(j)).join("")||`<p class="sub">ว่างทั้งวัน</p>`}
  ${soon.length?`<h2>14 วันข้างหน้า</h2>${soon.map(taskCard).join("")}`:""}${loose.length?`<h2>ต้องทำ (ยังไม่กำหนดวัน)</h2>${loose.map(taskCard).join("")}`:""}`;
},
cfg(){
  head("ตั้งค่า","",`<button data-go="home">หน้าแรก</button>`);
  const c=S.cfg,inp=(k,l)=>`<div class="f"><label for="c_${k}">${l}</label><input id="c_${k}" name="${k}" type="number" min="0" step="any" value="${esc(c[k])}"></div>`;
  return`<h2 style="margin-top:0">รูปแบบ</h2><div class="tabs">${[["art","ลายเส้น"],["minimal","มินิมอล"]].map(([k,n])=>`<button type="button" data-style="${k}" aria-pressed="${c.style===k}">${n}</button>`).join("")}</div><h2>การทำงาน</h2><form id="cfg">${inp("goal","เป้ารายได้ต่อเดือน (บาท)")}${inp("rate","อัตราหัก ณ ที่จ่าย (%) ใช้กับงานที่เพิ่มใหม่")}${inp("alert","แจ้งเตือนล่วงหน้า (วัน)")}${inp("vat","เกณฑ์จด VAT ต่อปี (บาท)")}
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
const backup=()=>JSON.stringify({app:"freelance-book",version:1,cfg:S.cfg,jobs:Object.values(S.jobs),tasks:Object.values(S.tasks)},null,2);
const isDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v:"";
function clean(x){
  const j={...blank()};
  for(const k of Object.keys(j))if(k in x)j[k]=typeof j[k]==="boolean"?x[k]===true:String(x[k]??"");
  for(const k of ["work","post","draft","payDate","paidDate"])j[k]=isDate(j[k]);
  if(!/^[A-Za-z0-9_-]{1,60}$/.test(j.id))j.id=blank().id;
  if(!WORK.includes(j.status))j.status=WORK[0];
  if(!PAY.includes(j.pay))j.pay=PAY[0];
  if(!["money","barter","both"].includes(j.deal))j.deal="money";
  if(Array.isArray(x.files))j.files=x.files.filter(f=>f&&/^[A-Za-z0-9_-]{1,60}$/.test(f.id)).map(f=>({id:f.id,kind:String(f.kind),name:String(f.name)}));
  j.rate=Math.min(100,num(j.rate));j.created=num(x.created)||Date.now();
  return j;
}
async function restore(file){
  let list,data;
  try{const d=data=JSON.parse(await file.text());if(d.app!=="freelance-book"||!Array.isArray(d.jobs))throw 0;list=d.jobs.filter(x=>x&&typeof x==="object").map(clean).filter(j=>j.name)}
  catch{return toast("ไฟล์นี้ไม่ใช่ไฟล์สำรองของสมุดงาน")}
  if(S.demo)endDemo();
  let n=0;for(const j of list)if(await saveJob(j))n++;
  for(const x of Array.isArray(data.tasks)?data.tasks:[]){
    if(!x||!x.name||!/^[A-Za-z0-9_-]{1,60}$/.test(x.id))continue;
    await saveTask({id:x.id,kind:x.kind==="event"?"event":"todo",name:String(x.name),date:isDate(x.date),time:/^\d\d:\d\d$/.test(x.time)?x.time:"",place:String(x.place||""),note:String(x.note||""),done:x.done===true,created:num(x.created)||Date.now()});
  }
  if(data.cfg?.tax&&typeof data.cfg.tax==="object"){
    const tax={...(S.cfg.tax||{})};
    for(const[y,v]of Object.entries(data.cfg.tax))if(/^\d{4}$/.test(y)&&v&&typeof v==="object")tax[y]={...Object.fromEntries(DEDUCT.map(([k])=>[k,num(v[k])])),filed:v.filed===true};
    S.cfg={...S.cfg,tax};
    if(S.store)try{await queue("cfg",()=>S.store.cfg.set(S.cfg))}catch{chain.cfg=null;fail()}
  }
  render();toast("กู้คืน "+n+" จาก "+list.length+" งาน");
}
function render(){
  $("main").innerHTML=banner()+views[S.view]()+(S.copy?`<div class="card"><label for="copybox">กดค้างเพื่อคัดลอกข้อความ</label><textarea id="copybox" rows="6" readonly>${esc(S.copy)}</textarea></div>`:"");
  document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.go===S.view&&S.view!=="form"&&S.view!=="task"?"page":"false"));
  if(S.view==="form")calc();
}
function readTask(){const f=$("tform"),x={...S.task};for(const el of f.elements)if(el.name)x[el.name]=el.value;return x}
function readForm(){
  const f=$("form"),j={...S.edit};
  for(const el of f.elements)if(el.name)j[el.name]=el.type==="checkbox"?el.checked:el.value;
  return j;
}
function calc(){const j=readForm();$("barterF").hidden=!bart(j);$("moneyF").hidden=!cash(j);document.querySelector(".total").hidden=!cash(j);$("calc").innerHTML=`หักภาษี ${baht(wht(j))}<br>ยอดที่จะได้รับ`;$("calcNet").textContent=baht(net(j))}
const blank=()=>({id:"j"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:"",type:TYPES[0],platform:"",work:"",post:"",draft:"",proof:false,status:"รอเตรียมงาน",deal:"money",barterItem:"",barterValue:"",barterGot:false,fee:"",wht:true,rate:S.cfg.rate,reimb:"",expense:"",credit:"30",payDate:"",pay:"ยังไม่วางบิล",paidDate:"",cert:false,link:"",note:""});
function endDemo(){S.demo=null;if(S.realCfg){S.cfg=S.realCfg;S.realCfg=null}}
function go(v){S.shown=null;S.drop=null;if(v==="form"&&S.demo){endDemo();toast("ปิดข้อมูลตัวอย่างแล้ว งานนี้จะบันทึกจริง")}S.view=v;S.confirm=false;S.copy="";const day=S.view==="cal"?S.day:"";if(v==="form"){S.edit=blank();S.edit.work=day;S.addDay=day}render();scrollTo(0,0)}
function csv(){
  const h=["ชื่องาน","ประเภท","แพลตฟอร์ม","วันทำงาน","วันลงโพสต์","เดดไลน์ดราฟ","สถานะงาน","ค่าจ้างก่อนหัก","หัก ณ ที่จ่าย","ค่าสำรองจ่าย","ยอดสุทธิ","ค่าใช้จ่าย","เครดิตเทอม","กำหนดจ่าย","สถานะเงิน","วันรับเงิน","ใบ 50 ทวิ","ลิงก์","หมายเหตุ","ประเภทค่าจ้าง","ของ barter","มูลค่า barter","ได้ของแล้ว"];
  const cell=v=>{v=String(v??"");if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
  const r=all().map(j=>[j.name,j.type,j.platform,j.work,j.post,j.draft,j.status,num(j.fee),wht(j),num(j.reimb),net(j),num(j.expense),j.credit,due(j),j.pay,j.paidDate,j.cert?"ได้แล้ว":"ยังไม่ได้",j.link,j.note,{barter:"barter",both:"เงิน + barter"}[j.deal]||"เงิน",j.barterItem,num(j.barterValue),j.barterGot?"ได้แล้ว":""]);
  return"\ufeff"+[h,...r].map(x=>x.map(cell).join(",")).join("\r\n");
}

document.addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if(d.go)return go(d.go);
  if(d.style)return setLook({style:d.style});
  if(d.edit){S.edit={...(S.demo||S.jobs)[d.edit]};S.view="form";S.confirm=false;S.copy="";render();return scrollTo(0,0)}
  if(d.kind){
    const old=S.view==="task"?readTask():readForm();
    if(d.kind==="job"){S.view="form";S.edit={...blank(),name:old.name,work:old.date||S.addDay||""}}
    else{S.view="task";S.task={...blankTask(d.kind,old.date||old.work||S.addDay),name:old.name,note:old.note}}
    return render();
  }
  if(d.tedit){S.back=S.view;S.task={...getTask(d.tedit)};S.view="task";S.confirm=false;render();return scrollTo(0,0)}
  if(d.act==="back")return go(S.back||"home");
  if(d.act==="tdelete"){if(!S.confirm){S.task=readTask();S.confirm=true;return render()}await removeTask(S.task.id);toast("ลบแล้ว");return go(S.back||"home")}
  if(d.filter){S.filter=d.filter;return render()}
  if(d.day){S.day=d.day;return render()}
  if(d.chase){
    const text=chase((S.demo||S.jobs)[d.chase]);
    try{await navigator.clipboard.writeText(text);toast("คัดลอกข้อความทวงแล้ว")}catch{S.copy=text;render();$("copybox").select();$("copybox").scrollIntoView({block:"center"})}
    return;
  }
  if(d.act==="cancel")return go("list");
  if(d.act==="demo"){S.demo=S.demo?null:demoData();if(S.demo&&!S.cfg.goal){S.realCfg=S.cfg;S.cfg={...S.cfg,goal:30000}}else if(!S.demo&&S.realCfg){S.cfg=S.realCfg;S.realCfg=null}return go("home")}
  if(d.act==="delete"){if(!S.confirm){S.edit=readForm();S.confirm=true;return render()}const gone=S.jobs[S.edit.id]?.files||[];await removeJob(S.edit.id);if(!S.demo&&!S.jobs[S.edit.id])gone.forEach(f=>S.assets?.delete(f.id).catch(()=>{}));toast("ลบงานแล้ว");return go("list")}
  if(d.unfile)return unfile(d.unfile);
  if(d.view)return viewFile(d.view);
  if(d.save)return saveFile(d.save,d.name);
  if(d.act==="taxcsv"){try{await S.dl.save({filename:"tax-"+S.taxYear+".csv",data:taxCsv()})}catch(x){if(x.code!=="declined")toast("ดาวน์โหลดไม่ได้ ลองเปิดในเบราว์เซอร์")}return}
  if(d.act==="backup"){try{await S.dl.save({filename:"freelance-backup-"+today()+".json",data:backup()})}catch(x){if(x.code!=="declined")toast("ดาวน์โหลดไม่ได้")}return}
  if(d.act==="csv"){try{await S.dl.save({filename:"freelance-jobs-"+today()+".csv",data:csv()})}catch(x){if(x.code!=="declined")toast("ดาวน์โหลดไม่ได้ ลองเปิดหน้านี้ในเบราว์เซอร์")}}
});
document.addEventListener("input",e=>{
  if(e.target.id==="q"){S.q=e.target.value;$("rows").innerHTML=rows({all:()=>true,todo:unfinished,money:owed}[S.filter])}
  else if(e.target.closest("#form"))calc();
});
document.addEventListener("change",async e=>{
  const t=e.target;
  if(t.id==="attach"){if(t.files[0])await attach(t.files[0]);return}
  if(t.id==="fileKind"){S.fileKind=t.value;return}
  if(t.id==="restore"){if(t.files[0])await restore(t.files[0]);return}
  if(t.id==="taxYear"){S.taxYear=Number(t.value);return render()}
  if(t.dataset.tax){const ok=await saveTax({[t.dataset.tax]:t.type==="checkbox"?t.checked:num(t.value)});if(ok)toast("บันทึกแล้ว");return}
  if(t.id==="year"){S.year=Number(t.value);return render()}
  if(t.id==="month"){if(t.value){S.ym=t.value;S.day=t.value+"-01";render()}return}
  if(t.dataset.task){const x={...getTask(t.dataset.task),done:t.checked};const p=saveTask(x);render();if(await p)toast("บันทึกแล้ว");return}
  if(t.dataset.id){
    const j={...(S.demo||S.jobs)[t.dataset.id]},k=t.dataset.k;
    j[k]=t.type==="checkbox"?t.checked:t.value;
    if(k==="pay"&&j.pay==="ได้รับเงินแล้ว"&&!j.paidDate)j.paidDate=today();
    const p=saveJob(j);render();if(await p)toast("บันทึกแล้ว");
  }
});
document.addEventListener("submit",async e=>{
  e.preventDefault();
  if(e.target.id==="tform"){
    const x=readTask();x.name=x.name.trim();
    if(!x.name){$("err").textContent="ใส่ชื่อก่อนบันทึก";$("t_name").focus();return}
    if(x.kind==="event"&&!x.date){$("err").textContent="เลือกวันที่ของอีเวนต์";return}
    x.created=x.created||Date.now();const p=saveTask(x);if(x.date){S.day=x.date;S.ym=x.date.slice(0,7)}
    go("cal");if(await p)toast("บันทึกแล้ว");return;
  }
  if(e.target.id==="cfg"){
    const f=new FormData(e.target),c={tax:S.cfg.tax||{},style:S.cfg.style,goal:num(f.get("goal")),rate:Math.min(100,num(f.get("rate"))),alert:num(f.get("alert")),vat:num(f.get("vat"))||DEF.vat,particle:f.get("particle")};
    S.cfg=c;
    if(S.store&&!S.demo)try{await queue("cfg",()=>S.store.cfg.set(c))}catch{chain.cfg=null;return fail()}
    toast("บันทึกการตั้งค่าแล้ว");return go("home");
  }
  const j=readForm();
  if(!j.name.trim()){$("err").textContent="ใส่ชื่องานหรือแบรนด์ก่อนบันทึก";$("f_name").focus();return}
  j.name=j.name.trim();j.created=j.created||Date.now();
  if(cash(j)&&j.pay==="ได้รับเงินแล้ว"&&!j.paidDate)j.paidDate=today();
  const p=saveJob(j);S.filter="all";S.q="";go("list");if(await p)toast("บันทึกงานแล้ว");
});

async function boot(){
  const temp="ยังเชื่อมที่เก็บข้อมูลไม่ได้ สิ่งที่กรอกจะหายเมื่อปิดหน้านี้ ลองลงชื่อเข้าใช้แล้วเปิดใหม่";
  try{
    const use=n=>window.claude?.use?window.claude.use(n):Promise.resolve(null);
    use("downloads").then(d=>{S.dl=d;if(["sum","tax","cfg"].includes(S.view))render()});
    use("assets").then(a=>{S.assets=a});
    const[db,user]=await Promise.all([use("db"),use("user")]);
    const id=await user?.id();
    if(!db||!id){S.warn=temp;return render()}
    const base="data/users/"+id;
    const store={jobs:db.collection(base+"/book/jobs"),cfg:db.doc(base+"/book"),tasks:db.collection(base+"/book/tasks")};
    const timer=setTimeout(()=>{S.warn="โหลดข้อมูลช้ากว่าปกติ รายการที่เห็นอาจยังไม่ครบ";if(!["form","task"].includes(S.view))render()},10000);
    const bad=()=>{clearTimeout(timer);S.warn="โหลดข้อมูลไม่สำเร็จ ลองเปิดหน้านี้ใหม่";render()};
    store.cfg.onSnapshot(s=>{if(s.exists){const c={...DEF,...s.data()};if(S.demo)S.realCfg=c;else S.cfg=c;paint();if(!["form","cfg","task"].includes(S.view)&&!document.activeElement?.dataset?.tax)render()}},bad);
    store.tasks.onSnapshot(s=>{S.tasks=Object.fromEntries(s.docs.map(d=>[d.id,{...d.data()}]));if(!["form","cfg","task"].includes(S.view)&&document.activeElement?.id!=="q")render()},bad);
    store.jobs.onSnapshot(s=>{
      S.store=store;S.jobs=Object.fromEntries(s.docs.map(d=>[d.id,{...d.data()}]));
      if(!s.metadata.fromCache){clearTimeout(timer);S.warn=""}
      const a=document.activeElement;
      if(!["form","cfg","task"].includes(S.view)&&a?.id!=="q"&&!a?.dataset?.tax)render();
    },bad);
    S.store=store;
  }catch{S.warn=temp;render()}
}
try{S.cfg.style=localStorage.getItem("style")||"art"}catch{}
paint();render();boot();
