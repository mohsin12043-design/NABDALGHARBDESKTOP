const fs=require('fs');
const folder=fs.existsSync('web/index.html')?'web':'dist',file=folder+'/index.html';let h=fs.readFileSync(file,'utf8'),re=/\bLEDGER=b64utf8\("([^"]+)"\)/,m=h.match(re);if(!m)throw Error('Ledger module missing');let d=Buffer.from(m[1],'base64').toString();
if(!d.includes('NAG_LEDGER_ENTRY_STAMP_V264')){
 const edit='arr[idx].bill=bill;arr[idx].recv=recv;nagMarkOwner(arr[idx]);',add='desc:desc,bill:bill,recv:recv,seq:seq}';
 if(!d.includes(edit)||!d.includes(add))throw Error('Entry timestamp patch target missing');
 d=d.replace(edit,'arr[idx].bill=bill;arr[idx].recv=recv;arr[idx].updated_at=new Date().toISOString();nagMarkOwner(arr[idx]);').replace(add,'desc:desc,bill:bill,recv:recv,seq:seq,updated_at:new Date().toISOString()}').replace('function addOrUpdateEntry(){','/* NAG_LEDGER_ENTRY_STAMP_V264 */\n  function addOrUpdateEntry(){');
 h=h.replace(re,'LEDGER=b64utf8("'+Buffer.from(d).toString('base64')+'")');fs.writeFileSync(file,h);if(folder==='web')fs.writeFileSync('index.html',h);
}
console.log('Ledger add/edit timestamps verified.');

