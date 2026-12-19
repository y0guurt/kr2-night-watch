(() => {
 'use strict';
 const PASS_KEY='nw-passes-v1', REG_KEY='nw-tournaments-v1', READ_KEY='nw-notifications-read-v1', WALLET_KEY='nw-wallet-v1';
 const promos={NIGHT5:5,WATCH10:10,GAME15:15};
 const plans=[{hours:10,price:2700},{hours:25,price:6250},{hours:50,price:11500}];
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const rows=key=>{const v=read(key,[]);return Array.isArray(v)?v:[];};
 const write=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{return false;}};
 const phone=()=>window.NWAccount?.getPhone()||'';
 const orders=()=>window.NWAccount?.getOrders()||[];
 const changed=()=>window.dispatchEvent(new CustomEvent('nw:clubchanged'));
 const balance=()=>Math.max(0,rows(PASS_KEY).filter(p=>p.phone===phone()).reduce((a,p)=>a+p.hours,0)-orders().reduce((a,o)=>a+(Number(o.passHours)||0),0));
 const walletBalance=()=>{const who=phone();if(!who)return 0;return Math.max(0,rows(WALLET_KEY).filter(p=>p.phone===who).reduce((a,p)=>a+Number(p.amount||0),0)-rows(PASS_KEY).filter(p=>p.phone===who&&p.walletPaid).reduce((a,p)=>a+Number(p.price||0),0));};
 function topUp(amount){const who=phone();if(!who||!Number.isInteger(amount)||amount<100||amount>50000)return false;const ok=write(WALLET_KEY,[...rows(WALLET_KEY),{phone:who,amount,created:Date.now()}]);if(ok)changed();return ok;}
 function buy(hours){
  const who=phone(),plan=plans.find(p=>p.hours===hours);if(!who||!plan||walletBalance()<plan.price)return false;
  const ok=write(PASS_KEY,[...rows(PASS_KEY),{phone:who,...plan,walletPaid:true,created:Date.now(),id:Date.now().toString(36)+Math.random().toString(36).slice(2,7)}]);if(ok)changed();return ok;
 }
 function quote(base,code,usePass,zone,hours,qty){
  const raw=String(code||'').trim().toUpperCase(),percent=promos[raw]||0;
  const passHours=usePass&&zone==='standard'&&Number.isInteger(hours)&&Number.isInteger(qty)&&hours>0&&qty>0?hours*qty:0;
  if(usePass&&(!passHours||balance()<passHours))return {error:'Недостаточно часов абонемента или выбрана не Standard Zone.'};
  if(usePass&&raw)return {error:'Промокод и абонемент нельзя применить одновременно.'};
  if(raw&&!percent)return {error:'Промокод не найден.'};
  const discount=passHours?base:Math.round(base*percent/100);
  return {base,total:base-discount,discount,promo:raw,percent,passHours};
 }
 const dateKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 function tournaments(now=new Date()){
  const names=[['CS2','5 × 5','Командный турнир',5,15000],['VALORANT','5 × 5','Командный турнир',5,10000],['EA SPORTS FC','1 × 1','Индивидуальный турнир',1,10000]];
  // Each game has its own recurring Saturday slot; starting one event cannot move another.
  const anchor=new Date(2026,11,19,16,0,0,0);
  const localDay=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
  return names.map(([game,format,kind,players,prize],i)=>{
   const d=new Date(anchor);d.setDate(d.getDate()+i*7);
   const cycles=Math.max(0,Math.floor((localDay(now)-localDay(d))/21));
   d.setDate(d.getDate()+cycles*21);
   if(d<=now)d.setDate(d.getDate()+21);
   return {id:game.replace(/[^A-Z0-9]/gi,'')+'-'+dateKey(d),game,format,kind,players,prize,date:dateKey(d),time:'16:00',start:+d};
  });
 }
 const registrations=()=>rows(REG_KEY).filter(r=>r.phone===phone());
 function rosterError(event,team,players){
  if(!event||!Array.isArray(players)||players.length!==(event.players||1))return 'Заполни полный состав.';
  if(event.players>1&&String(team||'').trim().length<2)return 'Укажи название команды.';
  const handles=new Set();
  for(const p of players){
   const nick=String(p.nick||'').trim(),profile=String(p.profile||'').trim();
   if(nick.length<2||nick.length>40||profile.length<2||profile.length>200)return 'Укажи ник и профиль каждого игрока.';
   if(event.game==='CS2'&&!/^https:\/\/steamcommunity\.com\/(?:id\/[a-zA-Z0-9_-]+|profiles\/\d{17})\/?$/i.test(profile))return 'Для CS2 нужны ссылки на Steam-профили.';
   if(event.game==='VALORANT'&&!/^[^#\s][^#]{1,39}#[a-zA-Z0-9]{2,5}$/.test(profile))return 'Укажи Riot ID в формате Игрок#TAG.';
   const normalized=profile.toLowerCase().replace(/\/$/,'');
   if(handles.has(normalized))return 'Профили игроков не должны повторяться.';handles.add(normalized);
  }return '';
 }
 function register(event,team,players){
  const who=phone(),actual=tournaments().find(t=>t.id===event?.id);
  if(!who||!actual||actual.start<=Date.now()||registrations().some(r=>r.id===actual.id)||rosterError(actual,team,players))return false;
  const roster=players.map(p=>({nick:p.nick.trim(),profile:p.profile.trim()}));
  const ok=write(REG_KEY,[...rows(REG_KEY),{...actual,phone:who,name:actual.players>1?String(team).trim().slice(0,60):roster[0].nick,players:actual.players,roster,created:Date.now()}]);if(ok)changed();return ok;
 }
 function cancel(id){const who=phone();if(!who)return false;const ok=write(REG_KEY,rows(REG_KEY).filter(r=>r.phone!==who||r.id!==id));if(ok)changed();return ok;}
 function notices(now=Date.now()){
  const n=[{id:'promo-watch10',title:'Промокод WATCH10',text:'Скидка 10% на игровую сессию.',href:'order.html',date:0},{id:'passes',title:'Абонементы NIGHT WATCH',text:'Пакеты 10, 25 и 50 часов в Standard Zone.',href:'club.html#passes',date:0}];
  for(const o of orders()){
   n.push({id:'order-'+o.id,title:'Бронь сохранена',text:o.zoneLabel+' · '+o.date+' · '+o.time,action:'orders',date:o.start||0});
   if(o.start>now&&o.start-now<=86400000)n.push({id:'reminder-'+o.id,title:'Скоро игровая сессия',text:o.zoneLabel+' · '+o.date+' · '+o.time,action:'orders',date:o.start});
  }
  for(const t of registrations()){
   n.push({id:'reg-'+t.id,title:'Регистрация на турнир',text:t.game+' · '+t.date+' · '+t.time,href:'club.html#tournaments',date:t.start});
   if(t.start>now&&t.start-now<=86400000)n.push({id:'t-reminder-'+t.id,title:'Скоро турнир',text:t.game+' · '+t.date+' · '+t.time,href:'club.html#tournaments',date:t.start});
  }
  return n.sort((a,b)=>b.date-a.date);
 }
 const readIds=()=>{const v=read(READ_KEY,{});return Array.isArray(v?.[phone()||'guest'])?v[phone()||'guest']:[];};
 function markAll(){const v=read(READ_KEY,{});return write(READ_KEY,{...(v&&typeof v==='object'?v:{}),[phone()||'guest']:notices().map(n=>n.id)});}
 window.NWClub={promos,plans,balance,walletBalance,topUp,buy,quote,tournaments,registrations,rosterError,register,cancel,notices,readIds,markAll,changed};
})();
