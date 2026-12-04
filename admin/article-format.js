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
