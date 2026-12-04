const $=s=>document.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const menu=$('.menu'),links=$('#links');
const setMenu=o=>{links.classList.toggle('open',o);menu.setAttribute('aria-expanded',o)};
menu.onclick=()=>setMenu(!links.classList.contains('open'));links.onclick=()=>setMenu(false);
$('#year').textContent=new Date().getFullYear();
const head=$('header'),onS=()=>head.classList.toggle('solid',scrollY>30);addEventListener('scroll',onS,{passive:true});onS();
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const sl=$$('.slides img'),dt=$$('.dots i');let n=0;
if(!still&&sl.length)setInterval(()=>{sl[n].classList.remove('on');dt[n].classList.remove('on');n=(n+1)%sl.length;sl[n].classList.add('on');dt[n].classList.add('on')},4500);
if('IntersectionObserver' in window){document.documentElement.classList.add('js');const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1});$$('.rise').forEach(x=>io.observe(x))}
const form=$('#enquiry');
if(form){const t=new Date();form.date.min=new Date(t-t.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const q=new URLSearchParams(location.search).get('event');if(q)form.event.value=q;
form.onsubmit=e=>{e.preventDefault();const d=new FormData(form);
const m=['Hello MS MEDIA, I would like to enquire about an event.','','Name: '+d.get('name'),'Event: '+d.get('event'),'Date: '+(d.get('date')?d.get('date').split('-').reverse().join('/'):'Not decided'),'Place: '+(d.get('place')||'Not decided'),'Need: '+(d.getAll('need').join(', ')||'Not sure yet')];
if(d.get('notes'))m.push('Details: '+d.get('notes'));
const u='https://wa.me/919526567629?text='+encodeURIComponent(m.join('\n'));if(!window.open(u,'_blank'))location.href=u}}
$$('[data-event]').forEach(a=>a.addEventListener('click',()=>{if(form)form.event.value=a.dataset.event}));
const filt=b=>{$$('.filters button').forEach(x=>x.setAttribute('aria-pressed',x===b));const sec=b.closest('section'),g=sec.querySelector('.gallery');g.classList.toggle('flat',b.dataset.f!=='all');$$('.shot',g).forEach(s=>s.hidden=b.dataset.f!=='all'&&s.dataset.c!==b.dataset.f);const m=sec.querySelector('.empty');if(m)m.hidden=$$('.shot',g).some(s=>!s.hidden)};
$$('.filters button').forEach(b=>b.onclick=()=>filt(b));
const LB={communion:'Holy Communion & Birthdays',festival:'Festivals',wedding:'Weddings',decoration:'Decorations'},lg=$$('[data-live-gallery]');
if(lg.length)fetch('/api/gallery').then(r=>r.ok?r.json():[]).catch(()=>[]).then(list=>{lg.forEach(g=>{list.slice().reverse().forEach(p=>{const t=p.caption||LB[p.category]||'',b=document.createElement('button'),i=document.createElement('img'),s=document.createElement('span');b.type='button';b.className='shot';b.dataset.c=p.category;i.src='/api/img/'+p.id;i.alt=t;i.loading='lazy';s.textContent=t;b.append(i,s);g.prepend(b)});const lim=+g.dataset.limit;if(lim)$$('.shot',g).slice(lim).forEach(s=>s.remove())});const on=$('.filters button[aria-pressed=true]');if(on)filt(on)});
const box=$('dialog');
if(box){let cur;const show=s=>{cur=s;const i=s.querySelector('img'),o=box.querySelector('img');o.src=i.src;o.alt=i.alt;box.querySelector('p').textContent=s.textContent};
const step=k=>{const a=$$('.shot',cur.closest('.gallery')).filter(s=>!s.hidden);show(a[(a.indexOf(cur)+k+a.length)%a.length])};
document.addEventListener('click',e=>{const s=e.target.closest('.shot');if(s){show(s);box.showModal()}});
box.onclick=e=>{if(e.target===box||e.target.hasAttribute('data-close'))box.close();else if(e.target.dataset.step)step(+e.target.dataset.step)};
box.onkeydown=e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)}}
