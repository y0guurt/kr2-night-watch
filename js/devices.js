(() => {
  'use strict';
  const rail = document.querySelector('[data-device-rail]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (rail) {
    let timer, hovering = false, focused = false, touching = false;
    const advance = (direction) => {
      const first = rail.firstElementChild;
      if (!first) return;
      const step = first.getBoundingClientRect().width + (parseFloat(getComputedStyle(rail).columnGap) || 0);
      const end = Math.max(0, rail.scrollWidth - rail.clientWidth);
      const current = rail.scrollLeft;
      const next = direction > 0 && current >= end - 3 ? 0 : direction < 0 && current <= 3 ? end : Math.max(0, Math.min(end, current + direction * step));
      rail.scrollTo({left:next, behavior:reduced.matches ? 'instant' : 'smooth'});
    };
    const stop = () => {clearInterval(timer);timer = undefined;};
    const start = () => {stop();if (!reduced.matches && !hovering && !focused && !touching && !document.hidden) timer = setInterval(() => advance(1), 4200);};
    const section = rail.closest('section');
    section.querySelector('[data-device-prev]').addEventListener('click', () => {advance(-1);start();});
    section.querySelector('[data-device-next]').addEventListener('click', () => {advance(1);start();});
    section.addEventListener('pointerenter', (e) => {if (e.pointerType === 'mouse') {hovering=true;stop();}});
    section.addEventListener('pointerleave', () => {hovering=false;start();});
    section.addEventListener('focusin', () => {focused=true;stop();});
    section.addEventListener('focusout', (e) => {if (!section.contains(e.relatedTarget)) {focused=false;start();}});
    rail.addEventListener('touchstart', () => {touching=true;stop();}, {passive:true});
    rail.addEventListener('touchend', () => {touching=false;start();}, {passive:true});
    rail.addEventListener('touchcancel', () => {touching=false;start();}, {passive:true});
    rail.addEventListener('keydown', (e) => {if(e.target===rail && ['ArrowLeft','ArrowRight'].includes(e.key)) {e.preventDefault();advance(e.key==='ArrowRight'?1:-1);}});
    document.addEventListener('visibilitychange', start);
    reduced.addEventListener?.('change', start);
    start();
  }
  const grid = document.querySelector('.nw-device-grid');
  if (!grid) return;
  const cards = [...grid.querySelectorAll('[data-device]')];
  const products = new Map(cards.map(card => [card.dataset.device, {
    name: card.querySelector('h3').textContent,
    price: Number(card.querySelector('.nw-device-price').textContent.replace(/\D/g,'')),
    image:card.querySelector('img').getAttribute('src')
  }]));
  const key = 'night-watch-devices-cart-v1';
  let cart = {};
  try {const saved=JSON.parse(localStorage.getItem(key)||'{}');for(const id of products.keys()) if(Number.isInteger(saved?.[id])&&saved[id]>0) cart[id]=Math.min(99,saved[id]);} catch {}
  const money = n => new Intl.NumberFormat('ru-RU').format(n)+' ₽';
  const items = document.getElementById('deviceCartItems');
  const count = document.getElementById('deviceCartCount');
  const total = document.getElementById('deviceCartTotal');
  const clear = document.getElementById('deviceCartClear');
  const status = document.getElementById('deviceStatus');
  const el = (tag, cls, txt) => {const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node;};
  const render = () => {
    items.replaceChildren();let sum=0,qty=0;
    for (const [id,p] of products) {
      const n=cart[id]||0;if(!n)continue;qty+=n;sum+=n*p.price;
      const row=el('div','nw-cart-row');const img=el('img');img.src=p.image;img.alt='';
      const info=el('div');info.append(el('strong','',p.name),el('small','',money(n*p.price)));
      const controls=el('div','nw-cart-qty');
      for(const delta of [-1,0,1]) {
        if(!delta){controls.append(el('span','',String(n)));continue;}
        const button=el('button','',delta<0?'−':'+');button.type='button';button.setAttribute('aria-label',(delta<0?'Уменьшить количество: ':'Увеличить количество: ')+p.name);button.dataset.cartId=id;button.dataset.delta=String(delta);if(delta>0&&n>=99)button.disabled=true;controls.append(button);
      }
      row.append(img,info,controls);items.append(row);
    }
    if(!qty)items.append(el('p','muted-text','Корзина пока пуста.'));
    count.textContent=String(qty);total.textContent=money(sum);clear.disabled=!qty;
    try{localStorage.setItem(key,JSON.stringify(cart));}catch{}
  };
  const update = (id,delta) => {if(!products.has(id))return;const n=Math.max(0,Math.min(99,(cart[id]||0)+delta));if(n)cart[id]=n;else delete cart[id];render();};
  grid.addEventListener('click', e => {const button=e.target.closest('[data-device-add]');if(!button)return;const id=button.dataset.deviceAdd;update(id,1);status.textContent=products.get(id).name+' — добавлено в корзину';button.textContent='В корзине: '+cart[id];});
  items.addEventListener('click',e=>{const b=e.target.closest('[data-cart-id]');if(!b)return;update(b.dataset.cartId,Number(b.dataset.delta));const next=[...items.querySelectorAll('[data-cart-id]')].find(x=>x.dataset.cartId===b.dataset.cartId&&x.dataset.delta===b.dataset.delta);(next&&!next.disabled?next:clear.disabled?document.querySelector('#deviceCart [data-bs-dismiss]'):clear).focus();});
  clear.addEventListener('click',()=>{cart={};render();});
  const filters=[...document.querySelectorAll('[data-device-filter]')];
  filters.forEach(button=>button.addEventListener('click',()=>{const category=button.dataset.deviceFilter;filters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));cards.forEach(card=>card.hidden=category!=='Все'&&category!==card.dataset.category);}));
  const syncButtons=()=>cards.forEach(card=>{const button=card.querySelector('[data-device-add]');const n=cart[card.dataset.device]||0;button.textContent=n?'В корзине: '+n:'В корзину';});
  document.getElementById('deviceCart').addEventListener('hidden.bs.modal',syncButtons);
  render();syncButtons();
})();
