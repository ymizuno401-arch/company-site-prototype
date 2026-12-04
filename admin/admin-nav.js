(() => {
  const page = document.body.dataset.adminPage;
  const panel = document.createElement('aside');
  panel.id = 'sharedAdminNav';
  panel.className = 'shared-admin-nav';
  panel.innerHTML = '<div class="shared-nav-head"><strong>合同会社Barang</strong><button type="button" aria-label="メニューを閉じる">閉じる</button></div><nav aria-label="管理メニュー"></nav>';
  const links = [
    ['top','./','管理トップ'],
    ['articles','./articles.html','記事を書く'],
    ['members','./members.html','メンバー'],
    ['site','./site.html','ページ編集'],
    ['preview','../cprime-glacier/','仮サイトを見る ↗']
  ];
  for(const [id,href,label] of links) {
    const link=document.createElement('a');
    link.href=href;link.textContent=label;
    if(id===page)link.setAttribute('aria-current','page');
    if(id==='preview'){link.target='_blank';link.rel='noopener'}
    panel.querySelector('nav').append(link);
  }
  const opener=document.createElement('button');
  opener.type='button';opener.className='shared-menu-open';opener.textContent='☰ メニュー';
  opener.setAttribute('aria-controls',panel.id);
  const close=panel.querySelector('button');
  let saved;
  try{saved=localStorage.getItem('barangAdminNav')}catch(e){}
  function setOpen(open,persist=false) {
    panel.hidden=!open;opener.hidden=open;
    document.body.classList.toggle('shared-nav-expanded',open);
    opener.setAttribute('aria-expanded',String(open));
    if(persist)try{localStorage.setItem('barangAdminNav',open?'open':'closed')}catch(e){}
  }
  document.body.prepend(opener,panel);
  setOpen(saved?saved==='open':matchMedia('(min-width: 900px)').matches);
  close.onclick=()=>{setOpen(false,true);opener.focus()};
  opener.onclick=()=>{setOpen(true,true);close.focus()};
  panel.addEventListener('keydown',event=>{if(event.key==='Escape')close.click()});
})();
