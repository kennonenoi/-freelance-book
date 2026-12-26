"use strict";
/* ที่เก็บข้อมูลในเบราว์เซอร์ ใช้เมื่อรันนอก Claude
   ถ้าจะย้ายไปฐานข้อมูลออนไลน์ ให้เปลี่ยนเฉพาะไฟล์นี้ โดยคงหน้าตาฟังก์ชันเดิมไว้ */
if(!window.claude){
  const KEY="freelance-book:v1",subs=new Set();
  const load=()=>JSON.parse(localStorage.getItem(KEY)||"{}");
  const save=o=>{localStorage.setItem(KEY,JSON.stringify(o));subs.forEach(f=>f())};
  const watch=f=>{subs.add(f);setTimeout(f);return()=>subs.delete(f)};
  const snap=(id,data)=>({id,exists:!!data,data:()=>data,metadata:{fromCache:false}});
  const doc=path=>({
    set:async d=>{const o=load();o[path]=d;save(o)},
    delete:async()=>{const o=load();delete o[path];save(o)},
    onSnapshot(next,error){return watch(()=>{try{next(snap(path.split("/").pop(),load()[path]))}catch(e){error?.(e)}})}
  });
  const collection=path=>({
    doc:id=>doc(path+"/"+id),
    onSnapshot(next,error){return watch(()=>{try{const o=load();next({docs:Object.keys(o).filter(k=>k.startsWith(path+"/")).map(k=>snap(k.slice(path.length+1),o[k])),metadata:{fromCache:false}})}catch(e){error?.(e)}})}
  });
  const downloads={save:async({filename,data})=>{
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data]));a.download=filename;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }};
  addEventListener("storage",e=>{if(e.key===KEY)subs.forEach(f=>f())});
  const files=()=>new Promise((ok,no)=>{const r=indexedDB.open("freelance-book-files",1);r.onupgradeneeded=()=>r.result.createObjectStore("f");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const run=async(mode,fn)=>{const db=await files();return new Promise((ok,no)=>{const t=db.transaction("f",mode),r=fn(t.objectStore("f"));t.oncomplete=()=>{db.close();ok(r.result)};t.onerror=t.onabort=()=>{db.close();no(t.error)}})};
  const assets={
    upload:async blob=>{const id="f"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);await run("readwrite",s=>s.put(blob,id));return{id}},
    delete:async id=>{await run("readwrite",s=>s.delete(id))},
    url:async id=>{const b=await run("readonly",s=>s.get(id));return b?URL.createObjectURL(b):"data:,"}
  };
  window.claude={use:async name=>{
    if(name==="assets")return window.indexedDB?assets:null;
    if(name==="downloads")return downloads;
    try{load();localStorage.setItem(KEY+":test","1")}catch{return null}
    if(name==="db")return{doc,collection};
    if(name==="user")return{id:async()=>"local"};
    return null;
  }};
  navigator.storage?.persist?.();
  if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js");
}
