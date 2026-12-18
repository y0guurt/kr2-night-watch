/* KR №2. Small enhancement script: demo form validation and example price estimate.
   No backend, no payments, no actual reservation is created. */
(() => {
  'use strict';
  // Hourly rates shared by zone picker and booking summary.
  const tariffs = {
    '1h': { label: '1 час', title: 'Разминка', hours: 1 },
    '3h': { label: '3 часа', title: 'Погружение', hours: 3 },
    '5h': { label: '5 часов', title: 'Марафон', hours: 5 },
    'night': { label: '8 часов · 22:00–06:00', title: 'Вся ночь', hours: 8 }
  };
  const zones = {
    standard: { label: 'Standard Zone', rate: 300, capacity: 49, image: 'images/zone-standard.webp' },
    vip: { label: 'VIP Lounge', rate: 550, capacity: 6, image: 'images/zone-vip.webp' },
    team: { label: 'Full Room · 5 ПК + PS5', rate: 2200, capacity: 1, image: 'images/zone-fullroom.webp', unit: 'room' }
  };
  const unitLabel = zone => zone.unit === 'room' ? 'за комнату' : 'за место';
  const totalPrice = (zone, tariff, quantity = 1) => zone.rate * tariff.hours * (zone.unit === 'room' ? 1 : quantity);
  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const byId = (id) => document.getElementById(id);
  const formatMoney = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
  const today = () => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  };

  const toastElement = byId('demoToast');
  const toast = toastElement ? bootstrap.Toast.getOrCreateInstance(toastElement, { delay: 6500 }) : null;
  function notify(message) {
    const body = byId('demoToastBody');
    if (body) body.textContent = message;
    toast?.show();
  }

  // A single Bootstrap overlay works on the home page, zone list and zone detail pages.
  if (document.querySelector('[data-tariff-zone]')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="modal fade nw-legal-modal nw-tariff-modal" id="zoneTariffModal" tabindex="-1" aria-labelledby="zoneTariffTitle" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content">
            <div class="modal-header">
              <div><h2 class="modal-title" id="zoneTariffTitle">Выбери тариф</h2><p id="zoneTariffRate" class="nw-tariff-rate"></p></div>
              <button type="button" class="nw-legal-x" data-bs-dismiss="modal" aria-label="Закрыть">×</button>
            </div>
            <div class="modal-body"><div class="nw-tariff-grid" id="zoneTariffGrid"></div></div>
          </div>
        </div>
      </div>`);
    const picker = byId('zoneTariffModal');
    const pickerModal = bootstrap.Modal.getOrCreateInstance(picker);
    let lastTrigger;
    document.querySelectorAll('[data-tariff-zone]').forEach(trigger => {
      trigger.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
        const id = trigger.dataset.tariffZone;
        if (!has(zones, id)) return;
        event.preventDefault();
        lastTrigger = trigger;
        const zone = zones[id];
        byId('zoneTariffTitle').textContent = zone.label + ' — выбери тариф';
        byId('zoneTariffRate').textContent = formatMoney(zone.rate) + ' / час ' + unitLabel(zone);
        byId('zoneTariffGrid').innerHTML = Object.entries(tariffs).map(([key, tariff]) => `
          <article class="card tariff-card nw-tariff-option">
            <span class="nw-tariff-duration">${tariff.label}</span>
            <h3>${tariff.title}</h3>
            <div class="nw-tariff-cost">${formatMoney(totalPrice(zone, tariff))}</div>
            <p>${unitLabel(zone)}</p>
            <a class="btn nw-tariff-select w-100" href="order.html?rev=15&amp;zone=${encodeURIComponent(id)}&amp;tariff=${encodeURIComponent(key)}">Выбрать ↗</a>
          </article>`).join('');
        pickerModal.show(trigger);
      });
    });
    picker.addEventListener('hidden.bs.modal', () => lastTrigger?.focus());
  }

  const booking = byId('bookingForm');
  if (booking) {
    const field = id => byId('booking-' + id);
    const zone = field('zone'), tariff = field('tariff'), date = field('date'), time = field('time'), qty = field('quantity');
    const phone = field('phone'), account = window.NWAccount;
    const result = field('result'), checkout = field('checkout'), pay = field('pay');
    let pending = null, previousPhone = '';
    date.min = today();
    const params = new URLSearchParams(location.search);
    if (has(zones, params.get('zone'))) zone.value = params.get('zone');
    if (has(tariffs, params.get('tariff'))) tariff.value = params.get('tariff');
    const chosen = () => has(zones, zone.value) ? zones[zone.value] : null;
    const quantity = () => Number(qty.value);
    const quantityValid = () => Number.isInteger(quantity()) && quantity() >= 1 && quantity() <= Number(qty.max);
    const set = (id, value) => { byId(id).textContent = value; };
    function message(text, error = false) {
      result.hidden = false; result.textContent = text; result.classList.toggle('is-error',error);
    }
    function invalidate() { pending = null; pay.disabled = true; checkout.classList.remove('is-ready'); set('booking-checkout-summary','Проверь бронь, чтобы продолжить.'); result.hidden = true; }
    function updateSummary() {
      const z = chosen(), t = has(tariffs,tariff.value) ? tariffs[tariff.value] : null;
      const room = z?.unit === 'room', count = quantityValid() ? quantity() : 0;
      set('summary-zone',z?.label || 'Не выбрана');
      const art = byId('summary-zone-image');
      art.hidden = !z; byId('summary-placeholder').hidden = !!z;
      if (z) { if (art.getAttribute('src') !== z.image) art.src = z.image; art.alt = z.label; }
      else { art.removeAttribute('src'); art.alt = ''; }
      set('summary-tariff', t?.label || 'Не выбран');
      set('summary-quantity-label',room?'Бронирование':'Количество мест');
      set('summary-quantity',z ? (room?'Вся комната · 5 ПК + PS5':(count ? count + '' : '—')):'—');
      set('summary-price-label','Итого');
      set('summary-price',z && t && count ? formatMoney(totalPrice(z,t,count)):'—');
      for(const option of tariff.options) {
        if(!has(tariffs,option.value)) continue;
        const plan = tariffs[option.value];
        option.textContent = plan.label + (z && count ? ' — ' + formatMoney(totalPrice(z,plan,count)) : '');
      }
      if(tariff.value==='night'){time.value='22:00';time.readOnly=true;}else{time.readOnly=false;}
      set('summary-date',date.value ? new Date(date.value+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})+(time.value?' · '+time.value:''):'—');
      field('minus').disabled = !z || room || count <= 1;
      field('plus').disabled = !z || room || count >= Number(qty.max);
    }
    function updateZone(){
      const z = chosen(), room = z?.unit==='room';
      qty.max = z?.capacity || 49; qty.readOnly = !!room;
      if(room) qty.value='1';
      else if(!quantityValid()) qty.value=String(Math.max(1,Math.min(Number(qty.max),Math.trunc(quantity())||1)));
      set('booking-quantity-label',room?'Количество комнат':'Количество мест *');
      set('booking-quantity-hint',room?'Комната целиком: 5 игровых ПК и PlayStation 5.':z?'Можно выбрать от 1 до '+z.capacity+' мест.':'Выбери игровую зону.');
      updateSummary();
    }
    function updateAuth(){
      const p=account?.getPhone() || '';
      field('auth-note').hidden=!!p;
      field('check').textContent=p?'Проверить бронь ↗':'Войти и проверить бронь ↗';
      if(p!==previousPhone){phone.value=p?p.slice(1):'';previousPhone=p;}
      invalidate();updateSummary();
    }
    zone.addEventListener('change',()=>{invalidate();updateZone();});
    booking.addEventListener('input',()=>{invalidate();updateSummary();});
    booking.addEventListener('change',()=>{invalidate();updateSummary();});
    field('minus').addEventListener('click',()=>{qty.value=String(Math.max(1,(quantity()||1)-1));invalidate();updateSummary();});
    field('plus').addEventListener('click',()=>{qty.value=String(Math.min(Number(qty.max),(quantity()||0)+1));invalidate();updateSummary();});
    field('login').addEventListener('click',()=>account?.open());
    window.addEventListener('nw:accountchanged',updateAuth);
    updateZone();updateAuth();
    // Check peak simultaneous reservations in this browser, including those crossing midnight.
    function available(req){
      const events=[];
      for(const o of account.allOrders()){
        if(o.zone!==req.zone || !Number.isFinite(o.start) || !Number.isFinite(o.end) || !Number.isFinite(o.quantity) || o.start>=req.end || o.end<=req.start) continue;
        events.push([Math.max(o.start,req.start),o.quantity],[Math.min(o.end,req.end),-o.quantity]);
      }
      events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
      let used=0,peak=0;for(const [,delta] of events){used+=delta;peak=Math.max(peak,used);}
      return Math.max(0,zones[req.zone].capacity-peak);
    }
    function candidate(){
      const z=chosen(),t=tariffs[tariff.value],start=Date.parse(date.value+'T'+time.value);
      if(!z || !t || !quantityValid() || !Number.isFinite(start) || start < Date.now()) return null;
      return {zone:zone.value,zoneLabel:z.label,tariff:tariff.value,tariffLabel:t.label,date:date.value,time:time.value,start,end:start+t.hours*3600000,quantity:quantity(),total:totalPrice(z,t,quantity())};
    }
    booking.addEventListener('submit',event=>{
      event.preventDefault();event.stopPropagation();invalidate();
      if(!account?.getPhone()){account?.open();message('Для бронирования сначала войди в профиль.',true);return;}
      date.min=today();booking.classList.add('was-validated');
      if(!booking.checkValidity()){booking.querySelector(':invalid')?.focus();return;}
      const req=candidate();
      if(!req){message('Проверь дату, время и количество мест. Начало сессии должно быть в будущем.',true);return;}
      const free=available(req);
      if(free<req.quantity){message(free?'На выбранное время доступно мест: '+free+'. Измени количество или время.':'На выбранное время свободных мест нет. Выбери другое время.',true);return;}
      pending={...req,profile:account.getPhone()};
      message('По проверке в этом браузере бронь доступна на выбранное время. Можно перейти к оплате.');
      set('booking-checkout-summary','Бронь доступна по проверке в этом браузере.'); pay.disabled=false; checkout.classList.add('is-ready');
      if(window.matchMedia('(max-width: 991px)').matches) checkout.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
    });
    document.body.insertAdjacentHTML('beforeend',`<div class="modal fade nw-account-modal" id="nwPayModal" tabindex="-1" aria-labelledby="nwPayTitle" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h2 class="modal-title" id="nwPayTitle">Подтверждение брони</h2><button class="nw-legal-x" type="button" data-bs-dismiss="modal" aria-label="Закрыть">×</button></div><div class="modal-body"><div class="nw-profile-number" id="nwPayTotal"></div><p class="mt-3">Онлайн-оплата не подключена. Бронь будет сохранена только в этом браузере, без фактического резервирования места и списания денег.</p><button class="btn btn-glow w-100" type="button" id="nwPayConfirm">Подтвердить</button></div></div></div></div>`);
    const payModal=bootstrap.Modal.getOrCreateInstance(byId('nwPayModal'));
    field('pay').addEventListener('click',()=>{
      if(!pending || pending.profile!==account?.getPhone()){invalidate();return;}
      set('nwPayTotal',formatMoney(pending.total));payModal.show();
    });
    byId('nwPayConfirm').addEventListener('click',()=>{
      if(!pending || pending.profile!==account?.getPhone() || pending.start<Date.now() || available(pending)<pending.quantity){payModal.hide();invalidate();message('Параметры изменились. Проверь бронь ещё раз.',true);return;}
      const {profile,...order}=pending;
      if(!account.addOrder(order)){payModal.hide();message('Не удалось сохранить бронь. Проверь настройки браузера и попробуй снова.',true);return;}
      payModal.hide();invalidate();set('booking-checkout-summary','Бронь сохранена в «Моих заказах».'); message('Бронь сохранена в разделе «Мои заказы». Деньги не списаны, реальное место не зарезервировано.');
    });
  }

  // Prepare an email draft for the club; the visitor sends it from their own mail app.
  const supportForm = byId('supportForm');
  supportForm?.addEventListener('submit', event => {
    event.preventDefault();
    supportForm.classList.add('was-validated');
    if (!supportForm.checkValidity()) { supportForm.querySelector(':invalid')?.focus(); return; }
    const subject = byId('feedback-topic').value;
    const body = 'Имя: ' + byId('feedback-name').value + '\nE-mail: ' + byId('feedback-email').value + '\n\n' + byId('feedback-text').value;
    location.href = 'mailto:info@nightwatch.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });

  // Quick booking modal may be launched from any gaming-zone card.
  const quickModal = byId('quickBookingModal');
  quickModal?.addEventListener('show.bs.modal', (event) => {
    const value = event.relatedTarget?.getAttribute('data-zone');
    const target = byId('quick-zone');
    if (target) target.value = has(zones, value) ? value : '';
  });

  // Bootstrap styling for built-in HTML constraint checks; demo-only submission.
  document.querySelectorAll('.demo-form').forEach((form) => {
    if (form === booking) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      event.stopPropagation();
      form.classList.add('was-validated');
      if (!form.checkValidity()) {
        form.querySelector(':invalid')?.focus();
        return;
      }
      if (form.closest('.modal')) {
        bootstrap.Modal.getInstance(quickModal)?.hide();
      }
      notify('Форма заполнена корректно. Данные не отправлены.');
      form.reset();
      form.classList.remove('was-validated');
    });
  });
})();
