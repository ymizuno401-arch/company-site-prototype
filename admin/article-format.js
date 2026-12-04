function articleScheduledTime(value){
 if(typeof value!=='string'||!value)return NaN;
 return Date.parse(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value)?value+'+09:00':value);
}
function articleDisplayDate(article){
 if(article.date)return String(article.date);
 if(article.status==='scheduled'&&article.publishAt)return String(article.publishAt).slice(0,10);
 if(!article.publishedAt||!Number.isFinite(Date.parse(article.publishedAt)))return '';
 const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(Date.parse(article.publishedAt));
 const values=Object.fromEntries(parts.map(part=>[part.type,part.value]));
 return values.year+'-'+values.month+'-'+values.day;
}
function articleLead(html){
 const source=document.createElement('template');
 source.innerHTML=String(html||'');
 source.content.querySelectorAll('script,style,iframe,svg').forEach(node=>node.remove());
 const paragraphs=source.content.querySelectorAll('p,div,blockquote');
 const first=Array.from(paragraphs).map(node=>node.textContent.replace(/\s+/g,' ').trim()).find(Boolean);
 return (first||Array.from(source.content.childNodes).map(node=>node.textContent||'').join(' ').replace(/\s+/g,' ').trim()).slice(0,120);
}


function articleCreditsText(credits){
 const labels={writer:'文',photographer:'撮影',subject:'話し手',interviewer:'聞き手'};
 const list=Array.isArray(credits)?credits:[];
 return Object.entries(labels).map(([role,label])=>{
   const names=list.filter(person=>person?.role===role&&typeof person.name==='string').map(person=>person.name.trim()).filter(Boolean);
   return names.length?label+'：'+names.join('、'):'';
 }).filter(Boolean).join('　');
}
function colorArticleSpeakers(container,credits){
 const colors=['#a82d58','#1d629e','#1b7450','#69419a'];
 const names=new Map();
 (Array.isArray(credits)?credits:[]).forEach((person,index)=>{
   if(!person||!['subject','interviewer','writer'].includes(person.role)||typeof person.name!=='string')return;
   const name=person.name.trim();
   if(name&&!names.has(name))names.set(name,/^#[\da-f]{6}$/i.test(person.color)?person.color:colors[index%colors.length]);
 });
 if(!names.size)return;
 const ordered=[...names.keys()].sort((a,b)=>b.length-a.length);
 const lineBlocks=new Set(['P','DIV','LI','BLOCKQUOTE','H2','H3','H4','PRE','HR']);
 const skipped=new Set(['SCRIPT','STYLE','TEMPLATE']);
 const edits=new Map();
 let line='',segments=[];
 function finish(){
   const leading=line.match(/^[ \t\u00a0\u3000]*/)[0].length;
   const text=line.slice(leading);
   const name=ordered.find(value=>text.startsWith(value)&&/^[ \t\u00a0\u3000：:]/.test(text.slice(value.length)));
   if(name)for(const segment of segments){
     const start=Math.max(segment.offset,leading),end=Math.min(segment.offset+segment.length,leading+name.length);
     if(start>=end)continue;
     const ranges=edits.get(segment.node)||[];
     ranges.push({start:segment.start+start-segment.offset,end:segment.start+end-segment.offset,color:names.get(name)});
     edits.set(segment.node,ranges);
   }
   line='';segments=[];
 }
 function visit(node){
   if(node.nodeType===3){
     const parts=node.textContent.split('\n');let start=0;
     parts.forEach((part,index)=>{
       if(index)finish();
       if(part)segments.push({node,start,offset:line.length,length:part.length});
       line+=part;start+=part.length+1;
     });
     return;
   }
   if(node.nodeType!==1||skipped.has(node.tagName))return;
   if(node.tagName==='BR'){finish();return}
   const boundary=lineBlocks.has(node.tagName);
   if(boundary)finish();
   Array.from(node.childNodes).forEach(visit);
   if(boundary)finish();
 }
 Array.from(container.childNodes).forEach(visit);finish();
 for(const [node,ranges] of edits){
   const text=node.textContent;
   const parts=[];let last=0;
   for(const range of ranges){
     parts.push(document.createTextNode(text.slice(last,range.start)));
     const name=document.createElement('strong');name.className='automatic-speaker';
     name.style.color=range.color;name.textContent=text.slice(range.start,range.end);
     parts.push(name);last=range.end;
   }
   parts.push(document.createTextNode(text.slice(last)));
   node.replaceWith(...parts);
 }
}
