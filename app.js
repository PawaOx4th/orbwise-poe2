'use strict';
const $=id=>document.getElementById(id);
const [r,c,d]=['rate','chaos','divine'].map($);
const result=document.querySelector('.result');
const S=1000000n;
function parse(raw){
  let v=String(raw).trim().replace(/[๐-๙]/g,x=>x.charCodeAt(0)-3664);
  if(!/^(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{0,6})?|\.\d{1,6})$/.test(v))return null;
  let [whole,fraction='']=v.replaceAll(',','').split('.');
  let fixed=BigInt(whole)*S+BigInt(fraction.padEnd(6,'0'));
  return fixed>0n&&fixed<1000000n*S?fixed:null;
}
function decimal(n,den,places=6){
  const base=10n**BigInt(places);
  const rounded=(n*base+den/2n)/den;
  if(n>0n&&!rounded)return '< 0.'+'0'.repeat(places-1)+'1';
  const frac=(rounded%base).toString().padStart(places,'0').replace(/0+$/,'');
  return (rounded/base).toLocaleString('en-US')+(frac?'.'+frac:'');
}
function compare(rate,chaos,divine){
  const a=chaos*S,b=divine*rate;
  const gap=a>b?a-b:b-a;
  return {a,b,gap,percent:decimal(gap*100n,a<b?a:b,2),winner:a===b?'':a>b?'Chaos':'Divine'};
}
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem('orbwise-'+k))??fallback}catch{return fallback}};
const write=(k,v)=>{try{localStorage.setItem('orbwise-'+k,JSON.stringify(v));return true}catch{return false}};
let timer;
function toast(message){
  clearTimeout(timer);$('toast').textContent=message;$('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,2600);
}
let historyItems=read('history',[]);
if(!Array.isArray(historyItems))historyItems=[];
historyItems=historyItems.filter(x=>x&&parse(x.rate)&&parse(x.chaos)&&parse(x.divine)&&Number.isFinite(x.time)).slice(0,50);
const rateSaved=read('rate',null);
let demo=!parse(rateSaved);
r.value=demo?'120':rateSaved;
c.value=demo?'110':'';
d.value=demo?'1':'';
function fit(el){
  el.style.fontSize='';
  let size=parseFloat(getComputedStyle(el).fontSize);
  while(el.scrollWidth>el.clientWidth+1&&size>16){size--;el.style.fontSize=size+'px'}
}
function render(){
  const [rate,chaos,divine]=[r,c,d].map(el=>{
    fit(el);
    const val=parse(el.value);
    el.setAttribute('aria-invalid',String(!val&&!!el.value.trim()));
    return val;
  });
  $('demo').hidden=!demo;
  $('toDiv').textContent=rate&&chaos?'≈ '+decimal(chaos,rate)+' Divine':'≈ — Divine';
  $('toChaos').textContent=rate&&divine?'≈ '+decimal(divine*rate,S*S)+' Chaos':'≈ — Chaos';
  const complete=!!(rate&&chaos&&divine);
  $('save').disabled=!complete;
  result.className='result';
  if(!complete){
    result.classList.add('waiting');
    const invalid=[r,c,d].find(el=>el.getAttribute('aria-invalid')==='true');
    $('verdict').textContent=invalid?'ตรวจสอบ'+(invalid===r?'อัตราแลกเปลี่ยน':invalid===c?'ราคา Chaos':'ราคา Divine'):!rate?'กรอกอัตราแลกเปลี่ยน':'กรอกราคาขายทั้งสองสกุล';
    $('detail').textContent=invalid?'ใช้จำนวนมากกว่า 0 และน้อยกว่า 1,000,000 ทศนิยมไม่เกิน 6 ตำแหน่ง':!rate?'ใส่จำนวน Chaos ที่แลกได้จาก 1 Divine':'ใช้ราคาสำหรับไอเทมจำนวนเท่ากัน';
    return;
  }
  const {a,b,gap,percent,winner}=compare(rate,chaos,divine);
  if(winner){
    $('verdict').textContent='ขายเป็น '+winner+' Orb คุ้มกว่า';
    let diff=document.createElement('strong');
    diff.textContent=decimal(gap,S*S)+' Chaos';
    $('detail').replaceChildren('ได้มากกว่า ',diff,' ('+(percent.startsWith('<')?'':'+')+percent+'%)');
  }else{
    result.classList.add('equal');
    $('verdict').textContent='ขายได้เท่ากันทั้งสองสกุล';
    $('detail').textContent='มูลค่าเท่ากับ '+decimal(a,S*S)+' Chaos';
  }
  const amounts=[a,b].map(v=>decimal(v,S*S)+' C');
  const maxlen=Math.max(...amounts.map(v=>v.length));
  document.querySelectorAll('.bar').forEach((bar,i)=>{
    const value=i?b:a;
    bar.querySelector('i').style.width=Number(value)/Number(a>b?a:b)*100+'%';
    const label=bar.querySelector('span');
    label.textContent=amounts[i];
    label.style.width=Math.max(6,maxlen)+'ch';
  });
}
[r,c,d].forEach(el=>{
  el.addEventListener('input',()=>{
    if(el===r){
      demo=false;
      if(parse(r.value))write('rate',r.value.trim());
    }
    render();
  });
  el.addEventListener('focus',()=>el.select());
  el.addEventListener('blur',()=>{if(parse(el.value))el.value=decimal(parse(el.value),S).replaceAll(',','');fit(el)});
  el.addEventListener('keydown',e=>{
    if(e.key==='Enter'){
      if(el===r)c.focus();else if(el===c)d.focus();else d.blur();
    }
  });
});
$('reset').onclick=()=>{c.value=d.value='';render();c.focus()};
$('save').onclick=()=>{
  if(![r,c,d].every(el=>parse(el.value)))return;
  historyItems.unshift({rate:r.value,chaos:c.value,divine:d.value,time:Date.now(),demo});
  historyItems=historyItems.slice(0,50);
  toast(write('history',historyItems)?'บันทึกไว้ในประวัติแล้ว':'บันทึกได้เฉพาะตอนที่เปิดหน้านี้');
};
function showHistory(){
  $('list').replaceChildren();
  $('historyHint').textContent=historyItems.length?'เลือกเพื่อดูผลอีกครั้ง เก็บได้ 50 รายการล่าสุดในเบราว์เซอร์นี้':'ยังไม่มีรายการ กด “บันทึกการเปรียบเทียบ” เพื่อเก็บผลไว้ที่นี่';
  historyItems.forEach((item,index)=>{
    const row=document.createElement('div');row.className='entry';
    const load=document.createElement('button');load.className='load';
    const line=document.createElement('span');
    line.textContent=item.chaos+' Chaos เทียบกับ '+item.divine+' Divine';
    const meta=document.createElement('small');
    meta.textContent=new Date(item.time).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})+' • 1 Divine = '+item.rate+' Chaos'+(item.demo?' (เรตตัวอย่าง)':'');
    load.append(line,meta);
    load.onclick=()=>{
      demo=!!item.demo;r.value=item.rate;c.value=item.chaos;d.value=item.divine;
      $('history').close();render();
    };
    const remove=document.createElement('button');remove.className='delete';remove.setAttribute('aria-label','ลบรายการ '+(index+1));
    remove.innerHTML='<svg><use href="#close"/></svg>';
    remove.onclick=()=>{
      historyItems.splice(index,1);write('history',historyItems);showHistory();
    };
    row.append(load,remove);$('list').append(row);
  });
}
$('past').onclick=()=>{showHistory();$('history').showModal()};
$('how').onclick=()=>$('instructions').showModal();
document.querySelectorAll('dialog').forEach(dialog=>{
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX>=0){
    const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  }});
});
render();
window.addEventListener('resize',()=>[r,c,d].forEach(fit));
