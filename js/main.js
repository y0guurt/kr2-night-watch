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
            <a class="btn nw-tariff-select w-100" href="order.html?rev=19&amp;zone=${encodeURIComponent(id)}&amp;tariff=${encodeURIComponent(key)}">Выбрать ↗</a>
          </article>`).join('');
        pickerModal.show(trigger);
      });
    });
    picker.addEventListener('hidden.bs.modal', () => lastTrigger?.focus());
  }

  const booking = byId('bookingForm');
  if (booking) {
    const field = id => byId('booking-' + id);
    const zone = field('zone'), tariff = field('tariff'), date = field('date'), time = field('time');
    const phone = field('phone'), account = window.NWAccount;
    const result = field('result'), checkout = field('checkout'), pay = field('pay');
    let pending = null, previousPhone = '', mapKey = '', lastZone = '';
    const selected = new Set(), seatMap = window.NWSeats, club = window.NWClub;
    const promoInput=byId('nwPromoInput'), promoStatus=byId('nwPromoStatus'), usePass=byId('nwUsePass');
    let appliedPromo='';
    date.min = today();
    const params = new URLSearchParams(location.search);
    if (has(zones, params.get('zone'))) zone.value = params.get('zone');
    if (has(tariffs, params.get('tariff'))) tariff.value = params.get('tariff');
    const chosen = () => has(zones, zone.value) ? zones[zone.value] : null;
    const quantity = () => selected.size;
    const quantityValid = () => quantity() > 0 && quantity() <= (chosen()?.capacity || 0);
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
      set('summary-quantity',z && count ? (room?'Вся комната · 5 ПК + PS5':String(count)):'—');
      set('summary-seats',count ? (room?'Full Room целиком':[...selected].sort().join(', ')):'—');
      set('summary-price-label','Итого');
      const eligible=!!(account.getPhone() && z && zone.value==='standard' && t && count && club.balance()>=t.hours*count);
      usePass.disabled=!eligible;
      if(!eligible&&usePass.checked)usePass.checked=false;
      set('nwPassHint',account.getPhone()?'Баланс: '+club.balance()+' ч. '+(eligible?'Можно применить к этой сессии.':'Абонемент подходит только для Standard Zone при достаточном балансе.'):'Войди в профиль для использования абонемента.');
      const cost=z&&t&&count?club.quote(totalPrice(z,t,count),appliedPromo,usePass.checked,zone.value,t.hours,count):null;
      byId('summary-discount-row').hidden=!(cost&&!cost.error&&cost.discount>0);
      set('summary-discount',cost&&!cost.error&&cost.discount>0?'− '+formatMoney(cost.discount):'—');
      set('summary-price',cost&&!cost.error?formatMoney(cost.total):'—');
      pay.textContent=usePass.checked?'Подтвердить по абонементу':'Оплатить';
      for(const option of tariff.options) {
        if(!has(tariffs,option.value)) continue;
        const plan = tariffs[option.value];
        option.textContent = plan.label + (z ? ' — ' + formatMoney(totalPrice(z,plan,count||1)) + (!count && !room ? ' / место' : '') : '');
      }
      if(tariff.value==='night'){time.value='22:00';time.readOnly=true;}else{time.readOnly=false;}
      set('summary-date',date.value ? new Date(date.value+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})+(time.value?' · '+time.value:''):'—');
    }
    function slot(){
      const t=tariffs[tariff.value],start=Date.parse(date.value+'T'+time.value);
      return t&&Number.isFinite(start)&&start>Date.now()?{zone:zone.value,start,end:start+t.hours*3600000}:null;
    }
    function renderMap(force=false,focusId=''){
      const req=slot(), id=zone.value;
      if(lastZone!==id){selected.clear();lastZone=id;}
      const key=[id,tariff.value,date.value,time.value].join('|');
      if(!force&&key===mapKey)return;
      mapKey=key;
      const map=byId('nw-seat-map'),hint=byId('nw-seat-hint'),status=byId('nw-seat-status');
      const ids=seatMap.inventory[id]||[];
      map.replaceChildren();
      const allStates=Object.fromEntries(Object.keys(seatMap.inventory).map(z=>[z,req?seatMap.states(z,req.start,req.end,account.allOrders()):{}]));
      const states=allStates[id]||{};
      if(!req)selected.clear();
      else for(const place of [...selected])if(states[place]!=='free')selected.delete(place);
      const descriptions={unknown:'Выбери дату и время',selected:'Выбрано',free:'Свободно',occupied:'Занято',reserved:'Забронировано'};
      function switchZone(z){if(zone.value!==z){zone.value=z;selected.clear();lastZone=z;}}
      function choose(z,place){
        if(!req||allStates[z][place]!=='free')return;
        switchZone(z);
        if(selected.has(place))selected.delete(place);else selected.add(place);
        invalidate();renderMap(true,place);updateSummary();
      }
      function addSeat(parent,z,place){
        const state=!req?'unknown':(id===z&&selected.has(place))?'selected':allStates[z][place];
        const btn=document.createElement('button');btn.type='button';
        btn.className='nw-seat is-'+state;btn.dataset.seat=place;
        btn.disabled=state==='unknown'||state==='occupied'||state==='reserved';
        btn.title=seatMap.labels(place)+' — '+descriptions[state];btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',String(state==='selected'));
        btn.innerHTML='<span class="nw-seat-monitor" aria-hidden="true"></span>';
        const label=document.createElement('span');label.textContent=place;btn.append(label);
        btn.addEventListener('click',()=>choose(z,place));parent.append(btn);
      }
      function section(z,title,sub,places,cls){
        const wrap=document.createElement('section');wrap.className='nw-floor-room '+cls+(id===z?' is-current':'');
        const head=document.createElement('button');head.type='button';head.className='nw-floor-title';head.setAttribute('aria-pressed',String(id===z));
        const text=document.createElement('span');text.textContent=title;const count=document.createElement('small');count.textContent=sub;head.append(text,count);
        head.addEventListener('click',()=>{switchZone(z);invalidate();refresh(true);});wrap.append(head);
        // Desk banks leave central and transverse aisles between actual rows.
        const grid=document.createElement('div');grid.className='nw-desk-floor';
        const columns=z==='vip'?3:cls==='nw-hall-one'?5:6;
        for(let i=0;i<places.length;i+=columns){
          const row=document.createElement('div');row.className='nw-desk-row';
          const rowPlaces=places.slice(i,i+columns),split=z==='vip'?rowPlaces.length:Math.floor(columns/2);
          const banks=z==='vip'?[rowPlaces]:[rowPlaces.slice(0,split),rowPlaces.slice(split)];
          banks.forEach(bankPlaces=>{
            const bank=document.createElement('div');bank.className='nw-desk-bank';
            bankPlaces.forEach(place=>addSeat(bank,z,place));row.append(bank);
          });
          grid.append(row);
        }
        wrap.append(grid);
        return wrap;
      }
      const floor=document.createElement('div');floor.className='nw-floor-plan';
      floor.append(section('standard','Standard · зал 1','25 ПК',seatMap.inventory.standard.slice(0,25),'nw-hall-one'));
      floor.append(section('standard','Standard · зал 2','24 ПК',seatMap.inventory.standard.slice(25),'nw-hall-two'));
      const corridor=document.createElement('div');corridor.className='nw-floor-corridor';corridor.innerHTML='<span class="nw-corridor-entry">Вход</span><span class="nw-corridor-path" aria-hidden="true"></span><span class="nw-corridor-label">Коридор</span>';floor.append(corridor);
      floor.append(section('vip','VIP Lounge','6 ПК',seatMap.inventory.vip,'nw-floor-vip'));
      const state=!req?'unknown':id==='team'&&selected.has('ROOM')?'selected':allStates.team.ROOM;
      const room=document.createElement('button');room.type='button';room.className='nw-floor-room nw-floor-full nw-room-seat is-'+state;room.dataset.seat='ROOM';room.disabled=state==='unknown'||state==='occupied'||state==='reserved';room.setAttribute('aria-pressed',String(state==='selected'));
      const roomStatus=({unknown:'Укажи дату и время',free:'Выбрать комнату',selected:'Комната выбрана',occupied:'Комната занята',reserved:'Комната забронирована'}[state]);
      room.setAttribute('aria-label','Full Room, вся комната — '+roomStatus);
      room.innerHTML='<span class="nw-full-room-name">Full Room</span><span class="nw-full-room-detail">Бронирование всей комнаты</span><span class="nw-room-label">'+roomStatus+'</span>';
      room.addEventListener('click',()=>choose('team','ROOM'));floor.append(room);map.append(floor);
      const free=Object.values(states).filter(s=>s==='free').length;
      hint.textContent=!req?'Укажи тариф, дату и время. Выбери зал или место на общей карте.':'Выбери свободные места. При смене зоны предыдущий выбор сбрасывается.';
      status.textContent=req&&ids.length?(id==='team'?(free?'Комната свободна':'Комната недоступна'):'В выбранной зоне свободно '+free+' из '+ids.length):'Выбери игровую зону и время.';
      set('nw-seat-count',id==='team'?(selected.size?'Комната выбрана':'Не выбрана'):'Выбрано: '+selected.size);
      byId('nw-seat-clear').disabled=!selected.size;
      if(focusId)map.querySelector('[data-seat="'+focusId+'"]')?.focus({preventScroll:true});
    }
    function refresh(force=false){updateSummary();renderMap(force);updateSummary();}
    function updateAuth(){
      const p=account?.getPhone() || '';
      field('auth-note').hidden=!!p;
      field('check').textContent=p?'Проверить бронь ↗':'Войти и проверить бронь ↗';
      if(p!==previousPhone){phone.value=p?p.slice(1):'';previousPhone=p;}
      invalidate();refresh(true);
    }
    promoInput.addEventListener('input',()=>{appliedPromo='';promoStatus.textContent='';});
    promoInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();byId('nwPromoApply').click();}});
    byId('nwPromoApply').addEventListener('click',()=>{
      const code=promoInput.value.trim().toUpperCase();
      if(!code){appliedPromo='';promoStatus.textContent='Промокод сброшен.';}
      else if(!club.promos[code]){appliedPromo='';promoStatus.textContent='Промокод не найден.';}
      else{appliedPromo=code;promoInput.value=code;usePass.checked=false;promoStatus.textContent='Применена скидка '+club.promos[code]+'%.';}
      invalidate();refresh();
    });
    usePass.addEventListener('change',()=>{if(usePass.checked){appliedPromo='';promoInput.value='';promoStatus.textContent='Промокод отключён при использовании абонемента.';}invalidate();refresh();});
    booking.addEventListener('input',()=>{invalidate();refresh();});
    booking.addEventListener('change',()=>{invalidate();refresh();});
    byId('nw-seat-clear').addEventListener('click',()=>{selected.clear();invalidate();refresh(true);});
    field('login').addEventListener('click',()=>account?.open());
    window.addEventListener('nw:accountchanged',updateAuth);
    updateAuth();
    window.addEventListener('nw:clubchanged',()=>{invalidate();refresh(true);});
    window.addEventListener('storage',e=>{if(e.key==='nw-orders-v1'||e.key==='nw-passes-v1'||e.key===null){invalidate();refresh(true);}});
    function candidate(){
      const z=chosen(),t=tariffs[tariff.value],start=Date.parse(date.value+'T'+time.value);
      if(!z || !t || !quantityValid() || !Number.isFinite(start) || start < Date.now()) return null;
      const cost=club.quote(totalPrice(z,t,quantity()),appliedPromo,usePass.checked,zone.value,t.hours,quantity());if(cost.error)return null;
      return {zone:zone.value,zoneLabel:z.label,tariff:tariff.value,tariffLabel:t.label,date:date.value,time:time.value,start,end:start+t.hours*3600000,quantity:quantity(),seats:[...selected].sort(),...cost};
    }
    booking.addEventListener('submit',event=>{
      event.preventDefault();event.stopPropagation();invalidate();
      if(!account?.getPhone()){account?.open();message('Для бронирования сначала войди в профиль.',true);return;}
      date.min=today();booking.classList.add('was-validated');
      if(!booking.checkValidity()){booking.querySelector(':invalid')?.focus();return;}
      const req=candidate();
      if(!req){message('Выбери свободные места на карте и проверь дату и время.',true);return;}
      if(!seatMap.available(req,account.allOrders())){refresh(true);message('Некоторые места уже недоступны. Выбери другие места на карте.',true);return;}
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
      if(!pending || pending.profile!==account?.getPhone() || pending.start<Date.now() || !seatMap.available(pending,account.allOrders()) || (pending.passHours&&club.balance()<pending.passHours)){payModal.hide();invalidate();refresh(true);message('Параметры изменились. Проверь бронь ещё раз.',true);return;}
      const {profile,...order}=pending;
      if(!account.addOrder(order)){payModal.hide();message('Не удалось сохранить бронь. Проверь настройки браузера и попробуй снова.',true);return;}
      payModal.hide();invalidate();selected.clear();refresh(true);set('booking-checkout-summary','Бронь сохранена в «Моих заказах».'); message('Бронь сохранена. Электронный билет с QR-кодом доступен в разделе «Мои заказы». Деньги не списаны, реальное место не зарезервировано.');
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
