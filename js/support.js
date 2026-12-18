(() => {
  'use strict';
  const chatIcon = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H7l-4 2v-5a8.5 8.5 0 1 1 18-5.5Z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01" stroke-width="2.7"/></svg>';
  const initial = 'Привет! Я виртуальный помощник NIGHT WATCH. Чем могу помочь?';
  const prompts = ['Как забронировать место?', 'Какие тарифы?', 'Что есть в Full Room?', 'Где находится клуб?', 'Как связаться с вами?'];
  function reply(question) {
    const q=question.toLowerCase().replace(/ё/g,'е');
    if (/промокод|промик|скидк/.test(q)) return 'Введи NIGHT5 (5%), WATCH10 (10%) или GAME15 (15%) в форме бронирования. Промокод не суммируется с абонементом.';
    if (/абонемент|пакет.*час/.test(q)) return 'В разделе «Абонементы и турниры» можно выбрать 10, 25 или 50 часов Standard Zone. Часы сохраняются в локальном профиле и применяются при бронировании.';
    if (/турнир|соревнован/.test(q)) return 'Открой «Абонементы и турниры», выбери соревнование и зарегистрируйся. Заявка сохраняется в браузере; подтверждение организатором пока не подключено.';
    if (/билет|qr|кьюар/.test(q)) return 'После сохранения брони в «Моих заказах» нажми «Скачать билет с QR-кодом». QR содержит номер локальной брони.';
    if (/оплат|деньг|платеж|платит|чек|возврат/.test(q)) return 'После проверки брони активируется кнопка «Оплатить». Онлайн-оплата пока не подключена, поэтому деньги не списываются. Заказ можно посмотреть в профиле в разделе «Мои заказы».';
    if (/тариф|цен|стоим|сколько.*руб|почем|дешев|прайс/.test(q)) return 'Standard Zone — 300 ₽/час за место, VIP Lounge — 550 ₽/час за место, Full Room — 2 200 ₽/час за всю комнату. Доступны пакеты на 1, 3, 5 и 8 часов. Точную сумму рассчитывает форма бронирования.';
    if (/full\s*room|фулл|рум|ps5|пс5|playstation|команд|комнат/.test(q)) return 'В Full Room есть 5 игровых компьютеров и PlayStation 5. Комната бронируется целиком за 2 200 ₽ в час.';
    if (/vip|вип|standard|стандарт|зон|компьютер|сетап/.test(q)) return 'В клубе три зоны: Standard Zone, VIP Lounge и Full Room. Сравнить оборудование, цены и особенности можно в разделе «Зоны и тарифы».';
    if (/регистрац|профил|вход|войти|телефон.*ввод|аккаунт/.test(q)) return 'Нажми на круглый значок профиля в шапке и введи номер телефона. Вход работает локально без SMS; после него появится раздел «Мои заказы».';
    if (/отмен|перенес|перенос|измен.*брон/.test(q)) return 'Для отмены или переноса свяжись с клубом по указанным контактам. Онлайн-управление реальными бронями пока не подключено.';
    if (/заказ|истори|мо[ия].*брон/.test(q)) return 'После входа в профиль открой «Мои заказы» в шапке. Там будут брони, сохранённые в этом браузере.';
    if (/брон|мест|запис|заброни|сесси/.test(q)) return 'Открой «Бронирование», войди в профиль, выбери игровую зону, тариф, дату, время и количество мест. Заполни форму и нажми «Проверить бронь». Проверка и сохранение работают локально, без реального резервирования.';
    if (/адрес|где|найти|доех|маршрут|метро|располож/.test(q)) return 'Указанный адрес: Москва, проспект Лихачёва, 22. В разделе «Контакты» есть интерактивная Яндекс Карта и кнопка построения маршрута. Перед визитом уточни адрес клуба.';
    if (/режим|график|работа.*час|когда.*откры|круглосуточ|ночью|24\/7/.test(q)) return 'График клуба — ежедневно, 24/7.';
    if (/девайс|мыш|клавиат|коврик|наушник|покуп|магазин|перифер/.test(q)) return 'Игровая периферия представлена в «Каталоге девайсов». Покупка доступна только в самом клубе.';
    if (/связ|почт|email|e-mail|телефон|позвон|оператор|администратор|поддерж/.test(q)) return 'Контакты клуба: +7 (800) 555-35-35, info@nightwatch.ru. В разделе «Поддержка» можно подготовить письмо через форму обратной связи.';
    if (/привет|здравств|добрый/.test(q)) return 'Привет! Могу подсказать по ценам, зонам, бронированию или контактам клуба.';
    if (/спасиб/.test(q)) return 'Пожалуйста! Если появятся ещё вопросы — обращайся.';
    return 'Не нашёл точного ответа. Попробуй спросить о тарифах, бронировании, игровых зонах или адресе. Если вопрос другой, воспользуйся обратной связью в разделе «Поддержка».';
  }
  document.body.insertAdjacentHTML('beforeend', `<div class="nw-chat-widget"><section class="nw-chat-panel" id="nwChatPanel" aria-label="Чат поддержки NIGHT WATCH" hidden><header class="nw-chat-head"><div><h2>Поддержка NIGHT WATCH</h2><p>Виртуальный помощник</p></div><div class="nw-chat-controls"><button type="button" id="nwChatReset" title="Начать заново" aria-label="Начать чат заново">↻</button><button type="button" id="nwChatClose" title="Закрыть" aria-label="Закрыть чат">×</button></div></header><div class="nw-chat-messages" id="nwChatMessages" role="log" aria-live="polite" aria-label="Сообщения"></div><div class="nw-chat-bottom"><div class="nw-chat-prompts" id="nwChatPrompts"></div><form class="nw-chat-form" id="nwChatForm"><input type="text" maxlength="400" id="nwChatInput" placeholder="Напиши свой вопрос..." aria-label="Вопрос для помощника" autocomplete="off" required><button type="submit" class="nw-chat-send" aria-label="Отправить">➤</button></form><p class="nw-chat-note">Чат работает локально. Не отправляй личные данные.</p></div></section><button class="nw-chat-launch" type="button" id="nwChatLaunch" aria-label="Открыть чат поддержки" aria-controls="nwChatPanel" aria-expanded="false" title="Чат поддержки">${chatIcon}</button></div>`);
  const $ = id=>document.getElementById(id);
  const panel=$('nwChatPanel'),launcher=$('nwChatLaunch'),messages=$('nwChatMessages'),input=$('nwChatInput');
  let lastTrigger=launcher;
  function message(text,from) {
    const bubble=document.createElement('p');bubble.className='nw-chat-bubble '+(from==='user'?'is-user':'is-assistant');bubble.textContent=text;messages.append(bubble);messages.scrollTop=messages.scrollHeight;
  }
  function reset(){ messages.replaceChildren();message(initial,'assistant');input.value=''; }
  function send(text){const q=text.trim();if(!q)return;message(q,'user');message(reply(q),'assistant');input.value='';}
  function show(trigger){lastTrigger=trigger||launcher;panel.hidden=false;launcher.setAttribute('aria-expanded','true');launcher.setAttribute('aria-label','Закрыть чат поддержки');launcher.innerHTML='<span aria-hidden="true">×</span>';messages.scrollTop=messages.scrollHeight;input.focus({preventScroll:true});}
  function hide(){panel.hidden=true;launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-label','Открыть чат поддержки');launcher.innerHTML=chatIcon;lastTrigger?.focus({preventScroll:true});}
  prompts.forEach(q=>{const btn=document.createElement('button');btn.type='button';btn.textContent=q;btn.addEventListener('click',()=>send(q));$('nwChatPrompts').append(btn);});
  launcher.addEventListener('click',()=>panel.hidden?show(launcher):hide());
  $('nwChatClose').addEventListener('click',hide);$('nwChatReset').addEventListener('click',reset);
  $('nwChatForm').addEventListener('submit',e=>{e.preventDefault();send(input.value);});
  document.querySelectorAll('[data-nw-chat-open]').forEach(btn=>btn.addEventListener('click',()=>show(btn)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden&&!document.querySelector('.modal.show'))hide();});
  reset();
})();
