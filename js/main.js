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
    standard: { label: 'Standard Zone', rate: 300, image: 'images/zone-standard.webp' },
    vip: { label: 'VIP Lounge', rate: 550, image: 'images/zone-vip.webp' },
    team: { label: 'Full Room · 5 ПК', rate: 2200, image: 'images/zone-fullroom.webp', unit: 'room' }
  };
  const unitLabel = zone => zone.unit === 'room' ? 'за комнату' : 'за место';
  const totalPrice = (zone, tariff) => zone.rate * tariff.hours;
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
          <article class="card tariff-card nw-tariff-option ${key === '5h' ? 'tariff-card--featured' : ''}">
            <span class="nw-tariff-duration">${tariff.label}</span>
            <h3>${tariff.title}</h3>
            <div class="nw-tariff-cost">${formatMoney(totalPrice(zone, tariff))}</div>
            <p>${unitLabel(zone)}</p>
            <a class="btn ${key === '5h' ? 'btn-glow' : 'btn-outline-bright'} w-100" href="order.html?zone=${encodeURIComponent(id)}&amp;tariff=${encodeURIComponent(key)}">Выбрать ↗</a>
          </article>`).join('');
        pickerModal.show(trigger);
      });
    });
    picker.addEventListener('hidden.bs.modal', () => lastTrigger?.focus());
  }

  const booking = byId('bookingForm');
  if (booking) {
    const field = (id) => byId('booking-' + id);
    const zone = field('zone');
    const tariff = field('tariff');
    const date = field('date');
    const time = field('time');
    const summaryZone = byId('summary-zone');
    const summaryTariff = byId('summary-tariff');
    const summaryDate = byId('summary-date');
    const summaryPrice = byId('summary-price');
    const summaryPriceLabel = byId('summary-price-label');
    date.min = today();
    const params = new URLSearchParams(location.search);
    if (has(zones, params.get('zone'))) zone.value = params.get('zone');
    if (has(tariffs, params.get('tariff'))) tariff.value = params.get('tariff');

    function updateSummary() {
      const chosenZone = has(zones, zone.value) ? zones[zone.value] : null;
      const chosenTariff = has(tariffs, tariff.value) ? tariffs[tariff.value] : null;
      summaryZone.textContent = chosenZone ? chosenZone.label : 'Не выбрана';
      // Keep duration choices and price labels synchronized when a zone changes.
      for (const option of tariff.options) {
        if (!has(tariffs, option.value)) continue;
        const plan = tariffs[option.value];
        option.textContent = plan.label + (chosenZone ? ' — ' + formatMoney(totalPrice(chosenZone, plan)) : '');
      }
      const art = byId('summary-zone-image');
      if (art && chosenZone) {
        if (art.getAttribute('src') !== chosenZone.image) art.src = chosenZone.image;
        art.alt = chosenZone.label;
      }

      summaryTariff.textContent = chosenTariff ? chosenTariff.label : 'Не выбран';
      if (summaryPriceLabel) summaryPriceLabel.textContent = chosenZone?.unit === 'room' ? 'Стоимость за комнату' : 'Стоимость за место';
      summaryPrice.textContent = chosenZone && chosenTariff
        ? formatMoney(totalPrice(chosenZone, chosenTariff)) : '—';
      if (tariff.value === 'night') {
        time.value = '22:00';
        time.readOnly = true;
      } else {
        time.readOnly = false;
      }
      summaryDate.textContent = date.value ?
        new Date(date.value + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }) + (time.value ? ' · ' + time.value : '')
        : '—';
    }
    [zone, tariff, date, time].forEach((el) => el.addEventListener('change', updateSummary));
    time.addEventListener('input', updateSummary);
    updateSummary();
    booking.addEventListener('submit', (event) => {
      // Validate chosen date again at submit time in case the tab was left open overnight.
      date.min = today();
      event.preventDefault();
      event.stopPropagation();
      booking.classList.add('was-validated');
      if (!booking.checkValidity()) {
        booking.querySelector(':invalid')?.focus();
        return;
      }
      notify('Параметры заявки проверены. Бронь не создана: онлайн-отправка пока недоступна.');
      booking.reset();
      booking.classList.remove('was-validated');
      updateSummary();
    });
  }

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
