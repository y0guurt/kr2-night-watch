(() => {
  'use strict';
  const rail = document.querySelector('[data-device-rail]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (rail) {
    const originals = [...rail.children];
    const slider = rail.closest('.nw-device-slider');
    const pause = rail.closest('section').querySelector('[data-device-pause]');
    const clone = card => {
      const copy = card.cloneNode(true);
      copy.removeAttribute('id');
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      copy.querySelectorAll('a,button,[tabindex]').forEach(node => node.tabIndex = -1);
      return copy;
    };
    // Two identical copies surround the real cards. Moving one full cycle is visually identical.
    const before = originals.map(clone), after = originals.map(clone);
    rail.prepend(...before);
    rail.append(...after);
    rail.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
    let cycle = 0, step = 0, position = 0, written = 0, last = 0;
    let hovering = false, touching = false, touchUntil = 0, manual = 0;
    let paused = reduced.matches;
    const mod = (n, m) => ((n % m) + m) % m;
    const wrap = n => cycle + mod(n - cycle, cycle);
    const write = n => {
      position = n;
      rail.scrollLeft = n;
      written = rail.scrollLeft;
    };
    const measure = () => {
      if (!originals.length) return;
      const next = originals[0].getBoundingClientRect().left - before[0].getBoundingClientRect().left;
      if (next <= 0) return;
      const phase = cycle ? mod(rail.scrollLeft - cycle, cycle) / cycle : 0;
      cycle = next;
      step = cycle / originals.length;
      manual = 0;
      write(cycle + phase * cycle);
    };
    const sync = () => {
      // Account for native touch/trackpad scrolling without losing fractional animation progress.
      if (Math.abs(rail.scrollLeft - written) > .5) {
        position = rail.scrollLeft;
        written = position;
      }
    };
    const updatePause = () => {
      pause.textContent = paused ? 'Продолжить ▶' : 'Пауза ⏸';
      pause.setAttribute('aria-label', paused ? 'Продолжить автоматическую прокрутку' : 'Приостановить автоматическую прокрутку');
    };
    const advance = direction => {
      if (!cycle) return;
      sync();
      if (reduced.matches) { manual = 0; write(wrap(position + direction * step)); }
      else manual += direction * step;
    };
    slider.querySelector('[data-device-prev]').addEventListener('click', () => advance(-1));
    slider.querySelector('[data-device-next]').addEventListener('click', () => advance(1));
    pause.addEventListener('click', () => { paused = !paused; updatePause(); });
    slider.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hovering = true; });
    slider.addEventListener('pointerleave', () => { hovering = false; });
    rail.addEventListener('touchstart', () => { touching = true; manual = 0; }, {passive:true});
    const touchEnd = () => { touching = false; touchUntil = performance.now() + 1000; };
    rail.addEventListener('touchend', touchEnd, {passive:true});
    rail.addEventListener('touchcancel', touchEnd, {passive:true});
    rail.addEventListener('wheel', () => { manual = 0; touchUntil = performance.now() + 700; }, {passive:true});
    rail.addEventListener('keydown', e => {
      if (['ArrowLeft','ArrowRight'].includes(e.key)) { e.preventDefault(); advance(e.key === 'ArrowRight' ? 1 : -1); }
    });
    reduced.addEventListener?.('change', () => { paused = reduced.matches; updatePause(); });
    measure();
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(rail);
    else window.addEventListener('resize', measure);
    updatePause();
    const frame = now => {
      const dt = last ? Math.min((now - last) / 1000, .05) : 0;
      last = now;
      if (cycle && !document.hidden) {
        sync();
        const keyboardFocus = slider.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
        if (Math.abs(manual) > .01 && !touching) {
          const delta = Math.sign(manual) * Math.min(Math.abs(manual), Math.max(100, Math.abs(manual)*5) * dt);
          manual -= delta;
          write(wrap(position + delta));
        } else if (!paused && !hovering && !keyboardFocus && !touching && now >= touchUntil) {
          write(wrap(position + 32 * dt));
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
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
