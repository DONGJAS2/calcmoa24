'use strict';
/* In-memory, two-scenario comparison. No persistence, URL parameters or requests. */
(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.MoaScenario=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  function format(value,locale){
    return value.toLocaleString(locale,{maximumFractionDigits:4});
  }
  function deltaText(current,baseline,unit,locale){
    // The displayed change uses the same four-decimal precision as the displayed answer.
    const delta=current-baseline;
    const display=Number(delta.toFixed(4));
    const suffix=unit==='%'?(locale==='ko-KR'?'%p':' pp'):(unit?' '+unit:'');
    return (display>0?'+':'')+format(display===0?0:display,locale)+suffix;
  }
  function mount({form,output,fields,outputs,units,locale='ko-KR',title}){
    if(!form||!output||!Array.isArray(fields)||!Array.isArray(outputs)||units.length!==outputs.length)return {update(){}};
    const ko=locale==='ko-KR';
    const t=(a,b)=>ko?a:b;
    const doc=form.ownerDocument;
    const el=(tag,attrs={},content='')=>{
      const item=doc.createElement(tag);
      for(const [key,value] of Object.entries(attrs))item.setAttribute(key,value);
      if(content)item.textContent=content;
      return item;
    };
    const labels=outputs.map((x,i)=>x.previousElementSibling?.textContent.trim()||t('결과 ','Result ')+(i+1));
    const inputLabels=fields.map((x,i)=>x.labels?.[0]?.textContent.trim()||t('입력 ','Input ')+(i+1));
    const panel=el('section',{class:'moa-scenario','aria-label':t('계산 조건 비교','Compare calculation scenarios')});
    const heading=el('h3',{},t('조건 비교','Compare scenarios'));
    const help=el('p',{class:'scenario-help'},t('현재 값을 기준으로 저장한 뒤 입력을 변경하면 결과 차이를 바로 확인할 수 있어요. 기준값은 현재 페이지에서만 유지됩니다.','Keep the current values as a baseline, then change an input to see the difference. The baseline stays on this page only.'));
    const actions=el('div',{class:'scenario-actions'});
    const button=(label)=>el('button',{type:'button'},label);
    const capture=button(t('기준값 저장','Set baseline'));
    const restore=button(t('기준값 복원','Restore baseline'));
    const clear=button(t('비교 지우기','Clear comparison'));
    const copy=button(t('현재 결과 복사','Copy current result'));
    restore.disabled=true;clear.disabled=true;capture.disabled=true;copy.disabled=true;
    actions.append(capture,restore,clear,copy);
    const compare=el('div',{class:'scenario-compare'});
    compare.hidden=true;
    const basis=el('p',{class:'scenario-basis'}),wrap=el('div',{class:'scenario-scroll',role:'region','aria-label':t('비교 결과표','Scenario result comparison'),tabindex:'0'});
    const table=el('table');
    const thead=el('thead'),headrow=el('tr');
    for(const s of [t('결과','Result'),t('기준값','Baseline'),t('현재값','Current'),t('차이','Change')])headrow.append(el('th',{scope:'col'},s));
    thead.append(headrow);const body=el('tbody');table.append(thead,body);wrap.append(table);
    const unavailable=el('p',{class:'scenario-help'},t('현재 입력값이 올바르지 않아 비교 결과를 표시할 수 없습니다.','Correct the current inputs to compare results.'));
    unavailable.hidden=true;
    compare.append(basis,wrap,unavailable);
    const status=el('p',{class:'scenario-status',role:'status','aria-live':'polite'});
    const fallback=el('textarea',{class:'scenario-copy-fallback',readonly:'','aria-label':t('직접 복사할 계산 결과','Result text to copy manually')});
    fallback.hidden=true;
    panel.append(heading,help,actions,compare,status,fallback);
    output.insertAdjacentElement('afterend',panel);
    let current=null,baseline=null;
    function clearStatus(){status.textContent='';fallback.hidden=true;fallback.value='';}
    function unitText(v,u){return format(v,locale)+(u?' '+u:'');}
    function render(){
      capture.disabled=!current;copy.disabled=!current;
      restore.disabled=!baseline;clear.disabled=!baseline;
      capture.textContent=baseline?t('기준값 교체','Replace baseline'):t('기준값 저장','Set baseline');
      compare.hidden=!baseline;
      if(!baseline)return;
      basis.textContent=t('저장한 입력: ','Saved inputs: ')+baseline.inputs.map((v,i)=>inputLabels[i]+' '+v).join(' · ');
      if(!current){wrap.hidden=true;unavailable.hidden=false;return;}
      wrap.hidden=false;unavailable.hidden=true;
      body.replaceChildren();
      labels.forEach((label,i)=>{
        const row=el('tr');
        row.append(el('th',{scope:'row'},label),el('td',{},unitText(baseline.result[i],units[i])),el('td',{},unitText(current.result[i],units[i])),el('td',{class:'scenario-delta'},deltaText(current.result[i],baseline.result[i],units[i],locale)));
        body.append(row);
      });
    }
    function update(result){
      clearStatus();
      current=Array.isArray(result)&&result.length===outputs.length&&result.every(Number.isFinite)?
        {inputs:fields.map(x=>x.value),result:result.slice()}:null;
      render();
    }
    capture.addEventListener('click',()=>{
      if(!current)return;
      clearStatus();baseline={inputs:current.inputs.slice(),result:current.result.slice()};render();
      status.textContent=t('현재 입력과 결과를 기준으로 저장했습니다.','Saved the current inputs and results as the baseline.');
    });
    restore.addEventListener('click',()=>{
      if(!baseline)return;
      fields.forEach((x,i)=>{x.value=baseline.inputs[i];});
      form.dispatchEvent(new Event('input',{bubbles:true}));
      status.textContent=t('저장한 입력값으로 복원했습니다.','Restored the baseline inputs.');
    });
    clear.addEventListener('click',()=>{
      baseline=null;clearStatus();render();
      status.textContent=t('기준값을 지웠습니다.','Cleared the baseline.');capture.focus();
    });
    copy.addEventListener('click',async()=>{
      if(!current)return;
      clearStatus();
      const snapshot=title+'\n'+t('입력','Inputs')+'\n'+current.inputs.map((v,i)=>inputLabels[i]+': '+v).join('\n')+'\n'+t('결과','Results')+'\n'+current.result.map((v,i)=>labels[i]+': '+unitText(v,units[i])).join('\n');
      try{
        await navigator.clipboard.writeText(snapshot);
        status.textContent=t('현재 계산 결과를 복사했습니다.','Copied the current calculation results.');
      }catch{
        fallback.hidden=false;fallback.value=snapshot;fallback.focus();fallback.select();
        status.textContent=t('자동 복사가 제한되었습니다. 선택한 텍스트를 직접 복사하세요.','Automatic copying is unavailable. Copy the selected text manually.');
      }
    });
    return {update};
  }
  return {mount,deltaText};
});
