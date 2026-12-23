'use strict';
/* Integer arithmetic: 4 decimal places of a percentage point = 1/1,000,000. */
const MOA_SOCIAL = (() => {
  const SCALE=1000000n, MAX=1000000000;
  const industry = Object.freeze({
    food:16,textile:11,wood:20,print:9,chemical:13,pharma:7,machinery:13,metal:10,electronic:6,ship:24,craft:12,
    coal:185,mining:57,utilities:7,construction:35,transportAux:8,landWater:18,telecom:9,
    forestry:58,fishing:27,agriculture:20,facility:8,other:8,professional:6,retail:8,property:7,government:9,finance:5
  });
  // Figures are won, each contribution is truncated to the nearest ten won.
  const floor10=(amount,numerator,denominator=SCALE)=>Number(BigInt(amount)*BigInt(numerator)/BigInt(denominator)/10n*10n);
  const bounds = (value,min,max)=>Math.min(Math.max(value,min),max);
  const allowed=(v,list)=>list.includes(v);
  const isWon=(n)=>Number.isSafeInteger(n)&&n>=0&&n<=MAX;
  const percentUnits=(s)=>{
    if(typeof s!=='string'||!/^(?:\d+(?:\.\d{0,4})?|\.\d{1,4})$/.test(s))return null;
    const [a,b='']=s.split('.');
    const n=Number(a)*10000+Number(b.padEnd(4,'0'));
    return Number.isSafeInteger(n)&&n>=0&&n<=1000000?n:null;
  };
  function periodInfo(year,month){
    if(!Number.isInteger(year)||!Number.isInteger(month)||month<1||month>12||!(year===2026||year===2027&&month<=6))throw Error('period');
    const early=year===2026&&month<=6;
    return {year,month,pensionPercent:year===2026?47500:50000,minPension:early?400000:410000,maxPension:early?6370000:6590000,
      healthPercent:35950,minHealth:10080,maxHealth:4591740,
      ltcN:year===2027?1390:month>=11?1314:9448,ltcD:year===2027||month>=11?10000:71900,
      projected:year===2027};
  }
  function calculate(input){
    const p=periodInfo(input.year,input.month),gross=input.gross,nonTax=input.nonTax;
    if(!isWon(gross)||gross===0||!isWon(nonTax)||nonTax>gross)throw Error('salary');
    for(const k of ['pensionBase','healthBase','employmentBase','accidentBase']){
      if(input[k]!=null&&!isWon(input[k]))throw Error('base');
    }
    for(const k of ['pension','health','ltc','accident']){
      if(typeof input[k]!=='boolean')throw Error('insurance');
    }
    if(!allowed(input.employment,['full','stability','none'])||!allowed(input.employerSize,['small','priority','mid','large','unknown'])||
       !allowed(input.employment2027,['current','proposal']))throw Error('insurance');
    const pay=gross-nonTax;
    const pensionRaw=input.pensionBase??pay,healthBase=input.healthBase??pay,employmentBase=input.employmentBase??pay,accidentBase=input.accidentBase??pay;
    const pensionBase=bounds(Math.floor(pensionRaw/1000)*1000,p.minPension,p.maxPension);
    const pension=input.pension?floor10(pensionBase,p.pensionPercent):0;
    const health=input.health?bounds(floor10(healthBase,p.healthPercent),p.minHealth,p.maxHealth):0;
    const longterm=input.health&&input.ltc?floor10(health,p.ltcN,p.ltcD):0;
    const employmentRate=p.projected&&input.employment2027==='proposal'?10000:9000;
    const employment=input.employment==='full'?floor10(employmentBase,employmentRate):0;
    const sizeRate={small:2500,priority:4500,mid:6500,large:8500,unknown:null}[input.employerSize];
    const stability=input.employment==='none'?0:sizeRate===null&&employmentBase!==0?null:floor10(employmentBase,sizeRate??0);
    let accidentRate=null;
    if(input.accidentPreset==='custom'){
      if(input.accidentRate!='') accidentRate=percentUnits(input.accidentRate);
      if(input.accidentRate!=''&&accidentRate===null)throw Error('rate');
    }else if(Object.hasOwn(industry,input.accidentPreset)){
      accidentRate=industry[input.accidentPreset]*1000+600; // ‰ + 0.6‰ → 1/1,000,000
    }else if(input.accidentPreset!=='unknown')throw Error('rate');
    const accident=!input.accident||accidentBase===0?0:accidentRate===null?null:floor10(accidentBase,accidentRate);
    const employee=pension+health+longterm+employment;
    const knownEmployer=pension+health+longterm+employment+(stability??0)+(accident??0);
    const complete=stability!==null&&accident!==null;
    return {...p,gross,nonTax,pay,pensionRaw,pensionBase,healthBase,employmentBase,accidentBase,
      pension,health,longterm,employment,employmentRate,stability,sizeRate,accident,accidentRate,employee,net:gross-employee,
      knownEmployer,complete,employer:complete?knownEmployer:null,cost:complete?gross+knownEmployer:null,
      healthLimited:input.health&&floor10(healthBase,p.healthPercent)!==health,
      pensionLimited:input.pension&&Math.floor(pensionRaw/1000)*1000!==pensionBase};
  }
  return {industry,percentUnits,floor10,periodInfo,calculate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MOA_SOCIAL;
if(typeof document!=='undefined')(()=>{
  const el=id=>document.getElementById(id),form=el('calc');
  if(!form)return;
  const ko=document.documentElement.lang==='ko',locale=ko?'ko-KR':'en-US';
  const str=(a,b)=>ko?a:b;
  const won=n=>n===null?str('미정','Unknown'):n.toLocaleString(locale)+str('원',' KRW');
  const rate=n=>n===null?str('미정','Unknown'):(n/10000).toLocaleString(locale,{maximumFractionDigits:4})+'%';
  const put=(id,v)=>{el(id).textContent=v;};
  const val=id=>el(id).value, checked=id=>el(id).checked, num=id=>el(id).valueAsNumber;
  const optional=id=>val(id)===''?null:num(id);
  function refresh(){
    const month=el('month'),forecast=val('year')==='2027';
    for(const opt of month.options)opt.disabled=forecast&&Number(opt.value)>6;
    if(forecast&&Number(month.value)>6)month.value='1';
    el('forecastEmployment').hidden=!forecast;
    el('customAccident').hidden=val('accidentPreset')!=='custom';
    el('ltc').disabled=!checked('health');
    el('employerSize').disabled=val('employment')==='none';
    el('accidentPreset').disabled=!checked('accident');
    el('accidentRate').disabled=!checked('accident')||val('accidentPreset')!=='custom';
    el('pensionBase').disabled=!checked('pension');
    el('healthBase').disabled=!checked('health');
    el('employmentBase').disabled=val('employment')==='none';
    el('accidentBase').disabled=!checked('accident');
    el('forecastNote').hidden=!forecast;
    try{
      // Only valid, enabled controls affect estimates. Blank advanced fields default to taxable pay.
      if([...form.querySelectorAll('input,select')].some(x=>!x.disabled&&!x.validity.valid))throw Error('range');
      const input={year:Number(val('year')),month:Number(val('month')),gross:num('gross'),nonTax:num('nonTax'),
        pension:checked('pension'),health:checked('health'),ltc:checked('ltc'),accident:checked('accident'),
        employerSize:val('employerSize'),employment:val('employment'),employment2027:val('employment2027'),
        accidentPreset:checked('accident')?val('accidentPreset'):'unknown',accidentRate:checked('accident')?val('accidentRate'):'',
        pensionBase:checked('pension')?optional('pensionBase'):null,healthBase:checked('health')?optional('healthBase'):null,
        employmentBase:val('employment')==='none'?null:optional('employmentBase'),accidentBase:checked('accident')?optional('accidentBase'):null};
      const r=MOA_SOCIAL.calculate(input);
      put('employeeTotal',won(r.employee));put('net',won(r.net));put('employerTotal',won(r.employer??r.knownEmployer)+(r.complete?'':str(' + 미정',' + unknown')));
      put('cost',r.cost===null?won(r.gross+r.knownEmployer)+str(' + 미정',' + unknown'):won(r.cost));
      put('grossBase',won(r.pay));put('pensionCap',won(r.minPension)+' ~ '+won(r.maxPension));
      put('healthCap',won(r.minHealth)+' ~ '+won(r.maxHealth));
      put('pensionActual',input.pension?won(r.pensionBase)+(r.pensionLimited?str(' (상·하한 적용)',' (limit applied)'):''):str('가입 제외','Not enrolled'));
      put('healthActual',input.health?won(r.healthBase)+(r.healthLimited?str(' (보험료 상·하한 적용)',' (premium limit applied)'):''):str('가입 제외','Not enrolled'));
      put('ltcActual',input.health&&input.ltc?str('건강보험료','Health premium')+' '+won(r.health):str('가입 제외','Not enrolled'));
      put('employmentActual',input.employment==='none'?str('가입 제외','Not enrolled'):won(r.employmentBase));
      put('accidentActual',input.accident?won(r.accidentBase):str('가입 제외','Not enrolled'));
      put('pensionRate',input.pension?rate(r.pensionPercent):'0%');
      put('healthRate',input.health?rate(r.healthPercent):'0%');
      put('ltcRate',input.health&&input.ltc?((r.ltcN/r.ltcD*100).toLocaleString(locale,{maximumFractionDigits:4})+'% '+str('건보료 기준','of health premium')):'0%');
      put('employmentRate',input.employment==='full'?rate(r.employmentRate):'0%');
      put('employerEmploymentRate',input.employment==='full'?rate(r.employmentRate):'0%');
      put('stabilityRate',input.employment==='none'?'0%':rate(r.sizeRate));
      put('accidentRateOut',input.accident?rate(r.accidentRate):'0%');
      for(const [name,amount] of Object.entries({pension:r.pension,health:r.health,ltc:r.longterm,employment:r.employment})){
        put(name+'Employee',won(amount));put(name+'Employer',won(amount));
      }
      put('stabilityEmployer',won(r.stability));put('accidentEmployer',won(r.accident));
      put('periodText',str(r.year+'년 '+r.month+'월'+(r.projected?' · 전망치':''),r.year+'-'+String(r.month).padStart(2,'0')+(r.projected?' · forecast':'')));
      const pending=[];
      if(r.stability===null)pending.push(str('고용안정·직업능력개발 요율','employment stabilization / training rate'));
      if(r.accident===null)pending.push(str('산재보험 요율','industrial accident rate'));
      put('unknownNote',pending.length?str('사업주 금액은 확인된 항목만 합산했습니다. 미정 항목: ','Employer totals exclude unknown items: ')+pending.join(', '):str('선택한 요율 기준으로 사업주 부담액까지 합산했습니다.','Employer totals include all selected items.'));
      el('netWarning').hidden=r.net>=0;
      el('result').hidden=false;put('err','');
    }catch(e){
      const errors={
        salary:str('월 급여는 1원 이상, 비과세 금액은 월 급여 이하로 입력하세요.','Gross pay must be at least 1 KRW and non-taxable pay cannot exceed gross pay.'),
        range:str('입력 범위, 단위, 소수점 자릿수를 확인하세요. 원 단위 값은 0~10억원 정수입니다.','Check ranges and decimals. KRW inputs must be whole numbers between 0 and 1 billion.'),
        rate:str('산재보험 요율은 0~100% 사이 소수점 넷째 자리까지 입력하세요.','Enter a 0–100% industrial accident rate with up to four decimal places.'),
        base:str('신고 보수는 0~10억원 범위의 정수로 입력하세요.','Reported bases must be whole KRW amounts between 0 and 1 billion.'),
        period:str('2026년 1~12월 또는 2027년 1~6월을 선택하세요.','Choose January–December 2026 or January–June 2027.')
      };
      put('err',errors[e.message]||str('입력을 확인하세요.','Check your inputs.'));el('result').hidden=true;
    }
  }
  form.addEventListener('submit',e=>{e.preventDefault();refresh()});
  form.addEventListener('input',refresh);
  form.addEventListener('change',refresh);
  form.addEventListener('reset',()=>setTimeout(refresh,0));
  el('example').addEventListener('click',()=>{
    form.reset();el('year').value='2026';el('month').value='12';el('gross').value='3000000';el('nonTax').value='0';el('employerSize').value='small';el('accidentPreset').value='retail';refresh();
  });
  refresh();
  // Opt-in fixed-path iframe matches existing CalcMoa24 privacy design. No form inputs are persisted or sent.
  if(location.origin!=='https://calcmoa24.com')return;
  const canonical=ko?'https://calcmoa24.com/social-insurance':'https://calcmoa24.com/en/social-insurance/';
  const validPaths=ko?['/social-insurance','/social-insurance.html']:['/en/social-insurance/','/en/social-insurance/index.html'];
  if(!validPaths.includes(location.pathname)||document.querySelector('link[rel="canonical"]')?.href!==canonical)return;
  if(!location.search&&!location.hash){
    const ad=document.createElement('script');ad.async=true;ad.crossOrigin='anonymous';ad.referrerPolicy='no-referrer';
    ad.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9264947296424606';document.head.append(ad);
  }
  const key='계산모아24-visit-stats-v1',panel=el('moaStatsPrompt'),settings=el('moaStatsSettings'),yes=el('moaStatsYes'),no=el('moaStatsNo');
  let frame=null;
  const saved=()=>{try{return localStorage.getItem(key)}catch{return null}};
  const show=open=>{panel.hidden=!open;settings.setAttribute('aria-expanded',String(open));};
  function start(){
    if(frame||location.search||location.hash)return;
    frame=document.createElement('iframe');frame.hidden=true;frame.title=str('페이지 방문 통계','Page visit statistics');frame.referrerPolicy='no-referrer';frame.dataset.canonical=canonical;frame.dataset.statsAllowed='yes';frame.src='/moa-visit';document.body.append(frame);
  }
  function stop(){
    if(frame){try{frame.contentWindow['ga-disable-G-0QV7EM7R7E']=true}catch{}frame.remove();frame=null;}
    try{for(const name of ['_ga','_ga_0QV7EM7R7E'])document.cookie=name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'}catch{}
  }
  function apply(choice){
    const accepted=choice==='yes',declined=choice==='no';yes.setAttribute('aria-pressed',String(accepted));no.setAttribute('aria-pressed',String(declined));
    settings.textContent=str('통계 쿠키 설정','Statistics cookie settings')+(accepted?str(' · 동의',' · Accepted'):declined?str(' · 거절',' · Declined'):'');show(!accepted&&!declined);if(accepted)start();else if(frame||declined)stop();
  }
  function choose(choice){try{localStorage.setItem(key,choice)}catch{}apply(choice);settings.focus();}
  yes.addEventListener('click',()=>choose('yes'));no.addEventListener('click',()=>choose('no'));settings.addEventListener('click',()=>{show(true);no.focus()});
  addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(saved())});addEventListener('pageshow',e=>{if(e.persisted)apply(saved())});
  settings.hidden=false;apply(saved());
})();
