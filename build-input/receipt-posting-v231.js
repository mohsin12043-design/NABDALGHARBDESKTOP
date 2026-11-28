(function(root,factory){var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.NagReceiptPosting=api;api.install(root);}})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 function text(v){return String(v==null?'':v).trim();}function norm(v){return text(v).toLowerCase().replace(/\s+/g,' ');}function cents(v){return Math.round((Number(v)||0)*100);}
 function no(r){return text(r.no||r.receipt_no||r.receiptNo);}function name(r){return text(r.cname||r.customerName||r.customer_name||r.customer);}
 function amount(r){return cents(r.recv!=null?r.recv:r.received!=null?r.received:r.amount);}
 function token(r){return r.receipt_uid?'receipt_uid:'+text(r.receipt_uid):'receipt:'+JSON.stringify([no(r),norm(name(r)),text(r.date),text(r.time),amount(r)]);}
 function software(e){return /receipt_history|cash_receipt|receipt_recovery/i.test(text(e.source))||/^cash receipt(?:\s|$)/i.test(text(e.desc||e.description));}
 function match(e,c,history){
  if(!e||!text(e.receiptNo||e.receipt_no)||Number(e.bill)||!software(e))return null;
  var list=(history||[]).filter(function(r){return no(r)===text(e.receiptNo||e.receipt_no)&&norm(name(r))===norm(c.name)&&text(r.date)===text(e.date)&&amount(r)===cents(e.recv)&&(!e.receipt_uid||!r.receipt_uid||text(e.receipt_uid)===text(r.receipt_uid));});
  return list.length===1?list[0]:null;
 }
 function reconcile(d,history){
  if(!d||!Array.isArray(d.customers)||!d.entries)return d;d.settings=d.settings||{};
  d.customers.forEach(function(c){var rows=d.entries[c.id]||[],groups=new Map(),selected=new Map();
   rows.forEach(function(e){var r=match(e,c,history);if(!r||r.voided||norm(r.status)==='voided')return;var key=token(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push({entry:e,record:r});});
   groups.forEach(function(list,key){var uids=[...new Set(list.map(function(x){return text(x.entry.receipt_uid);}).filter(Boolean))];if(uids.length>1)return;
    var sorted=list.slice().sort(function(a,b){return (Date.parse(b.entry.updated_at||b.entry.savedAt)||0)-(Date.parse(a.entry.updated_at||a.entry.savedAt)||0)||Number(b.entry.source==='cash_receipt')-Number(a.entry.source==='cash_receipt');}),best=sorted[0],keep=Object.assign({},best.entry,{source:'cash_receipt',receipt_link_token:key,customer_id:c.id,customer_name:c.name});if(best.record.receipt_uid)keep.receipt_uid=best.record.receipt_uid;
    list.forEach(function(x){selected.set(x.entry,x===best?keep:null);if(x!==best){var archive=d.settings.receipt_duplicate_archive_v231||(d.settings.receipt_duplicate_archive_v231=[]),fingerprint=JSON.stringify([c.id,key,x.entry.id||'',text(x.entry.source),text(x.entry.desc),cents(x.entry.recv)]);if(!archive.some(function(a){return a.fingerprint===fingerprint;}))archive.push({fingerprint:fingerprint,customer_id:c.id,receipt_token:key,original_entry:Object.assign({},x.entry),reason:'Verified software-generated replay of one saved receipt'});}});
   });d.entries[c.id]=rows.filter(function(e){return !selected.has(e)||selected.get(e)!==null;}).map(function(e){return selected.has(e)?selected.get(e):e;});
  });return d;
 }
 function post(d,cid,entry,history){
  d.entries=d.entries||{};var rows=d.entries[cid]||(d.entries[cid]=[]),idx=rows.findIndex(function(e){return (entry.receipt_uid&&e.receipt_uid===entry.receipt_uid)||text(e.receiptNo)===text(entry.receiptNo)&&text(e.date)===text(entry.date)&&!Number(e.bill)&&software(e);});
  var previous=idx>=0?rows[idx]:null;entry=Object.assign({},previous||{},entry,{source:'cash_receipt'});entry.id=previous&&previous.id||entry.id||'receipt_'+Date.now()+'_'+Math.random().toString(36).slice(2);entry.seq=previous&&previous.seq!=null?previous.seq:rows.length;
  if(idx>=0)rows[idx]=entry;else rows.push(entry);return reconcile(d,history);
 }
 function install(root){var links=root.NagInvoiceLinks;if(!links||links.receiptSinglePostV231)return;var old=links.reconcile,merge=links.mergeLedger,read=function(){return links.read(root.localStorage,'nag_receipt_history_v1',[]);};
  links.reconcile=function(d,h){return reconcile(old(d,h),read());};links.mergeLedger=function(out,a,b,h){return reconcile(merge(out,a,b,h),read());};links.receiptSinglePostV231=true;
  var stable=root.NagStableLedger;if(stable){var identity=stable.entryId;stable.entryId=function(e,i){
   if(e&&e.receipt_uid)return 'receipt_uid|'+text(e.receipt_uid);
   if(e&&text(e.receiptNo||e.receipt_no)&&software(e)){
    var records=read().filter(function(r){return no(r)===text(e.receiptNo||e.receipt_no)&&text(r.date)===text(e.date)&&amount(r)===cents(e.recv)&&(!e.customer_name||norm(e.customer_name)===norm(name(r)));});
    if(records.length===1)return records[0].receipt_uid?'receipt_uid|'+text(records[0].receipt_uid):'receipt_saved|'+token(records[0]);
   }
   return identity(e,i);
  };}
 }
 return {reconcile:reconcile,post:post,install:install,match:match,token:token,software:software};
});

