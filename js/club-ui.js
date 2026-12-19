(() => {
 'use strict';
 const club=window.NWClub, account=window.NWAccount, $=id=>document.getElementById(id);
 const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
 const date=d=>new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
 const element=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
 const action=(text,handler,cls='btn btn-glow')=>{const b=element('button',cls,text);b.type='button';b.addEventListener('click',handler);return b;};
 function countdownParts(start,now=Date.now()){
  const remaining=Math.max(0,Math.ceil((start-now)/1000));
  return [Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60].map(n=>String(n).padStart(2,'0'));
 }
 // The home-page countdown and the registration page share one event schedule.
 let upcomingEvent=null;
 function renderUpcoming(){
  const target=$('nwUpcomingDate');
  if(!target)return;
  const now=Date.now();
  if(!upcomingEvent||upcomingEvent.start<=now){
   upcomingEvent=club.tournaments(new Date(now)).find(t=>t.game==='CS2');
   if(!upcomingEvent)return;
   target.textContent=date(upcomingEvent.date)+' · '+upcomingEvent.time;
   $('nwUpcomingFormat').textContent=upcomingEvent.format;
   $('nwUpcomingPrize').textContent=money(upcomingEvent.prize);
  }
  // Calculate from the actual clock so background tabs never accumulate drift.
  const parts=countdownParts(upcomingEvent.start,now);
  ['Days','Hours','Minutes','Seconds'].forEach((unit,i)=>{
   const node=$('nwUpcoming'+unit),value=parts[i];
   if(node&&node.textContent!==value)node.textContent=value;
  });
 }
 if($('nwUpcomingDate')){renderUpcoming();setInterval(renderUpcoming,1000);document.addEventListener('visibilitychange',renderUpcoming);}
 // Notifications are available on every page, including for visitors who have not signed in.
 const tools=document.querySelector('.nw-header-tools');
 if(tools){
  const bell=element('button','nw-notification-button');bell.type='button';bell.setAttribute('aria-label','Уведомления');bell.title='Уведомления';
  bell.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span class="nw-notification-badge" hidden></span>';
  const wallet=element('button','nw-wallet-button');wallet.type='button';wallet.title='Баланс профиля';wallet.setAttribute('aria-label','Баланс профиля');
  wallet.append(element('span','nw-wallet-label','Баланс'),element('strong','nw-wallet-value','0 ₽'));
  tools.insertBefore(wallet,$('nwProfileButton'));
  tools.insertBefore(bell,$('nwProfileButton'));
  document.body.insertAdjacentHTML('beforeend',`<div class="modal fade nw-account-modal nw-notification-modal" id="nwNotificationModal" tabindex="-1" aria-labelledby="nwNotificationTitle" aria-hidden="true"><div class="modal-dialog modal-dialog-centered modal-dialog-scrollable"><div class="modal-content"><div class="modal-header"><h2 class="modal-title" id="nwNotificationTitle">Уведомления</h2><button class="nw-legal-x" type="button" data-bs-dismiss="modal" aria-label="Закрыть">×</button></div><div class="modal-body"><button class="btn btn-outline-bright mb-3" type="button" id="nwReadAll">Прочитать все</button><div id="nwNotificationList"></div></div></div></div></div>`);
  const modal=bootstrap.Modal.getOrCreateInstance($('nwNotificationModal')),badge=bell.querySelector('span');
  document.body.insertAdjacentHTML('beforeend',`<div class="modal fade nw-account-modal" id="nwWalletModal" tabindex="-1" aria-labelledby="nwWalletTitle" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h2 class="modal-title" id="nwWalletTitle">Баланс профиля</h2><button class="nw-legal-x" data-bs-dismiss="modal" type="button" aria-label="Закрыть">×</button></div><div class="modal-body"><div class="nw-profile-number" id="nwWalletBalance">0 ₽</div><form id="nwWalletForm" class="mt-3"><label class="form-label" for="nwWalletAmount">Сумма пополнения</label><input id="nwWalletAmount" type="number" min="100" max="50000" step="1" value="3000" required class="form-control"><div class="nw-wallet-presets"><button type="button" data-wallet-amount="1000">1 000 ₽</button><button type="button" data-wallet-amount="3000">3 000 ₽</button><button type="button" data-wallet-amount="5000">5 000 ₽</button></div><button type="submit" class="btn btn-glow w-100 mt-3">Пополнить баланс</button><p class="nw-club-note mb-0">Внутренний баланс для абонементов. Пополнение производится без списания реальных денег.</p><p id="nwWalletStatus" class="nw-club-note" role="status"></p></form></div></div></div></div>`);
  const walletModal=bootstrap.Modal.getOrCreateInstance($('nwWalletModal'));
  function syncWallet(){const v=money(club.walletBalance());wallet.querySelector('.nw-wallet-value').textContent=v;wallet.setAttribute('aria-label','Баланс профиля: '+v);$('nwWalletBalance').textContent=v;}
  function openWallet(){if(!account.getPhone()){account.open();return;}$('nwWalletStatus').textContent='';syncWallet();walletModal.show();}
  wallet.addEventListener('click',openWallet);
  window.NWOpenWallet=openWallet;
  document.querySelectorAll('[data-wallet-amount]').forEach(b=>b.addEventListener('click',()=>$('nwWalletAmount').value=b.dataset.walletAmount));
  $('nwWalletForm').addEventListener('submit',e=>{e.preventDefault();const n=Number($('nwWalletAmount').value);$('nwWalletStatus').textContent=club.topUp(n)?'Баланс пополнен на '+money(n)+'.':'Не удалось пополнить баланс.';syncWallet();});
  window.addEventListener('nw:accountchanged',()=>{syncWallet();if(!account.getPhone())walletModal.hide();});window.addEventListener('nw:clubchanged',syncWallet);window.addEventListener('storage',syncWallet);syncWallet();
  function renderNotices(){
   const list=$('nwNotificationList'),read=new Set(club.readIds()),data=club.notices();list.replaceChildren();
   const unread=data.filter(n=>!read.has(n.id)).length;badge.hidden=!unread;badge.textContent=unread>99?'99+':String(unread);bell.setAttribute('aria-label','Уведомления'+(unread?', новых: '+unread:''));
   for(const n of data){
    const card=element('article','nw-notification-item'+(!read.has(n.id)?' is-unread':''));
    card.append(element('h3','',n.title),element('p','',n.text));
    if(n.href){const link=element('a','nw-notification-link','Подробнее ↗');link.href=n.href;card.append(link);}
    if(n.action==='orders')card.append(action('Мои заказы ↗',()=>{ $('nwNotificationModal').addEventListener('hidden.bs.modal',()=>account.openOrders(),{once:true});modal.hide();},'nw-notification-link'));
    list.append(card);
   }
  }
  bell.addEventListener('click',()=>{renderNotices();modal.show();});$('nwReadAll').addEventListener('click',()=>{club.markAll();renderNotices();});
  window.addEventListener('nw:accountchanged',renderNotices);window.addEventListener('nw:clubchanged',renderNotices);window.addEventListener('storage',renderNotices);setInterval(renderNotices,60000);renderNotices();
 }
 const passes=$('nwPassGrid'),events=$('nwTournamentGrid');
 if(!passes||!events)return;
 document.body.insertAdjacentHTML('beforeend',`<div class="modal fade nw-account-modal" id="nwClubAction" tabindex="-1" aria-labelledby="nwClubActionTitle" aria-hidden="true"><div class="modal-dialog modal-dialog-centered modal-dialog-scrollable nw-roster-dialog"><div class="modal-content"><div class="modal-header"><h2 class="modal-title" id="nwClubActionTitle"></h2><button class="nw-legal-x" data-bs-dismiss="modal" type="button" aria-label="Закрыть">×</button></div><div class="modal-body"><p id="nwClubActionText"></p><form id="nwClubActionForm"><div id="nwClubNameWrap" hidden><label class="form-label" for="nwClubName">Название команды</label><input id="nwClubName" class="form-control mb-3" maxlength="60" minlength="2"></div><div id="nwRoster" class="nw-roster" hidden></div><button class="btn btn-outline-bright w-100 mb-3" type="button" id="nwClubTopUp" hidden>Пополнить баланс</button><button class="btn btn-glow w-100" type="submit" id="nwClubConfirm">Подтвердить</button><p id="nwClubError" role="alert" class="nw-club-note mt-2"></p></form></div></div></div></div>`);
 const modal=bootstrap.Modal.getOrCreateInstance($('nwClubAction'));let pending=null;
 function open(kind,data){
  if(!account.getPhone()){account.open();return;}
  pending={kind,data,phone:account.getPhone()};
  $('nwClubActionTitle').textContent=kind==='pass'?'Покупка абонемента':'Регистрация на турнир';
  const isPass=kind==='pass';
  $('nwClubActionText').textContent=isPass?data.hours+' часов · '+money(data.price)+' · баланс '+money(club.walletBalance()):data.game+' · '+data.format+' · '+date(data.date)+' · '+data.time;
  $('nwClubNameWrap').hidden=isPass||data.players===1;$('nwClubName').required=!isPass&&data.players>1;$('nwClubName').value='';$('nwClubError').textContent='';
  const roster=$('nwRoster');roster.replaceChildren();roster.hidden=isPass;
  if(!isPass){
   for(let i=0;i<data.players;i++){
    const row=element('div','nw-roster-player');row.append(element('h3','',data.players===1?'Игрок':'Игрок '+(i+1)+(i===0?' · капитан':'')));
    const nick=element('input','form-control');nick.required=true;nick.minLength=2;nick.maxLength=40;nick.placeholder='Никнейм';nick.setAttribute('aria-label','Никнейм игрока '+(i+1));nick.dataset.rosterNick='';
    const profile=element('input','form-control');profile.required=true;profile.maxLength=200;profile.placeholder=data.game==='CS2'?'https://steamcommunity.com/id/…':data.game==='VALORANT'?'Riot ID (Игрок#TAG)':'EA ID';profile.setAttribute('aria-label','Профиль игрока '+(i+1));profile.dataset.rosterProfile='';row.append(nick,profile);roster.append(row);
   }
   roster.append(element('p','nw-club-note','Для заявки нужны игровые профили, не пароли и не данные входа.'));
  }
  const short=isPass&&club.walletBalance()<data.price;$('nwClubTopUp').hidden=!short;$('nwClubConfirm').disabled=short;$('nwClubConfirm').textContent=isPass?'Купить за '+money(data.price):'Зарегистрировать '+(data.players>1?'команду':'игрока');
  if(short)$('nwClubError').textContent='Не хватает '+money(data.price-club.walletBalance())+'.';
  modal.show();
 }
 $('nwClubTopUp').addEventListener('click',()=>{$('nwClubAction').addEventListener('hidden.bs.modal',()=>window.NWOpenWallet?.(),{once:true});modal.hide();});
 $('nwClubActionForm').addEventListener('submit',e=>{
  e.preventDefault();if(!pending||pending.phone!==account.getPhone()){modal.hide();return;}
  let ok;
  if(pending.kind==='pass'){ok=club.buy(pending.data.hours);}
  else{
   const players=[...$('nwRoster').querySelectorAll('.nw-roster-player')].map(row=>({nick:row.querySelector('[data-roster-nick]').value,profile:row.querySelector('[data-roster-profile]').value}));
   const error=club.rosterError(pending.data,$('nwClubName').value,players);
   if(error){$('nwClubError').textContent=error;return;}
   ok=club.register(pending.data,$('nwClubName').value,players);
  }
  if(!ok){$('nwClubError').textContent='Не удалось сохранить. Проверь данные и баланс.';return;}
  pending=null;modal.hide();render();
 });
 // One clock updates all tournament cards without rebuilding them every second.
 let eventTimers=[];
 function updateEventTimers(){
  const now=Date.now();
  if(eventTimers.some(t=>t.start<=now)){render();return;}
  eventTimers.forEach(t=>countdownParts(t.start,now).forEach((value,i)=>{
   if(t.digits[i].textContent!==value)t.digits[i].textContent=value;
  }));
 }
 function makeEventTimer(t){
  const timer=element('div','nw-event-countdown');
  timer.setAttribute('role','timer');timer.setAttribute('aria-live','off');timer.setAttribute('aria-label','До начала '+t.game);
  timer.append(element('span','nw-event-countdown-caption','До старта'));
  const grid=element('div','nw-event-countdown-grid');
  const digits=[],parts=countdownParts(t.start);
  ['дни','часы','минуты','секунды'].forEach((unit,i)=>{
   const cell=element('div','nw-event-countdown-unit'),digit=element('strong','',parts[i]);
   digits.push(digit);cell.append(digit,element('small','',unit));grid.append(cell);
  });
  timer.append(grid);eventTimers.push({start:t.start,digits});return timer;
 }
 function render(){
  $('nwPassBalance').textContent=account.getPhone()?'Баланс: '+club.balance()+' часов':'Войди, чтобы увидеть баланс';
  passes.replaceChildren();
  for(const plan of club.plans){
   const card=element('article','nw-club-card');
   card.append(element('h3','nw-pass-hours',plan.hours+' часов'),element('p','nw-club-card-text','Standard Zone · '+money(Math.round(plan.price/plan.hours))+' / час'),element('strong','nw-club-price',money(plan.price)),action(account.getPhone()?'Купить абонемент':'Войти и купить',()=>open('pass',plan)));
   passes.append(card);
  }
  eventTimers=[];events.replaceChildren();const registered=club.registrations(),data=club.tournaments();
  // Preserve earlier registrations so a user can review/cancel from the same page.
  for(const r of registered)if(!data.some(t=>t.id===r.id)&&r.start>Date.now())data.push(r);
  data.sort((a,b)=>a.start-b.start);
  for(const t of data){
   const card=element('article','nw-club-card nw-event-card'),r=registered.find(x=>x.id===t.id);
   card.append(element('span','nw-event-format',t.format),element('h3','',t.game),element('p','nw-club-card-text',t.kind+' · '+date(t.date)+', '+t.time),element('div','nw-event-prize','Призовой фонд: '+money(t.prize|| (t.game==='CS2'?15000:10000))));
   card.append(makeEventTimer(t));
   if(r){card.append(element('p','nw-event-registered','Заявка: '+r.name));if(Array.isArray(r.roster)){const detail=element('details','nw-roster-summary');detail.append(element('summary','','Состав · '+r.roster.length+' игроков'));r.roster.forEach(p=>detail.append(element('p','',p.nick+' · '+p.profile)));card.append(detail);}card.append(action('Отменить регистрацию',()=>{if(window.confirm('Отменить регистрацию?'))club.cancel(t.id);},'btn btn-outline-bright'));}
   else card.append(action(account.getPhone()?'Зарегистрироваться':'Войти и зарегистрироваться',()=>open('event',t)));
   events.append(card);
  }
 }
 window.addEventListener('nw:accountchanged',render);window.addEventListener('nw:clubchanged',render);window.addEventListener('storage',render);render();setInterval(updateEventTimers,1000);document.addEventListener('visibilitychange',updateEventTimers);
})();
