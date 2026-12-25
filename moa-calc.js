'use strict';
(()=>{
  const form=document.getElementById('calc'),{run,valid,units}=window.calcConfig,err=document.getElementById('err'),out=document.getElementById('results');
  const inputs=[...form.querySelectorAll('input')],outputs=units.map((_,i)=>document.getElementById('o'+i));
  const scenario=window.MoaScenario?.mount({form,output:out,fields:inputs,outputs,units,locale:'ko-KR',title:document.querySelector('h1')?.textContent.trim()||'계산모아24'});
  function fail(message){err.textContent=message;out.hidden=true;scenario?.update(null)}
  function calculate(){
    const v=inputs.map(x=>x.valueAsNumber);
    try{
      if(inputs.some(x=>!x.validity.valid)||v.some(x=>!Number.isFinite(x))||!valid(...v)){
        fail('입력 범위 또는 값의 관계를 확인하세요. 아래 계산 기준을 참고해 주세요.');return;
      }
      const result=run(...v);
      if(!Array.isArray(result)||result.length!==outputs.length||result.some(x=>!Number.isFinite(x)||Math.abs(x)>Number.MAX_SAFE_INTEGER)){
        fail('결과를 계산할 수 없습니다. 값을 확인해 주세요.');return;
      }
      err.textContent='';out.hidden=false;
      result.forEach((x,i)=>{outputs[i].textContent=x.toLocaleString('ko-KR',{maximumFractionDigits:4})+' '+units[i]});
      scenario?.update(result);
    }catch{fail('결과를 계산할 수 없습니다. 값을 확인해 주세요.')}
  }
  form.addEventListener('submit',e=>{e.preventDefault();calculate()});
  form.addEventListener('input',calculate);form.addEventListener('reset',()=>setTimeout(calculate,0));calculate();
})();

;(function setup(cfg) {
  if(location.origin!==cfg.origin) return;
  const canonicalNode=document.querySelector('link[rel="canonical"]');
  if(!canonicalNode) return;
  const actual=location.pathname.replace(/^\/|\/$/g,'').replace(/\.html$/,'');
  if(!Object.hasOwn(cfg.titles,actual)||canonicalNode.href!==cfg.origin+'/'+actual) return;
  const canonical=canonicalNode.href;
  if(!location.search&&!location.hash&&!document.querySelector('script[src*="pagead/js/adsbygoogle.js"]')){
    const ad=document.createElement('script');ad.async=true;ad.crossOrigin='anonymous';ad.referrerPolicy='no-referrer';ad.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+cfg.publisher;document.head.append(ad);
  }
  const main=document.querySelector('main'),footer=document.querySelector('footer div')||document.querySelector('footer');
  if(!main||!footer||document.getElementById('moaStatsPrompt'))return;
  const key=cfg.brand+'-visit-stats-v1';
  let frame=null;
  const panel=document.createElement('aside');panel.className='panel';panel.id='moaStatsPrompt';panel.hidden=true;panel.setAttribute('aria-labelledby','moaStatsTitle');
  const h=document.createElement('h2');h.id='moaStatsTitle';h.textContent='방문 통계 쿠키';
  const p=document.createElement('p');p.textContent='동의하면 Google 애널리틱스로 페이지 방문을 집계합니다. '+cfg.mode+'는 방문 통계에 포함하지 않습니다. 거절해도 기능은 그대로 이용할 수 있습니다. 광고 쿠키와는 별도입니다.';
  const actions=document.createElement('div');actions.className='actions';
  function button(label){const x=document.createElement('button');x.type='button';x.className='secondary';x.textContent=label;return x;}
  const no=button('거절'),yes=button('동의'),settings=button('통계 쿠키 설정');
  settings.setAttribute('aria-controls',panel.id);settings.setAttribute('aria-expanded','false');
  actions.append(no,yes);panel.append(h,p,actions);main.append(panel);footer.append(settings);
  function saved(){try{return localStorage.getItem(key)}catch{return null}}
  function show(open){panel.hidden=!open;settings.setAttribute('aria-expanded',String(open));}
  function start(){
    if(frame)return;
    frame=document.createElement('iframe');frame.hidden=true;frame.title='페이지 방문 통계';frame.referrerPolicy='no-referrer';frame.dataset.canonical=canonical;frame.dataset.statsAllowed='yes';frame.src='/moa-visit';document.body.append(frame);
  }
  function stop(){
    if(frame){try{frame.contentWindow['ga-disable-'+cfg.id]=true}catch{}frame.remove();frame=null}
    try{for(const name of ['_ga','_ga_'+cfg.id.slice(2)])document.cookie=name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'}catch{}
  }
  function apply(choice){
    const accepted=choice==='yes',declined=choice==='no';yes.setAttribute('aria-pressed',String(accepted));no.setAttribute('aria-pressed',String(declined));settings.textContent='통계 쿠키 설정'+(accepted?' · 동의':declined?' · 거절':'');show(!accepted&&!declined);
    if(accepted)start();else if(frame||declined)stop();
  }
  function choose(choice){try{localStorage.setItem(key,choice)}catch{}apply(choice);settings.focus();}
  yes.onclick=()=>choose('yes');no.onclick=()=>choose('no');
  settings.onclick=()=>{show(true);no.focus();};
  addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(saved())});
  addEventListener('pageshow',e=>{if(e.persisted)apply(saved())});
  apply(saved());
})({"id":"G-0QV7EM7R7E","brand":"계산모아24","mode":"입력값과 계산 결과","origin":"https://calcmoa24.com","publisher":"ca-pub-9264947296424606","titles":{"batch-work":"작업 처리량·소요 시간 계산기 | 계산모아24","screen-size":"화면 가로·세로 길이 계산기 | 계산모아24","fabric-cut":"원단 재단 수량 계산기 | 계산모아24","moving-box":"이삿짐 상자 수량 계획기 | 계산모아24","laundry-load":"세탁기 회차 계획기 | 계산모아24","map-scale":"지도 축척 거리 계산기 | 계산모아24","slope-angle":"경사율·경사각 변환 계산기 | 계산모아24","download-time":"파일 다운로드 소요시간 계산기 | 계산모아24","bike-cadence":"자전거 케이던스·속도 계산기 | 계산모아24","backup-growth":"백업 저장공간 증가 계산기 | 계산모아24","meeting-hours":"회의 총 투입시간 계산기 | 계산모아24","circle-arc":"원호 길이와 부채꼴 넓이 계산기 | 계산모아24","weighted-score":"시험 가중 평균 계산기 | 계산모아24","flooring-pack":"마루·장판 포장 수량 계산기 | 계산모아24","paint-coverage":"페인트 소요량 계산기 | 계산모아24","lecture-plan":"강의 수강 일정 계산기 | 계산모아24","carton-count":"소분 포장 상자 수 계산기 | 계산모아24","audio-storage":"무압축 음원 용량 계산기 | 계산모아24","video-storage":"영상 녹화 저장공간 계산기 | 계산모아24","wallpaper-roll":"벽지 롤 수 계산기 | 계산모아24","defect-yield":"검품 불량률·수율 계산기 | 계산모아24","round-tank":"원통형 통 물 용량 계산기 | 계산모아24","reading-plan":"책 읽기 분량 계획기 | 계산모아24","curtain-width":"커튼 완성 폭과 패널 계산기 | 계산모아24","volumetric-weight":"택배 부피중량 비교기 | 계산모아24","tile-pack":"타일 박스 수 계산기 | 계산모아24","camera-fov":"카메라 화각 계산기 | 계산모아24","rect-tank":"직사각 수조 물 용량 계산기 | 계산모아24","attendance-plan":"출석률 기록 계산기 | 계산모아24","soil-bed":"화분·텃밭 흙 부피 계산기 | 계산모아24","frame-length":"사각 액자 재료 길이 계산기 | 계산모아24","print-dpi":"픽셀·인쇄 해상도 계산기 | 계산모아24","label-sheet":"라벨지 필요 장수 계산기 | 계산모아24","event-seats":"행사 의자 배치 수량 계산기 | 계산모아24","playback-speed":"영상 배속 시청 시간 계산기 | 계산모아24","drink-event":"행사 음료 제공량 계산기 | 계산모아24","box-density":"물건 평균 부피당 질량 계산기 | 계산모아24","pallet-layer":"팔레트 한 층 적재 수량 계산기 | 계산모아24","monitor-ppi":"모니터 픽셀 밀도 계산기 | 계산모아24","target-score":"목표 평균 필요 점수 계산기 | 계산모아24","photo-storage":"사진 저장공간 계획기 | 계산모아24","sell-through":"재고 판매율 계산기 | 계산모아24","serving-trays":"행사 간식 트레이 수 계산기 | 계산모아24","paper-sheets":"양면 인쇄 종이 수 계산기 | 계산모아24","inventory-cover":"재고 소진 예상일 계산기 | 계산모아24"}});
