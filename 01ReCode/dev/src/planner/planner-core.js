// Planner: start, partitions, storage, cloud synchronisation and sign-in.
// The screens are in planner-list, -editor, -trash, -categories, -backup and -module-view; they use the `planner` object below.
// Storage, synchronisation and sign-in work as in the live version and stay in this file (owner, 2026-12-26).
// Split them only before a larger change there, and after the owner has accepted B1 to B3.
import { APP_VERSION } from '../platform/release-info.js';
import { createPlannerBackup } from './planner-backup.js';
import { createPlannerCategories } from './planner-categories.js';
import { createPlannerEditor } from './planner-editor.js';
import { formatDueAt as formatDueAtValue, formatModuleText, formatSyncTimestamp as formatSyncTimestampValue, getModuleNoun } from './planner-formatters.js';
import { createPlannerList } from './planner-list.js';
import { showGreeting, showModule } from './planner-module-view.js';
import { fill, MODULE_TEXTS, registerPlannerTexts } from './planner-texts.js';
import { traced } from './planner-trace.js';
import { createPlannerTrash } from './planner-trash.js';

  (()=>{
    'use strict';
    const KEY='personal-planner:v1',WORK_KEY='personal-work:v1',LANGUAGE_KEY='personal-language:v1',
      ORGANIZE_KEY='personal-organizer:v1',RESULTS_KEY='personal-results:v1',FUTURE_KEY='personal-future:v1',
      MEMO_KEY='personal-memo:v1',MEMO_MIGRATION_KEY='personal-planner:memo-migration:v1',
      ACTIVE_MODULE_KEY='personal-planner:active-module:v1',SYNC_META_KEY='personal-planner:sync-meta:v1',
      CONFIG_KEY='personal-planner:supabase-config:v1',SESSION_KEY='personal-planner:supabase-session:v1';
    const {MODULE_CATEGORIES,getDefaultCategories,VALID_PERIODS,periodKey,completionKey:getCompletionKey,isCompleted,updateCompletion,removePlanCompletions,cleanExpiredTrash:cleanExpiredTrashRules,getExpiredRandomPlans,takeDuePlans}=window.PlannerDomain;
    const MODULE_KEYS={
      plan:KEY,
      work:WORK_KEY,
      language:LANGUAGE_KEY,
      organize:ORGANIZE_KEY,
      results:RESULTS_KEY,
      future:FUTURE_KEY,
      memo:MEMO_KEY
    },CLOUD_PARTITIONS={
      plan:null,
      work:'work',
      language:'language',
      organize:'organizer',
      results:'results',
      future:'future',
      memo:'memo'
    };
  let activeModule='plan',moduleCache={
    plan:null,
    work:null,
    language:null,
    organize:null,
    results:null,
    future:null,
    memo:null
  };
    const MINUTE=60*1000,NOTICE_TIME=5000;
    const $=id=>document.getElementById(id);
    // Registry ctx (Planner rollout): plannerRoot = ctx.root (#app-shell) and reportError = ctx.reportError, set in startPlanner.
    // Without the registry both stay null: the id lookup is used and storage failures are only shown, as before.
    // Cloud failures are not reported here: they are already logged once through AppLogger ('Cloud', ...).
    let plannerRoot=null,reportError=null;
    const report=(error,step)=>{if(reportError)reportError(error,step)};
    // Temporary, privacy-safe login-flow diagnostics. Never include credentials or Supabase configuration.
    const entryDiagnostic=(stage,details={})=>{
      const hidden=id=>{const element=$(id);return element?element.hidden:null};
      console.info('[Planner Entry Diagnostic]',{
        stage,at:new Date().toISOString(),pathname:location.pathname,visibilityState:document.visibilityState,
        role:document.documentElement.dataset.role||null,
        gateHidden:hidden('access-gate'),chooserHidden:hidden('entry-screen'),
        loginHidden:hidden('access-form'),appHidden:hidden('app-shell'),...details
      });
    };
    const moduleStorageKey=()=>MODULE_KEYS[activeModule]||KEY;
  const moduleNoun=()=>getModuleNoun(activeModule);
  const emptyModuleState=module=>({
    schemaVersion:1,
    categories:getDefaultCategories(module),
    plans:[],
    completions:{},
    trash:[]
  });
    let state={schemaVersion:1,categories:getDefaultCategories('plan'),plans:[],completions:{},trash:[]}, noticeTimer,
      undoSnapshot=null, undoLabel='', cloudConfig={url:'https://kopvznygsqsheibsjjvv.supabase.co',key:''};
  function authSession(){return window.PlannerAuth.getSession()}
    const storageBlockedModules=new Set();

    const completionKey=plan=>getCompletionKey(activeModule,plan);
    function readCloudSettings(){
      try{
        const saved=JSON.parse(localStorage.getItem(CONFIG_KEY)||'null');
        if(saved&&typeof saved.url==='string'&&typeof saved.key==='string')cloudConfig={
          url:saved.url.replace(/\/$/,''),
          key:saved.key
        }
      }catch(error){}
      if($('gate-url'))$('gate-url').value=cloudConfig.url;
      if($('gate-key'))$('gate-key').value=cloudConfig.key;
      $('sync-url').value=cloudConfig.url;
      $('sync-key').value=cloudConfig.key
    }
    function cloudSettingsSaved(){
      try{localStorage.setItem(CONFIG_KEY,JSON.stringify(cloudConfig));return true}catch(error){return false}
    }
    function cloudMessage(message){
      $('sync-message').textContent=message;
      $('sync-panel-message').textContent=message;
      $('sync-status').textContent=message
    }
  function allCloudMessage(message){$('sync-all-message').textContent=message;$('sync-all-status').textContent=message}
  function clearCloudMessage(){cloudMessage('')}
  function clearAllCloudMessage(){allCloudMessage('')}
    function updateCloudUI(){
      const signedIn=Boolean(authSession()&&authSession().username);
      $('sync-copy').textContent=signedIn?'已登录：'+authSession().username:'登录 Supabase 后，可独立同步'+moduleNoun()+'数据';
      $('sync-status').textContent=signedIn?'已连接，可选择上传或下载':'尚未连接';
      ['sync-upload','sync-download','sync-all-upload','sync-all-download'].forEach(id=>$(id).disabled=!signedIn);
      $('sync-url').value=cloudConfig.url;
      $('sync-key').value=cloudConfig.key;
      $('sync-all-copy').textContent=signedIn?'已登录：'+authSession().username:'七模块整体云端同步';
      $('sync-all-status').textContent='计划 · 工作 · 外语任务 · 整理 · 成绩 · 未来 · 备忘'
    }
    function getCloudConfig(){
      const url=$('sync-url').value.trim().replace(/\/$/,'');
      const key=$('sync-key').value.trim();
      if(!/^https:\/\//i.test(url)||!key)throw new Error('请填写有效的 Supabase 项目 URL 和公开客户端 key。');
      cloudConfig={url,key};
      cloudSettingsSaved();
      if($('gate-url'))$('gate-url').value=url;
      if($('gate-key'))$('gate-key').value=key;
      return cloudConfig
    }
    const NETWORK_ERROR='网络请求失败，请检查网络连接后重试。';
    window.PlannerI18n?.addTexts({
      [NETWORK_ERROR]:[
        'The network request failed. Check your connection and try again.',
        '通信に失敗しました。ネットワーク接続を確認して、もう一度お試しください。'
      ]
    });
    async function supabaseRequest(path,options={}){
      const config=getCloudConfig(),method=options.method||'GET',safePath=String(path||'').split('?')[0],
        trace=window.AppLogger?window.AppLogger.start('Cloud','supabaseRequest',{path:safePath,method}):null;
      try{
        const headers={apikey:config.key,'Content-Type':'application/json',...(options.headers||{})};
        const response=await fetch(config.url+path,{...options,headers}).catch(error=>{
          throw new Error(NETWORK_ERROR,{cause:error})
        });
        const body=await response.text();
        let data=null;
        try{data=body?JSON.parse(body):null}catch(error){}
        if(!response.ok)throw new Error(data&&(data.msg||data.message||data.error_description||data.error)||
          'Supabase 请求失败（'+response.status+'）');
        if(trace)window.AppLogger.end(trace,'SUCCESS',{status:response.status,path:safePath});
        return data
      }catch(error){if(trace)window.AppLogger.fail(trace,error,{path:safePath,method});throw error}
    }
    async function uploadCloudState(){
      const module=activeModule;
      const localState=cloneState(state);
      try{
        if(storageBlockedModules.has(module))throw new Error('当前模块本地数据异常，已禁止上传；请先导入有效备份恢复。');
        if(!authSession())throw new Error('请重新登录。');
        cloudMessage('正在检查本地与云端数据时间…');
        let remote=await fetchCloudSnapshot();
        const localMeta=readLocalSyncMeta(),remoteMeta=cloudSyncMeta(remote);
        if(!confirmSync('upload',module,localMeta,remoteMeta)){clearCloudMessage();return;}
        const latest=await fetchCloudSnapshot();
        assertCloudUnchanged(remote,latest);
        remote=latest;
        let payload;
        if(module==='plan'){
          payload={...localState};
          for(const m of ALL_MODULES.filter(item=>item!=='plan')){
            const key=CLOUD_PARTITIONS[m];
            if(remote&&remote[key])payload[key]=remote[key]
          }
        }else{
          const planner=remote&&safePlannerCloudState(remote)?remote:loadModuleState('plan');
          payload={...planner};
          for(const m of ALL_MODULES.filter(item=>item!=='plan'&&item!==module)){
            const key=CLOUD_PARTITIONS[m];
            if(remote&&remote[key])payload[key]=remote[key]
          }
          payload[CLOUD_PARTITIONS[module]]=localState
        }
        payload.memo=payload.memo||emptyModuleState('memo');
        payload._memoMigrationVersion=1;
        const uploadTime=localMeta.modules[module]||new Date().toISOString();
        const moduleTimes={...remoteMeta.modules,[module]:uploadTime};
        payload._syncMeta={modules:moduleTimes};
        payload._clientSyncMeta={modules:moduleTimes};
        const ok=await supabaseRequest('/rest/v1/rpc/planner_put_data',{
          method:'POST',
          body:JSON.stringify({p_username:authSession().username,p_password:authSession().password,p_data:payload})
        });
        if(ok!==true)throw new Error('云端未接受本机数据。');
        localMeta.modules[module]=uploadTime;
        writeLocalSyncMeta(localMeta);
        cloudMessage(module==='plan'?'计划数据已上传到云端，其他模块数据保持不变。':moduleNoun()+'数据已独立上传到云端。')
      }catch(error){
        if(window.AppLogger)window.AppLogger.error('Cloud','uploadCloudState','Single-module upload failed',{
          module,
          error
        });
        cloudMessage(error.message||'上传失败，请检查连接和数据库设置。')
      }
    }
    async function downloadCloudState(){
      const module=activeModule;
      try{
        if(!authSession())throw new Error('请重新登录。');
        cloudMessage('正在读取并检查云端数据…');
        let data=await fetchCloudSnapshot();
        if(!data){cloudMessage('云端还没有备份。请先上传本机数据。');return}
        let source=module==='plan'?data:data[CLOUD_PARTITIONS[module]];
        if(module!=='plan'&&!source){cloudMessage('云端尚无当前模块备份；其他模块数据未受影响。请先上传当前模块数据。');return}
        const localMeta=readLocalSyncMeta(),remoteMeta=cloudSyncMeta(data);
        if(!confirmSync('download',module,localMeta,remoteMeta)){clearCloudMessage();return;}
        const latest=await fetchCloudSnapshot();
        assertCloudUnchanged(data,latest);
        data=latest;
        source=module==='plan'?data:data[CLOUD_PARTITIONS[module]];
        if(module!=='plan'&&!source)throw new Error('确认期间云端当前模块数据已不可用，请重新检查。');
        const imported=safeState(source,module);
        if(!imported)throw new Error('云端数据格式无法识别，当前本机数据未更改。');
        if(module!=='plan')imported.plans.forEach(plan=>{plan.period='daily';plan.cycleId=undefined});
        const ok=replaceState(imported);
        if(!ok)throw new Error('本机保存失败，已保留原数据。');
        const downloadedMeta=cloudSyncMeta(data);
        setLocalModuleSyncTime(module,downloadedMeta.modules[module]||downloadedMeta.updatedAt||new Date().toISOString());
        cloudMessage(moduleNoun()+'数据已下载到此设备；其他模块数据保持不变。')
      }catch(error){
        if(window.AppLogger)window.AppLogger.error('Cloud','downloadCloudState','Single-module download failed',{
          module,
          error
        });
        cloudMessage(error.message||'下载失败，请检查连接和数据库设置。')
      }
    }
    const SOURCE_MODULES=['plan','work','language','organize','results','future'];
  const ALL_MODULES=[...SOURCE_MODULES,'memo'];
    const MODULE_LABELS=Object.fromEntries(Object.entries(MODULE_TEXTS).map(([module,{name}])=>[module,name]));
    function validSyncTimestamp(value){
      return typeof value==='string'&&!Number.isNaN(Date.parse(value))?new Date(value).toISOString():null
    }
    function inferModuleSyncTimestamp(module){
      try{
        const raw=localStorage.getItem(MODULE_KEYS[module]);
        if(!raw)return null;
        const parsed=JSON.parse(raw),items=[
          ...(Array.isArray(parsed.plans)?parsed.plans:[]),
          ...(Array.isArray(parsed.trash)?parsed.trash:[])
        ];
        const times=[];
        for(const item of items){
          const record=item&&item.plan?item.plan:item;
          if(!record)continue;
          for(const key of ['updatedAt','createdAt','deletedAt','archivedAt','completedAt']){
            const value=validSyncTimestamp(record[key]);
            if(value)times.push(value)
          }
        }
        times.sort((a,b)=>Date.parse(b)-Date.parse(a));
        return times[0]||null
      }catch(error){return null}
    }
    function readLocalSyncMeta(){
      let saved={};
      try{saved=JSON.parse(localStorage.getItem(SYNC_META_KEY)||'{}')||{}}catch(error){}
      const modules={};
      for(const module of ALL_MODULES)modules[module]=validSyncTimestamp(saved.modules&&saved.modules[module])||
        inferModuleSyncTimestamp(module);
      return{schemaVersion:1,modules}
    }
    function writeLocalSyncMeta(meta){
      const modules={};
      for(const module of ALL_MODULES)modules[module]=validSyncTimestamp(meta&&meta.modules&&meta.modules[module]);
      localStorage.setItem(SYNC_META_KEY,JSON.stringify({schemaVersion:1,modules}))
    }
    function setLocalModuleSyncTime(module,timestamp){
      const meta=readLocalSyncMeta();
      meta.modules[module]=validSyncTimestamp(timestamp)||new Date().toISOString();
      writeLocalSyncMeta(meta);
      return meta
    }
    function cloudSyncMeta(data){
      const source=data&&data._syncMeta&&typeof data._syncMeta==='object'?data._syncMeta:{},
        hasModuleMap=source.modules&&typeof source.modules==='object',fallback=validSyncTimestamp(source.updatedAt),
        modules={};
      /* V10.36: planner_get_data rebuilds _syncMeta without memo; _clientSyncMeta keeps the times this app uploaded. */
      const client=data&&data._clientSyncMeta&&data._clientSyncMeta.modules&&
        typeof data._clientSyncMeta.modules==='object'?data._clientSyncMeta.modules:{};
      for(const module of ALL_MODULES)modules[module]=validSyncTimestamp(hasModuleMap?source.modules[module]:null)||
        validSyncTimestamp(client[module])||(hasModuleMap?null:fallback);
      return{updatedAt:fallback,modules}
    }
    function latestSyncTimestamp(modules){
      const values=Object.values(modules||{}).map(validSyncTimestamp).filter(Boolean);
      values.sort((a,b)=>Date.parse(b)-Date.parse(a));
      return values[0]||null
    }
    function formatSyncTimestamp(value){
      const time=validSyncTimestamp(value);
      return formatSyncTimestampValue(time,window.PlannerI18n.locale(),window.PlannerI18n.t('暂无可用时间'))
    }
    function confirmSync(action,scope,localMeta,remoteMeta){
      const localTime=scope==='all'?latestSyncTimestamp(localMeta.modules):localMeta.modules[scope],
        remoteTime=scope==='all'?latestSyncTimestamp(remoteMeta.modules):remoteMeta.modules[scope];
      let comparison;
      if(localTime&&remoteTime){
        comparison=Date.parse(localTime)>Date.parse(remoteTime)?window.PlannerI18n.t('本地数据较新')
          :Date.parse(localTime)<Date.parse(remoteTime)?window.PlannerI18n.t('云端数据较新')
            :window.PlannerI18n.t('本地与云端数据时间相同')
      }else comparison=window.PlannerI18n.t('至少一侧的数据更新时间无法确认，请谨慎判断新旧。');
      const range=scope==='all'?window.PlannerI18n.t('七个模块')
        :window.PlannerI18n.t('当前模块')+'：'+window.PlannerI18n.t(moduleNoun());
      const lines=[
        window.PlannerI18n.t('同步前数据检查')+'（'+range+'）',
        window.PlannerI18n.t('本地数据最新时间')+'：'+formatSyncTimestamp(localTime),
        window.PlannerI18n.t('云端数据最新时间')+'：'+formatSyncTimestamp(remoteTime),
        comparison,
        action==='upload'?window.PlannerI18n.t('上传将覆盖云端对应数据。'):window.PlannerI18n.t('下载将覆盖本地对应数据。'),
        action==='upload'?window.PlannerI18n.t('是否继续上传？'):window.PlannerI18n.t('是否继续下载？')
      ];
      return window.confirm(lines.join('\n'))
    }
    function assertCloudUnchanged(before,latest){
      const beforeMeta=cloudSyncMeta(before),latestMeta=cloudSyncMeta(latest);
      if(beforeMeta.updatedAt!==latestMeta.updatedAt||(!beforeMeta.updatedAt&&
        JSON.stringify(before)!==JSON.stringify(latest)))throw new Error(window.PlannerI18n.t('云端数据在确认期间发生变化，已取消本次同步。请重新点击操作并检查最新时间。'))
    }
    async function fetchCloudSnapshot(){
      return await supabaseRequest('/rest/v1/rpc/planner_get_data',{
        method:'POST',
        body:JSON.stringify({p_username:authSession().username,p_password:authSession().password})
      })
    }

    function moduleStateForCloud(module,raw){
      const parsed=safeState(raw,module);
      if(!parsed)throw new Error(MODULE_LABELS[module]+'数据格式无法识别。');
      if(module!=='plan')parsed.plans.forEach(plan=>{plan.period='daily';plan.cycleId=undefined});
      return parsed
    }
    function traceDataOperation(name,moduleName,operation){
      const logger=window.AppLogger,trace=logger?logger.start(moduleName||'Data',name,{operation:'data-integrity'}):null;
      const finish=value=>{if(trace)logger.end(trace,value===false?'NO_CHANGE':'SUCCESS');return value};
      const fail=error=>{if(trace)logger.fail(trace,error);throw error};
      try{
        const result=operation();
        return result&&typeof result.then==='function'?result.then(finish,fail):finish(result)
      }catch(error){return fail(error)}
    }
    function localModuleSnapshotCore(){
      const result={};
      for(const module of ALL_MODULES){
        let raw;
        try{raw=localStorage.getItem(MODULE_KEYS[module])}catch(error){
          throw new Error('无法读取本地'+MODULE_LABELS[module]+'数据。')
        }
        if(raw){
          let parsed;
          try{parsed=JSON.parse(raw)}catch(error){throw new Error(MODULE_LABELS[module]+'本地数据不是有效 JSON，未执行上传。')}
          result[module]=moduleStateForCloud(module,parsed)
        }else result[module]=emptyModuleState(module)
      }
      return result
    }
    function localModuleSnapshot(){
      return traceDataOperation('localModuleSnapshot','Data',()=>localModuleSnapshotCore())
    }
    function cloudSnapshotFromModules(modules,syncMeta){
      const payload={...modules.plan};
      payload.work=modules.work;
      payload.language=modules.language;
      payload.organizer=modules.organize;
      payload.results=modules.results;
      payload.future=modules.future;
      payload.memo=modules.memo;
      payload._memoMigrationVersion=1;
      payload._syncMeta={modules:{...(syncMeta&&syncMeta.modules||{})}};
      payload._clientSyncMeta={modules:{...(syncMeta&&syncMeta.modules||{})}};
      return payload
    }
    function validateWholeCloudSnapshotCore(data){
      if(!data||typeof data!=='object')throw new Error('云端尚无完整的模块数据，请先上传。');
      const sources={
        plan:data,
        work:data.work,
        language:data.language,
        organize:data.organizer,
        results:data.results,
        future:data.future,
        memo:data.memo
      };
      const result={};
      for(const module of ALL_MODULES){
        if(!sources[module]){
          if(['results','future','memo'].includes(module)){result[module]=emptyModuleState(module);continue}
          throw new Error('云端缺少「'+MODULE_LABELS[module]+'」分区；为保护本地数据，已取消整体下载。')
        }
        result[module]=moduleStateForCloud(module,sources[module])
      }
      return result
    }
    // A-004: an older whole-cloud snapshot may lack the optional results/future/memo partitions. On whole download,
    // keep the local data and local sync time for those modules instead of overwriting them with empty states.
    function keepLocalForMissingPartitions(data,modules,meta,local,localMeta){
      const kept=[];
      for(const module of ['results','future','memo']){
        if(data[module])continue;
        modules[module]=local[module];
        meta.modules[module]=localMeta.modules[module];
        kept.push(module)
      }
      return kept
    }
    function validateWholeCloudSnapshot(data){
      return traceDataOperation('validateWholeCloudSnapshot','Cloud',()=>validateWholeCloudSnapshotCore(data))
    }
    function persistWholeLocalSnapshotCore(modules,syncMeta){
      const before={};
      for(const module of ALL_MODULES){const key=MODULE_KEYS[module];before[key]=localStorage.getItem(key)}
      before[SYNC_META_KEY]=localStorage.getItem(SYNC_META_KEY);
      before[MEMO_MIGRATION_KEY]=localStorage.getItem(MEMO_MIGRATION_KEY);
      try{
        for(const module of ALL_MODULES)localStorage.setItem(MODULE_KEYS[module],JSON.stringify(modules[module]));
        const normalized={schemaVersion:1,modules:{}};
        for(const module of ALL_MODULES)normalized.modules[module]=validSyncTimestamp(syncMeta&&syncMeta.modules&&
          syncMeta.modules[module])||new Date().toISOString();
        writeLocalSyncMeta(normalized);
        localStorage.setItem(MEMO_MIGRATION_KEY,'1');
        storageBlockedModules.clear();
        $('storage-error').classList.remove('show');
        return true
      }catch(error){
        for(const key of Object.keys(before)){
          try{if(before[key]===null)localStorage.removeItem(key);else localStorage.setItem(key,before[key])}catch(rollbackError){}
        }
        throw new Error('本地整体写入失败。系统已尝试恢复写入前的数据，请检查浏览器存储空间后重试。')
      }
    }
    function persistWholeLocalSnapshot(modules,syncMeta){
      return traceDataOperation('persistWholeLocalSnapshot','Data',()=>persistWholeLocalSnapshotCore(modules,syncMeta))
    }
    async function uploadAllCloudState(){
      const buttons=['sync-all-upload','sync-all-download'];
      if(!authSession()){allCloudMessage('请重新登录。');return}
      buttons.forEach(id=>$(id).disabled=true);
      try{
        allCloudMessage('正在读取并检查七个模块的时间…');
        const modules=localModuleSnapshot(),localMeta=readLocalSyncMeta();
        let remote=await fetchCloudSnapshot();
        const remoteMeta=cloudSyncMeta(remote);
        if(!confirmSync('upload','all',localMeta,remoteMeta)){clearAllCloudMessage();return;}
        const latest=await fetchCloudSnapshot();
        assertCloudUnchanged(remote,latest);
        remote=latest;
        const moduleTimes={};
        for(const module of ALL_MODULES)moduleTimes[module]=localMeta.modules[module]||new Date().toISOString();
        const payload=cloudSnapshotFromModules(modules,{modules:moduleTimes});
        allCloudMessage('正在整体上传七个模块…');
        const ok=await supabaseRequest('/rest/v1/rpc/planner_put_data',{
          method:'POST',
          body:JSON.stringify({p_username:authSession().username,p_password:authSession().password,p_data:payload})
        });
        if(ok!==true)throw new Error('云端未接受整体数据。');
        writeLocalSyncMeta({schemaVersion:1,modules:moduleTimes});
        allCloudMessage('整体上传成功：计划、工作、外语任务、整理、成绩、未来、备忘七个模块均已提交。');
        $('sync-all-status').textContent='整体上传成功 · '+new Date().toLocaleString()
      }catch(error){
        if(window.AppLogger)window.AppLogger.error('Cloud','uploadAllCloudState','Whole-cloud upload failed',{error});
        allCloudMessage(error.message||'整体上传失败。')
      }finally{buttons.forEach(id=>$(id).disabled=!authSession())}
    }
    async function downloadAllCloudState(){
      const buttons=['sync-all-upload','sync-all-download'];
      if(!authSession()){allCloudMessage('请重新登录。');return}
      buttons.forEach(id=>$(id).disabled=true);
      try{
        allCloudMessage('正在读取并检查云端七个模块…');
        let data=await fetchCloudSnapshot();
        const modules=validateWholeCloudSnapshot(data),localModules=localModuleSnapshot(),localMeta=readLocalSyncMeta(),
          remoteMeta=cloudSyncMeta(data);
        if(!confirmSync('download','all',localMeta,remoteMeta)){clearAllCloudMessage();return;}
        const latest=await fetchCloudSnapshot();
        assertCloudUnchanged(data,latest);
        data=latest;
        const latestModules=validateWholeCloudSnapshot(data),latestMeta=cloudSyncMeta(data),
          kept=keepLocalForMissingPartitions(data,latestModules,latestMeta,localModuleSnapshot(),readLocalSyncMeta());
        const counts=ALL_MODULES.map(m=>MODULE_LABELS[m]+' '+latestModules[m].plans.length+' 条').join('；');
        allCloudMessage('正在安全恢复七个模块…');
        persistWholeLocalSnapshot(latestModules,latestMeta);
        moduleCache={plan:null,work:null,language:null,organize:null,results:null,future:null,memo:null};
        state=cloneState(latestModules[activeModule]);
        moduleCache[activeModule]=cloneState(state);
        undoSnapshot=null;
        refresh();
        allCloudMessage(kept.length?'整体下载成功：云端快照没有「'+kept.map(m=>MODULE_LABELS[m]).join('、')+
          '」分区，这些模块保留了本机数据；其他模块已用云端数据覆盖。':'整体下载成功：七个模块已分别完整覆盖本地对应数据。');
        $('sync-all-status').textContent='整体下载成功 · '+new Date().toLocaleString()
      }catch(error){
        if(window.AppLogger)window.AppLogger.error('Cloud','downloadAllCloudState','Whole-cloud download or rollback failed',{
          error
        });
        allCloudMessage(error.message||'整体下载失败；本地数据未主动清空。')
      }finally{buttons.forEach(id=>$(id).disabled=!authSession())}
    }
    function formatDueAt(value){return formatDueAtValue(value,window.PlannerI18n.locale())}
    // Modules that are not on screen are read from storage again, so the latest saved data is updated.
    function takeDuePlansInBackground(module){
      if(storageBlockedModules.has(module))return [];
      let stored=null;
      try{stored=safeState(JSON.parse(localStorage.getItem(MODULE_KEYS[module])),module)}catch(error){}
      if(!stored)return [];
      try{
        const due=takeDuePlans(stored,module);
        if(!due.length)return due;
        const meta=readLocalSyncMeta();
        meta.modules[module]=new Date().toISOString();
        localStorage.setItem(MODULE_KEYS[module],JSON.stringify(stored));
        writeLocalSyncMeta(meta);
        if(moduleCache[module])moduleCache[module]=stored;
        return due;
      }catch(error){report(error,'reminder');return []}
    }
    function showReminder(item){
      try{
        const notification=new Notification(window.PlannerI18n.t('慢慢计划 · 计划提醒'),{
          body:`${item.title} · ${formatDueAt(item.dueAt)}`,
          tag:`planner-${item.id}`
        });
        notification.onclick=()=>{window.focus();notification.close()};
      }catch(error){showStorageError('无法显示通知。请检查浏览器通知权限。')}
    }
    function notifyDuePlans(){
      if(!('Notification'in window)||Notification.permission!=='granted')return;
      const next=cloneState(),due=takeDuePlans(next,activeModule);
      if(due.length){if(save(next))state=next;else due.length=0}
      for(const module of ALL_MODULES)if(module!==activeModule)due.push(...takeDuePlansInBackground(module));
      due.forEach(showReminder);
    }
    function safeState(raw,module=activeModule){
      return window.PlannerDomain.normalizeState(raw,{defaults:getDefaultCategories(module),validPeriods:VALID_PERIODS})
    }
    function safePlannerCloudState(raw){return safeState(raw,'plan')}
    const load=traced('load',()=>activeModule,()=>{
      try{
        const raw=localStorage.getItem(moduleStorageKey());
        if(raw){
          const parsed=safeState(JSON.parse(raw),activeModule);
          if(parsed){state=parsed;storageBlockedModules.delete(activeModule)}else{
            state=emptyModuleState(activeModule);
            storageBlockedModules.add(activeModule);
            report(new Error('Unrecognised local data: '+activeModule),'load');
            showStorageError('本地数据格式无法识别。原始数据已保留；导入有效备份前，当前模块禁止修改和同步。')
          }
        }else{state=emptyModuleState(activeModule);storageBlockedModules.delete(activeModule)}
      }catch(e){
        state=emptyModuleState(activeModule);
        storageBlockedModules.add(activeModule);
        report(e,'load');
        showStorageError('无法读取浏览器本地数据。原始数据已保留；恢复前禁止修改和同步。')
      }
    });
    const loadModuleState=traced('loadModuleState',()=>activeModule,(module)=>{
      let result=emptyModuleState(module);
      try{
        const raw=localStorage.getItem(MODULE_KEYS[module]||KEY);
        if(raw){
          const parsed=safeState(JSON.parse(raw),module);
          if(parsed){result=parsed;storageBlockedModules.delete(module)}else{
            storageBlockedModules.add(module);
            report(new Error('Unrecognised local data: '+module),'load');
            showStorageError('本地数据格式无法识别；原始数据已保留，导入有效备份前禁止修改和同步。')
          }
        }else storageBlockedModules.delete(module)
      }catch(error){
        storageBlockedModules.add(module);
        report(error,'load');
        showStorageError('无法读取本地数据；原始数据已保留，恢复前禁止修改和同步。')
      }
      return result
    });
    function buildPlanCategoryMigration(source){
      const next=JSON.parse(JSON.stringify(source));
      const hadWorkCategory=next.categories.includes('工作')||next.plans.some(plan=>plan.category==='工作')||
        next.trash.some(item=>item.plan?.category==='工作');
      const hadUncategorized=next.categories.includes('未分类');
      if(!hadWorkCategory&&hadUncategorized)return{state:next,changed:false};
      next.categories=next.categories.filter(category=>category!=='工作');
      if(!next.categories.includes('未分类'))next.categories.push('未分类');
      for(const plan of next.plans)if(plan.category==='工作')plan.category='未分类';
      for(const item of next.trash)if(item.plan?.category==='工作')item.plan.category='未分类';
      return{state:next,changed:true};
    }
    function migrateLegacyPlanWorkCategory(){
      if(activeModule!=='plan')return;
      const migration=buildPlanCategoryMigration(state);
      if(!migration.changed)return;
      if(save(migration.state)){state=migration.state;moduleCache.plan=cloneState(migration.state)}
      else showStorageError('计划分类迁移未能保存；原数据保持不变，请检查存储空间后重试。');
    }
    const switchModule = traced('switchModule', () => activeModule, module => {
      window.PlannerLearningMeetings?.closeWorkspace();
      if (module === activeModule) return;
      moduleCache[activeModule] = cloneState();
      activeModule = module;
      try { localStorage.setItem(ACTIVE_MODULE_KEY, module); } catch (error) { /* the partition is only not remembered */ }
      state = moduleCache[module] ? cloneState(moduleCache[module]) : loadModuleState(module);
      moduleCache[module] = cloneState();
      undoSnapshot = null;
      list.reset();
      migrateLegacyPlanWorkCategory();
      expireRandomPlans();
      cleanExpiredTrash();
      if (storageBlockedModules.has(module)) showStorageError('当前模块的本地数据异常，已锁定写入。请先导入有效备份恢复数据。');
      else $('storage-error').classList.remove('show');
      showModule(planner);
      showGreeting(planner);
      refresh();
      updateCloudUI();
    });
    
    const save=traced('save',()=>activeModule,(nextState=state,options={})=>{
      if(storageBlockedModules.has(activeModule)&&options.recovery!==true){
        showStorageError('当前模块的本地数据异常，已锁定写入。请先导入有效备份恢复数据。');
        return false
      }
      let metaBefore=null;
      try{
        metaBefore=localStorage.getItem(SYNC_META_KEY);
        const meta=readLocalSyncMeta();
        meta.modules[activeModule]=new Date().toISOString();
        writeLocalSyncMeta(meta);
        localStorage.setItem(moduleStorageKey(),JSON.stringify(nextState));
        storageBlockedModules.delete(activeModule);
        if(options.recovery===true)$('storage-error').classList.remove('show');
        return true
      }catch(e){
        try{
          if(metaBefore===null)localStorage.removeItem(SYNC_META_KEY);else localStorage.setItem(SYNC_META_KEY,metaBefore)
        }catch(rollbackError){}
        report(e,'save');
        showStorageError('保存失败：浏览器存储空间不可用。请检查浏览器设置。');
        return false
      }
    });
    function expireRandomPlans() {
      const expired = activeModule === 'plan' ? getExpiredRandomPlans(state.plans) : [];
      if (!expired.length) return;
      commitState(next => {
        next.plans = next.plans.filter(plan => !expired.some(({ id }) => id === plan.id));
        for (const { id } of expired) next.completions = removePlanCompletions(next.completions, id);
      });
    }
    function fullBackupModuleSnapshot(){
      const result={};
      for(const module of ALL_MODULES){
        let raw;
        try{raw=localStorage.getItem(MODULE_KEYS[module])}catch(error){
          throw new Error('无法读取本地'+MODULE_LABELS[module]+'数据，整体导出已取消。')
        }
        if(raw){
          let parsed;
          try{parsed=JSON.parse(raw)}catch(error){throw new Error(MODULE_LABELS[module]+'本地数据不是有效 JSON，整体导出已取消。')}
          result[module]=safeState(parsed,module);
          if(!result[module])throw new Error(MODULE_LABELS[module]+'本地数据结构无法识别，整体导出已取消。')
        }else result[module]=emptyModuleState(module)
      }
      return result
    }

    function showStorageError(message){const el=$('storage-error');el.textContent=message;el.classList.add('show')}
    function cloneState(source=state){return JSON.parse(JSON.stringify(source))}
    // The only way to change plans, categories and trash: `change` edits a copy, which replaces the state once it is saved.
    // options: undoLabel (offers undo), message and values (shown when saved), recovery (writes a locked partition).
    const commitState = traced((change, options) => options?.undoLabel || 'commitState', () => activeModule, (change, { undoLabel: label = '', message = '', values, recovery = false } = {}) => {
      const previous = state, next = cloneState();
      try { change(next); } catch (error) {
        showStorageError(error.message);
        return false;
      }
      if (!save(next, { recovery })) return false;
      state = next;
      moduleCache[activeModule] = cloneState();
      undoSnapshot = label ? previous : null;
      undoLabel = label;
      refresh();
      if (message) notify(message, values);
      return true;
    });
    function replaceState(imported, message) {
      if (!commitState(next => { Object.assign(next, imported); }, { recovery: true, message })) return false;
      migrateLegacyPlanWorkCategory();
      refresh();
      return true;
    }
    function refresh() {
      categories.render(); // first: the list uses the chosen category
      list.render();
      trash.render();
    }
    // Shows a message for five seconds, with the undo button while the last change can be undone.
    function notify(message, values) {
      const notice = $('notice');
      $('notice-text').textContent = planner.text(message, values);
      $('notice-undo').hidden = !undoSnapshot;
      notice.classList.add('show');
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => {
        notice.classList.remove('show');
        undoSnapshot = null;
      }, NOTICE_TIME);
    }
    const undoLastAction = traced('undoLastAction', () => activeModule, () => {
      if (!undoSnapshot || !save(undoSnapshot)) return false;
      state = undoSnapshot;
      moduleCache[activeModule] = cloneState();
      undoSnapshot = null;
      refresh();
      notify('已撤销：{label}', { label: planner.text(undoLabel) });
      return true;
    });
    function cleanExpiredTrash() {
      if (cleanExpiredTrashRules(state.trash).length < state.trash.length) commitState(next => {
        next.trash = cleanExpiredTrashRules(next.trash);
      });
    }
    // Moves a plan to another partition; `draft` is the new entry. Returns the reason when nothing was moved.
    function movePlanToModule(planId,targetModule,draft){
      const targetKey=MODULE_KEYS[targetModule],now=draft.createdAt;
      const sourcePlan=state.plans.find(plan=>plan.id===planId);
      const moveFailed=message=>{showStorageError(message);return message};
      if(!sourcePlan)return moveFailed('要移动的计划已不存在，请刷新后重试。');
      // Always read the stored destination again: the cache holds an empty state when that data is unreadable.
      let previousRaw=null,previousMeta=null,destination=null,written=false;
      // Restores each key on its own, so one failure does not leave the other changed.
      const rollback=()=>{
        let restored=true;
        for(const [key,value] of [[SYNC_META_KEY,previousMeta],[targetKey,previousRaw]]){
          try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch(rollbackError){
            restored=false
          }
        }
        return restored
      };
      try{
        previousRaw=localStorage.getItem(targetKey);
        previousMeta=localStorage.getItem(SYNC_META_KEY);
        let stored=emptyModuleState(targetModule);
        if(previousRaw!==null){try{stored=JSON.parse(previousRaw)}catch(parseError){stored=null}}
        const parsed=safeState(stored,targetModule);
        if(!parsed){storageBlockedModules.add(targetModule);throw new Error('目标模块的数据格式无法识别；为避免覆盖，移动已取消。')}
        const moved={
          ...draft,
          category:parsed.categories[0]||MODULE_CATEGORIES[targetModule][0],
          createdAt:sourcePlan.createdAt||now
        };
        // Append to the stored object itself so fields this version does not know are kept.
        const nextStored={...stored,plans:[...stored.plans,moved]};
        destination=safeState(nextStored,targetModule);
        const meta=readLocalSyncMeta();
        meta.modules[targetModule]=now;
        written=true;
        writeLocalSyncMeta(meta);
        localStorage.setItem(targetKey,JSON.stringify(nextStored));
      }catch(error){
        if(written)rollback();
        return moveFailed(error.message||'目标模块保存失败，原计划保持不变。');
      }
      const ok=commitState(next=>{
        const index=next.plans.findIndex(plan=>plan.id===planId);
        if(index<0)throw new Error('要移动的计划已不存在；目标模块未完成移动。');
        const moving=next.plans[index];
        next.completions=updateCompletion(next.completions,completionKey(moving),false);
        next.plans.splice(index,1);
      },{message:'计划已移动到目标模块'});
      if(!ok){
        return moveFailed(rollback()?'保存失败：浏览器存储空间不可用。请检查浏览器设置。':'计划未能从原模块删除；请检查目标模块是否出现重复记录。');
      }
      storageBlockedModules.delete(targetModule);
      moduleCache[targetModule]=cloneState(destination);
      return '';
    }
    // ---------- What the screens may use ----------
    const planner = {
      get module() { return activeModule; },
      get state() { return state; }, // read only; changed through commit()
      isDone: plan => isCompleted(state.completions, completionKey(plan)),
      commit: commitState, replaceState, cleanTrash: cleanExpiredTrash, movePlan: movePlanToModule,
      normalize: raw => safeState(raw),
      isLocked: () => storageBlockedModules.has(activeModule),
      readAll: () => Object.fromEntries(ALL_MODULES.map(module => [
        module,
        module === activeModule ? cloneState() : loadModuleState(module)
      ])),
      readAllForBackup: fullBackupModuleSnapshot, // throws when a partition cannot be read completely
      openModule(module, data) {
        if (module !== activeModule) moduleCache[module] = data;
        switchModule(module);
      },
      // Texts: '计划' becomes the noun of the open partition, {name} the value with this name.
      locale: () => window.PlannerI18n.locale(),
      t: value => window.PlannerI18n.t(value),
      text: (template, values) => fill(window.PlannerI18n.t(formatModuleText(template, activeModule)), values),
      ask: (template, values) => window.confirm(planner.text(template, values)),
      notify, showError: showStorageError
    };
    const list = createPlannerList(planner, {
      edit: plan => editor.open(plan),
      archive: plan => trash.archive(plan),
      remove: plan => trash.remove(plan)
    });
    const trash = createPlannerTrash(planner, list);
    const editor = createPlannerEditor(planner, list);
    const categories = createPlannerCategories(planner);
    const backup = createPlannerBackup(planner);

    const gate=$('access-gate'),appShell=()=>plannerRoot||$('app-shell');
    // Entry gate: overall sync delegation and the sign-in form.
    function bindEntryActions(){
    // Use document-level delegation so the overall sync actions still work if their panel is re-rendered.
document.addEventListener('click',event=>{
      const button=event.target instanceof Element?event.target.closest('#sync-all-upload, #sync-all-download'):null;
      if(!button)return;
      event.preventDefault();
      if(button.dataset.syncRunning==='true')return;
      button.dataset.syncRunning='true';
      const action=button.id==='sync-all-upload'?'upload':'download';
      allCloudMessage(action==='upload'?'已收到整体上传点击，正在启动…':'已收到整体下载点击，正在启动…');
      const task=action==='upload'?uploadAllCloudState():downloadAllCloudState();
      Promise.resolve(task).catch(error=>allCloudMessage(error?.message||'整体同步启动失败。')).finally(()=>{
        delete button.dataset.syncRunning
      });
    });
    // Authenticate at the entry gate so workspace sync is ready immediately after entry.
// The password field of the sign-in that is being checked. Closing its form removes the field,
    // so an answer that arrives afterwards is ignored and the user stays signed out.
    let checkingField=null;
    $('access-form')?.addEventListener('submit',async event=>{
      event.preventDefault();
      const passwordField=$('gate-password');
      if(checkingField===passwordField)return;
      checkingField=passwordField;
      entryDiagnostic('login-submit',{isTrusted:event.isTrusted,submitterId:event.submitter?.id||null});
      const username=$('gate-username').value.trim(),password=$('gate-password').value;
      try{
        const url=$('gate-url').value.trim().replace(/\/$/,''),key=$('gate-key').value.trim();
        if(!username||!password)throw new Error('请填写数据库用户名和密码。');
        if(!/^https:\/\//i.test(url)||!key)throw new Error('请填写 Supabase 项目 URL 和公开客户端 key。');
        entryDiagnostic('login-rpc-start',{
          urlPresent:Boolean(url),
          keyPresent:Boolean(key),
          usernamePresent:Boolean(username)
        });
        cloudConfig={url,key};
      $('sync-url').value=url;
      $('sync-key').value=key;
      cloudSettingsSaved();
      $('access-error').textContent='正在验证…';
        const ok=await supabaseRequest('/rest/v1/rpc/planner_login',{
          method:'POST',
          body:JSON.stringify({p_username:username,p_password:password})
        });
        if(!passwordField.isConnected)return;
        if(ok!==true)throw new Error('用户名或密码不正确。');
        entryDiagnostic('login-rpc-success');
        window.PlannerAuth.signIn({username,password});$('access-error').textContent='';$('gate-password').value='';
        updateCloudUI();
        entryDiagnostic('dispatch-cloud-authenticated');
        window.PlannerAuth.announceSignedIn();
      }catch(error){
        entryDiagnostic('login-rpc-failed',{errorName:error?.name||'Error'});
        if(!passwordField.isConnected)return;
        $('access-error').textContent=error.message||'登录失败，请检查网络和项目设置。';passwordField.value='';passwordField.focus();
      }finally{
        if(checkingField===passwordField)checkingField=null;
      }
    });
    }
    // Partition buttons; bound before data is loaded so a data error cannot disable navigation.
    function bindModuleSwitch(){
    // Bind core controls before loading/rendering local data so a data error cannot disable navigation.
for(const moduleName of Object.keys(MODULE_KEYS))$('module-'+moduleName)?.addEventListener('click',()=>switchModule(moduleName));
    }
    // Give the host auth context the Supabase config provider.
    function connectCloudConfig(){
    window.PlannerAuth.setConfigProvider(getCloudConfig);
    }
    // Per-module cloud upload and download.
    function bindCloudSyncButtons(){
    // Bind cloud sync actions before the remaining page initialization. A later UI/render error must not leave visible sync buttons inert.
$('sync-upload')?.addEventListener('click',uploadCloudState);
    $('sync-download')?.addEventListener('click',downloadCloudState);
    }
    // Closing the dialog removes the password field; an answer that arrives afterwards is ignored.
    async function signInFromSyncDialog(){
      const passwordField=$('sync-password');
      try{
        const username=$('sync-username').value.trim(),password=passwordField.value,
          url=$('sync-url').value.trim().replace(/\/$/,''),key=$('sync-key').value.trim();
        if(!username||!password)throw new Error('请填写数据库用户名和密码。');
        if(!/^https:\/\//i.test(url)||!key)throw new Error('请填写 Supabase 项目 URL 和公开客户端 key。');
        cloudConfig={url,key};cloudSettingsSaved();
        const ok=await supabaseRequest('/rest/v1/rpc/planner_login',{
          method:'POST',
          body:JSON.stringify({p_username:username,p_password:password})
        });
        if(!passwordField.isConnected)return;
        if(ok!==true)throw new Error('用户名或密码不正确。');
        window.PlannerAuth.signIn({username,password});passwordField.value='';cloudMessage('云端账号登录成功。');updateCloudUI();
      }catch(error){
        if(!passwordField.isConnected)return;
        cloudMessage(error.message||'云端登录失败。');passwordField.value='';
      }
    }
    // Cloud account dialog, sign-in and sign-out.
    function bindCloudAccount(){
    $('cloud-account').addEventListener('click',()=>{$('sync-dialog').showModal();updateCloudUI()});
    $('open-cloud-account').addEventListener('click',()=>{$('sync-dialog').showModal();updateCloudUI()});
    $('sync-login').addEventListener('click',signInFromSyncDialog);
    $('sync-close').addEventListener('click',()=>$('sync-dialog').close());
    $('sync-done').addEventListener('click',()=>$('sync-dialog').close());
    $('sync-save-config').addEventListener('click',()=>{
      try{getCloudConfig();cloudMessage('Supabase 连接设置已保存。')}catch(error){cloudMessage(error.message)}
    });
    $('sync-logout').addEventListener('click',event=>{
      entryDiagnostic('logout-click',{
        isTrusted:event.isTrusted,
        targetId:event.target instanceof Element?(event.target.id||event.target.tagName.toLowerCase()):null,
        currentTargetId:event.currentTarget?.id||null
      });
      window.PlannerAuth.signOut();
    $('sync-dialog').close();
    appShell().hidden=true;
    gate.hidden=false;
    const syncPassword=$('sync-password');
    if(syncPassword)syncPassword.value='';
    const gatePassword=$('gate-password');
    if(gatePassword)gatePassword.value='';
    window.PlannerCredentialFields?.clearSyncPasswordField();
    updateCloudUI();
      entryDiagnostic('logout-ui-reset');
      window.PlannerAuth.announceSignedOut();
    });
    }
    function startPlanner(ctx){
      if(ctx&&ctx.root)plannerRoot=ctx.root;if(ctx&&typeof ctx.reportError==='function')reportError=ctx.reportError;
      registerPlannerTexts();
      bindEntryActions();bindModuleSwitch();connectCloudConfig();bindCloudSyncButtons();bindCloudAccount();
      $('notice-undo').addEventListener('click',undoLastAction);
      for(const screen of [list,editor,trash,categories,backup])screen.start();
      boot();
    }
    function showAll() {
      showModule(planner);
      showGreeting(planner);
      refresh();
      updateCloudUI();
    }
    function readActiveModule() {
      try {
        const saved = localStorage.getItem(ACTIVE_MODULE_KEY);
        if (Object.hasOwn(MODULE_KEYS, saved || '')) activeModule = saved;
      } catch (error) { /* starts with the plan partition */ }
    }
    // The plan partition is migrated at every start, also when another partition is opened.
    function migratePlanPartition() {
      const opened = activeModule;
      activeModule = 'plan';
      load();
      migrateLegacyPlanWorkCategory();
      if (opened === 'plan') return;
      activeModule = opened;
      load();
    }
    // The list is only built again when a new day resets the plans, so an open control is not interrupted.
    let shownDay = periodKey('daily');
    function everyMinute() {
      expireRandomPlans();
      cleanExpiredTrash();
      showGreeting(planner);
      notifyDuePlans();
      if (shownDay === periodKey('daily')) return;
      shownDay = periodKey('daily');
      refresh();
    }
    function boot() {
    const loggerBootTrace=window.AppLogger?window.AppLogger.start('System','app.initialize',{phase:'startup'}):null;
    if(window.AppLogger)window.AppLogger.init({appVersion:APP_VERSION}).then(result=>{
      if(loggerBootTrace)window.AppLogger.end(loggerBootTrace,result.ok?'SUCCESS':'DEGRADED',{storage:result.storage});
      if(!result.ok)window.AppLogger.warn('System','AppLogger.init','Persistent log storage unavailable; temporary memory fallback active',result.error)
    });
      readCloudSettings();
      if(window.PlannerHealthCheck)window.PlannerHealthCheck.init({
        appVersion:APP_VERSION,
        moduleKeys:MODULE_KEYS,
        moduleLabels:MODULE_LABELS,
        hasCloudSession:()=>Boolean(authSession()),
        checkSupabase:async()=>{
          if(!authSession())throw new Error('尚未登录 Supabase。');
          const data=await supabaseRequest('/rest/v1/rpc/planner_get_data',{
            method:'POST',
            body:JSON.stringify({p_username:authSession().username,p_password:authSession().password})
          });
          return{hasSnapshot:Boolean(data)}
        }
      });
      readActiveModule();
      migratePlanPartition();
      moduleCache[activeModule] = cloneState();
      expireRandomPlans();
      cleanExpiredTrash();
      showAll();
      notifyDuePlans();
      window.addEventListener('planner-language-change', showAll);
      window.setInterval(everyMinute, MINUTE);
    }
    if(window.PlannerModules)window.PlannerModules.register({
      id:'planner',
      name:'慢慢计划',
      owner:'项目所有者',
      mount:'#app-shell',
      startNow:true,
      init:startPlanner
    });else startPlanner();
  })();
  