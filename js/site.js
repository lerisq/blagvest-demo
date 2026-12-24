'use strict';
const one=(selector,root=document)=>root.querySelector(selector);
const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
const expand=(button,value)=>button.setAttribute('aria-expanded',String(value));
const toggle=button=>expand(button,button.getAttribute('aria-expanded')!=='true');
const menu=one('.menu-switch'), sub=one('.down');
menu.addEventListener('click',()=>{toggle(menu);expand(sub,false)});
sub.addEventListener('click',()=>toggle(sub));
document.addEventListener('click',e=>{
  if(!e.target.closest('.dropdown'))expand(sub,false);
  if(!e.target.closest('header nav')||e.target.closest('a'))expand(menu,false);
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  const button=[sub,menu].find(b=>b.getAttribute('aria-expanded')==='true');
  if(button){expand(button,false);button.focus()}
});
const viewer=one('#viewer');
all('[data-view],.by-phone').forEach(el=>el.addEventListener('click',e=>{
  if(!viewer.showModal||e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();
  if(el.hasAttribute('data-view')){
    const photo=el.querySelector('img');
    one('img',viewer).src=photo.currentSrc||photo.src;
    one('img',viewer).alt=photo.alt;
    one('a',viewer).href=el.href;
    viewer.showModal();
  }else one('#booking').showModal();
}));
all('dialog').forEach(d=>{
  one('.close',d).onclick=()=>d.close();
  d.addEventListener('click',event=>{
    if(event.target!==d)return;
    const rect=d.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)d.close();
  });
});
// The CMS supplies plain text. CSS grid centres it, including after a value changes.
function fit(el){
  const cell=el.parentElement;
  const size=cell.clientWidth;
  if(!size)return;
  el.style.fontSize='';
  const scale=Math.min(1,size*.83/el.getBoundingClientRect().width);
  if(scale<1)el.style.fontSize=parseFloat(getComputedStyle(el).fontSize)*scale+'px';
}
all('.circle span,.big_circle span').forEach(el=>{
  const measure=()=>fit(el);
  new ResizeObserver(measure).observe(el.parentElement);
  new MutationObserver(measure).observe(el,{childList:true,subtree:true,characterData:true});
  measure();
});
all('.rotator').forEach(root=>{
  const slides=all('.slide',root), dots=all('[aria-pressed]',root), pause=one('.pause',root);
  let current=0,timer,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reset(){
    clearTimeout(timer);
    pause.classList.toggle('paused',paused);
    pause.setAttribute('aria-label',paused?'Включить смену слайдов':'Остановить смену слайдов');
    if(!paused&&!document.hidden)timer=setTimeout(()=>{
      if(root.matches(':hover')||root.querySelector('.slide:focus-within'))reset();
      else show(current+1);
    },root.matches('.banners')?10000:14000);
  }
  function show(n){
    current=(n+slides.length)%slides.length;
    slides.forEach((s,i)=>{s.hidden=i!==current;dots[i].setAttribute('aria-pressed',String(i===current))});
    reset();
  }
  dots.forEach((d,i)=>d.onclick=()=>show(i));
  one('.next',root).onclick=()=>show(current+1);
  one('.prev',root).onclick=()=>show(current-1);
  pause.onclick=()=>{paused=!paused;reset()};
  document.addEventListener('visibilitychange',reset);
  let start;
  root.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
  root.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX, dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>Math.max(46,Math.abs(dy)))show(current+(dx<0?1:-1));
    start=null;
  },{passive:true});
  reset();
});
const panes=all('.tab-pane'),search=one('#find');
if(panes.length){
  const tabs=all('.menu_price a[href^="#"]');
  const normal=str=>str.toLowerCase().replaceAll('ё','е').replace(/допл/g,'доппл').replace(/(\d)\s*[-–]\s*(?=\d)/g,'$1–').trim();
  const initialOpen=all('details:not(.about-copy)[open]');
  function selectTab(scroll=false){
    const target=document.getElementById(location.hash.slice(1).replace(/^tab_/,''));
    const current=target?.id==='complex' ? null :
      target?.closest('.tab-pane')||one('.tab-pane[data-default]')||panes[0];
    const query=normal(search?.value||'');
    let count=0;
    for(const pane of panes){
      const rows=all('tr',pane);
      for(const row of rows){
        const category=row.closest('.scan-offer')?' УЗИ в акушерстве акция':'';
        const aliases=row.id==='limbs-cost'?' УЗИ вен нижних конечностей':'';
        row.hidden=!!query&&!normal(row.textContent+' '+(one('summary',row.closest('details')||row)?.textContent||'')+category+aliases).includes(query);
        if(!row.hidden)count++;
      }
      for(const section of all('.scan-offer,.scan-standard',pane)){
        section.hidden=!!query&&!one('tr:not([hidden])',section);
      }
      for(const group of all('details:not(.about-copy)',pane)){
        group.hidden=!!query&&!one('tr:not([hidden])',group);
        group.open=query?!group.hidden:group===target||initialOpen.includes(group);
      }
      pane.hidden=query?!rows.some(r=>!r.hidden):pane!==current;
    }
    for(const tab of tabs){
      if(!query&&current&&tab.hash==='#tab_'+current.id)tab.setAttribute('aria-current','true');
      else tab.removeAttribute('aria-current');
    }
    if(search)one('output').textContent=!query?'':count?'Найдено услуг — '+count:'Совпадений нет. Измените запрос.';
    if(scroll&&target?.closest('.tab-pane'))target.scrollIntoView({block:'start'});
  }
  search?.addEventListener('input',()=>selectTab());
  function visit(){
    if(location.hash&&!/^#(?:tab_)?tab\d+$|^#collapse\d+$|^#complex$/.test(location.hash))return;
    if(search)search.value='';
    selectTab(true);
  }
  window.addEventListener('hashchange',visit);
  tabs.forEach(tab=>tab.addEventListener('click',()=>{if(tab.hash===location.hash)visit()}));
  selectTab(true);
}
