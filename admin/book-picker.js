(()=>{
 const origin='https://openlibrary.org';
 async function json(url,signal){
   const response=await fetch(url,{signal,credentials:'omit'});
   if(!response.ok)throw Error('book search');
   return response.json();
 }
 const editionKey=/^\/books\/OL\d+M$/;
 function isbn13(value){
   if(value.length===13)return value;
   const base='978'+value.slice(0,9);
   const sum=Array.from(base,(digit,index)=>Number(digit)*(index%2?3:1)).reduce((total,digit)=>total+digit,0);
   return base+((10-sum%10)%10);
 }
 function normalize(edition,preferred){
   const codes=[...(edition.isbn_13||[]),...(edition.isbn_10||[]),...(edition.isbn||[])].filter(code=>/^(?:97[89]\d{10}|\d{9}[\dX])$/i.test(code));
   const isbn=preferred?codes.find(code=>code.toUpperCase()===preferred.toUpperCase()):codes[0];
   if(!isbn||!edition.title)return null;
   return {title:edition.title,publisher:(edition.publishers||edition.publisher||[]).join('、'),year:edition.publish_date||(edition.publish_year||[])[0],isbn,key:edition.key};
 }
 function attachBookPicker(host,block,onSelect){
   host.innerHTML='<strong>書籍を探して追加</strong><div class="book-query"><label>書名またはISBN <input type="search" autocomplete="off"></label><button type="button" data-search>検索</button></div><button type="button" class="small" data-manual>書名から購入先リンクを作る</button><p class="note" role="status"></p><div class="book-candidates"></div>';
   const input=host.querySelector('input'),message=host.querySelector('[role="status"]'),result=host.querySelector('.book-candidates');
   const submit=host.querySelector('[data-search]');
   host.querySelector('[data-manual]').onclick=()=>{
     const title=input.value.trim();
     if(!title){message.textContent='書名を入れてください。';return}
     onSelect({title,manual:true});message.textContent='書名と、購入サイトでその書名を探すリンクを入れました。';
   };
   input.value=block.title||'';
   let active;
   function choose(record,author,parent){
     const title=document.createElement('strong');title.textContent=record.title;
     const info=document.createElement('div');info.className='note';info.textContent=[author,record.publisher,record.year,record.isbn?'ISBN '+record.isbn:''].filter(Boolean).join(' · ');
     const button=document.createElement('button');button.type='button';button.textContent=record.isbn?'この版を追加':'この書名を使う';
     button.onclick=()=>{
         onSelect({...record,author});
       message.textContent='追加しました。購入先のリンクを確認できます。';
     };
     parent.append(title,info,button);
   }
   async function search(){
     const query=input.value.trim();
     if(!query){message.textContent='書名かISBNを入力してください。';return}
     active?.abort();active=new AbortController();
     const request=active,timeout=setTimeout(()=>request.abort(),10000);
     result.replaceChildren();message.textContent='書籍を探しています…';submit.disabled=true;
     try{
       const isbn=query.normalize('NFKC').replace(/[‐‑–—−ー\s-]/g,'');
       const byIsbn=/^(?:97[89]\d{10}|\d{9}[\dX])$/i.test(isbn);
       if(byIsbn){
         const exact=isbn13(isbn);
         const records=await json('https://api.openbd.jp/v1/get?isbn='+exact,request.signal).catch(error=>{
           if(request.signal.aborted)throw error;
           return [];
         });
         const book=records?.[0]?.summary;
         if(book?.title&&book.isbn===exact){
           if(active!==request||!host.isConnected)return;
           onSelect({title:book.title,author:book.author,publisher:book.publisher,isbn:exact});
           message.textContent='ISBNの一致する書誌情報と購入先リンクを入力しました。';
           return;
         }
       }
       const params=new URLSearchParams({limit:'10',fields:'key,title,author_name,publisher,first_publish_year,editions,editions.key,editions.title,editions.isbn,editions.publisher,editions.publish_year'});
       if(byIsbn)params.set('q','isbn:'+isbn);else params.set('title',query);
       let data=await json(origin+'/search.json?'+params,request.signal);
       if(!byIsbn&&!data.docs?.length){
         params.delete('title');params.set('q',query);
         data=await json(origin+'/search.json?'+params,request.signal);
       }
       if(active!==request||!host.isConnected)return;
       const choices=[];let alternateCount=0;
       for(const entry of data.docs||[]){
         const picks=(entry.editions?.docs||[]).map(edition=>normalize(edition,byIsbn?isbn:null)).filter(Boolean);
         const author=entry.author_name?.[0]||'';
         const key=/^\/works\/OL\d+W$/.test(entry.key)?entry.key:'';
         if(!key&&!picks.length&&!entry.title)continue;
         const card=document.createElement('section');card.className='book-candidate';
         if(!picks.length&&entry.title)choose({title:entry.title,publisher:(entry.publisher||[])[0],year:entry.first_publish_year,isbn:''},author,card);
         for(const item of picks){choose(item,author,card);choices.push({...item,author})}
         if(key&&(entry.editions?.numFound>picks.length||!picks.length)){
           alternateCount++;
           const editions=document.createElement('button');editions.type='button';editions.textContent=picks.length?'ほかの版を見る':entry.title+' の版を見る';
           editions.onclick=async()=>{
             editions.disabled=true;
             try{
               const response=await json(origin+key+'/editions.json?limit=35',AbortSignal.timeout(10000));
               if(active!==request||!card.isConnected)return;
               const entries=(response.entries||[]).filter(item=>editionKey.test(item.key)).map(normalize).filter(Boolean);
               const known=new Set(picks.map(item=>item.isbn));
               const more=entries.filter(item=>!known.has(item.isbn)&&known.add(item.isbn)).slice(0,12);
               const list=document.createElement('div');list.className='book-candidates';
               for(const edition of more){const row=document.createElement('section');row.className='book-candidate';choose(edition,author,row);list.append(row)}
               if(more.length)card.append(list);else message.textContent='追加で選べるISBN付きの版が見つかりませんでした。';
               editions.remove();
             }catch(e){message.textContent='版を取得できませんでした。ISBNで検索するか、下の欄に入力できます。';editions.disabled=false}
           };
           card.append(editions);
         }
         result.append(card);
       }
       const unique=choices.length===1&&((byIsbn&&choices[0].isbn.toUpperCase()===isbn.toUpperCase())||(!alternateCount&&choices[0].title.normalize('NFKC').trim()===query.normalize('NFKC').trim()));
       if(unique){onSelect(choices[0]);message.textContent='一致する版の書誌情報と購入先リンクを入力しました。'}
       else message.textContent=result.childElementCount?'版を選ぶと項目がまとめて入ります。':'見つからない場合は、書名から購入先リンクを作れます。';
     }catch(e){if(active===request)message.textContent='検索に接続できませんでした。少し待って再検索するか、下の欄に入力できます。'}
     finally{clearTimeout(timeout);if(active===request)submit.disabled=false}
   }
   submit.onclick=search;
   input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();search()}});
 }
 window.attachBookPicker=attachBookPicker;
})();
