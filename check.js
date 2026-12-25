// 用法：node check.js（檢查資料）／node check.js --links（再平行檢查所有連結）
const fs=require('fs'),path=require('path');global.window={};
eval(fs.readFileSync(path.join(__dirname,'data.js'),'utf8'));
const D=window.DATA,err=[],warn=[],now=new Date();
const SK=['英文檢定','英文表達','專題實作','程式與AI','團隊合作'],ISO=/^\d{4}-\d\d-\d\d(T\d\d:\d\d\+08:00)?$/;
const real=s=>{const[y,m,d]=s.slice(0,10).split('-').map(Number),t=new Date(y,m-1,d);return t.getMonth()===m-1&&t.getDate()===d};
if(!real(D.updated))err.push('updated 日期錯誤');
const ids=new Set();
for(const g of['hs','uni'])for(const x of D[g]){
  const e=m=>err.push(`${g}/${x.id}: ${m}`);
  for(const k of['id','kind','title','hook','org','desc','who','prize','url','checked'])if(!x[k])e('缺少 '+k);
  if(x.hook&&x.hook.length>24)e('hook 太長，最多 24 字');
  if(!Array.isArray(x.how)||!x.how.length)e('缺少 how（比賽辦法，要用陣列）');
  if(!x.date&&!x.deadline)e('缺少 date');
  for(const k of['apply','rule'])if(x[k]&&!/^https?:\/\//.test(x[k]))e(k+' 連結格式錯誤');
  if(ids.has(x.id))e('id 重複');ids.add(x.id);
  if(!/^https?:\/\//.test(x.url))e('網址格式錯誤');
  for(const k of['deadline','opens','ends','checked'])if(x[k]&&(!ISO.test(x[k])||!real(x[k])))e(k+' 日期格式錯誤');
  if(x.opens&&x.deadline&&x.opens>x.deadline)e('開放日晚於截止日');
  if(g==='hs'&&!x.deadline&&!x.rolling&&!x.expectShort)e('沒有截止日時要填 rolling 或 expectShort');
  for(const s of x.skills||[])if(!SK.includes(s))e('未知實力標籤 '+s);
  if(g==='hs'&&!(x.fields||[]).every(f=>['ee','en','intl'].includes(f)))e('fields 錯誤');
  if(g==='uni'){if(!['台科大','北科大','雲科大','高科大','屏科大','各校'].includes(x.school))e('school 錯誤');for(const k of['season','able','prep'])if(!x[k])e('缺少 '+k);for(const k of['deadline','opens','rolling','ends','expectShort'])if(k in x)e('大學項目不放 '+k+'，時間寫在 season 和 ref')}
  if(x.deadline&&now-new Date(x.deadline.length>10?x.deadline:x.deadline+'T23:59:59+08:00')>30*864e5)warn.push(`${x.id}: 截止超過 30 天，可移除`);
}
if(D.ability.map(a=>a.skill).join()!==SK.join())err.push('ability 要依序寫滿五種實力');
if(D.uni.length<25)err.push('大學項目變少了，大學頁固定保留，老師要求才刪');
for(const s of SK)if(!D.hs.some(x=>x.skills.includes(s)))err.push('高中職沒有能練「'+s+'」的項目');
console.log(`高中職 ${D.hs.length} 筆，大學 ${D.uni.length} 筆，固定賽事 ${D.yearly.length} 筆，更新日 ${D.updated}`);
(async()=>{
  if(process.argv.includes('--links')){
    const us=[...new Set([...D.hs,...D.uni,...D.yearly].flatMap(x=>[x.url,x.apply,x.rule]).filter(Boolean))];
    await Promise.all(us.map(async u=>{try{const r=await fetch(u,{headers:{'user-agent':'Mozilla/5.0 Chrome/130'},signal:AbortSignal.timeout(25000)});if(!r.ok)warn.push(`連結 HTTP ${r.status}: ${u}`)}catch(e){warn.push(`連結打不開: ${u}`)}}));
    console.log(`已檢查 ${us.length} 個連結`);
  }
  warn.forEach(w=>console.log('注意',w));err.forEach(e=>console.log('錯誤',e));console.log(err.length?'未通過':'OK');process.exitCode=err.length?1:0;
})();
