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
  window.claude={use:async name=>{
    if(name==="downloads")return downloads;
    try{load();localStorage.setItem(KEY+":test","1")}catch{return null}
    if(name==="db")return{doc,collection};
    if(name==="user")return{id:async()=>"local"};
    return null;
  }};
  navigator.storage?.persist?.();
  if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js");
}
