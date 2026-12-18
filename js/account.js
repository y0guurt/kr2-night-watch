(() => {
  'use strict';
  const profileKey = 'nw-profile-v1', ordersKey = 'nw-orders-v1';
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  const getPhone = () => { const p = read(profileKey, ''); return typeof p === 'string' && /^7\d{10}$/.test(p) ? p : ''; };
  const allOrders = () => { const v = read(ordersKey, []); return Array.isArray(v) ? v : []; };
  const getOrders = () => getPhone() ? allOrders().filter(o => o.phone === getPhone()) : [];
  const digits = s => { const d = s.replace(/\D/g,''); return (d.length===11 && /^[78]/.test(d) ? d.slice(1) : d).slice(0,10); };
  const mask = d => (d.length ? '(' + d.slice(0,3) : '') + (d.length>3 ? ') ' : '') + d.slice(3,6) + (d.length>6 ? '-' + d.slice(6,8) : '') + (d.length>8 ? '-' + d.slice(8,10) : '');
  const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
  const $ = id => document.getElementById(id);
  document.body.insertAdjacentHTML('beforeend', `
  <div class="modal fade nw-account-modal" id="nwProfileModal" tabindex="-1" aria-labelledby="nwProfileTitle" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered"><div class="modal-content">
      <div class="modal-header"><h2 class="modal-title" id="nwProfileTitle">Вход и регистрация</h2><button class="nw-legal-x" type="button" data-bs-dismiss="modal" aria-label="Закрыть">×</button></div>
      <div class="modal-body">
        <form id="nwProfileForm" novalidate>
          <p>Введи номер телефона, чтобы создать профиль или войти.</p>
          <label for="nwProfilePhone" class="form-label">Номер телефона</label>
          <div class="nw-phone-field"><span>+7</span><input id="nwProfilePhone" type="tel" autocomplete="tel-national" inputmode="numeric" placeholder="(___) ___-__-__" required></div>
          <p class="nw-account-error" id="nwProfileError" role="alert" hidden></p>
          <button type="submit" class="btn btn-glow w-100 mt-3">Войти / зарегистрироваться</button>
          <p class="nw-account-note">Без SMS-подтверждения. Профиль и брони сохраняются только в этом браузере; номер не подтверждает личность.</p>
        </form>
        <div id="nwProfileSigned" hidden><p>Номер телефона</p><div class="nw-profile-number" id="nwProfileNumber"></div><button type="button" class="btn btn-outline-bright w-100 mt-3" id="nwProfileLogout">Выйти из профиля</button><p class="nw-account-error" id="nwLogoutError" hidden></p></div>
      </div>
    </div></div>
  </div>
  <div class="modal fade nw-account-modal nw-orders-modal" id="nwOrdersModal" tabindex="-1" aria-labelledby="nwOrdersTitle" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable"><div class="modal-content">
      <div class="modal-header"><h2 class="modal-title" id="nwOrdersTitle">Мои заказы</h2><button class="nw-legal-x" type="button" data-bs-dismiss="modal" aria-label="Закрыть">×</button></div>
      <div class="modal-body" id="nwOrdersList"></div>
    </div></div>
  </div>`);
  const profile = bootstrap.Modal.getOrCreateInstance($('nwProfileModal'));
  const orders = bootstrap.Modal.getOrCreateInstance($('nwOrdersModal'));
  const input = $('nwProfilePhone');
  function update() {
    const phone = getPhone();
    $('nwProfileForm').hidden = !!phone;
    $('nwProfileSigned').hidden = !phone;
    $('nwProfileTitle').textContent = phone ? 'Мой профиль' : 'Вход и регистрация';
    $('nwProfileNumber').textContent = phone ? '+7 ' + mask(phone.slice(1)) : '';
    const btn = $('nwProfileButton');
    if (btn) { btn.title = phone ? 'Мой профиль' : 'Вход и регистрация'; btn.setAttribute('aria-label',btn.title); btn.querySelector('.nw-profile-dot').hidden = !phone; }
    if ($('nwOrdersButton')) $('nwOrdersButton').hidden = !phone;
    window.dispatchEvent(new CustomEvent('nw:accountchanged', {detail:{phone}}));
  }
  function open() { input.value = ''; $('nwProfileError').hidden = true; $('nwLogoutError').hidden = true; profile.show(); }
  function openOrders() {
    if (!getPhone()) { open(); return; }
    const root = $('nwOrdersList'); root.replaceChildren();
    const list = getOrders().slice().reverse();
    if (!list.length) {
      const p = document.createElement('p'); p.textContent = 'У тебя пока нет бронирований.'; root.append(p);
      const a = document.createElement('a'); a.href='order.html?rev=19'; a.className='btn btn-glow'; a.textContent='Забронировать место'; root.append(a);
    }
    list.forEach(o => {
      const card = document.createElement('article'); card.className='nw-order-item';
      const head = document.createElement('div'); head.className='nw-order-head';
      const title = document.createElement('h3'); title.textContent=o.zoneLabel;
      const price = document.createElement('strong'); price.textContent=money(o.total); head.append(title,price);
      const p = document.createElement('p'); p.textContent=[o.date.split('-').reverse().join('.'),o.time,o.tariffLabel,o.zone==='team'?'Вся комната':o.quantity+' мест'].join(' · ');
      const status = document.createElement('span'); status.className='nw-order-status'; status.textContent='Сохранено в этом браузере · без списания';
      card.append(head,p); if(Array.isArray(o.seats)&&o.seats.length){const seats=document.createElement('p');seats.className='nw-order-seats';seats.textContent=o.zone==='team'?'Вся комната · 5 ПК + PS5':'Места: '+o.seats.join(', ');card.append(seats);} card.append(status); if(o.promo||o.passHours){const discount=document.createElement('p');discount.textContent=o.passHours?'Списано часов: '+o.passHours:'Промокод: '+o.promo+' · скидка '+money(o.discount);card.append(discount);} const ticket=document.createElement('button');ticket.type='button';ticket.className='btn btn-outline-bright nw-ticket-button';ticket.textContent='Скачать билет с QR-кодом';ticket.addEventListener('click',()=>window.NWTicket.download(o));card.append(ticket);root.append(card);
    });
    orders.show();
  }
  input.addEventListener('input', () => { input.value=mask(digits(input.value)); $('nwProfileError').hidden=true; });
  $('nwProfileModal').addEventListener('shown.bs.modal',()=>{ if(!getPhone()) input.focus(); });
  $('nwProfileForm').addEventListener('submit',e=>{
    e.preventDefault(); const d=digits(input.value), error=$('nwProfileError');
    if(d.length!==10){ error.textContent='Введи 10 цифр номера телефона.';error.hidden=false;input.focus();return; }
    if(!write(profileKey,'7'+d)){error.textContent='Не удалось сохранить профиль. Проверь настройки хранилища браузера.';error.hidden=false;return;}
    update(); profile.hide();
  });
  $('nwProfileLogout').addEventListener('click',()=>{ if(!write(profileKey,'')){ $('nwLogoutError').textContent='Не удалось выйти из профиля.';$('nwLogoutError').hidden=false;return;} update();profile.hide(); });
  $('nwProfileButton')?.addEventListener('click',open);
  $('nwOrdersButton')?.addEventListener('click',openOrders);
  window.addEventListener('storage',e=>{ if(e.key===profileKey || e.key===null){orders.hide();update();} });
  window.NWAccount = {getPhone,getOrders,allOrders,open,openOrders,addOrder(order){const phone=getPhone();if(!phone) return false;const ok=write(ordersKey,[...allOrders(),{...order,phone,id:Date.now().toString(36)+Math.random().toString(36).slice(2,7)}]);if(ok)window.NWClub?.changed();return ok;}};
  update();
})();
