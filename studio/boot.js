(async()=>{
 const load=src=>new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error(src));document.body.append(script);});
 try{await window.miglikStorage.ready;window.miglikHadDraft=window.miglikStorage.getItem("miglick_current_started")==="1";for(const src of ['./vendor/gsap.min.js','./gift-template-data.js?v=2','./gift-template.js?v=3','./engine.js?v=first-touch','./completion.js?v=order-review','./guided-model.js?v=ca6d1eaa54','./guided.js?v=first-touch','./simple.js?v=first-touch','./immersive.js?v=first-touch'])await load(src);}catch(error){document.getElementById('loaderStatus').textContent='Не удалось открыть конструктор. Обновите страницу или повторите попытку.';document.querySelector('.loader-retry').hidden=false;console.error('MIGLIK startup failed',error);}
 import("./collage-import.js?v=first-touch").catch(error => console.error("MIGLIK collage bridge", error));
})();
