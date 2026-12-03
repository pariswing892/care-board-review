const $=s=>document.querySelector(s), ns='http://www.w3.org/2000/svg';
const get=async url=>{const r=await fetch(url);if(!r.ok)throw Error('無法載入 '+url);return r};
const [boards,subset]=await Promise.all([get('boards.json').then(r=>r.json()),get('fonts/subset.json').then(r=>r.json())]);
const templates=new Map(await Promise.all(boards.map(async b=>[b.id,await (await get('media/'+b.id+'-type.svg')).text()])));
const names={full:'第四階段',prior:'第三階段',scene:'無框背景',mock:'貼滿模擬'};
const key=id=>'tpomps-care:p4:v1:'+id;
function saved(b){try{const data=JSON.parse(localStorage.getItem(key(b.id))||'{}');return Object.fromEntries(b.fields.filter(f=>typeof data?.[f.key]==='string').map(f=>[f.key,data[f.key]]))}catch{return {}}}
const changes=Object.fromEntries(boards.map(b=>[b.id,saved(b)]));
let selected=boards.find(b=>'#'+b.id===location.hash)||boards[0],view='full',field='main',serial=0,zoomBoard,zoomView,zoomLevel,pending=false,invalid=false;
function val(b,f){return changes[b.id][f.key]??f.original}
function svg(b){const s=new DOMParser().parseFromString(templates.get(b.id),'image/svg+xml').documentElement;
 const prefix='p'+(++serial)+'-';const ids=[...s.querySelectorAll('[id]')].map(e=>e.id);
 for(const e of [s,...s.querySelectorAll('*')]){
   for(const a of [...e.attributes]){let v=a.value;for(const id of ids)v=v.replaceAll('url(#'+id+')','url(#'+prefix+id+')');if(v!==a.value)e.setAttribute(a.name,v)}
   if(e.id)e.id=prefix+e.id;
   if(e.tagName==='text'){const name=e.getAttribute('font-family')||'';e.setAttribute('font-family',name.includes('CareKai')?'CareKai,CareFull,serif':'Georgia,CareKai,CareFull,serif')}
 }
 for(const f of b.fields)for(const t of s.querySelectorAll('[data-field="'+f.key+'"] text'))t.textContent=val(b,f);
 s.setAttribute('aria-hidden','true');return document.importNode(s,true)
}
function button(str,fn,pressed){let btn=document.createElement('button');btn.textContent=str;btn.onclick=fn;if(pressed!==undefined)btn.setAttribute('aria-pressed',String(pressed));return btn}
function picture(host,b,v,editable=false){
 host.replaceChildren();let fig=document.createElement('div');fig.className='picture';fig.style.aspectRatio=b.w+'/900';host.append(fig);
 const im=new Image();im.alt=b.title+'，'+b.layout+'，'+names[v];im.src='media/'+b.id+'-'+({full:'blank',prior:'prior',scene:'scene',mock:'mock'}[v])+'.webp';fig.append(im);
 if(v==='full'||v==='mock'){
   const s=svg(b);fig.append(s);
   if(editable)for(const f of b.fields){const g=s.querySelector('[data-field="'+f.key+'"]');g.addEventListener('click',()=>openEditor(f.key));const bbox=b.boxes[f.key];const r=document.createElementNS(ns,'rect');r.setAttribute('class','target');for(const [a,i] of ['x','y','width','height'].map((a,i)=>[a,i]))r.setAttribute(a,bbox[i]);r.dataset.hit=f.key;r.addEventListener('click',()=>openEditor(f.key));g.after(r)}
 }
}
function selectBoard(b,scroll=false){
 selected=b;view='full';field='main';invalid=false;$('#editor').hidden=true;$('#downloadStatus').textContent='';history.replaceState(null,'','#'+b.id);paint();if(scroll)$('#review').scrollIntoView()
}
function paint(){
 const b=selected;$('#boardTitle').textContent=b.title;$('#boardSelect').value=b.id[0];
 $('#layouts').replaceChildren(...boards.filter(q=>q.id[0]===b.id[0]).sort((a,b)=>a.id.localeCompare(b.id)).map(q=>button(q.layout,()=>selectBoard(q),q===b)));
 $('#views').replaceChildren(...Object.entries(names).map(([v,n])=>button(n,()=>{view=v;if(!['full','mock'].includes(v))$('#editor').hidden=true;invalid=false;paint()},v===view)));
 picture($('#art'),b,view,true);$('#scale').textContent='板面 '+b.w+' × 900 mm';$('#net').textContent='社工張貼淨位　'+b.net[2]+' × '+b.net[3]+' mm';$('#spec').textContent='佔板面 '+(100*b.net[2]*b.net[3]/(b.w*900)).toFixed(2)+'%・木框與裝飾另計';
 $('#viewNote').textContent={full:b.id[0]==='L'?'第四階段・花圃、木欄與步道延伸至文字框及張貼板後方。':'第四階段・窗楣、牆裙與地板連接師生互動區和留言板。',prior:'第三階段原稿・留意原有插圖與文字區底色的交界。',scene:'第四階段・移除文字及展示板的連續場景',mock:'第四階段・按實際 A3、A4 尺寸張貼'}[view];
 $('#download').disabled=pending||invalid;
}
$('#boardSelect').onchange=e=>selectBoard(boards.find(b=>b.id[0]===e.target.value));
for(const [i,b] of boards.slice(0,2).entries()){const a=document.createElement('a');a.href='#'+b.id;a.innerHTML='<img alt=""><div class="cardtext"><small></small><strong></strong></div>';a.querySelector('img').src='media/'+b.id+'-cover.webp';a.querySelector('small').textContent=(i?'短板':'長板')+'　／　'+b.layout;a.querySelector('strong').textContent=b.title;a.onclick=e=>{e.preventDefault();selectBoard(b,true)};$('#gallery').append(a)}
function openEditor(k){field=k;if(!['full','mock'].includes(view))view='full';invalid=false;paint();$('#editor').hidden=false;$('#field').replaceChildren(...selected.fields.map(f=>new Option(f.label,f.key)));$('#field').value=k;readField();$('#editor').scrollIntoView({block:'nearest'});$('#value').focus({preventScroll:true})}
function readField(){const f=selected.fields.find(f=>f.key===field);$('#value').value=val(selected,f);$('#hint').textContent='原文　'+f.original;$('#hint').className='';$('#value').removeAttribute('aria-invalid');invalid=false;$('#download').disabled=pending}
$('#edit').onclick=()=>openEditor(field);$('#closeEdit').onclick=()=>{$('#editor').hidden=true;invalid=false;paint()};
$('#field').onchange=e=>{field=e.target.value;readField()};
function update(){
 const b=selected,f=b.fields.find(q=>q.key===field),str=$('#value').value;
 const node=$('#art [data-field="'+field+'"] text:last-of-type')||$('#art [data-field="'+field+'"] text');
 if(!node)return;const old=node.textContent;node.textContent=str;
 const width=node.getComputedTextLength();node.textContent=old;
 invalid=width>f.maxWidth+.1;
 $('#hint').className=invalid?'bad':'';$('#value').setAttribute('aria-invalid',String(invalid));$('#download').disabled=pending||invalid;
 if(invalid){$('#hint').textContent='文字超出可用闊度，請縮短。預覽仍顯示上次儲存的文字。';return}
 if(str===f.original)delete changes[b.id][f.key];else changes[b.id][f.key]=str;
 try{localStorage.setItem(key(b.id),JSON.stringify(changes[b.id]));$('#hint').textContent=str?'已儲存在本機。':'文字已清除，木牌及裝飾保留。'}catch{$('#hint').textContent='瀏覽器未能儲存；今次瀏覽仍可下載修改版。'}
 picture($('#art'),b,view,true);
}
$('#value').oninput=e=>{if(!e.isComposing)update()};$('#value').oncompositionend=update;
$('#erase').onclick=()=>{$('#value').value='';update()};$('#restore').onclick=()=>{$('#value').value=selected.fields.find(f=>f.key===field).original;update()};
function zoom(b,v){zoomBoard=b;zoomView=v;zoomLevel=innerWidth<720?2:1.5;$('#zoomTitle').textContent=b.layout+'・'+names[v];picture($('#enlarged'),b,v);setZoom();$('#zoomDialog').showModal();$('#pan').scrollTo(0,0)}
function setZoom(){$('#enlarged').style.width=zoomLevel*100+'%';$('#factor').textContent=Math.round(zoomLevel*100)+'%';$('#minus').disabled=zoomLevel<=1;$('#plus').disabled=zoomLevel>=5}
$('#plus').onclick=()=>{zoomLevel=Math.min(5,zoomLevel+.5);setZoom()};$('#minus').onclick=()=>{zoomLevel=Math.max(1,zoomLevel-.5);setZoom()};$('#zoom').onclick=()=>zoom(selected,view);
$('#compare').onclick=()=>{const group=boards.filter(b=>b.id[0]===selected.id[0]).sort((a,b)=>a.id.localeCompare(b.id));$('#pair').replaceChildren();$('#compareTitle').textContent=selected.title;
 for(const b of group){const col=document.createElement('section');col.innerHTML='<h3></h3><p></p><div></div>';col.querySelector('h3').textContent=b.layout;col.querySelector('p').textContent='淨位 '+b.net[2]+' × '+b.net[3]+' mm。'+(b.id[1]==='1'?'適合直向 A3 海報，資訊集中在右側。':'適合橫向 A3 或直向 A4，沿下緣依次閱讀。');picture(col.querySelector('div'),b,'full');col.append(button('放大此款',()=>zoom(b,'full')));$('#pair').append(col)}$('#compareDialog').showModal()};
document.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>x.closest('dialog').close());
const fontCache=new Map();
async function fontData(useFull){
 const name=useFull?'board-kai':'selected';if(!fontCache.has(name))fontCache.set(name,(async()=>{const blob=await (await get('fonts/'+name+'.woff2')).blob();return await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob)})})().catch(e=>{fontCache.delete(name);throw e}));return await fontCache.get(name)
}
async function pdfLibrary(){if(window.PDFLib)return PDFLib;await new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/pdf-lib.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});return PDFLib}
function save(url,name){const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove()}
async function rasterTitles(b,edits,resolution,emit){
 const s=svg(b);
 const mount=document.createElement('div');mount.style.cssText='position:fixed;left:-20000px;top:0;pointer-events:none';document.body.append(mount);s.setAttribute('width',b.w);s.setAttribute('height','900');mount.append(s);
 try{
 for(const f of b.fields){
   const text=edits[f.key]??f.original;if(!text)continue;
   const fieldEl=s.querySelector('[data-field="'+f.key+'"]');for(const t of fieldEl.querySelectorAll('text'))t.textContent=text;
   const typ=fieldEl.querySelector('text');const cs=getComputedStyle(typ);await document.fonts.load(cs.fontSize+' '+cs.fontFamily,text);
   const bb=fieldEl.getBBox(),padding=f.key==='main'?10:4;
   const x=Math.max(0,Math.floor(bb.x-padding)),y=Math.max(0,Math.floor(bb.y-padding)),w=Math.min(b.w-x,Math.ceil(bb.x+bb.width+padding)-x),h=Math.min(900-y,Math.ceil(bb.y+bb.height+padding)-y);
   const one=s.cloneNode(false);const factor=Math.min(resolution,4096/w);one.setAttribute('width',Math.ceil(w*factor));one.setAttribute('height',Math.ceil(h*factor));one.setAttribute('viewBox',[x,y,w,h].join(' '));one.setAttribute('preserveAspectRatio','none');one.append(s.querySelector('defs').cloneNode(true));
   const dup=fieldEl.cloneNode(true);const cn=f.key!=='en';const useKai=cn||/[^\x00-\x7f]/.test(text);
   if(useKai){const ft=await fontData([...text].some(c=>!subset.includes(c)));const sty=document.createElementNS(ns,'style');sty.textContent='@font-face{font-family:Embedded;src:url('+ft+') format("woff2")}';one.prepend(sty);for(const t of dup.querySelectorAll('text'))t.setAttribute('font-family',cn?'Embedded,serif':'Georgia,Embedded,serif')}
   one.append(dup);const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(one)],{type:'image/svg+xml;charset=utf-8'}));
   try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=Number(one.getAttribute('width'));canvas.height=Number(one.getAttribute('height'));canvas.getContext('2d').drawImage(img,0,0);const blob=await new Promise((res,rej)=>canvas.toBlob(v=>v?res(v):rej(Error('影像輸出失敗'))));await emit(await blob.arrayBuffer(),{x,y,w,h});canvas.width=canvas.height=1}finally{URL.revokeObjectURL(url)}
 }
 }finally{mount.remove()}
}
async function exportPDF(){
 if(pending||invalid)return;const b=selected,edits={...changes[b.id]};const name=b.title+'-'+b.layout+'-'+b.w+'x900mm.pdf';
 if(!Object.keys(edits).length){save('print/'+b.id+'-master.pdf',name);$('#downloadStatus').textContent='已開始下載原尺寸定稿。印刷請選實際大小（100%）。';return}
 pending=true;$('#download').disabled=true;$('#downloadStatus').textContent='正在製作原尺寸 PDF，請稍候…';
 try{
 const lib=await pdfLibrary();const doc=await lib.PDFDocument.load(await (await get('print/'+b.id+'-blank.pdf')).arrayBuffer());const page=doc.getPage(0),pt=72/25.4;
 await rasterTitles(b,edits,10,async(bytes,{x,y,w,h})=>{
   const image=await doc.embedPng(bytes);
   page.drawImage(image,{x:x*pt,y:(900-y-h)*pt,width:w*pt,height:h*pt});
 });
 const bytes=await doc.save();const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));save(url,name);setTimeout(()=>URL.revokeObjectURL(url),120000);$('#downloadStatus').textContent='已產生含本機修改的印刷 PDF。印刷請選實際大小（100%）。'
 }catch(e){console.error(e);$('#downloadStatus').textContent='PDF 製作未完成，請檢查連線後重試。'}finally{pending=false;$('#download').disabled=invalid}
}
const bookButtons=[...document.querySelectorAll('[data-book]')];
const bookStatus=$('#bookStatus');
async function headingImage(doc,title){
 if(!title)return null;
 const size=81, face=size+'px CareKai,CareFull,serif';
 await document.fonts.load(face,title);
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');ctx.font=face;
 canvas.width=Math.ceil(ctx.measureText(title).width)+12;canvas.height=120;
 ctx.font=face;ctx.fillStyle='#304c41';ctx.fillText(title,6,88);
 const blob=await new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('章名輸出失敗'))));
 return doc.embedPng(await blob.arrayBuffer());
}
async function downloadBook(){
 if(bookButtons.some(button=>button.disabled))return;
 const snapshot=Object.fromEntries(boards.map(b=>[b.id,{...changes[b.id]}]));
 if(!boards.some(b=>Object.keys(snapshot[b.id]).length)){
   save('print/A3-review.pdf','輔導及正向教育壁報・A3審閱冊.pdf');
   bookStatus.textContent='已開始下載 12 頁 A3 審閱冊。';return;
 }
 const status=msg=>{bookStatus.textContent=msg;bookButtons.forEach(b=>b.textContent=msg)};
 bookButtons.forEach(b=>b.disabled=true);
 try{
   status('正在載入審閱冊…');
   const [lib,layout,base]=await Promise.all([pdfLibrary(),get('media/book-layout.json').then(r=>r.json()),get('print/A3-template.pdf').then(r=>r.arrayBuffer())]);
   const doc=await lib.PDFDocument.load(base),pages=doc.getPages(),pt=72/25.4;
   if(pages.length!==12||layout.length!==pages.length)throw Error('審閱冊頁數錯誤');
   for(const [index,b] of boards.entries()){
     status('正在製作 '+(index+1)+' / 4 款…');
     const edits=snapshot[b.id],chapter=layout.map((entry,i)=>({...entry,page:pages[i]})).filter(e=>e.board===b.id);
     const heading=await headingImage(doc,edits.main??b.title);
     for(const {page} of chapter)if(heading){
       page.drawImage(heading,{x:12*pt-2,y:267*pt-(120-88)/3,width:heading.width/3,height:heading.height/3});
     }
     await rasterTitles(b,edits,4,async(bytes,{x,y,w,h})=>{
       const image=await doc.embedPng(bytes);
       for(const {page,places} of chapter)for(const {origin:[ox,oy],scale:[sx,sy],clip:[cx,cy,cw,ch]} of places){
         const left=ox+x*sx,bottom=oy-(y+h)*sy,width=w*sx,height=h*sy;
         if(left>=cx+cw||left+width<=cx||bottom>=cy+ch||bottom+height<=cy)continue;
         page.pushOperators(lib.pushGraphicsState(),lib.rectangle(cx,cy,cw,ch),lib.clip(),lib.endPath());
         page.drawImage(image,{x:left,y:bottom,width,height});
         page.pushOperators(lib.popGraphicsState());
       }
     });
   }
   const url=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}));
   save(url,'輔導及正向教育壁報・本機修訂・A3審閱冊.pdf');setTimeout(()=>URL.revokeObjectURL(url),120000);
   bookStatus.textContent='已產生 12 頁 A3 審閱冊，包含四款方案在本機儲存的標題。';
 }catch(error){console.error(error);bookStatus.textContent='審閱冊未能產生，請檢查連線後再試。';bookStatus.scrollIntoView({block:'nearest'})}
 finally{bookButtons.forEach(b=>{b.disabled=false;b.textContent=b.dataset.book})}
}
bookButtons.forEach(b=>{b.disabled=false;b.onclick=downloadBook});
window.addEventListener('storage',e=>{
 for(const b of boards)if(e.key===null||e.key===key(b.id))changes[b.id]=saved(b);
 if(e.key===null||e.key===key(selected.id)){
   paint();if(!$('#editor').hidden)readField();
 }
});
$('#download').onclick=exportPDF;paint();
