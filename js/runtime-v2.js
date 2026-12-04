/* SCORM 2004, with isolated browser preview storage. */
const LMS=(()=>{
 let api=null,ready=false,closed=false,interactionIndex=0;let failure='';const storageKey='ccac-integrity-clay-v2'+(typeof location!=='undefined'&&typeof URLSearchParams!=='undefined'&&new URLSearchParams(location.search).get('preview')==='layout'?'-layout-check':'');
 try{let w=window;for(let n=0;n<30;n++){if(w.API_1484_11){api=w.API_1484_11;break}if(w.parent===w)break;w=w.parent}if(!api&&window.opener)api=window.opener.API_1484_11}catch(e){failure='無法讀取 LMS 連線'}
 function read(k){try{return ready?api.GetValue(k):''}catch(e){failure='讀取 LMS 失敗';return''}}
 function write(k,v){try{const ok=String(api.SetValue(k,String(v)))==='true';if(!ok)failure='LMS 未接受部分記錄';return ok}catch(e){failure='寫入 LMS 失敗';return false}}
 function commit(){try{const ok=String(api.Commit(''))==='true';if(!ok)failure='LMS 儲存失敗';return ok}catch(e){failure='LMS 儲存失敗';return false}}
 if(api){try{ready=String(api.Initialize(''))==='true';if(!ready)failure='LMS 初始化失敗'}catch(e){failure='LMS 初始化失敗'}}
 if(ready){interactionIndex=Number(read('cmi.interactions._count'))||0;if(['','unknown','not attempted'].includes(read('cmi.completion_status')))write('cmi.completion_status','incomplete')}
 function localWrite(s){try{localStorage.setItem(storageKey,JSON.stringify(s));return true}catch(e){failure='本機儲存失敗';return false}}
 return {
  mode:()=>ready?'SCORM 2004 已連線':api?'LMS 連線未完成':'本機預覽',
  error:()=>failure,
  load(){try{return JSON.parse(ready?read('cmi.suspend_data'):api?'null':localStorage.getItem(storageKey))||{}}catch(e){return{}}},
  save(s){if(closed)return false;if(!api)return localWrite(s);if(!ready)return false;failure='';let ok=write('cmi.suspend_data',JSON.stringify(s));ok=write('cmi.location',s.route||'home')&&ok;return commit()&&ok},
  interaction(id,answer,correctAnswer,ok,description,weight=0){if(!ready||closed)return true;const p=`cmi.interactions.${interactionIndex}.`;let success=write(p+'id',id+'_'+Date.now()+'_'+interactionIndex);success=write(p+'type','choice')&&success;success=write(p+'description',description.slice(0,240))&&success;success=write(p+'correct_responses.0.pattern',correctAnswer.map(x=>'option_'+x).join('[,]'))&&success;success=write(p+'learner_response',answer.map(x=>'option_'+x).join('[,]'))&&success;success=write(p+'result',ok?'correct':'incorrect')&&success;success=write(p+'weighting',weight)&&success;interactionIndex++;return commit()&&success},
  report(s,lessons){if(!ready||closed)return true;let ok=true;for(let u=0;u<4;u++){const items=lessons.filter(l=>l.unit===u),n=items.filter(l=>s.completed.includes(l.id)).length,p=`cmi.objectives.${u}.`;ok=write(p+'id','unit_'+u)&&ok;ok=write(p+'completion_status',n===items.length?'completed':'incomplete')&&ok;ok=write(p+'progress_measure',n/items.length)&&ok}
   const all=s.completed.length===lessons.length&&!!s.videoWatched;ok=write('cmi.progress_measure',(s.completed.length+(s.videoWatched?1:0))/(lessons.length+1))&&ok;
   if(s.bestScore!==null){ok=write('cmi.score.min',0)&&ok;ok=write('cmi.score.max',100)&&ok;ok=write('cmi.score.raw',s.bestScore)&&ok;ok=write('cmi.score.scaled',s.bestScore/100)&&ok;ok=write('cmi.success_status',s.bestScore>=50?'passed':'failed')&&ok}
   ok=write('cmi.completion_status',all&&s.bestScore!==null?'completed':'incomplete')&&ok;return commit()&&ok},
  end(s){if(closed)return;this.save(s);if(ready){write('cmi.session_time','PT'+Math.floor(s.sessionSeconds||0)+'S');write('cmi.exit','suspend');commit();try{api.Terminate('')}catch(e){} }closed=true},
  reset(){if(api)return false;try{localStorage.removeItem(storageKey);return true}catch(e){return false}},
  isPreview:()=>!api
 }
})();
