const fs=require('fs'),path=require('path'),assert=require('assert');
const file='dist/index.html';let h=fs.readFileSync(file,'utf8');
if(!h.includes('receipt-posting-v231.js')){
 const helper='<script src="ledger-stable-identity-v264.js"></script>';assert(h.includes(helper));h=h.replace(helper,helper+'\n<script src="receipt-posting-v231.js"></script>');
 const re=/\bRECV=b64utf8\("([^"]+)"\)/,m=h.match(re);assert(m);let d=Buffer.from(m[1],'base64').toString();const a=d.indexOf('  function pushLedgerEntry(custId,entry){'),b=d.indexOf('  function populateCustDatalist(',a);assert(a>=0&&b>a);
 d=d.slice(0,a)+`  function pushLedgerEntry(custId,entry){
    var d=loadLedgerData();nagBridgeMark(entry);entry.source='cash_receipt';entry.updated_at=new Date().toISOString();
    d=window.parent.NagReceiptPosting.post(d,custId,entry,loadHistory());persistLedgerData(d);
  }
`+d.slice(b);
 const idx='    if(idx>=0){rec.voided=hist[idx].voided||false;';assert(d.includes(idx));d=d.replace(idx,"    rec.receipt_uid=idx>=0&&hist[idx].receipt_uid?hist[idx].receipt_uid:window.parent.NagInvoiceLinks.uid().replace(/^invoice_/, 'receipt_');\n"+idx);
 const posting="pushLedgerEntry(cust.id,{date:rec.date,time:rec.time,invoiceNo:'',due:'',receiptNo:rec.no,desc:'Cash Receipt'+";assert(d.includes(posting));d=d.replace(posting,"pushLedgerEntry(cust.id,{receipt_uid:rec.receipt_uid,customer_id:cust.id,customer_name:cust.name,date:rec.date,time:rec.time,invoiceNo:'',due:'',receiptNo:rec.no,desc:'Cash Receipt'+");
 h=h.replace(re,'RECV=b64utf8("'+Buffer.from(d).toString('base64')+'")');fs.writeFileSync(file,h);
}
fs.copyFileSync(path.join(__dirname,'receipt-posting-v231.js'),'dist/receipt-posting-v231.js');
for(const f of ['package.json','src-tauri/tauri.conf.json']){const d=JSON.parse(fs.readFileSync(f));d.version='2.3.1';fs.writeFileSync(f,JSON.stringify(d,null,2)+'\n');}const cargo='src-tauri/Cargo.toml';fs.writeFileSync(cargo,fs.readFileSync(cargo,'utf8').replace(/^version = "[^"]+"/m,'version = "2.3.1"'));
console.log('Prepared desktop v2.3.1 receipt single-post fix.');

