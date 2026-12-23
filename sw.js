/* ดึงจากเน็ตก่อนเสมอ ถ้าออฟไลน์ค่อยใช้สำเนาที่เก็บไว้ */
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open("freelance-book").then(async c=>{
    try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}
    catch{return await c.match(e.request)||Response.error()}
  }));
});
