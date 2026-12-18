(() => {
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 function payload(order){return 'NW:BOOKING:'+String(order.id);}
 function svg(order){
  const qr=new window.NWQRCode(-1,window.NWQRLevels.M);qr.addData(payload(order));qr.make();
  const n=qr.getModuleCount(),scale=5,extent=(n+8)*scale;let path='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+((x+4)*scale)+' '+((y+4)*scale)+'h'+scale+'v'+scale+'h-'+scale+'z';
  const lines=order.zone==='team'?['Full Room · 5 ПК + PS5']:Array.isArray(order.seats)&&order.seats.length?Array.from({length:Math.ceil(order.seats.length/8)},(_,i)=>order.seats.slice(i*8,(i+1)*8).join(', ')):[String(order.quantity)+' мест'];
  const height=Math.max(370,294+lines.length*22);
  const number=String(order.id),money=new Intl.NumberFormat('ru-RU').format(order.total)+' ₽';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="760" height="'+height+'" viewBox="0 0 760 '+height+'"><rect width="760" height="'+height+'" rx="20" fill="#171521"/><rect x="14" y="14" width="732" height="'+(height-28)+'" rx="14" fill="none" stroke="#a88be9"/><g font-family="Arial, sans-serif" fill="#f3efff"><text x="34" y="55" font-size="25" font-weight="bold">NIGHT WATCH</text><text x="34" y="82" font-size="15" fill="#c4aaff">ЭЛЕКТРОННЫЙ БИЛЕТ</text><text x="34" y="116" font-size="15">Бронь № '+esc(number)+'</text><text x="34" y="154" font-size="20" font-weight="bold">'+esc(order.zoneLabel)+'</text><text x="34" y="180" font-size="15">'+esc(order.date)+' · '+esc(order.time)+' · '+esc(order.tariffLabel)+'</text><text x="34" y="211" font-size="13" fill="#c4aaff">ИГРОВЫЕ МЕСТА</text>'+lines.map((l,i)=>'<text x="34" y="'+(235+i*22)+'" font-size="15">'+esc(l)+'</text>').join('')+'<text x="34" y="'+(height-60)+'" font-size="19" font-weight="bold">Итого: '+esc(money)+'</text><text x="34" y="'+(height-35)+'" font-size="12" fill="#bcb4cc">Локальная бронь · без фактической оплаты и подтверждения администратором</text><g transform="translate('+(760-34-extent)+' 90)"><rect width="'+extent+'" height="'+extent+'" rx="3" fill="#fff"/><path d="'+path+'" fill="#000"/></g></g></svg>';
 }
 function download(order){
  const blob=new Blob([svg(order)],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='NIGHT-WATCH-'+String(order.id).replace(/[^a-zA-Z0-9_-]/g,'-')+'.svg';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 window.NWTicket={payload,svg,download};
})();
