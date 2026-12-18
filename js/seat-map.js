/* Local seat inventory: no server-side reservations. */
(() => {
  'use strict';
  const inventory = {
    standard: Array.from({length:49}, (_,i)=>'S'+String(i+1).padStart(2,'0')),
    vip: Array.from({length:6}, (_,i)=>'V'+String(i+1).padStart(2,'0')),
    team: ['ROOM']
  };
  const labels = id => id === 'ROOM' ? 'Вся комната' : 'ПК '+id;
  const overlap = (a,b) => a.start < b.end && a.end > b.start;
  function allocations(zone, orders) {
    const ids=inventory[zone] || [];
    const records=orders.filter(o=>o && o.zone===zone && Number.isFinite(o.start) && Number.isFinite(o.end) && o.start<o.end && Number.isInteger(o.quantity)&&o.quantity>0);
    // Keep explicit seat choices. For previous versions without seat IDs assign
    // stable available seats for the full old booking interval.
    const assigned=[], legacy=[];
    for(const o of records){
      const seats=Array.isArray(o.seats)?[...new Set(o.seats.filter(id=>ids.includes(id)))]:[];
      const record={start:o.start,end:o.end,seats};
      if(seats.length===o.quantity) assigned.push(record);else legacy.push({...record,quantity:o.quantity});
    }
    legacy.sort((a,b)=>a.start-b.start||a.end-b.end);
    for(const o of legacy){
      const blocked=new Set(assigned.filter(a=>overlap(a,o)).flatMap(a=>a.seats));
      const seats=ids.filter(id=>!blocked.has(id)).slice(0,o.quantity);
      // If a legacy booking cannot be mapped completely, conservatively block the zone
      // for that interval instead of advertising seats that may already be taken.
      assigned.push({start:o.start,end:o.end,seats:seats.length===o.quantity?seats:ids.slice()});
    }
    return assigned;
  }
  function states(zone, start, end, orders, now=Date.now()){
    const request={start,end};
    const out=Object.fromEntries((inventory[zone]||[]).map(id=>[id,'free']));
    if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end) return out;
    for(const o of allocations(zone,orders).filter(o=>overlap(o,request))){
      const state=o.start<=now&&now<o.end?'occupied':'reserved';
      for(const id of o.seats) if(out[id]!=='occupied') out[id]=state;
    }
    return out;
  }
  function available(req, orders, now=Date.now()){
    if(!Array.isArray(req.seats)||!req.seats.length||req.seats.length!==req.quantity||new Set(req.seats).size!==req.quantity)return false;
    const s=states(req.zone,req.start,req.end,orders,now);
    return req.seats.every(id=>s[id]==='free');
  }
  window.NWSeats={inventory,labels,states,available};
})();
