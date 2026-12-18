(() => {
 'use strict';
 const club=window.NWClub, account=window.NWAccount, $=id=>document.getElementById(id);
 const money=n=>new Intl.NumberFormat('ru-RU').format(n)+' ₽';
 const date=d=>new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
 const element=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
 const action=(text,handler,cls='btn btn-glow')=>{const b=element('button',cls,text);b.type='button';b.addEventListener('click',handler);return b;};
 // Notifications are available on every page, including for visitors who have not signed in.
 const tools=document.querySelector('.nw-header-tools');
 if(tools){
  const bell=element('button','nw-notification-button');bell.type='button';bell.setAttribute('aria-label','Уведомления');bell.title='Уведомления';
  bell.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span class="nw-notification-badge" hidden></span>';
  tools.insertBefore(bell,$('nwProfileButton'));
  document.body.insertAdjacentHTML('beforeend',`<div class="modal fade nw-account-modal nw-notification-modal" id="nwNotificationModal" tabindex="-1" aria-labelledby="nwNotificationTitle" aria-hidden="true"><div class="modal-dialog modal-dialog-centered modal-dialog-scrollable"><div class="modal-content"><div class="modal-header"><h2 class="modal-title" id="nwNotificationTitle">Уведомления</h2><button class="nw-legal-x" type="button" data-bs-dismiss="modal" aria-label="Закрыть">×</button></div><div class="modal-body"><button class="btn btn-outline-bright mb-3" type="button" id="nwReadAll">Прочитать все</button><div id="nwNotificationList"></div></div></div></div></div>`);
  const modal=bootstrap.Modal.getOrCreateInstance($('nwNotificationModal')),badge=bell.querySelector('span');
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
 document.body.insertAdjacentHTML('beforeend',`<div class="modal fade nw-account-modal" id="nwClubAction" tabindex="-1" aria-labelledby="nwClubActionTitle" aria-hidden="true"><div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h2 class="modal-title" id="nwClubActionTitle"></h2><button class="nw-legal-x" data-bs-dismiss="modal" type="button" aria-label="Закрыть">×</button></div><div class="modal-body"><p id="nwClubActionText"></p><form id="nwClubActionForm"><div id="nwClubNameWrap" hidden><label class="form-label" for="nwClubName">Имя / название команды</label><input id="nwClubName" class="form-control mb-3" maxlength="60"></div><button class="btn btn-glow w-100" type="submit" id="nwClubConfirm">Подтвердить</button><p id="nwClubError" role="alert" class="nw-club-note mt-2"></p></form></div></div></div></div>`);
 const modal=bootstrap.Modal.getOrCreateInstance($('nwClubAction'));let pending=null;
 function open(kind,data){
  if(!account.getPhone()){account.open();return;}
  pending={kind,data,phone:account.getPhone()};
  $('nwClubActionTitle').textContent=kind==='pass'?'Покупка абонемента':'Регистрация на турнир';
  $('nwClubActionText').textContent=kind==='pass'?data.hours+' часов · '+money(data.price)+'. Часы будут добавлены в локальный профиль без списания денег.':data.game+' · '+date(data.date)+' · '+data.time+'. Регистрация сохраняется только в браузере.';
  $('nwClubNameWrap').hidden=kind==='pass';$('nwClubName').required=kind==='event';$('nwClubName').value='';$('nwClubError').textContent='';modal.show();
 }
 $('nwClubActionForm').addEventListener('submit',e=>{
  e.preventDefault();if(!pending||pending.phone!==account.getPhone()){modal.hide();return;}
  const ok=pending.kind==='pass'?club.buy(pending.data.hours):club.register(pending.data,$('nwClubName').value);
  if(!ok){$('nwClubError').textContent='Не удалось сохранить. Проверь данные и попробуй снова.';return;}
  pending=null;modal.hide();render();
 });
 function render(){
  $('nwPassBalance').textContent=account.getPhone()?'Баланс: '+club.balance()+' часов':'Войди, чтобы увидеть баланс';
  passes.replaceChildren();
  for(const plan of club.plans){
   const card=element('article','nw-club-card');
   card.append(element('h3','nw-pass-hours',plan.hours+' часов'),element('p','nw-club-card-text','Standard Zone · '+money(Math.round(plan.price/plan.hours))+' / час'),element('strong','nw-club-price',money(plan.price)),action(account.getPhone()?'Купить абонемент':'Войти и купить',()=>open('pass',plan)));
   passes.append(card);
  }
  events.replaceChildren();const registered=club.registrations(),data=club.tournaments();
  // Preserve earlier registrations so a user can review/cancel from the same page.
  for(const r of registered)if(!data.some(t=>t.id===r.id)&&r.start>Date.now())data.push(r);
  data.sort((a,b)=>a.start-b.start);
  for(const t of data){
   const card=element('article','nw-club-card nw-event-card'),r=registered.find(x=>x.id===t.id);
   card.append(element('span','nw-event-format',t.format),element('h3','',t.game),element('p','nw-club-card-text',t.kind+' · '+date(t.date)+', '+t.time));
   if(r){card.append(element('p','nw-event-registered','Ты зарегистрирован: '+r.name),action('Отменить регистрацию',()=>{if(window.confirm('Отменить регистрацию?'))club.cancel(t.id);},'btn btn-outline-bright'));}
   else card.append(action(account.getPhone()?'Зарегистрироваться':'Войти и зарегистрироваться',()=>open('event',t)));
   events.append(card);
  }
 }
 window.addEventListener('nw:accountchanged',render);window.addEventListener('nw:clubchanged',render);window.addEventListener('storage',render);render();
})();
