(async()=>{
 const article=document.getElementById('reviewArticle'),status=document.getElementById('status');
 const body=document.getElementById('reviewBody');
 const tags=new Set(['P','DIV','H2','H3','H4','BR','UL','OL','LI','STRONG','B','EM','I','BLOCKQUOTE','HR','IMG','A','SPAN','FONT']);
 const skip=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','SVG','MATH','TEMPLATE']);
 function safeUrl(raw,image=false){
  if(typeof raw!=='string')return '';
  if(image&&/^data:image\/(?:png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(raw))return raw;
  try{const u=new URL(raw);return u.protocol==='https:'?u.href:''}catch(e){return ''}
 }
 function copy(node,parent){
  if(node.nodeType===Node.TEXT_NODE){parent.append(node.textContent);return}
  if(node.nodeType!==Node.ELEMENT_NODE||skip.has(node.tagName))return;
  const child=tags.has(node.tagName)?document.createElement(node.tagName):parent;
  if(node.tagName==='IMG'){const src=safeUrl(node.getAttribute('src'),true);if(!src)return;child.src=src;child.alt=node.getAttribute('alt')||''}
  if(node.tagName==='A'){const href=safeUrl(node.getAttribute('href'));if(href){child.href=href;child.rel='noopener noreferrer'}}
  if(node.tagName==='SPAN'||node.tagName==='FONT'){const color=node.style.color||node.getAttribute('color')||'';if(/^(#[\da-f]{3,8}|rgba?\([\d., %]+\))$/i.test(color))child.style.color=color;if(node.style.fontWeight==='bold'||node.style.fontWeight==='700')child.style.fontWeight='700'}
  if(child!==parent)parent.append(child);
  for(const part of node.childNodes)copy(part,child);
 }
 try{
  const input=location.hash.slice(1);
  if(!/^[a-z0-9_-]{1,6500}$/i.test(input))throw Error();
  const bytes=Uint8Array.from(atob(input.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const decoder=new TextDecoder();let size=0,json='';
  while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>100000){await reader.cancel();throw Error()}json+=decoder.decode(value,{stream:true})}
  const data=JSON.parse(json+decoder.decode());
  if(!data||typeof data.title!=='string')throw Error();
  document.title=data.title+'｜確認用';
  article.querySelector('h1').textContent=data.title;
  article.querySelector('time').textContent=data.date||'';
  const credits=document.getElementById('reviewCredits');credits.textContent=data.credits||'';credits.hidden=!credits.textContent;
  document.getElementById('reviewSummary').textContent=data.summary||'';
  const thumb=safeUrl(data.thumb,true);if(thumb){const img=document.createElement('img');img.src=thumb;img.alt='';body.before(img)}
  const template=document.createElement('template');template.innerHTML=String(data.body||'');
  for(const node of template.content.childNodes)copy(node,body);
  if(Array.isArray(data.speakers)&&typeof colorArticleSpeakers==='function')colorArticleSpeakers(body,data.speakers);
  if(Array.isArray(data.blocks))for(const block of data.blocks){
   if(!block||!['image','video','youtube','book','event'].includes(block.type))continue;
   const part=document.createElement('section');
   const heading=document.createElement('h2');heading.textContent=block.title||({image:'画像',video:'動画',youtube:'YouTube',book:'書籍',event:'イベント'}[block.type]);part.append(heading);
   const photo=safeUrl(block.type==='image'?block.url:block.cover,true);
   if(photo){const img=document.createElement('img');img.src=photo;img.alt=block.type==='image'?block.meta||'':'';part.append(img)}
   for(const line of [block.type==='image'?'':block.meta,block.caption]){if(line){const text=document.createElement('p');text.textContent=line;part.append(text)}}
   if(block.type!=='image')for(const raw of [block.url,block.url2,block.url3]){const href=safeUrl(raw);if(href){const link=document.createElement('a');link.href=href;link.textContent='参照リンク';link.rel='noopener noreferrer';part.append(link,' ')}}
   if(part.childNodes.length>1||(block.type==="book"&&block.title))body.append(part);
  }
  status.hidden=true;article.hidden=false;
 }catch(e){status.textContent='確認用の記事を開けません。リンクが途中で切れていないかご確認ください。'}
})();
