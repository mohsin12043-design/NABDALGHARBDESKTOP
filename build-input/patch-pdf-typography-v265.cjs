const fs=require('fs'),path=require('path'),assert=require('assert'),vm=require('vm');
const root=path.resolve(process.argv[2]||'.'),folder=fs.existsSync(path.join(root,'web/index.html'))?'web':'dist';
const file=path.join(root,folder,'index.html'),before=fs.readFileSync(file,'utf8');
const css=`
/* APPROVED_PDF_TYPOGRAPHY_V265: document presentation only */
#sheet.sheet{font-weight:700;line-height:1.4}
#sheet .seller-en,#sheet .seller-ar{font-size:11.5px!important;font-weight:700!important;line-height:1.45!important}
#sheet .seller-en b,#sheet .seller-ar b{font-size:12px!important;font-weight:800!important}
#sheet .meta,#sheet .cbox{font-size:13px!important;font-weight:700}
#sheet .meta td,#sheet .cbox td{overflow-wrap:anywhere}
#sheet table.lines{font-size:12.5px!important;font-weight:700}
#sheet table.lines td{font-weight:700;line-height:1.4;overflow-wrap:anywhere}
#sheet table.lines td.r{overflow-wrap:normal;white-space:nowrap}
#sheet table.lines th{font-size:10.5px;font-weight:700}
#sheet table.lines th .ar{font-size:10.5px;font-weight:700}
#sheet .desc-ar{font-size:12.5px!important;font-weight:700;line-height:1.4}
#sheet .tot table,#sheet .foot-sum table{font-size:13px!important;font-weight:700}
#sheet .tot{flex:0 0 380px}
#sheet .foot-sum table{width:360px}
#sheet .tot td.r,#sheet .foot-sum td.r{white-space:nowrap}
#sheet .tot .ar{font-size:12px!important;font-weight:700}
#sheet .tot tr.grand td,#sheet .foot-sum tr.grand td{font-size:15px!important;font-weight:800}
#sheet .words,#sheet .sigs{font-size:11px!important;font-weight:700}
/* END_APPROVED_PDF_TYPOGRAPHY_V265 */
`;
let after=before;
const stripTypography=s=>s.replace(/\n\/\* APPROVED_PDF_TYPOGRAPHY_V265[\s\S]*?\/\* END_APPROVED_PDF_TYPOGRAPHY_V265 \*\/\n/g,'');
for(const key of ['INV','LEDGER']){
 const re=new RegExp('\\b'+key+'=b64utf8\\("([^\"]+)"\\)'),m=after.match(re);assert(m,key+' missing');
 let d=Buffer.from(m[1],'base64').toString('utf8');
 d=stripTypography(d);
 {
  assert(d.includes('</style>'));d=d.replace('</style>',css+'</style>');
  after=after.replace(re,key+'=b64utf8("'+Buffer.from(d).toString('base64')+'")');
 }
}
// This is an intentionally CSS-only change: every script must remain identical.
function scripts(s){return [...s.matchAll(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi)].map(x=>x[0]);}
const changes=[];
for(const m of before.matchAll(/\b([A-Z][A-Z0-9_]*)=b64utf8\("([^\"]+)"\)/g)){
 const n=after.match(new RegExp('\\b'+m[1]+'=b64utf8\\("([^\"]+)"\\)'));assert(n);
 if(m[2]!==n[1]){
  changes.push(m[1]);const a=Buffer.from(m[2],'base64').toString(),b=Buffer.from(n[1],'base64').toString();
  assert.deepStrictEqual(scripts(a),scripts(b),'Business scripts changed');
  assert.equal(stripTypography(b),stripTypography(a),'Change beyond approved CSS');
 }
}
assert(changes.length===0||JSON.stringify(changes.slice().sort())==='["INV","LEDGER"]');
for(const m of after.matchAll(/\b[A-Z][A-Z0-9_]*=b64utf8\("([^\"]+)"\)/g)){
 const d=Buffer.from(m[1],'base64').toString();for(const s of d.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi))if(s[1].trim())new vm.Script(s[1]);
}
fs.writeFileSync(file,after);
if(folder==='web')fs.writeFileSync(path.join(root,'index.html'),after);
if(folder==='dist'){
 for(const f of ['package.json','src-tauri/tauri.conf.json']){const p=path.join(root,f),j=JSON.parse(fs.readFileSync(p));j.version='2.3.2';fs.writeFileSync(p,JSON.stringify(j,null,2)+'\n');}
 const p=path.join(root,'src-tauri/Cargo.toml');fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace(/^version = "[^"]+"/m,'version = "2.3.2"'));
}else{
 const p=path.join(root,'.github/workflows/build-android-apk.yml');if(fs.existsSync(p))fs.writeFileSync(p,fs.readFileSync(p,'utf8').replaceAll('264','265'));
}
console.log(JSON.stringify({folder,changedModules:changes,unchangedBusinessScripts:true,scope:'Invoice (cash/credit/quotation) and Customer Ledger document CSS only',databaseWrites:false}));

