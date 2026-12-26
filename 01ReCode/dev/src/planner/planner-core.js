import { formatDueAt as formatDueAtValue, formatDateTime as formatDateTimeValue, formatSyncTimestamp as formatSyncTimestampValue, formatLocalDate, formatCalendarDate, normalizeVersionDisplay, parseReleaseHistory, getPlannerGreeting, getModuleNoun, getModuleRecordLabel, formatModuleText } from './planner-formatters.js';
import { escapeHtml } from '../platform/shared/html.js';

// Recode development copy of the Planner host core.
// Source baseline: read-only formal file src/planner/planner-core.js.
// Only dev-host integration differs: runtime VERSION resolves to the repository root and
// service-worker registration is disabled so this preview cannot control the formal app cache.

  (()=>{
    'use strict';
    const KEY='personal-planner:v1',WORK_KEY='personal-work:v1',LANGUAGE_KEY='personal-language:v1',ORGANIZE_KEY='personal-organizer:v1',RESULTS_KEY='personal-results:v1',FUTURE_KEY='personal-future:v1',MEMO_KEY='personal-memo:v1',MEMO_MIGRATION_KEY='personal-planner:memo-migration:v1',ACTIVE_MODULE_KEY='personal-planner:active-module:v1',THEME_KEY='personal-planner:theme:v1',SYNC_META_KEY='personal-planner:sync-meta:v1',APP_VERSION='V10.73.35_documentation_alignment',MAX_BACKUP_BYTES=2*1024*1024,SORT_KEY='personal-planner:sort-mode:v1',CONFIG_KEY='personal-planner:supabase-config:v1',SESSION_KEY='personal-planner:supabase-session:v1';
    const {MODULE_CATEGORIES,getDefaultCategories,PERIODS,RANDOM_BASE,GLOBAL_SEARCH_PERIODS,VALID_PERIODS,periodKey,completionKey:getCompletionKey,isCompleted,updateCompletion,getPlanCompletions,removePlanCompletions,movePlansToTrash,restoreTrashEntry,restoreTrashEntries,removeTrashItems,cleanExpiredTrash:cleanExpiredTrashRules,getArchivedPlans,updatePlanArchive,getPlanList,getProgressStats,getPagination,getPriorityDistribution,findFirstPriorityPeriod,findGlobalSearchMatch,getActiveTabPlans,getCompletedTabPlans,getExpiredRandomPlans,countCategoryUsage,validPriority,validDueAt,takeDuePlans,normalizeReferenceUrl,normalizePlan}=window.PlannerDomain;const MODULE_KEYS={plan:KEY,work:WORK_KEY,language:LANGUAGE_KEY,organize:ORGANIZE_KEY,results:RESULTS_KEY,future:FUTURE_KEY,memo:MEMO_KEY},CLOUD_PARTITIONS={plan:null,work:'work',language:'language',organize:'organizer',results:'results',future:'future',memo:'memo'};let activeModule='plan',moduleCache={plan:null,work:null,language:null,organize:null,results:null,future:null,memo:null};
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
    function updateThemeButtonLabel(){const label=document.documentElement.dataset.theme==='dark'?'切换到白色主题':'切换到黑色主题';const translated=window.PlannerI18n?.t?window.PlannerI18n.t(label):label;$('theme-toggle').textContent=translated;$('theme-toggle').setAttribute('aria-label',translated)}
    function applyTheme(next){const selected=next==='light'?'light':'dark';document.documentElement.dataset.theme=selected;const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=selected==='dark'?'#11161e':'#f7f8fc';updateThemeButtonLabel()}
    function initTheme(){let selected='dark';try{const saved=localStorage.getItem(THEME_KEY);if(saved==='light'||saved==='dark')selected=saved}catch(e){}applyTheme(selected);$('theme-toggle').addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme(next);try{localStorage.setItem(THEME_KEY,next)}catch(e){}});window.addEventListener('planner-language-change',updateThemeButtonLabel)}const moduleStorageKey=()=>MODULE_KEYS[activeModule]||KEY;const moduleNoun=()=>getModuleNoun(activeModule);const moduleRecordLabel=()=>getModuleRecordLabel(activeModule);const moduleText=value=>formatModuleText(value,activeModule);const askConfirm=message=>window.confirm(moduleText(message));const emptyModuleState=module=>({schemaVersion:1,categories:getDefaultCategories(module),plans:[],completions:{},trash:[]});
    const list=$('task-list'), dialog=$('plan-dialog'), form=$('plan-form');
    let activePeriod='daily', activeSearchQuery='', editingId=null, selectedPriority=1, state={schemaVersion:1,categories:getDefaultCategories('plan'),plans:[],completions:{},trash:[]}, noticeTimer, undoSnapshot=null, undoLabel='', cloudConfig={url:'https://kopvznygsqsheibsjjvv.supabase.co',key:''};function authSession(){return window.PlannerAuth.getSession()}
    const storageBlockedModules=new Set();
    const PAGE_SIZE=10,activePages=Object.create(null);const paginationKey=()=>`${activeModule}:${activeModule==='plan'?activePeriod:'list'}:${$('category-filter')?.value||'all'}`;const resetActivePage=()=>{activePages[paginationKey()]=1};


    const completionKey=plan=>getCompletionKey(activeModule,plan);const sourceCompletionKey=(module,plan)=>getCompletionKey(module,plan);
    function readCloudSettings(){try{const saved=JSON.parse(localStorage.getItem(CONFIG_KEY)||'null');if(saved&&typeof saved.url==='string'&&typeof saved.key==='string')cloudConfig={url:saved.url.replace(/\/$/,''),key:saved.key}}catch(error){}if($('gate-url'))$('gate-url').value=cloudConfig.url;if($('gate-key'))$('gate-key').value=cloudConfig.key;$('sync-url').value=cloudConfig.url;$('sync-key').value=cloudConfig.key}
    function cloudSettingsSaved(){try{localStorage.setItem(CONFIG_KEY,JSON.stringify(cloudConfig));return true}catch(error){return false}}
    function cloudMessage(message){$('sync-message').textContent=message;$('sync-panel-message').textContent=message;$('sync-status').textContent=message}function allCloudMessage(message){$('sync-all-message').textContent=message;$('sync-all-status').textContent=message}function clearCloudMessage(){cloudMessage('')}function clearAllCloudMessage(){allCloudMessage('')}
    function updateCloudUI(){const signedIn=Boolean(authSession()&&authSession().username);$('sync-copy').textContent=signedIn?'已登录：'+authSession().username:'登录 Supabase 后，可独立同步'+moduleNoun()+'数据';$('sync-status').textContent=signedIn?'已连接，可选择上传或下载':'尚未连接';['sync-upload','sync-download','sync-all-upload','sync-all-download'].forEach(id=>$(id).disabled=!signedIn);$('sync-url').value=cloudConfig.url;$('sync-key').value=cloudConfig.key;$('sync-all-copy').textContent=signedIn?'已登录：'+authSession().username+' · 六模块整体同步':'六模块整体云端同步';$('sync-all-status').textContent='计划 · 工作 · 外语学习 · 整理 · 成绩 · 未来'}
    function getCloudConfig(){const url=$('sync-url').value.trim().replace(/\/$/,'');const key=$('sync-key').value.trim();if(!/^https:\/\//i.test(url)||!key)throw new Error('请填写有效的 Supabase 项目 URL 和公开客户端 key。');cloudConfig={url,key};cloudSettingsSaved();if($('gate-url'))$('gate-url').value=url;if($('gate-key'))$('gate-key').value=key;return cloudConfig}
    async function supabaseRequest(path,options={}){const config=getCloudConfig(),method=options.method||'GET',safePath=String(path||'').split('?')[0],trace=window.AppLogger?window.AppLogger.start('Cloud','supabaseRequest',{path:safePath,method}):null;try{const headers={apikey:config.key,'Content-Type':'application/json',...(options.headers||{})};const response=await fetch(config.url+path,{...options,headers});const body=await response.text();let data=null;try{data=body?JSON.parse(body):null}catch(error){}if(!response.ok)throw new Error(data&&(data.msg||data.message||data.error_description||data.error)||'Supabase 请求失败（'+response.status+'）');if(trace)window.AppLogger.end(trace,'SUCCESS',{status:response.status,path:safePath});return data}catch(error){if(trace)window.AppLogger.fail(trace,error,{path:safePath,method});throw error}}
    async function uploadCloudState(){const module=activeModule;const localState=cloneState(state);try{if(storageBlockedModules.has(module))throw new Error('当前模块本地数据异常，已禁止上传；请先导入有效备份恢复。');if(!authSession())throw new Error('请重新登录。');cloudMessage('正在检查本地与云端数据时间…');let remote=await fetchCloudSnapshot();const localMeta=readLocalSyncMeta(),remoteMeta=cloudSyncMeta(remote);if(!confirmSync('upload',module,localMeta,remoteMeta)){clearCloudMessage();return;}const latest=await fetchCloudSnapshot();assertCloudUnchanged(remote,latest);remote=latest;let payload;if(module==='plan'){payload={...localState};for(const m of ALL_MODULES.filter(item=>item!=='plan')){const key=CLOUD_PARTITIONS[m];if(remote&&remote[key])payload[key]=remote[key]}}else{const planner=remote&&safePlannerCloudState(remote)?remote:loadModuleState('plan');payload={...planner};for(const m of ALL_MODULES.filter(item=>item!=='plan'&&item!==module)){const key=CLOUD_PARTITIONS[m];if(remote&&remote[key])payload[key]=remote[key]}payload[CLOUD_PARTITIONS[module]]=localState}payload.memo=payload.memo||emptyModuleState('memo');payload._memoMigrationVersion=1;const uploadTime=localMeta.modules[module]||new Date().toISOString();const moduleTimes={...remoteMeta.modules,[module]:uploadTime};payload._syncMeta={modules:moduleTimes};payload._clientSyncMeta={modules:moduleTimes};const ok=await supabaseRequest('/rest/v1/rpc/planner_put_data',{method:'POST',body:JSON.stringify({p_username:authSession().username,p_password:authSession().password,p_data:payload})});if(ok!==true)throw new Error('云端未接受本机数据。');localMeta.modules[module]=uploadTime;writeLocalSyncMeta(localMeta);cloudMessage(module==='plan'?'计划数据已上传到云端，其他模块数据保持不变。':moduleNoun()+'数据已独立上传到云端。')}catch(error){if(window.AppLogger)window.AppLogger.error('Cloud','uploadCloudState','Single-module upload failed',{module,error});cloudMessage(error.message||'上传失败，请检查连接和数据库设置。')}}
    async function downloadCloudState(){const module=activeModule;try{if(!authSession())throw new Error('请重新登录。');cloudMessage('正在读取并检查云端数据…');let data=await fetchCloudSnapshot();if(!data){cloudMessage('云端还没有备份。请先上传本机数据。');return}let source=module==='plan'?data:data[CLOUD_PARTITIONS[module]];if(module!=='plan'&&!source){cloudMessage('云端尚无当前模块备份；其他模块数据未受影响。请先上传当前模块数据。');return}const localMeta=readLocalSyncMeta(),remoteMeta=cloudSyncMeta(data);if(!confirmSync('download',module,localMeta,remoteMeta)){clearCloudMessage();return;}const latest=await fetchCloudSnapshot();assertCloudUnchanged(data,latest);data=latest;source=module==='plan'?data:data[CLOUD_PARTITIONS[module]];if(module!=='plan'&&!source)throw new Error('确认期间云端当前模块数据已不可用，请重新检查。');const imported=safeState(source,module);if(!imported)throw new Error('云端数据格式无法识别，当前本机数据未更改。');if(module!=='plan')imported.plans.forEach(plan=>{plan.period='daily';plan.cycleId=undefined});const ok=commitState(next=>{next.schemaVersion=imported.schemaVersion;next.categories=imported.categories;next.plans=imported.plans;next.completions=imported.completions;next.trash=imported.trash},{recovery:true,clearUndo:true,render:true,after:()=>{migrateLegacyPlanWorkCategory();renderTrash();renderArchive();updateTrashCount()}});if(!ok)throw new Error('本机保存失败，已保留原数据。');const downloadedMeta=cloudSyncMeta(data);setLocalModuleSyncTime(module,downloadedMeta.modules[module]||downloadedMeta.updatedAt||new Date().toISOString());cloudMessage(moduleNoun()+'数据已下载到此设备；其他模块数据保持不变。')}catch(error){if(window.AppLogger)window.AppLogger.error('Cloud','downloadCloudState','Single-module download failed',{module,error});cloudMessage(error.message||'下载失败，请检查连接和数据库设置。')}}
    const SOURCE_MODULES=['plan','work','language','organize','results','future'];const ALL_MODULES=[...SOURCE_MODULES,'memo'];
    const MODULE_LABELS={plan:'计划',work:'工作',language:'外语任务',organize:'整理',results:'成绩',future:'未来',memo:'备忘'};
    function validSyncTimestamp(value){return typeof value==='string'&&!Number.isNaN(Date.parse(value))?new Date(value).toISOString():null}
    function inferModuleSyncTimestamp(module){try{const raw=localStorage.getItem(MODULE_KEYS[module]);if(!raw)return null;const parsed=JSON.parse(raw),items=[...(Array.isArray(parsed.plans)?parsed.plans:[]),...(Array.isArray(parsed.trash)?parsed.trash:[])];const times=[];for(const item of items){const record=item&&item.plan?item.plan:item;if(!record)continue;for(const key of ['updatedAt','createdAt','deletedAt','archivedAt','completedAt']){const value=validSyncTimestamp(record[key]);if(value)times.push(value)}}times.sort((a,b)=>Date.parse(b)-Date.parse(a));return times[0]||null}catch(error){return null}}
    function readLocalSyncMeta(){let saved={};try{saved=JSON.parse(localStorage.getItem(SYNC_META_KEY)||'{}')||{}}catch(error){}const modules={};for(const module of ALL_MODULES)modules[module]=validSyncTimestamp(saved.modules&&saved.modules[module])||inferModuleSyncTimestamp(module);return{schemaVersion:1,modules}}
    function writeLocalSyncMeta(meta){const modules={};for(const module of ALL_MODULES)modules[module]=validSyncTimestamp(meta&&meta.modules&&meta.modules[module]);localStorage.setItem(SYNC_META_KEY,JSON.stringify({schemaVersion:1,modules}))}
    function setLocalModuleSyncTime(module,timestamp){const meta=readLocalSyncMeta();meta.modules[module]=validSyncTimestamp(timestamp)||new Date().toISOString();writeLocalSyncMeta(meta);return meta}
    function cloudSyncMeta(data){const source=data&&data._syncMeta&&typeof data._syncMeta==='object'?data._syncMeta:{},hasModuleMap=source.modules&&typeof source.modules==='object',fallback=validSyncTimestamp(source.updatedAt),modules={};/* V10.36: planner_get_data rebuilds _syncMeta without memo; _clientSyncMeta keeps the times this app uploaded. */const client=data&&data._clientSyncMeta&&data._clientSyncMeta.modules&&typeof data._clientSyncMeta.modules==='object'?data._clientSyncMeta.modules:{};for(const module of ALL_MODULES)modules[module]=validSyncTimestamp(hasModuleMap?source.modules[module]:null)||validSyncTimestamp(client[module])||(hasModuleMap?null:fallback);return{updatedAt:fallback,modules}}
    function latestSyncTimestamp(modules){const values=Object.values(modules||{}).map(validSyncTimestamp).filter(Boolean);values.sort((a,b)=>Date.parse(b)-Date.parse(a));return values[0]||null}
    function formatSyncTimestamp(value){const time=validSyncTimestamp(value);return formatSyncTimestampValue(time,window.PlannerI18n.locale(),window.PlannerI18n.t('暂无可用时间'))}
    function confirmSync(action,scope,localMeta,remoteMeta){const localTime=scope==='all'?latestSyncTimestamp(localMeta.modules):localMeta.modules[scope],remoteTime=scope==='all'?latestSyncTimestamp(remoteMeta.modules):remoteMeta.modules[scope];let comparison;if(localTime&&remoteTime){comparison=Date.parse(localTime)>Date.parse(remoteTime)?window.PlannerI18n.t('本地数据较新'):Date.parse(localTime)<Date.parse(remoteTime)?window.PlannerI18n.t('云端数据较新'):window.PlannerI18n.t('本地与云端数据时间相同')}else comparison=window.PlannerI18n.t('至少一侧的数据更新时间无法确认，请谨慎判断新旧。');const range=scope==='all'?window.PlannerI18n.t('七个模块'):window.PlannerI18n.t('当前模块')+'：'+window.PlannerI18n.t(moduleNoun());const lines=[window.PlannerI18n.t('同步前数据检查')+'（'+range+'）',window.PlannerI18n.t('本地数据最新时间')+'：'+formatSyncTimestamp(localTime),window.PlannerI18n.t('云端数据最新时间')+'：'+formatSyncTimestamp(remoteTime),comparison,action==='upload'?window.PlannerI18n.t('上传将覆盖云端对应数据。'):window.PlannerI18n.t('下载将覆盖本地对应数据。'),action==='upload'?window.PlannerI18n.t('是否继续上传？'):window.PlannerI18n.t('是否继续下载？')];return window.confirm(lines.join('\n'))}
    function assertCloudUnchanged(before,latest){const beforeMeta=cloudSyncMeta(before),latestMeta=cloudSyncMeta(latest);if(beforeMeta.updatedAt!==latestMeta.updatedAt||(!beforeMeta.updatedAt&&JSON.stringify(before)!==JSON.stringify(latest)))throw new Error(window.PlannerI18n.t('云端数据在确认期间发生变化，已取消本次同步。请重新点击操作并检查最新时间。'))}
    async function fetchCloudSnapshot(){return await supabaseRequest('/rest/v1/rpc/planner_get_data',{method:'POST',body:JSON.stringify({p_username:authSession().username,p_password:authSession().password})})}
    async function migrateCloudOneStarTasks(){if(!authSession())return false;let remote=await fetchCloudSnapshot();if(!remote||remote._memoMigrationVersion===1)return false;const original=remote;let modules=validateWholeCloudSnapshot(remote),migration=migrateOneStarAcrossModuleStates(modules,SOURCE_MODULES,sourceCompletionKey);const latest=await fetchCloudSnapshot();assertCloudUnchanged(original,latest);if(latest&&latest._memoMigrationVersion===1)return false;modules=validateWholeCloudSnapshot(latest);migration=migrateOneStarAcrossModuleStates(modules,SOURCE_MODULES,sourceCompletionKey);const now=new Date().toISOString(),meta=cloudSyncMeta(latest),moduleTimes={...meta.modules};for(const module of SOURCE_MODULES)if(migration.movedByModule[module])moduleTimes[module]=now;moduleTimes.memo=now;const payload=cloudSnapshotFromModules(migration.modules,{modules:moduleTimes});payload._memoMigrationVersion=1;const ok=await supabaseRequest('/rest/v1/rpc/planner_put_data',{method:'POST',body:JSON.stringify({p_username:authSession().username,p_password:authSession().password,p_data:payload})});if(ok!==true)throw new Error('Supabase 未接受备忘迁移。');return migration.movedCount>0}

    function moduleStateForCloud(module,raw){const parsed=safeState(raw,module);if(!parsed)throw new Error(MODULE_LABELS[module]+'数据格式无法识别。');if(module!=='plan')parsed.plans.forEach(plan=>{plan.period='daily';plan.cycleId=undefined});return parsed}
    function traceDataOperation(name,moduleName,operation){const logger=window.AppLogger,trace=logger?logger.start(moduleName||'Data',name,{operation:'data-integrity'}):null;const finish=value=>{if(trace)logger.end(trace,value===false?'NO_CHANGE':'SUCCESS');return value};const fail=error=>{if(trace)logger.fail(trace,error);throw error};try{const result=operation();return result&&typeof result.then==='function'?result.then(finish,fail):finish(result)}catch(error){return fail(error)}}
    function localModuleSnapshotCore(){const result={};for(const module of ALL_MODULES){let raw;try{raw=localStorage.getItem(MODULE_KEYS[module])}catch(error){throw new Error('无法读取本地'+MODULE_LABELS[module]+'数据。')}if(raw){let parsed;try{parsed=JSON.parse(raw)}catch(error){throw new Error(MODULE_LABELS[module]+'本地数据不是有效 JSON，未执行上传。')}result[module]=moduleStateForCloud(module,parsed)}else result[module]=emptyModuleState(module)}return result}
    function localModuleSnapshot(){return traceDataOperation('localModuleSnapshot','Data',()=>localModuleSnapshotCore())}
    function cloudSnapshotFromModules(modules,syncMeta){const payload={...modules.plan};payload.work=modules.work;payload.language=modules.language;payload.organizer=modules.organize;payload.results=modules.results;payload.future=modules.future;payload.memo=modules.memo;payload._memoMigrationVersion=1;payload._syncMeta={modules:{...(syncMeta&&syncMeta.modules||{})}};payload._clientSyncMeta={modules:{...(syncMeta&&syncMeta.modules||{})}};return payload}
    function validateWholeCloudSnapshotCore(data){if(!data||typeof data!=='object')throw new Error('云端尚无完整的模块数据，请先上传。');const sources={plan:data,work:data.work,language:data.language,organize:data.organizer,results:data.results,future:data.future,memo:data.memo};const result={};for(const module of ALL_MODULES){if(!sources[module]){if(['results','future','memo'].includes(module)){result[module]=emptyModuleState(module);continue}throw new Error('云端缺少「'+MODULE_LABELS[module]+'」分区；为保护本地数据，已取消整体下载。')}result[module]=moduleStateForCloud(module,sources[module])}return result}
    // A-004: an older whole-cloud snapshot may lack the optional results/future/memo partitions. On whole download,
    // keep the local data and local sync time for those modules instead of overwriting them with empty states.
    function keepLocalForMissingPartitions(data,modules,meta,local,localMeta){const kept=[];for(const module of ['results','future','memo']){if(data[module])continue;modules[module]=local[module];meta.modules[module]=localMeta.modules[module];kept.push(module)}return kept}
    function validateWholeCloudSnapshot(data){return traceDataOperation('validateWholeCloudSnapshot','Cloud',()=>validateWholeCloudSnapshotCore(data))}
    function persistWholeLocalSnapshotCore(modules,syncMeta){const before={};for(const module of ALL_MODULES){const key=MODULE_KEYS[module];before[key]=localStorage.getItem(key)}before[SYNC_META_KEY]=localStorage.getItem(SYNC_META_KEY);before[MEMO_MIGRATION_KEY]=localStorage.getItem(MEMO_MIGRATION_KEY);try{for(const module of ALL_MODULES)localStorage.setItem(MODULE_KEYS[module],JSON.stringify(modules[module]));const normalized={schemaVersion:1,modules:{}};for(const module of ALL_MODULES)normalized.modules[module]=validSyncTimestamp(syncMeta&&syncMeta.modules&&syncMeta.modules[module])||new Date().toISOString();writeLocalSyncMeta(normalized);localStorage.setItem(MEMO_MIGRATION_KEY,'1');storageBlockedModules.clear();$('storage-error').classList.remove('show');return true}catch(error){for(const key of Object.keys(before)){try{if(before[key]===null)localStorage.removeItem(key);else localStorage.setItem(key,before[key])}catch(rollbackError){}}throw new Error('本地整体写入失败。系统已尝试恢复写入前的数据，请检查浏览器存储空间后重试。')}}
    function persistWholeLocalSnapshot(modules,syncMeta){return traceDataOperation('persistWholeLocalSnapshot','Data',()=>persistWholeLocalSnapshotCore(modules,syncMeta))}
    async function uploadAllCloudState(){const buttons=['sync-all-upload','sync-all-download'];if(!authSession()){allCloudMessage('请重新登录。');return}buttons.forEach(id=>$(id).disabled=true);try{allCloudMessage('正在读取并检查七个模块的时间…');const modules=localModuleSnapshot(),localMeta=readLocalSyncMeta();let remote=await fetchCloudSnapshot();const remoteMeta=cloudSyncMeta(remote);if(!confirmSync('upload','all',localMeta,remoteMeta)){clearAllCloudMessage();return;}const latest=await fetchCloudSnapshot();assertCloudUnchanged(remote,latest);remote=latest;const moduleTimes={};for(const module of ALL_MODULES)moduleTimes[module]=localMeta.modules[module]||new Date().toISOString();const payload=cloudSnapshotFromModules(modules,{modules:moduleTimes});allCloudMessage('正在整体上传七个模块…');const ok=await supabaseRequest('/rest/v1/rpc/planner_put_data',{method:'POST',body:JSON.stringify({p_username:authSession().username,p_password:authSession().password,p_data:payload})});if(ok!==true)throw new Error('云端未接受整体数据。');writeLocalSyncMeta({schemaVersion:1,modules:moduleTimes});allCloudMessage('整体上传成功：计划、工作、外语任务、整理、成绩、未来、备忘七个模块均已提交。');$('sync-all-status').textContent='整体上传成功 · '+new Date().toLocaleString()}catch(error){if(window.AppLogger)window.AppLogger.error('Cloud','uploadAllCloudState','Whole-cloud upload failed',{error});allCloudMessage(error.message||'整体上传失败。')}finally{buttons.forEach(id=>$(id).disabled=!authSession())}}
    async function downloadAllCloudState(){const buttons=['sync-all-upload','sync-all-download'];if(!authSession()){allCloudMessage('请重新登录。');return}buttons.forEach(id=>$(id).disabled=true);try{allCloudMessage('正在读取并检查云端七个模块…');let data=await fetchCloudSnapshot();const modules=validateWholeCloudSnapshot(data),localModules=localModuleSnapshot(),localMeta=readLocalSyncMeta(),remoteMeta=cloudSyncMeta(data);if(!confirmSync('download','all',localMeta,remoteMeta)){clearAllCloudMessage();return;}const latest=await fetchCloudSnapshot();assertCloudUnchanged(data,latest);data=latest;const latestModules=validateWholeCloudSnapshot(data),latestMeta=cloudSyncMeta(data),kept=keepLocalForMissingPartitions(data,latestModules,latestMeta,localModuleSnapshot(),readLocalSyncMeta());const counts=ALL_MODULES.map(m=>MODULE_LABELS[m]+' '+latestModules[m].plans.length+' 条').join('；');allCloudMessage('正在安全恢复七个模块…');persistWholeLocalSnapshot(latestModules,latestMeta);moduleCache={plan:null,work:null,language:null,organize:null,results:null,future:null,memo:null};state=cloneState(latestModules[activeModule]);moduleCache[activeModule]=cloneState(state);undoSnapshot=null;undoLabel='';renderCategoryOptions();renderCategoryList();renderTrash();renderArchive();updateTrashCount();render();allCloudMessage(kept.length?'整体下载成功：云端快照没有「'+kept.map(m=>MODULE_LABELS[m]).join('、')+'」分区，这些模块保留了本机数据；其他模块已用云端数据覆盖。':'整体下载成功：七个模块已分别完整覆盖本地对应数据。');$('sync-all-status').textContent='整体下载成功 · '+new Date().toLocaleString()}catch(error){if(window.AppLogger)window.AppLogger.error('Cloud','downloadAllCloudState','Whole-cloud download or rollback failed',{error});allCloudMessage(error.message||'整体下载失败；本地数据未主动清空。')}finally{buttons.forEach(id=>$(id).disabled=!authSession())}}
    const SORT_MODES=['priority-desc','default','title','created-desc','created-asc'];
    function loadSortMode(){try{const saved=localStorage.getItem(SORT_KEY);return SORT_MODES.includes(saved)?saved:'priority-desc'}catch(error){return 'priority-desc'}}
    function formatDueAt(value){return formatDueAtValue(value,window.PlannerI18n.locale())}
    function requestNotificationPermission(){if(!('Notification'in window))return Promise.resolve('unsupported');if(Notification.permission==='granted')return Promise.resolve('granted');if(Notification.permission==='denied')return Promise.resolve('denied');return Notification.requestPermission()}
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
        const notification=new Notification(window.PlannerI18n.t('慢慢计划 · 计划提醒'),{body:`${item.title} · ${formatDueAt(item.dueAt)}`,tag:`planner-${item.id}`});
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
    function safeState(raw,module=activeModule){return window.PlannerDomain.normalizeState(raw,{defaults:getDefaultCategories(module),validPeriods:VALID_PERIODS})}
    function safePlannerCloudState(raw){return safeState(raw,'plan')}
    function load(){try{const raw=localStorage.getItem(moduleStorageKey());if(raw){const parsed=safeState(JSON.parse(raw),activeModule);if(parsed){state=parsed;storageBlockedModules.delete(activeModule)}else{state=emptyModuleState(activeModule);storageBlockedModules.add(activeModule);report(new Error('Unrecognised local data: '+activeModule),'load');showStorageError('本地数据格式无法识别。原始数据已保留；导入有效备份前，当前模块禁止修改和同步。')}}else{state=emptyModuleState(activeModule);storageBlockedModules.delete(activeModule)}}catch(e){state=emptyModuleState(activeModule);storageBlockedModules.add(activeModule);report(e,'load');showStorageError('无法读取浏览器本地数据。原始数据已保留；恢复前禁止修改和同步。')}}
    function loadModuleState(module){let result=emptyModuleState(module);try{const raw=localStorage.getItem(MODULE_KEYS[module]||KEY);if(raw){const parsed=safeState(JSON.parse(raw),module);if(parsed){result=parsed;storageBlockedModules.delete(module)}else{storageBlockedModules.add(module);report(new Error('Unrecognised local data: '+module),'load');showStorageError('本地数据格式无法识别；原始数据已保留，导入有效备份前禁止修改和同步。')}}else storageBlockedModules.delete(module)}catch(error){storageBlockedModules.add(module);report(error,'load');showStorageError('无法读取本地数据；原始数据已保留，恢复前禁止修改和同步。')}return result}
    function migrateOneStarAcrossModuleStates(modules,sourceModules,completionKeyForSource){const next=JSON.parse(JSON.stringify(modules)),memo=next.memo,existingIds=new Set(memo.plans.map(plan=>plan.id)),movedByModule={};let movedCount=0;for(const module of sourceModules){const source=next[module],moving=source.plans.filter(plan=>(Number.isInteger(Number(plan.priority))?Number(plan.priority):1)===1&&!existingIds.has(plan.id));const ids=new Set(moving.map(plan=>plan.id));movedByModule[module]=moving.length;for(const plan of moving){memo.plans.push({...plan,period:'daily',cycleId:undefined,memoSourceModule:module,memoSourcePeriod:module==='plan'?plan.period:''});existingIds.add(plan.id);if(isCompleted(source.completions,completionKeyForSource(module,plan))||plan.status==='已完成')memo.completions=updateCompletion(memo.completions,`${plan.id}|memo`,true);if(typeof plan.category==='string'&&plan.category&&!memo.categories.includes(plan.category))memo.categories.push(plan.category);movedCount++}if(ids.size){source.plans=source.plans.filter(plan=>!ids.has(plan.id));for(const id of ids)source.completions=removePlanCompletions(source.completions,id)}}return{modules:next,movedByModule,movedCount}
    }
    function readLocalModuleForMigration(module){const raw=localStorage.getItem(MODULE_KEYS[module]);if(!raw)return emptyModuleState(module);const parsed=safeState(JSON.parse(raw),module);if(!parsed)throw new Error(MODULE_LABELS[module]+'本地数据格式无法识别；为避免数据丢失，迁移已取消。');return parsed}
    function migrateLocalOneStarTasks(){try{if(localStorage.getItem(MEMO_MIGRATION_KEY)==='1')return false;const modules={};for(const module of ALL_MODULES)modules[module]=readLocalModuleForMigration(module);const migration=migrateOneStarAcrossModuleStates(modules,SOURCE_MODULES,sourceCompletionKey);if(!migration.movedCount){localStorage.setItem(MEMO_MIGRATION_KEY,'1');return false}const before={};for(const module of ALL_MODULES)before[MODULE_KEYS[module]]=localStorage.getItem(MODULE_KEYS[module]);before[SYNC_META_KEY]=localStorage.getItem(SYNC_META_KEY);before[MEMO_MIGRATION_KEY]=localStorage.getItem(MEMO_MIGRATION_KEY);try{for(const module of [...SOURCE_MODULES,'memo'])if(module==='memo'||migration.movedByModule[module]>0)localStorage.setItem(MODULE_KEYS[module],JSON.stringify(migration.modules[module]));const meta=readLocalSyncMeta(),now=new Date().toISOString();for(const module of [...SOURCE_MODULES,'memo'])if(module==='memo'||migration.movedByModule[module]>0)meta.modules[module]=now;writeLocalSyncMeta(meta);localStorage.setItem(MEMO_MIGRATION_KEY,'1');return true}catch(error){for(const key of Object.keys(before)){try{if(before[key]===null)localStorage.removeItem(key);else localStorage.setItem(key,before[key])}catch(rollbackError){}}throw error}}catch(error){showStorageError(error.message||'一星任务迁移失败；原有数据保持不变，请检查浏览器存储空间后刷新重试。');return false}}
    function buildPlanCategoryMigration(source){
      const next=JSON.parse(JSON.stringify(source));
      const hadWorkCategory=next.categories.includes('工作')||next.plans.some(plan=>plan.category==='工作')||next.trash.some(item=>item.plan?.category==='工作');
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
    function switchModule(module){if(!Object.prototype.hasOwnProperty.call(MODULE_KEYS,module))return;window.PlannerLearningMeetings?.closeWorkspace();if(module===activeModule)return;moduleCache[activeModule]=cloneState(state);activeModule=module;try{localStorage.setItem(ACTIVE_MODULE_KEY,module)}catch(e){}state=moduleCache[module]?cloneState(moduleCache[module]):loadModuleState(module);moduleCache[module]=cloneState(state);activePeriod='daily';undoSnapshot=null;undoLabel='';if(activeModule==='plan')migrateLegacyPlanWorkCategory();if(activeModule==='plan')expireRandomPlans();cleanExpiredTrash();$('search-input').value='';activeSearchQuery='';$('category-filter').value='all';if(storageBlockedModules.has(activeModule))showStorageError('当前模块的本地数据异常，已锁定写入。请先导入有效备份恢复数据。');else $('storage-error').classList.remove('show');updateModuleUI();renderCategoryOptions();renderCategoryList();renderTrash();renderArchive();updateTrashCount();render();updateCloudUI()}
    function globalSearch(){const raw=$('search-input').value.trim();if(!raw){toast('请输入检索关键词。');return}const query=raw.toLocaleLowerCase(),modules=['plan','work','language','organize','results','future','memo'],snapshots={};for(const module of modules)snapshots[module]=module===activeModule?cloneState(state):loadModuleState(module);const match=findGlobalSearchMatch({snapshots,query,sort:$('sort-order').value});if(!match){toast('没有找到符合条件的内容。');return}moduleCache[match.module]=cloneState(snapshots[match.module]);if(match.module!==activeModule)switchModule(match.module);else{state=cloneState(snapshots[match.module]);moduleCache[match.module]=cloneState(state)}activePeriod=match.module==='plan'?match.period:'daily';activeSearchQuery=query;resetActivePage();$('search-input').value=raw;$('category-filter').value='all';document.querySelectorAll('.period-tab').forEach(tab=>tab.setAttribute('aria-selected',String(tab.dataset.period===activePeriod)));render();const target=Array.from(list.querySelectorAll('.task')).find(item=>item.dataset.planId===match.plan.id);if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.remove('priority-target-highlight');void target.offsetWidth;target.classList.add('priority-target-highlight')}}
    
    function save(nextState=state,options={}){if(storageBlockedModules.has(activeModule)&&options.recovery!==true){showStorageError('当前模块的本地数据异常，已锁定写入。请先导入有效备份恢复数据。');return false}let metaBefore=null;try{metaBefore=localStorage.getItem(SYNC_META_KEY);const meta=readLocalSyncMeta();meta.modules[activeModule]=new Date().toISOString();writeLocalSyncMeta(meta);localStorage.setItem(moduleStorageKey(),JSON.stringify(nextState));storageBlockedModules.delete(activeModule);if(options.recovery===true)$('storage-error').classList.remove('show');return true}catch(e){try{if(metaBefore===null)localStorage.removeItem(SYNC_META_KEY);else localStorage.setItem(SYNC_META_KEY,metaBefore)}catch(rollbackError){}report(e,'save');showStorageError('保存失败：浏览器存储空间不可用。请检查浏览器设置。');return false}}
    function expireRandomPlans(){const expired=getExpiredRandomPlans(state.plans);if(!expired.length)return false;const ids=new Set(expired.map(plan=>plan.id));return commitState(next=>{next.plans=next.plans.filter(plan=>!ids.has(plan.id));for(const id of ids)next.completions=removePlanCompletions(next.completions,id)},{render:false})}
    function exportBackup(){if(storageBlockedModules.has(activeModule)){showStorageError('当前模块数据异常，无法导出不完整备份。请先从有效备份恢复。');return}const backup={...state,moduleType:activeModule,appVersion:APP_VERSION,exportedAt:new Date().toISOString()};const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`${({plan:'慢慢计划',work:'工作',language:'外语任务',organize:'慢慢整理',results:'成绩',future:'未来',memo:'备忘'})[activeModule]}_备份_${formatLocalDate()}.json`;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);toast('备份文件已导出')}
    function fullBackupModuleSnapshot(){const result={};for(const module of ALL_MODULES){let raw;try{raw=localStorage.getItem(MODULE_KEYS[module])}catch(error){throw new Error('无法读取本地'+MODULE_LABELS[module]+'数据，整体导出已取消。')}if(raw){let parsed;try{parsed=JSON.parse(raw)}catch(error){throw new Error(MODULE_LABELS[module]+'本地数据不是有效 JSON，整体导出已取消。')}result[module]=safeState(parsed,module);if(!result[module])throw new Error(MODULE_LABELS[module]+'本地数据结构无法识别，整体导出已取消。')}else result[module]=emptyModuleState(module)}return result}
    function exportFullBackup(){try{const snapshots=fullBackupModuleSnapshot(),exportedAt=new Date().toISOString(),modules={};for(const module of ALL_MODULES){modules[module]={...snapshots[module],moduleType:module,appVersion:APP_VERSION,exportedAt}}const backup={app:'manman-planner',backupType:'full',backupVersion:1,appVersion:APP_VERSION,exportedAt,modules};const d=new Date(),stamp=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}_${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}${String(d.getSeconds()).padStart(2,'0')}`;const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`manman_planner_full_backup_${stamp}.json`;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);toast('七个模块的整体备份文件已导出')}catch(error){if(window.AppLogger)window.AppLogger.error('Data','exportFullBackup','Full JSON backup export failed',{error});toast(error.message||'整体备份导出失败；未生成不完整文件。')}}

    function exportPdf(){
      const rows=getCurrentListData().plans;
      if(!rows.length){toast('当前没有可导出的'+moduleRecordLabel());return}
      const popup=window.open('about:blank','_blank');
      if(!popup){toast('浏览器阻止了导出窗口，请允许此网站打开弹出窗口');return}
      const t=window.PlannerI18n.t,locale=window.PlannerI18n.locale();const periodLabel=activeModule==='plan'?t(PERIODS[activePeriod]?.label||activePeriod):t(moduleNoun());
      const query=$('search-input').value.trim();
      const category=$('category-filter').value;
      const sortLabel=$('sort-order').selectedOptions[0]?.textContent||window.PlannerI18n.t('默认顺序');
      const metadata=activeModule!=='plan'?[t(moduleNoun()+'数量：')+rows.length,t('导出时间：')+new Date().toLocaleString(locale),t('分类：')+(category==='all'?t('所有分类'):t(category)),t('排序：')+sortLabel]:[t('计划周期：')+periodLabel,t('计划数量：')+rows.length,t('导出时间：')+new Date().toLocaleString(locale),t('分类：')+(category==='all'?t('所有分类'):t(category)),t('排序：')+sortLabel];
      if(query)metadata.push(t('搜索关键词：')+query);
      const records=rows.map((plan,index)=>{
        const title=plan.title||'（无标题）';
        const categoryText=plan.category||state.categories[0]||'未分类';
        const priority=String(validPriority(plan.priority));
        const due=plan.dueAt?formatDueAt(plan.dueAt):'';
        const reference=normalizeReferenceUrl(plan.referenceUrl);
        const note=plan.note||'';
        const done=isCompleted(state.completions,completionKey(plan));
        return `<article class="plan-record${done?' is-done':''}"><div class="record-heading"><span class="record-number">${index+1}.</span><h2>${escapeHtml(title)}</h2><span class="status">${done?t('已完成'):t('未完成')}</span></div><div class="record-meta"><span>${t('分类：')}${escapeHtml(t(categoryText))}</span>${priority?`<span>${t('优先级：')}${locale==='en'?priority+(priority==='1'?' star':' stars'):locale==='ja'?'星 '+priority:priority+' 星'}</span>`:''}</div>${due?`<p class="record-due">${escapeHtml(due)}</p>`:''}${reference?`<p class="record-reference"><strong>${t('参考网站：')}</strong><span class="url">${escapeHtml(reference)}</span></p>`:''}${note?`<div class="record-note"><strong>${t('备注：')}</strong><div>${escapeHtml(note)}</div></div>`:''}</article>`;
      }).join('');
      const html=`<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(({plan:'慢慢计划',work:'工作',language:'外语任务',organize:'慢慢整理',results:'成绩',future:'未来',memo:'备忘'})[activeModule])}_${escapeHtml(periodLabel)}_${formatLocalDate()}</title><style>
        :root{color-scheme:light;font-family:Arial,"Microsoft YaHei","Noto Sans CJK SC",sans-serif;color:#20243a}*{box-sizing:border-box}body{margin:0;background:#fff;font-size:10pt;line-height:1.5;overflow-wrap:anywhere}.document{max-width:190mm;margin:0 auto}.document-header{padding:0 0 5mm;border-bottom:1.2pt solid #6658d3;margin-bottom:5mm}.document-header h1{font-size:20pt;margin:0 0 2mm}.metadata{display:flex;flex-wrap:wrap;gap:1.5mm 6mm;color:#555b70;font-size:8.5pt}.plan-record{border:0.6pt solid #dfe2ec;border-radius:2mm;padding:3.5mm 4mm;margin:0 0 3mm;break-inside:avoid;page-break-inside:avoid;overflow-wrap:anywhere}.record-heading{display:flex;align-items:flex-start;gap:2mm}.record-heading h2{font-size:12pt;line-height:1.4;margin:0;flex:1;min-width:0;overflow-wrap:anywhere}.record-number{font-weight:bold;color:#6658d3;flex:none}.status{font-size:8pt;border:0.5pt solid #d8dbe6;border-radius:10mm;padding:.5mm 2mm;white-space:nowrap;flex:none}.record-meta{display:flex;flex-wrap:wrap;gap:1mm 5mm;color:#646a7e;font-size:8.5pt;margin-top:2mm}.record-due,.record-reference{margin:2mm 0 0;font-size:9pt}.record-reference .url{font-size:8pt;color:#555;word-break:break-all}.record-note{margin-top:2mm;font-size:9pt;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}.is-done h2{text-decoration:line-through;color:#85899e}.empty{padding:20mm;text-align:center;color:#777}@page{size:A4;margin:13mm 13mm 15mm;@bottom-right{content:"${locale==="en"?"Page ":locale==="ja"?"": "第 "}" counter(page) "${locale==="ja"?" ページ":locale==="en"?"":" 页"}";font-size:8pt;color:#666}}@media screen{body{background:#f4f5f9;padding:10mm}.document{background:white;padding:12mm;box-shadow:0 3px 20px #0001}.print-tip{max-width:190mm;margin:0 auto 6mm;background:#fff7df;border:1px solid #f0d58b;padding:3mm 4mm;border-radius:2mm;font-size:9pt}.print-actions{display:flex;justify-content:flex-end;gap:8px;max-width:190mm;margin:0 auto 8mm}.print-actions button{padding:8px 12px;border:1px solid #ddd;border-radius:7px;background:#fff;cursor:pointer}}@media print{.print-tip,.print-actions{display:none!important}body{padding:0}.document{max-width:none;margin:0}.plan-record{box-shadow:none}}
      </style></head><body><div class="print-tip">${t("请在打印窗口中选择“另存为 PDF”。导出仅包含当前页面可见计划，并按整条记录分页；特别长的单条记录若超过整页可打印高度，浏览器仍可能被迫拆页。")}</div><div class="print-actions"><button onclick="window.close()">${t("关闭预览")}</button><button onclick="window.print()">${t("打印 / 保存为 PDF")}</button></div><main class="document"><header class="document-header"><h1>${escapeHtml(({plan:'慢慢计划',work:'工作',language:'外语任务',organize:'慢慢整理',results:'成绩',future:'未来',memo:'备忘'})[activeModule])} · ${escapeHtml(periodLabel)}</h1><div class="metadata">${metadata.map(item=>`<span>${escapeHtml(item)}</span>`).join('')}</div></header>${records}</main><script>window.addEventListener('load',()=>setTimeout(()=>window.print(),250));<\/script>  

<dialog id="agent-workspace-dialog" class="agent-dialog" aria-labelledby="agent-workspace-title">
  <div class="agent-shell">
    <header class="agent-header">
      <div><h2 id="agent-workspace-title">Agent 工作流</h2><p class="agent-muted">Task / Run / Step · 手动执行 · 断点恢复</p></div>
      <button class="close-btn" id="agent-close" type="button" aria-label="关闭">×</button>
    </header>
    <p id="agent-status" role="status" aria-live="polite">请输入慢慢计划账号凭据以连接 Agent API。</p>
    <section id="agent-login-panel" class="agent-panel">
      <div class="agent-form-grid">
        <div class="agent-field"><label for="agent-username">账号</label><input id="agent-username" autocomplete="username" value="oooo"></div>
        <div class="agent-field"><label for="agent-password">密码</label><input id="agent-password" type="password" autocomplete="current-password"></div>
      </div>
      <button class="primary" id="agent-connect" type="button">连接 Agent</button>
      <p class="agent-muted">密码只保留在当前页面内存中；关闭窗口后清除，不写入 localStorage。</p>
    </section>
    <section id="agent-main-panel" hidden>
      <section class="agent-panel">
        <div class="agent-row"><strong>创建仓库检查任务</strong><button class="secondary" id="agent-refresh" type="button">刷新任务</button></div>
        <form id="agent-create-task">
          <div class="agent-form-grid">
            <div class="agent-field"><label for="agent-task-title">任务名称</label><input id="agent-task-title" maxlength="200" required placeholder="例如：检查规范仓库结构"></div>
            <div class="agent-field"><label for="agent-target-repository">目标仓库（owner/repo）</label><input id="agent-target-repository" required pattern="[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+" placeholder="owner/repository"></div>
            <div class="agent-field agent-wide"><label for="agent-standard-repository">规范仓库</label><input id="agent-standard-repository" value="ouyangxinwei/oooo_Dev_Standard" required></div>
            <div class="agent-field agent-wide"><label for="agent-task-description">任务说明</label><textarea id="agent-task-description" maxlength="5000"></textarea></div>
          </div>
          <button class="primary" type="submit">创建 Task</button>
        </form>
      </section>
      <section class="agent-panel"><strong>任务列表</strong><div id="agent-task-list" class="agent-task-list"><p class="agent-empty">正在加载…</p></div></section>
      <section id="agent-run-panel" class="agent-panel" hidden>
        <strong id="agent-run-title">Run 详情</strong>
        <ol id="agent-run-steps" class="agent-step-list"></ol>
        <div class="agent-run-actions">
          <button class="primary" id="agent-execute" type="button">执行下一批（最多 5 步）</button>
          <button class="secondary" id="agent-pause" type="button">暂停</button>
          <button class="secondary" id="agent-resume" type="button">恢复</button>
        </div>
        <h3>最终报告</h3><pre id="agent-report" class="agent-report">报告尚未生成。</pre>
      </section>
    </section>
  </div>
</dialog>

</body></html>`;
      popup.document.open();popup.document.write(html);popup.document.close();
    }
    function validateBackup(raw){if(activeModule!=='plan'&&raw?.moduleType!==activeModule)throw new Error('请使用当前模块导出的 JSON 备份。');if(activeModule==='plan'&&raw?.moduleType&&raw.moduleType!=='plan')throw new Error('其他模块的备份不能导入计划模块。');const imported=safeState(raw,activeModule);if(!imported)throw new Error('文件格式不正确，或版本不受支持。');if(imported.plans.length>5000||imported.trash.length>5000)throw new Error('计划数量超过导入上限（5000 条）。');const ids=new Set();for(const p of [...imported.plans,...imported.trash.map(t=>t.plan)]){if(!p.id||p.id.length>100||!p.title.trim())throw new Error('文件中包含无效计划，请使用本网页导出的 JSON 备份。');if(ids.has(p.id))throw new Error('文件中存在重复的计划 ID。');ids.add(p.id)}if(Object.keys(imported.completions).length>100000)throw new Error('完成记录数量超过导入上限。');return imported}
    async function importBackup(file){if(!file)return;if(file.size>MAX_BACKUP_BYTES){toast('文件过大，备份文件不能超过 2 MB');return}try{const raw=JSON.parse(await file.text());const imported=validateBackup(raw);const counts={daily:0,weekly:0,monthly:0,yearly:0,daily_random:0,weekly_random:0,monthly_random:0};for(const plan of imported.plans)counts[plan.period]++;if(activeModule!=='plan')imported.plans.forEach(plan=>{plan.period='daily';plan.cycleId=undefined});const noun=moduleNoun();const summary=activeModule!=='plan'?`将导入 ${imported.plans.length} 条${noun}记录。\n\n导入只替换本机${noun}数据，不影响其他模块。建议先导出当前模块备份。\n\n确定继续吗？`:`将导入 ${imported.plans.length} 个计划（普通计划 ${counts.daily+counts.weekly+counts.monthly+counts.yearly} 个，随机临时计划 ${counts.daily_random+counts.weekly_random+counts.monthly_random} 个）。\n\n导入只替换本机计划数据，不影响其他模块。建议先导出计划备份。\n\n确定继续吗？`;if(!askConfirm(summary))return;const expiredIds=new Set(imported.plans.filter(plan=>RANDOM_BASE[plan.period]&&plan.cycleId!==periodKey(plan.period)).map(plan=>plan.id));const ok=commitState(next=>{next.schemaVersion=imported.schemaVersion;next.categories=imported.categories;next.plans=imported.plans.filter(plan=>!expiredIds.has(plan.id));next.completions={...imported.completions};for(const id of expiredIds)next.completions=removePlanCompletions(next.completions,id);next.trash=imported.trash},{recovery:true,clearUndo:true,render:true,after:()=>{migrateLegacyPlanWorkCategory();renderTrash();renderArchive();updateTrashCount()},message:'备份已导入'});if(!ok)return}catch(error){toast(error instanceof SyntaxError?'无法读取 JSON：文件内容不是有效格式。':error.message||'导入失败，请检查备份文件。')}}
    function showStorageError(message){const el=$('storage-error');el.textContent=message;el.classList.add('show')}
    function cloneState(source=state){return JSON.parse(JSON.stringify(source))}
    function commitState(mutator,options={}){const previous=cloneState(),next=cloneState();try{mutator(next)}catch(error){showStorageError(error.message||'操作失败，原有数据已保留。');return false}if(!save(next,{recovery:options.recovery===true}))return false;state=next;moduleCache[activeModule]=cloneState(state);renderCategoryOptions();renderCategoryList();if(options.undoLabel){undoSnapshot=previous;undoLabel=options.undoLabel}else if(options.clearUndo)undoSnapshot=null;if(options.render)render();if(options.after)options.after();if(options.message)toast(options.message,Boolean(options.undoLabel));return true}
    function quickAddPlan(){const input=$('quick-add-title'),error=$('quick-add-error'),title=input.value.trim();if(!title){error.textContent='请先输入'+moduleNoun()+'名称。';error.classList.add('show');input.focus();return}error.textContent='';error.classList.remove('show');const now=new Date().toISOString();const ok=commitState(next=>{next.plans.push({id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`,title,note:'',referenceUrl:'',period:'daily',category:state.categories[0],status:'待处理',priority:1,dueAt:'',notifiedFor:'',createdAt:now,updatedAt:now})},{undoLabel:'快速添加计划',after:()=>{activePeriod='daily';document.querySelectorAll('.period-tab').forEach(tab=>tab.setAttribute('aria-selected',String(tab.dataset.period==='daily')));$('search-input').value='';activeSearchQuery='';$('category-filter').value='all';render();input.value='';input.focus()},message:'计划已添加'});if(!ok)input.focus()}
    function toast(message,undo=false){$('notice-text').textContent=moduleText(message);$('notice-undo').hidden=!(undo&&undoSnapshot);const el=$('notice');el.classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{el.classList.remove('show');$('notice-undo').hidden=true;undoSnapshot=null},5000)}
    function undoLastAction(){if(!undoSnapshot)return;const restored=cloneState(undoSnapshot),label=undoLabel;if(!save(restored)){toast('撤销失败：数据未能保存，当前数据未改变');return}state=restored;renderCategoryOptions();renderCategoryList();undoSnapshot=null;undoLabel='';render();renderTrash();renderArchive();updateTrashCount();toast(`已撤销：${label}`)}
    function cleanExpiredTrash(){const remaining=cleanExpiredTrashRules(state.trash);if(remaining.length===state.trash.length)return false;const ok=commitState(next=>{next.trash=cleanExpiredTrashRules(next.trash)},{render:false});if(ok)updateTrashCount();return ok}
    function updateTrashCount(){$('trash-count').textContent=String(state.trash.length)}
    function trashPlans(plans){if(!plans.length)return false;const deletedAt=new Date().toISOString();return commitState(next=>{const result=movePlansToTrash(next.plans,next.completions,next.trash,plans,deletedAt);next.plans=result.plans;next.completions=result.completions;next.trash=result.trash},{undoLabel:plans.length===1?'删除计划':'批量删除计划',render:true,after:()=>{renderTrash();updateTrashCount()}})}
    function restoreTrashItem(index){const restored=restoreTrashEntry(state.plans,state.completions,state.trash,index);if(!restored){toast('恢复失败：存在相同 ID 的计划或记录不存在');return false}return commitState(next=>{const result=restoreTrashEntry(next.plans,next.completions,next.trash,index);if(!result)throw new Error('恢复失败：回收站数据已发生变化。');next.plans=result.plans;next.completions=result.completions;next.trash=result.trash},{undoLabel:'恢复回收站计划',render:true,after:()=>{renderTrash();updateTrashCount()},message:'计划已恢复'})}
    function renderTrash(){const root=$('trash-list');root.replaceChildren();$('trash-restore-selected').disabled=!state.trash.length;$('trash-delete-selected').disabled=!state.trash.length;$('trash-empty').disabled=!state.trash.length;if(!state.trash.length){const p=document.createElement('p');p.className='field-hint';p.textContent='回收站是空的。';root.append(p);return}state.trash.forEach((item,index)=>{const row=document.createElement('div');row.className='manage-item';const check=document.createElement('input');check.type='checkbox';check.dataset.trashIndex=String(index);check.setAttribute('aria-label',`选择${item.plan.title}`);const body=document.createElement('div');body.textContent=item.plan.title;const small=document.createElement('small');small.textContent=(activeModule!=='plan'?'':`${PERIODS[item.plan.period]?.label||item.plan.period} · `)+`删除于 ${new Date(item.deletedAt).toLocaleString(window.PlannerI18n.locale())} · ${Math.max(0,30-Math.floor((Date.now()-Date.parse(item.deletedAt))/86400000))} 天后清理`;body.append(small);const actions=document.createElement('div');actions.className='manage-actions';const restore=document.createElement('button');restore.className='secondary';restore.textContent='恢复';restore.addEventListener('click',()=>restoreTrashItem(index));const del=document.createElement('button');del.className='clear-btn';del.textContent='永久删除';del.addEventListener('click',()=>{if(!askConfirm(`永久删除“${item.plan.title}”？此操作无法撤销。`))return;commitState(next=>{next.trash=removeTrashItems(next.trash,[index])},{clearUndo:true,after:()=>{renderTrash();updateTrashCount()},message:'计划已永久删除'})});actions.append(restore,del);row.append(check,body,actions);root.append(row)})}
    function renderArchive(){const root=$('archive-list');root.replaceChildren();const archived=getArchivedPlans(state.plans);if(!archived.length){const p=document.createElement('p');p.className='field-hint';p.textContent=activeModule==='plan'?'暂无归档计划。':'暂无归档'+moduleNoun()+'内容。';root.append(p);return}for(const plan of archived){const row=document.createElement('div');row.className='manage-item';const body=document.createElement('div');body.textContent=plan.title;const small=document.createElement('small');small.textContent=(activeModule!=='plan'?'':`${PERIODS[plan.period]?.label||plan.period} · `)+`归档于 ${new Date(plan.archivedAt).toLocaleString(window.PlannerI18n.locale())}`;body.append(small);const actions=document.createElement('div');actions.className='manage-actions';const unarchive=document.createElement('button');unarchive.className='secondary';unarchive.textContent='取消归档';unarchive.addEventListener('click',()=>{const id=plan.id;commitState(next=>{next.plans=updatePlanArchive(next.plans,id,'')},{undoLabel:'取消归档',render:true,after:renderArchive,message:'已取消归档'})});const del=document.createElement('button');del.className='text-btn delete';del.textContent='删除';del.addEventListener('click',()=>{if(!askConfirm(`将“${plan.title}”移入回收站？`))return;if(trashPlans([plan])){renderArchive();toast('已移入回收站',true)}});actions.append(unarchive,del);row.append(body,actions);root.append(row)}}
    function updateModuleUI(){const cfg={plan:{title:'慢慢计划',tag:'把想做的事，一件件完成',new:'＋ 新建计划',noun:'计划',search:'搜索计划名称、备注或参考网站',placeholder:'例如：读书 20 分钟',note:'计划保存在此浏览器；删除的计划在回收站保留 30 天，登录后可手动备份到 Supabase'},work:{title:'工作',tag:'把工作事项有序推进',new:'＋ 新建工作事项',noun:'工作',search:'搜索工作事项、备注或参考网站',placeholder:'例如：确认设计内容',note:'工作数据保存在此浏览器；登录后可独立同步'},language:{title:'外语任务',tag:'记录每一次语言学习',new:'＋ 新建学习记录',noun:'学习记录',search:'搜索学习内容、备注或参考网站',placeholder:'例如：英语阅读练习',note:'外语学习数据保存在此浏览器；登录后可独立同步'},organize:{title:'慢慢整理',tag:'把需要整理的内容分门别类保存',new:'＋ 新建整理项目',noun:'整理项目',search:'搜索整理名称、备注或参考网站',placeholder:'例如：书名、设备名称或 APP',note:'整理数据保存在此浏览器；登录后可独立同步'},results:{title:'成绩',tag:'记录每一次成绩与进步',new:'＋ 新建成绩记录',noun:'成绩记录',search:'搜索成绩名称、备注或参考网站',placeholder:'例如：TOEIC 860 分',note:'成绩数据保存在此浏览器；登录后可独立同步'},future:{title:'未来',tag:'把未来想实现的事情记录下来',new:'＋ 新建未来目标',noun:'未来目标',search:'搜索未来目标、备注或参考网站',placeholder:'例如：取得德语 B2 证书',note:'未来数据保存在此浏览器；登录后可独立同步'},memo:{title:'备忘',tag:'把重要的事情随时记录下来',new:'＋ 新建备忘',noun:'备忘',search:'搜索备忘名称、备注或参考网站',placeholder:'例如：需要记住的事情',note:'备忘数据保存在此浏览器；登录后可独立同步'}}[activeModule];const plan=activeModule==='plan',organizing=activeModule==='organize',working=activeModule==='work',memoing=activeModule==='memo';document.body.classList.toggle('organize-mode',organizing);document.body.classList.toggle('work-mode',working);document.body.classList.toggle('language-mode',activeModule==='language');document.body.classList.toggle('results-mode',activeModule==='results');document.body.classList.toggle('future-mode',activeModule==='future');document.body.classList.toggle('memo-mode',memoing);const meetingsActive=document.body.classList.contains('learning-meetings-mode');for(const m of Object.keys(MODULE_KEYS))$('module-'+m).setAttribute('aria-pressed',String(!meetingsActive&&activeModule===m));$('open-learning-meetings').setAttribute('aria-pressed',String(meetingsActive));document.title=cfg.title;$('new-plan').textContent=cfg.new;$('export-backup').textContent='导出'+cfg.noun+' JSON';$('import-backup').textContent='导入'+cfg.noun+' JSON';$('quick-add-title').placeholder='快速添加'+cfg.noun+'…';$('search-input').placeholder='全局检索：名称、备注或参考网站';$('search-input').setAttribute('aria-label','全局检索：名称、备注或参考网站');$('quick-add-title').setAttribute('aria-label',cfg.noun+'名称');$('quick-add-form').setAttribute('aria-label','快速添加'+cfg.noun);$('plan-title').placeholder=cfg.placeholder;$('plan-period').value='daily';$('period-field').hidden=!plan;$('period-tabs').hidden=!plan;$('star-summary').hidden=!plan;$('work-status-field').hidden=!working;$('plan-status').value='待处理';$('progress-label').textContent=plan?PERIODS[activePeriod].progress:cfg.noun+'进度';$('clear-period').textContent=plan?'清空当前标签计划':'清空'+cfg.noun+'内容';$('clear-completed').textContent=plan?'清空当前标签已完成':'清空已完成'+cfg.noun;$('empty-add').textContent='添加一项'+cfg.noun;$('footer-add').textContent='＋ 添加'+cfg.noun;$('plan-dialog').querySelector('label[for="plan-title"]').textContent=cfg.noun+'名称';$('plan-form').querySelector('button[type="submit"]').textContent='保存'+cfg.noun;$('storage-note-text').textContent=cfg.note;$('clear-scope').textContent='仅清理当前'+cfg.noun+'模块中的内容';$('trash-title').textContent=cfg.noun+'回收站';$('archive-title').textContent='已归档'+cfg.noun;$('trash-hint').textContent='删除的'+cfg.noun+'内容保留 30 天，之后自动永久清理。';$('archive-hint').textContent='归档不会删除'+cfg.noun+'内容；可以随时取消归档。';$('sync-copy').textContent=authSession()?'已登录：'+authSession().username:'登录 Supabase 后，可独立同步'+cfg.noun+'数据'}
    function updateDate(){const now=new Date();$('today-date').textContent=formatCalendarDate(now,window.PlannerI18n.locale());$('greeting').textContent=getPlannerGreeting(activeModule,now.getHours())}
    function renderStarSummary(){
      const host=$('star-summary');if(!host)return;
      const supportedModules=['work','language','organize','results','future'];
      if(activeModule!=='plan'&&!supportedModules.includes(activeModule)){host.hidden=true;return}
      host.hidden=false;host.replaceChildren();
      const distribution=getPriorityDistribution(state.plans,state.completions,completionKey,activeModule==='plan'?GLOBAL_SEARCH_PERIODS:null);
      for(const {priority,count,percent} of distribution){
        const button=document.createElement('button');button.type='button';button.className='star-summary-item';button.disabled=count===0;
        button.setAttribute('aria-label',priority+' 星，'+count+' 个未完成任务，占 '+percent+'%'+(count===0?'，不可定位':''));
        const stars=document.createElement('span');stars.className='star-summary-stars';stars.setAttribute('aria-hidden','true');stars.textContent='★'.repeat(priority);
        const countNode=document.createElement('span');countNode.className='star-summary-count';countNode.textContent=String(count);
        const label=document.createElement('span');label.className='star-summary-label';label.textContent=priority+' 星';
        const share=document.createElement('span');share.className='star-summary-percent';share.textContent=percent+'%';button.append(stars,countNode,label,share);
        button.addEventListener('click',()=>{
          $('search-input').value='';activeSearchQuery='';$('category-filter').value='all';
          if(activeModule==='plan'){
            const target=findFirstPriorityPeriod(state.plans,priority,state.completions,completionKey,$('sort-order').value,GLOBAL_SEARCH_PERIODS);
            if(!target){toast('没有找到符合条件的未完成任务');return}
            activePeriod=target.period;activePages[paginationKey()]=Math.floor(target.index/PAGE_SIZE)+1;
            document.querySelectorAll('.period-tab').forEach(tab=>tab.setAttribute('aria-selected',String(tab.dataset.period===target.period)));
          }else{
            const ordered=getCurrentListData().plans,targetIndex=ordered.findIndex(p=>validPriority(p.priority)===priority&&!isCompleted(state.completions,completionKey(p)));
            if(targetIndex<0){toast('没有找到符合条件的未完成任务');return}
            activePages[paginationKey()]=Math.floor(targetIndex/PAGE_SIZE)+1;
          }
          render();const target=list.querySelector('.task:not(.done)[data-priority="'+priority+'"]');
          if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.remove('priority-target-highlight');void target.offsetWidth;target.classList.add('priority-target-highlight')}
        });host.append(button);
      }
    }
    function renderPagination(page,total,pageCount,key){
      const nav=$('pagination-controls');if(!nav)return;nav.replaceChildren();nav.hidden=pageCount<=1;if(pageCount<=1)return;
      const makeButton=(label,className,disabled,onClick)=>{const button=document.createElement('button');button.type='button';button.className='secondary '+className;button.textContent=label;button.disabled=disabled;button.addEventListener('click',onClick);return button};
      const goTo=nextPage=>{activePages[key]=nextPage;render();$('pagination-controls').scrollIntoView({behavior:'smooth',block:'nearest'})};
      const previous=makeButton(window.PlannerI18n.t('上一页'),'pagination-prev',page<=1,()=>goTo(page-1));
      const next=makeButton(window.PlannerI18n.t('下一页'),'pagination-next',page>=pageCount,()=>goTo(page+1));
      const numberButtons=[];const pager=getPagination({total,page,pageSize:PAGE_SIZE}),first=pager.firstPageButton,last=pager.lastPageButton;
      for(let number=first;number<=last;number++){const button=makeButton(String(number),'pagination-page'+(number===page?' is-current':''),number===page,()=>goTo(number));button.setAttribute('aria-label',window.PlannerI18n.t('第')+' '+number+' '+window.PlannerI18n.t('页'));if(number===page)button.setAttribute('aria-current','page');numberButtons.push(button)}
      const info=document.createElement('span');info.className='pagination-info';const start=pager.firstItem,end=pager.lastItem;info.textContent=window.PlannerI18n.t('第')+' '+start+'–'+end+' '+window.PlannerI18n.t('条，共')+' '+total+' '+window.PlannerI18n.t('条');
      nav.append(previous,...numberButtons,next,info);
    }
    function getCurrentListData(){return getPlanList({plans:state.plans,module:activeModule,period:activePeriod,category:$('category-filter').value,query:activeSearchQuery,sort:$('sort-order').value,completions:state.completions})}
    function render(){renderStarSummary();const {allPeriodPlans,plans}=getCurrentListData();const stats=getProgressStats({allPeriodPlans,plans,isDone:p=>isCompleted(state.completions,completionKey(p))});$('clear-period').disabled=!stats.canClearPeriod;$('clear-completed').disabled=!stats.canClearCompleted;const pct=stats.percent;$('progress-label').textContent=activeModule==='plan'?PERIODS[activePeriod].progress:moduleNoun()+'进度';$('progress-count').textContent=`${stats.done} / ${stats.total} 完成`;$('progress-fill').style.width=`${pct}%`;document.querySelector('[role="progressbar"]').setAttribute('aria-valuenow',String(pct));list.replaceChildren();$('empty-state').hidden=plans.length>0;$('list-footer').hidden=plans.length===0;const noMatches=allPeriodPlans.length>0;$('empty-message').textContent=noMatches?'没有找到符合条件的'+moduleRecordLabel():(activeModule==='plan'?'这个周期还没有计划':'还没有'+moduleRecordLabel());$('search-empty-hint').hidden=!noMatches;const pageKey=paginationKey(),pager=getPagination({total:plans.length,page:activePages[pageKey],pageSize:PAGE_SIZE}),pageCount=pager.pageCount,page=pager.page;activePages[pageKey]=page;const visiblePlans=plans.slice(pager.startIndex,pager.endIndex);
      for(const plan of visiblePlans){const li=document.createElement('li');li.className='task'+(isCompleted(state.completions,completionKey(plan))?' done':'');li.dataset.planId=plan.id;li.dataset.priority=String(validPriority(plan.priority));const check=document.createElement('input');check.type='checkbox';check.className='check';check.checked=isCompleted(state.completions,completionKey(plan));check.setAttribute('aria-label',`${plan.title}，标记完成`);check.addEventListener('change',()=>{const checked=check.checked,key=completionKey(plan);const ok=commitState(next=>{next.completions=updateCompletion(next.completions,key,checked);if(activeModule==='work'){const target=next.plans.find(p=>p.id===plan.id);if(target)target.status=checked?'已完成':(target.status==='已完成'?'进行中':target.status)}},{undoLabel:'修改完成状态',render:true,message:'完成状态已更新'});if(!ok)check.checked=!checked});const main=document.createElement('div');main.className='task-main';const title=document.createElement('div');title.className='task-title';title.textContent=plan.title;main.append(title);const categoryTag=document.createElement('span');categoryTag.className='category-tag';if(!getDefaultCategories(activeModule).includes(plan.category))categoryTag.classList.add('user-category-name');categoryTag.textContent=plan.category||state.categories[0];main.append(categoryTag);if(activeModule==='memo'&&plan.memoSourceModule){const sourceTag=document.createElement('span');sourceTag.className='category-tag';sourceTag.textContent=window.PlannerI18n.t('来源：')+window.PlannerI18n.t(MODULE_LABELS[plan.memoSourceModule]||plan.memoSourceModule)+(plan.memoSourcePeriod?' · '+window.PlannerI18n.t(PERIODS[plan.memoSourcePeriod]?.label||plan.memoSourcePeriod):'');main.append(sourceTag)}if(activeModule==='work'){const statusSelect=document.createElement('select');statusSelect.className='work-status';for(const value of ['待处理','进行中','已完成']){const option=document.createElement('option');option.value=value;option.textContent=value;statusSelect.append(option)}statusSelect.value=plan.status||'待处理';statusSelect.setAttribute('aria-label','任务状态');statusSelect.addEventListener('change',()=>{const value=statusSelect.value;const ok=commitState(next=>{const target=next.plans.find(p=>p.id===plan.id);if(!target)return;target.status=value;const key=completionKey(target);next.completions=updateCompletion(next.completions,key,value==='已完成')},{undoLabel:'修改工作状态',render:true,message:'工作状态已更新'});if(!ok)statusSelect.value=plan.status||'待处理'});main.append(statusSelect)}const priority=document.createElement('span');priority.className='priority-display';priority.setAttribute('role','img');priority.setAttribute('aria-label',`${validPriority(plan.priority)} 星优先级`);for(let i=0;i<validPriority(plan.priority);i++){const star=document.createElementNS('http://www.w3.org/2000/svg','svg');star.setAttribute('class','star-icon');star.setAttribute('aria-hidden','true');const use=document.createElementNS('http://www.w3.org/2000/svg','use');use.setAttribute('href','#priority-star');star.append(use);priority.append(star)}main.append(priority);if(plan.dueAt){const due=document.createElement('div');due.className='due-at';due.textContent=`提醒：${formatDueAt(plan.dueAt)}`;main.append(due)}const safeReferenceUrl=normalizeReferenceUrl(plan.referenceUrl);if(safeReferenceUrl){const ref=document.createElement('div');ref.className='task-reference';const label=document.createElement('span');label.className='task-reference-label';label.textContent='参考网站：';const link=document.createElement('a');link.href=safeReferenceUrl;link.textContent=plan.referenceUrl;link.target='_blank';link.rel='noopener noreferrer';link.addEventListener('click',event=>{if(!normalizeReferenceUrl(plan.referenceUrl)){event.preventDefault();return}});ref.append(label,link);main.append(ref)}if(plan.note){const note=document.createElement('div');note.className='task-note';note.textContent=plan.note;main.append(note)}const actions=document.createElement('div');actions.className='task-actions';const edit=document.createElement('button');edit.type='button';edit.className='text-btn';edit.textContent='编辑';edit.setAttribute('aria-label',`编辑：${plan.title}`);edit.addEventListener('click',()=>openDialog(plan));const archive=document.createElement('button');archive.type='button';archive.className='text-btn';archive.textContent='归档';archive.setAttribute('aria-label',`归档：${plan.title}`);archive.addEventListener('click',()=>archivePlan(plan));const del=document.createElement('button');del.type='button';del.className='text-btn delete';del.textContent='删除';del.setAttribute('aria-label',`删除：${plan.title}`);del.addEventListener('click',()=>deletePlan(plan));actions.append(edit,archive,del);li.append(check,main,actions);list.append(li)}
      renderPagination(page,plans.length,pageCount,pageKey);
    }
    function categoryUsageCount(category){return countCategoryUsage(state.plans,state.trash,category)}
    function renderCategoryOptions(){const planSelect=$('plan-category'),filterSelect=$('category-filter');if(!planSelect||!filterSelect)return;const previousPlan=planSelect.value,previousFilter=filterSelect.value;planSelect.replaceChildren();filterSelect.replaceChildren();const allOption=document.createElement('option');allOption.value='all';allOption.textContent='所有分类';filterSelect.append(allOption);for(const category of state.categories){const option=document.createElement('option');option.value=category;option.textContent=category;if(!getDefaultCategories(activeModule).includes(category))option.dataset.userCategory='true';planSelect.append(option);filterSelect.append(option.cloneNode(true))}planSelect.value=state.categories.includes(previousPlan)?previousPlan:state.categories[0];filterSelect.value=previousFilter==='all'||state.categories.includes(previousFilter)?previousFilter:'all'}
    function renderCategoryList(){const root=$('category-list');if(!root)return;root.replaceChildren();for(const category of state.categories){const row=document.createElement('div');row.className='category-manage-row';const info=document.createElement('div');const name=document.createElement('div');name.className='category-manage-name'+(getDefaultCategories(activeModule).includes(category)?'':' user-category-name');name.textContent=category;const meta=document.createElement('small');meta.className='category-manage-meta';meta.replaceChildren(document.createTextNode(moduleText('关联计划：')),document.createTextNode(String(categoryUsageCount(category))),document.createTextNode('（含回收站）'));info.append(name,meta);const actions=document.createElement('div');actions.className='category-manage-actions';const edit=document.createElement('button');edit.type='button';edit.className='secondary';edit.textContent='编辑';edit.disabled=category==='未分类'&&getDefaultCategories(activeModule).includes(category);edit.addEventListener('click',()=>startEditCategory(category));const del=document.createElement('button');del.type='button';del.className='secondary';del.textContent='删除';del.disabled=state.categories.length<=1||(category==='未分类'&&getDefaultCategories(activeModule).includes(category));del.addEventListener('click',()=>requestDeleteCategory(category));actions.append(edit,del);row.append(info,actions);root.append(row)}}
    function resetCategoryForm(){editingCategory=null;$('category-form').reset();$('category-error').textContent='';$('category-submit').textContent='添加分类';$('category-cancel-edit').hidden=true}
    function startEditCategory(category){if(category==='未分类'&&getDefaultCategories(activeModule).includes(category)){toast('「未分类」是系统固定分类，不能编辑。');return}editingCategory=category;$('category-name').value=category;$('category-error').textContent='';$('category-submit').textContent='保存分类';$('category-cancel-edit').hidden=false;$('category-name').focus()}
    function requestDeleteCategory(category){if(category==='未分类'&&getDefaultCategories(activeModule).includes(category)){toast('「未分类」是系统固定分类，不能删除。');return}if(state.categories.length<=1){toast(window.PlannerI18n.t('至少保留一个分类。'));return}const usage=categoryUsageCount(category);if(!usage){if(!askConfirm(window.PlannerI18n.t('确定删除此分类？')))return;const ok=commitState(next=>{next.categories=next.categories.filter(item=>item!==category)},{undoLabel:'删除分类',render:true,message:'分类已删除。'});if(ok)resetCategoryForm();return}deletingCategory=category;$('category-delete-name').textContent=category;$('category-delete-name').classList.toggle('user-category-name',!getDefaultCategories(activeModule).includes(category));$('category-delete-count').textContent=String(usage);const target=$('category-delete-target');target.replaceChildren();for(const item of state.categories){if(item===category)continue;const option=document.createElement('option');option.value=item;option.textContent=item;if(!getDefaultCategories(activeModule).includes(item))option.dataset.userCategory='true';target.append(option)}$('category-delete-dialog').showModal()}
    function confirmDeleteCategory(){const source=deletingCategory,target=$('category-delete-target').value;if(!source||!target||source===target||!state.categories.includes(source)||!state.categories.includes(target)){toast(window.PlannerI18n.t('请选择一个有效的目标分类。'));return}const now=new Date().toISOString();commitState(next=>{if(!next.categories.includes(source)||!next.categories.includes(target))throw new Error('分类已发生变化，请重新操作。');next.plans.forEach(plan=>{if(plan.category===source){plan.category=target;plan.updatedAt=now}});next.trash.forEach(item=>{if(item.plan?.category===source){item.plan.category=target;item.plan.updatedAt=now}});next.categories=next.categories.filter(item=>item!==source)},{undoLabel:'删除分类并转移计划',render:true,after:()=>{deletingCategory=null;$('category-delete-dialog').close();renderTrash();renderArchive()},message:'分类已删除，关联计划已转移。'})}
    let editingCategory=null,deletingCategory=null;
    
    function setPriority(value){selectedPriority=validPriority(Number(value));document.querySelectorAll('.priority-choice').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.priority)===selectedPriority)))}
    function openDialog(plan=null){editingId=plan?.id??null;form.reset();$('plan-move-field').hidden=!(activeModule==='plan'&&Boolean(plan));$('plan-move-target').value='work';const noun=moduleNoun();$('dialog-title').textContent=plan?'编辑'+noun:'新建'+noun;$('plan-title').value=plan?.title??'';$('plan-reference-url').value=plan?.referenceUrl??'';$('plan-note').value=plan?.note??'';$('plan-due-at').value=validDueAt(plan?.dueAt)?plan.dueAt:'';$('plan-period').value=plan?.period??activePeriod;$('plan-category').value=plan?.category??state.categories[0];$('plan-status').value=plan?.status||'待处理';setPriority(plan?.priority??1);$('title-error').textContent='';dialog.showModal();requestAnimationFrame(()=>$('plan-title').focus())}
    function closeDialog(){dialog.close();editingId=null}
    function movePlanToModule(targetModule){
      const allowed=['work','organize','language','results','future'];
      if(activeModule!=='plan'||!editingId||!allowed.includes(targetModule))return;
      const sourcePlan=state.plans.find(plan=>plan.id===editingId);
      if(!sourcePlan){showStorageError('要移动的计划已不存在，请刷新后重试。');return}
      const title=$('plan-title').value.trim();
      if(!title){$('title-error').textContent='请填写计划名称。';$('plan-title').focus();return}
      const targetKey=MODULE_KEYS[targetModule],now=new Date().toISOString();
      if(!askConfirm('确定移动该计划到所选模块吗？原计划会从计划模块删除，目标模块中会创建一条未完成事项。'))return;
      // The page-level message is hidden behind the open dialog, so repeat the reason inside it.
      const moveFailed=message=>{showStorageError(message);$('title-error').textContent=message;$('plan-title').focus()};
      // Always read the stored destination again: the cache holds an empty state when that data is unreadable.
      let previousRaw=null,previousMeta=null,destination=null,written=false;
      // Restores each key on its own, so one failure does not leave the other changed.
      const rollback=()=>{let restored=true;for(const [key,value] of [[SYNC_META_KEY,previousMeta],[targetKey,previousRaw]]){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value)}catch(rollbackError){restored=false}}return restored};
      try{
        previousRaw=localStorage.getItem(targetKey);
        previousMeta=localStorage.getItem(SYNC_META_KEY);
        let stored=emptyModuleState(targetModule);
        if(previousRaw!==null){try{stored=JSON.parse(previousRaw)}catch(parseError){stored=null}}
        const parsed=safeState(stored,targetModule);
        if(!parsed){storageBlockedModules.add(targetModule);throw new Error('目标模块的数据格式无法识别；为避免覆盖，移动已取消。')}
        const movedId=crypto.randomUUID?crypto.randomUUID():`moved-${Date.now()}-${Math.random().toString(16).slice(2)}`;
        const moved={id:movedId,title,note:$('plan-note').value.trim(),referenceUrl:$('plan-reference-url').value.trim().slice(0,2048),period:'daily',category:parsed.categories[0]||MODULE_CATEGORIES[targetModule][0],status:'待处理',priority:validPriority(selectedPriority),dueAt:'',notifiedFor:'',createdAt:sourcePlan.createdAt||now,updatedAt:now};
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
        moveFailed(error.message||'目标模块保存失败，原计划保持不变。');return;
      }
      const ok=commitState(next=>{
        const index=next.plans.findIndex(plan=>plan.id===editingId);
        if(index<0)throw new Error('要移动的计划已不存在；目标模块未完成移动。');
        const moving=next.plans[index];
        next.completions=updateCompletion(next.completions,completionKey(moving),false);
        next.plans.splice(index,1);
      },{clearUndo:true,render:true,after:()=>{closeDialog();render()},message:'计划已移动到目标模块'});
      if(!ok){
        moveFailed(rollback()?'保存失败：浏览器存储空间不可用。请检查浏览器设置。':'计划未能从原模块删除；请检查目标模块是否出现重复记录。');
        return;
      }
      storageBlockedModules.delete(targetModule);
      moduleCache[targetModule]=cloneState(destination);
    }
    function deletePlan(plan){if(!askConfirm(`将“${plan.title}”移入回收站？可在 30 天内恢复。`))return;if(trashPlans([plan]))toast('计划已移入回收站',true)}
    function archivePlan(plan){const id=plan.id,archivedAt=new Date().toISOString();commitState(next=>{next.plans=updatePlanArchive(next.plans,id,archivedAt)},{undoLabel:'归档计划',render:true,message:'计划已归档'})}
    function removePlans(plans){if(trashPlans(plans))toast(`已将 ${plans.length} 个计划移入回收站`,true)}
    function clearCurrentTab(){const plans=getActiveTabPlans(state.plans,activeModule,activePeriod);if(!plans.length)return;const name=activeModule==='plan'?PERIODS[activePeriod].label:moduleNoun();if(!askConfirm(`确定将“${name}”标签中的全部 ${plans.length} 个计划移入回收站吗？可在 30 天内恢复。`))return;removePlans(plans)}
    function clearCompletedInCurrentTab(){const completed=getCompletedTabPlans(state.plans,activeModule,activePeriod,plan=>isCompleted(state.completions,completionKey(plan)));if(!completed.length)return;const name=activeModule==='plan'?PERIODS[activePeriod].label:moduleNoun();if(!askConfirm(`确定将“${name}”标签中已完成的 ${completed.length} 个计划移入回收站吗？可在 30 天内恢复。`))return;removePlans(completed)}

    // Phase 3: trace important user operations without changing their business logic.
    // Nested synchronous calls share an Execution ID; asynchronous calls retain their own span.
    const __plannerTraceStack=[];
    function __plannerTraceWrap(functionName, original, resolveName){
      return function(...args){
        const logger=window.AppLogger;
        if(!logger||typeof logger.start!=='function')return original.apply(this,args);
        const resolvedName=resolveName?resolveName(args):functionName;
        const parent=__plannerTraceStack.length?__plannerTraceStack[__plannerTraceStack.length-1]:null;
        let trace;
        try{trace=logger.start(activeModule||'System',resolvedName,{module:activeModule||'System'},parent)}catch(_){}
        if(!trace)return original.apply(this,args);
        __plannerTraceStack.push(trace);
        let result;
        try{result=original.apply(this,args)}
        catch(error){__plannerTraceStack.pop();try{const pending=logger.fail(trace,error,{operation:resolvedName});if(pending&&pending.catch)pending.catch(()=>{})}catch(_){}throw error}
        __plannerTraceStack.pop();
        const complete=value=>{try{const pending=logger.end(trace,value===false?'NO_CHANGE':'SUCCESS',{operation:resolvedName,returnedFalse:value===false});if(pending&&pending.catch)pending.catch(()=>{})}catch(_){}return value};
        if(result&&typeof result.then==='function'){
          return Promise.resolve(result).then(value=>complete(value),error=>{
            try{const pending=logger.fail(trace,error,{operation:resolvedName});if(pending&&pending.catch)pending.catch(()=>{})}catch(_){}
            throw error;
          });
        }
        return complete(result);
      };
    }
    const __plannerTraceOriginals={load,loadModuleState,save,switchModule,commitState,quickAddPlan,openDialog,closeDialog,deletePlan,archivePlan,removePlans,clearCurrentTab,clearCompletedInCurrentTab,trashPlans,restoreTrashItem,undoLastAction,cleanExpiredTrash,exportBackup,validateBackup,confirmDeleteCategory,requestDeleteCategory,migrateLegacyPlanWorkCategory,requestNotificationPermission};
    const __plannerTraceSetters={
      load:fn=>{load=fn},loadModuleState:fn=>{loadModuleState=fn},save:fn=>{save=fn},switchModule:fn=>{switchModule=fn},
      commitState:fn=>{commitState=fn},quickAddPlan:fn=>{quickAddPlan=fn},openDialog:fn=>{openDialog=fn},closeDialog:fn=>{closeDialog=fn},
      deletePlan:fn=>{deletePlan=fn},archivePlan:fn=>{archivePlan=fn},removePlans:fn=>{removePlans=fn},clearCurrentTab:fn=>{clearCurrentTab=fn},
      clearCompletedInCurrentTab:fn=>{clearCompletedInCurrentTab=fn},trashPlans:fn=>{trashPlans=fn},restoreTrashItem:fn=>{restoreTrashItem=fn},
      undoLastAction:fn=>{undoLastAction=fn},cleanExpiredTrash:fn=>{cleanExpiredTrash=fn},exportBackup:fn=>{exportBackup=fn},
      validateBackup:fn=>{validateBackup=fn},confirmDeleteCategory:fn=>{confirmDeleteCategory=fn},requestDeleteCategory:fn=>{requestDeleteCategory=fn},
      migrateLegacyPlanWorkCategory:fn=>{migrateLegacyPlanWorkCategory=fn},requestNotificationPermission:fn=>{requestNotificationPermission=fn}
    };
    const __plannerTraceTargets=[
      ['load'],['loadModuleState'],['save'],['switchModule'],['commitState',args=>args[1]?.undoLabel||'commitState'],
      ['quickAddPlan'],['openDialog'],['closeDialog'],['deletePlan'],['archivePlan'],['removePlans'],
      ['clearCurrentTab'],['clearCompletedInCurrentTab'],['trashPlans',args=>args[0]?.length>1?'batchTrashPlans':'trashPlans'],
      ['restoreTrashItem'],['undoLastAction'],['cleanExpiredTrash'],['exportBackup'],['validateBackup'],
      ['confirmDeleteCategory'],['requestDeleteCategory'],['migrateLegacyPlanWorkCategory'],['requestNotificationPermission']
    ];

    const gate=$('access-gate'),appShell=()=>plannerRoot||$('app-shell');
    function renderReleaseHistory(markdown){const host=$('release-history');host.textContent='';for(const item of parseReleaseHistory(markdown)){const entry=document.createElement('section');entry.className='release-entry';const title=document.createElement('h3');title.textContent=item.title;entry.appendChild(title);const ul=document.createElement('ul');for(const text of item.items){const li=document.createElement('li');li.textContent=text;ul.appendChild(li)}entry.appendChild(ul);host.appendChild(entry)}if(!host.children.length)host.textContent=window.PlannerI18n.t('未找到版本记录，请点击下方 GitHub 链接查看。')}
    async function loadReleaseHistory(){const lang=window.PlannerI18n.getLanguage();const link=$('release-github-link');if(link)link.href='https://github.com/ouyangxinwei/daily_weekly_planner/blob/main/'+(lang==='en'?'CHANGELOG.en.md':lang==='ja'?'CHANGELOG.ja.md':'CHANGELOG.md');const host=$('release-history');host.textContent='正在读取更新履历…';try{const lang=window.PlannerI18n.getLanguage(),file=lang==='en'?'CHANGELOG.en.md':lang==='ja'?'CHANGELOG.ja.md':'CHANGELOG.md';const response=await fetch('./'+file,{cache:'no-store'});if(!response.ok)throw new Error('HTTP '+response.status);renderReleaseHistory(await response.text())}catch(error){host.textContent='暂时无法在线读取更新履历。请检查网络，或点击下方 GitHub 链接查看。'}}
    async function refreshReleaseStatus(){const status=$('release-deploy-status'),label=$('release-deploy-text'),meta=$('release-deploy-meta');status.className='release-status pending';label.textContent='正在检查…';meta.textContent='正在读取 main 分支与 GitHub Pages 部署记录。';try{const headers={Accept:'application/vnd.github+json'};const [commitResponse,runsResponse]=await Promise.all([fetch('https://api.github.com/repos/ouyangxinwei/daily_weekly_planner/commits/main',{headers,cache:'no-store'}),fetch('https://api.github.com/repos/ouyangxinwei/daily_weekly_planner/actions/runs?branch=main&per_page=20',{headers,cache:'no-store'})]);if(!commitResponse.ok||!runsResponse.ok)throw new Error('GitHub API 暂不可用（HTTP '+(!commitResponse.ok?commitResponse.status:runsResponse.status)+'）');const commit=await commitResponse.json(),data=await runsResponse.json(),runs=(data.workflow_runs||[]).filter(run=>run.name&&run.name.toLowerCase().includes('pages build and deployment')&&run.head_branch==='main');const matching=runs.filter(run=>run.head_sha===commit.sha).sort((a,b)=>new Date(b.updated_at)-new Date(a.updated_at))[0];const latest=runs[0];const shortSha=commit.sha.slice(0,7);if(matching&&matching.status==='completed'&&matching.conclusion==='success'){status.className='release-status success';label.textContent='部署成功';meta.textContent='GitHub Pages 构建与部署已成功 · '+shortSha+' · '+new Date(matching.updated_at).toLocaleString(window.PlannerI18n.locale())+' · '+(matching.html_url||'')}else if(matching&&(matching.status!=='completed'||matching.conclusion==='')){status.className='release-status pending';label.textContent='正在部署';meta.textContent='当前 main 提交 '+shortSha+' 的 Pages 部署尚未完成。'+(matching.html_url?' 查看运行记录：'+matching.html_url:'')}else if(matching&&matching.conclusion!=='success'){status.className='release-status failure';label.textContent='部署失败';meta.textContent='当前 main 提交 '+shortSha+' 的部署结果：'+matching.conclusion+'。'+(matching.html_url?' 查看运行记录：'+matching.html_url:'')}else{status.className='release-status pending';label.textContent='等待部署记录';meta.textContent='main 最新提交 '+shortSha+' 尚无对应的 Pages 部署结果。'+(latest?' 最近一次部署记录：'+latest.conclusion+'（'+latest.head_sha.slice(0,7)+'）':'')}}catch(error){status.className='release-status failure';label.textContent='检查失败';meta.textContent=(error.message||'无法连接 GitHub')+'。可点击刷新重试。'}}
    const runtimeVersionFallback=APP_VERSION.split('_')[0];
        function applyRuntimeVersion(value){const display=normalizeVersionDisplay(value);if(!display)return;$('runtime-version').textContent=display;$('release-current-version').textContent=display}
        let runtimeVersionRequest=0;
        async function refreshRuntimeVersion(){const request=++runtimeVersionRequest;try{const response=await fetch('../../VERSION?runtime='+Date.now(),{cache:'no-store'});if(!response.ok)throw new Error('Unable to read VERSION');const version=await response.text();if(request===runtimeVersionRequest)applyRuntimeVersion(version)}catch(error){/* Keep the embedded version when offline or when VERSION is unavailable. */}}
    async function refreshAutomationStatus(){const status=$('automation-last-status'),label=$('automation-last-text'),meta=$('automation-last-meta'),link=$('automation-last-run');status.className='automation-status pending';label.textContent='正在检查…';meta.textContent='正在读取 GitHub Actions 最近一次自动化测试记录。';try{const response=await fetch('https://api.github.com/repos/ouyangxinwei/daily_weekly_planner/actions/workflows/nightly-e2e.yml/runs?per_page=5',{headers:{Accept:'application/vnd.github+json'},cache:'no-store'});if(!response.ok)throw new Error('GitHub API 暂不可用（HTTP '+response.status+'）');const data=await response.json(),runs=(data.workflow_runs||[]).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)),run=runs[0];if(!run){status.className='automation-status pending';label.textContent='暂无运行记录';meta.textContent='首次自动化测试运行后，这里会显示结果。';link.href='https://github.com/ouyangxinwei/daily_weekly_planner/actions/workflows/nightly-e2e.yml';return}const names={success:'测试通过',failure:'测试失败',cancelled:'已取消',timed_out:'运行超时',action_required:'需要处理'};if(run.status!=='completed'){status.className='automation-status pending';label.textContent=run.status==='in_progress'?'正在运行':'等待运行'}else if(run.conclusion==='success'){status.className='automation-status success';label.textContent=names.success}else{status.className='automation-status failure';label.textContent=names[run.conclusion]||('运行结果：'+run.conclusion)}const started=run.run_started_at||run.created_at,ended=run.updated_at,duration=started&&ended?Math.max(0,Math.round((new Date(ended)-new Date(started))/60000))+' 分钟':'时长暂不可用';meta.textContent='运行 #'+run.run_number+' · '+new Date(run.created_at).toLocaleString(window.PlannerI18n.locale())+' · '+duration+' · '+(run.head_sha||'').slice(0,7);link.href=run.html_url||'https://github.com/ouyangxinwei/daily_weekly_planner/actions/workflows/nightly-e2e.yml';link.textContent='查看本次运行与测试报告'}catch(error){status.className='automation-status failure';label.textContent='检查失败';meta.textContent=(error.message||'无法连接 GitHub')+'。可点击刷新重试。';link.href='https://github.com/ouyangxinwei/daily_weekly_planner/actions/workflows/nightly-e2e.yml';link.textContent='打开 GitHub Actions'}}
    // Startup steps (modular framework batch 11b). These statements used to run at top level, where
    // they were written between the declarations above; startPlanner() now runs them in the same order.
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
      Promise.resolve(task).catch(error=>allCloudMessage(error?.message||'整体同步启动失败。')).finally(()=>{delete button.dataset.syncRunning});
    });
    // Authenticate at the entry gate so workspace sync is ready immediately after entry.
$('access-form')?.addEventListener('submit',async event=>{
      event.preventDefault();
      entryDiagnostic('login-submit',{isTrusted:event.isTrusted,submitterId:event.submitter?.id||null});
      const username=$('gate-username').value.trim(),password=$('gate-password').value;
      try{
        const url=$('gate-url').value.trim().replace(/\/$/,''),key=$('gate-key').value.trim();
        if(!username||!password)throw new Error('请填写数据库用户名和密码。');
        if(!/^https:\/\//i.test(url)||!key)throw new Error('请填写 Supabase 项目 URL 和公开客户端 key。');
        entryDiagnostic('login-rpc-start',{urlPresent:Boolean(url),keyPresent:Boolean(key),usernamePresent:Boolean(username)});
        cloudConfig={url,key};$('sync-url').value=url;$('sync-key').value=key;cloudSettingsSaved();$('access-error').textContent='正在验证…';
        const ok=await supabaseRequest('/rest/v1/rpc/planner_login',{method:'POST',body:JSON.stringify({p_username:username,p_password:password})});
        if(ok!==true)throw new Error('用户名或密码不正确。');
        entryDiagnostic('login-rpc-success');
        window.PlannerAuth.signIn({username,password});$('access-error').textContent='';$('gate-password').value='';
        updateCloudUI();
        entryDiagnostic('dispatch-cloud-authenticated');
        window.PlannerAuth.announceSignedIn();
      }catch(error){
        entryDiagnostic('login-rpc-failed',{errorName:error?.name||'Error'});
        $('access-error').textContent=error.message||'登录失败，请检查网络和项目设置。';$('gate-password').value='';$('gate-password').focus();
      }
    });
    }
    // Module buttons and theme; bound before data is loaded so a data error cannot disable navigation.
    function bindModuleSwitchAndTheme(){
    // Bind core controls before loading/rendering local data so a data error cannot disable navigation.
for(const moduleName of Object.keys(MODULE_KEYS))$('module-'+moduleName)?.addEventListener('click',()=>switchModule(moduleName));
    initTheme();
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
    // Restore the saved sort mode.
    function restoreSortOrder(){
    $('sort-order').value=loadSortMode();
    }
    // Category dialog. Runs before installActionTracing, so it binds the untraced confirmDeleteCategory, as before.
    function bindCategoryManagement(){
    $('manage-categories').addEventListener('click',()=>{resetCategoryForm();renderCategoryList();$('category-dialog').showModal()});
    $('category-close').addEventListener('click',()=>$('category-dialog').close());
    $('category-cancel-edit').addEventListener('click',resetCategoryForm);
    $('category-form').addEventListener('submit',event=>{event.preventDefault();const name=$('category-name').value.trim();if(!name){$('category-error').textContent=window.PlannerI18n.t('分类名称不能为空。');$('category-name').focus();return}if(name.length>30){$('category-error').textContent=window.PlannerI18n.t('分类名称不能超过 30 个字符。');return}if(state.categories.some(item=>item.toLocaleLowerCase()===name.toLocaleLowerCase()&&item!==editingCategory)){$('category-error').textContent=window.PlannerI18n.t('分类名称已存在。');$('category-name').focus();return}const old=editingCategory;const ok=commitState(next=>{if(old){const index=next.categories.indexOf(old);if(index<0)throw new Error('分类不存在，请刷新后重试。');next.categories[index]=name;const now=new Date().toISOString();next.plans.forEach(plan=>{if(plan.category===old){plan.category=name;plan.updatedAt=now}});next.trash.forEach(item=>{if(item.plan?.category===old){item.plan.category=name;item.plan.updatedAt=now}})}else next.categories.push(name)},{undoLabel:old?'编辑分类':'添加分类',render:true,after:()=>{resetCategoryForm();renderTrash();renderArchive()},message:old?'分类已更新':'分类已添加'});if(!ok)return});
    $('category-delete-close').addEventListener('click',()=>{deletingCategory=null;$('category-delete-dialog').close()});
    $('category-delete-cancel').addEventListener('click',()=>{deletingCategory=null;$('category-delete-dialog').close()});
    $('category-delete-confirm').addEventListener('click',confirmDeleteCategory);
    $('category-delete-dialog').addEventListener('click',event=>{if(event.target===$('category-delete-dialog')){deletingCategory=null;$('category-delete-dialog').close()}});
    }
    // Wrap the traced actions with AppLogger tracing (replaces the function bindings).
    function installActionTracing(){
    for(const [name,resolveName] of __plannerTraceTargets){
      const original=__plannerTraceOriginals[name],setter=__plannerTraceSetters[name];
      if(typeof original==='function'&&setter)setter(__plannerTraceWrap(name,original,resolveName));
    }
    }
    // Undo, trash, archive, period tabs, quick add, plan dialog, backup, search, filter and sort; bound after tracing, so they use the traced actions, as before.
    function bindPlanControls(){
    $('notice-undo').addEventListener('click',undoLastAction);
    // PDF export control was removed from the UI; do not bind an event to a missing element.
$('open-trash')?.addEventListener('click',()=>{cleanExpiredTrash();renderTrash();$('trash-dialog').showModal()});
    $('trash-close').addEventListener('click',()=>$('trash-dialog').close());
    $('trash-done').addEventListener('click',()=>$('trash-dialog').close());
    $('trash-select-all').addEventListener('click',()=>{const checks=[...$('trash-list').querySelectorAll('input[type=checkbox]')];const all=checks.length&&checks.every(c=>c.checked);checks.forEach(c=>c.checked=!all);$('trash-select-all').textContent=all?'全选':'取消全选'});
    $('trash-restore-selected').addEventListener('click',()=>{const indexes=[...$('trash-list').querySelectorAll('input[type=checkbox]:checked')].map(c=>Number(c.dataset.trashIndex)).sort((a,b)=>b-a);if(!indexes.length){toast('请先选择要恢复的计划');return}const eligible=indexes.filter(index=>{const item=state.trash[index];return item&&!state.plans.some(p=>p.id===item.plan.id)});if(!eligible.length){toast('没有可恢复的计划：可能存在相同 ID');return}commitState(next=>{const result=restoreTrashEntries(next.plans,next.completions,next.trash,eligible);next.plans=result.plans;next.completions=result.completions;next.trash=result.trash},{undoLabel:'批量恢复计划',render:true,after:()=>{renderTrash();updateTrashCount()},message:`已恢复 ${eligible.length} 个计划`})});
    $('trash-delete-selected').addEventListener('click',()=>{const indexes=[...$('trash-list').querySelectorAll('input[type=checkbox]:checked')].map(c=>Number(c.dataset.trashIndex)).sort((a,b)=>b-a);if(!indexes.length){toast('请先选择要永久删除的计划');return}if(!askConfirm(`永久删除选中的 ${indexes.length} 个计划？此操作无法撤销。`))return;commitState(next=>{next.trash=removeTrashItems(next.trash,indexes)},{clearUndo:true,after:()=>{renderTrash();updateTrashCount()},message:`已永久删除 ${indexes.length} 个计划`})});
    $('trash-empty').addEventListener('click',()=>{if(!state.trash.length)return;if(!askConfirm(`永久删除回收站中的全部 ${state.trash.length} 个计划？此操作无法撤销。`))return;commitState(next=>{next.trash=removeTrashItems(next.trash,next.trash.map((item,index)=>index))},{clearUndo:true,after:()=>{renderTrash();updateTrashCount()},message:'回收站已清空'})});
    $('open-archive')?.addEventListener('click',()=>{renderArchive();$('archive-dialog').showModal()});
    $('archive-close').addEventListener('click',()=>$('archive-dialog').close());
    $('archive-done').addEventListener('click',()=>$('archive-dialog').close());
    document.querySelectorAll('.period-tab').forEach(tab=>tab.addEventListener('click',()=>{activePeriod=tab.dataset.period;document.querySelectorAll('.period-tab').forEach(t=>t.setAttribute('aria-selected',String(t===tab)));render()}));
    $('quick-add-form').addEventListener('submit',event=>{event.preventDefault();quickAddPlan()});
    $('quick-add-title').addEventListener('input',()=>$('quick-add-error').classList.remove('show'));
    $('new-plan').addEventListener('click',()=>openDialog());
    $('empty-add').addEventListener('click',()=>openDialog());
    $('footer-add').addEventListener('click',()=>openDialog());
    $('close-dialog').addEventListener('click',closeDialog);
    $('cancel-dialog').addEventListener('click',closeDialog);
    $('export-backup').addEventListener('click',exportBackup);
    $('export-full-backup').addEventListener('click',exportFullBackup);
    $('import-backup').addEventListener('click',()=>$('backup-file').click());
    $('backup-file').addEventListener('change',event=>{const file=event.target.files?.[0];event.target.value='';if(file)importBackup(file)});
    $('clear-period').addEventListener('click',clearCurrentTab);
    $('clear-completed').addEventListener('click',clearCompletedInCurrentTab);
    $('plan-move-button').addEventListener('click',()=>movePlanToModule($('plan-move-target').value));
    dialog.addEventListener('click',event=>{if(event.target===dialog)closeDialog()});
    form.addEventListener('submit',event=>{event.preventDefault();const title=$('plan-title').value.trim();if(!title){$('title-error').textContent='请填写'+moduleNoun()+'名称。';$('plan-title').focus();return}const wasEditing=Boolean(editingId),id=editingId,now=new Date().toISOString(),period=activeModule!=='plan'?'daily':$('plan-period').value,note=$('plan-note').value.trim(),referenceUrl=$('plan-reference-url').value.trim().slice(0,2048),category=$('plan-category').value,dueAt=validDueAt($('plan-due-at').value),priority=selectedPriority,status=activeModule==='work'?$('plan-status').value:'待处理';const ok=commitState(next=>{if(id){const plan=next.plans.find(p=>p.id===id);if(!plan)throw new Error('要编辑的计划已不存在');const previousPeriod=plan.period,dueAtChanged=plan.dueAt!==dueAt;plan.title=title;plan.period=period;plan.note=note;plan.referenceUrl=referenceUrl;plan.category=category;plan.status=status;const statusKey=completionKey(plan);if(activeModule==='work')next.completions=updateCompletion(next.completions,statusKey,status==='已完成');plan.priority=priority;plan.dueAt=dueAt;if(dueAtChanged)plan.notifiedFor='';plan.cycleId=RANDOM_BASE[period]?(previousPeriod===period&&plan.cycleId?plan.cycleId:periodKey(period)):undefined;plan.updatedAt=now}else next.plans.push({id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`,title,note,referenceUrl,period,category,status,priority,dueAt,notifiedFor:'',cycleId:RANDOM_BASE[period]?periodKey(period):undefined,createdAt:now,updatedAt:now});if(activeModule==='work'){const saved=next.plans.find(p=>p.id===id)||next.plans[next.plans.length-1];if(saved){const statusKey=completionKey(saved);next.completions=updateCompletion(next.completions,statusKey,status==='已完成')}}},{undoLabel:wasEditing?'编辑计划':'新建计划',after:()=>{activePeriod=period;document.querySelectorAll('.period-tab').forEach(t=>t.setAttribute('aria-selected',String(t.dataset.period===period)));closeDialog();render()},message:wasEditing?'计划已更新':'计划已添加'});if(ok&&validDueAt($('plan-due-at').value)){requestNotificationPermission().then(permission=>{if(permission==='denied')toast('计划已保存，但浏览器通知权限未开启');else if(permission==='unsupported')toast('计划已保存，但此浏览器不支持通知')})}});
    renderCategoryOptions();
    document.querySelectorAll('.priority-choice').forEach(button=>button.addEventListener('click',()=>setPriority(button.dataset.priority)));
    $('global-search-button').addEventListener('click',globalSearch);
    $('search-input').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();globalSearch()}});
    $('category-filter').addEventListener('change',()=>{resetActivePage();render()});
    $('sort-order').addEventListener('change',()=>{const mode=$('sort-order').value;if(SORT_MODES.includes(mode)){try{localStorage.setItem(SORT_KEY,mode)}catch(error){}}else $('sort-order').value='priority-desc';resetActivePage();render()});
    }
    // Cloud account dialog, sign-in and sign-out.
    function bindCloudAccount(){
    $('cloud-account').addEventListener('click',()=>{$('sync-dialog').showModal();updateCloudUI()});
    $('open-cloud-account').addEventListener('click',()=>{$('sync-dialog').showModal();updateCloudUI()});
    $('sync-login').addEventListener('click',async()=>{try{const username=$('sync-username').value.trim(),password=$('sync-password').value,url=$('sync-url').value.trim().replace(/\/$/,''),key=$('sync-key').value.trim();if(!username||!password)throw new Error('请填写数据库用户名和密码。');if(!/^https:\/\//i.test(url)||!key)throw new Error('请填写 Supabase 项目 URL 和公开客户端 key。');cloudConfig={url,key};cloudSettingsSaved();const ok=await supabaseRequest('/rest/v1/rpc/planner_login',{method:'POST',body:JSON.stringify({p_username:username,p_password:password})});if(ok!==true)throw new Error('用户名或密码不正确。');window.PlannerAuth.signIn({username,password});$('sync-password').value='';cloudMessage('云端账号登录成功。');updateCloudUI();}catch(error){cloudMessage(error.message||'云端登录失败。');$('sync-password').value='';}});
    $('sync-close').addEventListener('click',()=>$('sync-dialog').close());
    $('sync-done').addEventListener('click',()=>$('sync-dialog').close());
    $('sync-save-config').addEventListener('click',()=>{try{getCloudConfig();cloudMessage('Supabase 连接设置已保存。')}catch(error){cloudMessage(error.message)}});
    $('sync-logout').addEventListener('click',event=>{
      entryDiagnostic('logout-click',{isTrusted:event.isTrusted,targetId:event.target instanceof Element?(event.target.id||event.target.tagName.toLowerCase()):null,currentTargetId:event.currentTarget?.id||null});
      window.PlannerAuth.signOut();$('sync-dialog').close();appShell().hidden=true;gate.hidden=false;const syncPassword=$('sync-password');if(syncPassword)syncPassword.value='';const gatePassword=$('gate-password');if(gatePassword)gatePassword.value='';window.PlannerCredentialFields?.clearSyncPasswordField();updateCloudUI();
      entryDiagnostic('logout-ui-reset');
      window.PlannerAuth.announceSignedOut();
    });
    }
    // Release notes and the runtime version check (immediate check, focus, visibility, 5-minute timer).
    function startReleaseAndVersionInfo(){
    window.addEventListener('planner-language-change',()=>{if($('release-dialog').open)loadReleaseHistory()});
    applyRuntimeVersion(runtimeVersionFallback);
    refreshRuntimeVersion();
    window.addEventListener('focus',refreshRuntimeVersion);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshRuntimeVersion()});
    window.setInterval(refreshRuntimeVersion,5*60*1000);
    $('open-release').addEventListener('click',()=>{$('release-dialog').showModal();loadReleaseHistory();refreshReleaseStatus()});
    $('release-close').addEventListener('click',()=>$('release-dialog').close());
    $('release-done').addEventListener('click',()=>$('release-dialog').close());
    $('release-refresh').addEventListener('click',refreshReleaseStatus);
    }
    // Automation test status dialog.
    function bindAutomationTests(){
    $('open-automation-tests').addEventListener('click',()=>{$('automation-dialog').showModal();refreshAutomationStatus()});
    $('automation-close').addEventListener('click',()=>$('automation-dialog').close());
    $('automation-done').addEventListener('click',()=>$('automation-dialog').close());
    $('automation-refresh').addEventListener('click',refreshAutomationStatus);
    }
    function startPlanner(ctx){
      if(ctx&&ctx.root)plannerRoot=ctx.root;if(ctx&&typeof ctx.reportError==='function')reportError=ctx.reportError;
      bindEntryActions();bindModuleSwitchAndTheme();connectCloudConfig();bindCloudSyncButtons();restoreSortOrder();bindCategoryManagement();installActionTracing();bindPlanControls();bindCloudAccount();startReleaseAndVersionInfo();bindAutomationTests();
      boot(ctx);
    }
    // Boot block (modular framework batch 11a). The registry starts it with startNow, so it still runs
    // synchronously at this point of the script; without the registry it is called directly.
    function boot(){
    const loggerBootTrace=window.AppLogger?window.AppLogger.start('System','app.initialize',{phase:'startup'}):null;if(window.AppLogger)window.AppLogger.init({appVersion:APP_VERSION}).then(result=>{if(loggerBootTrace)window.AppLogger.end(loggerBootTrace,result.ok?'SUCCESS':'DEGRADED',{storage:result.storage});if(!result.ok)window.AppLogger.warn('System','AppLogger.init','Persistent log storage unavailable; temporary memory fallback active',result.error)});
    readCloudSettings();if(window.PlannerHealthCheck)window.PlannerHealthCheck.init({appVersion:APP_VERSION,moduleKeys:MODULE_KEYS,moduleLabels:MODULE_LABELS,hasCloudSession:()=>Boolean(authSession()),checkSupabase:async()=>{if(!authSession())throw new Error('尚未登录 Supabase。');const data=await supabaseRequest('/rest/v1/rpc/planner_get_data',{method:'POST',body:JSON.stringify({p_username:authSession().username,p_password:authSession().password})});return{hasSnapshot:Boolean(data)}}});window.addEventListener('planner-language-change',()=>{updateModuleUI();updateDate();render();renderCategoryList();renderTrash();renderArchive();updateTrashCount();updateCloudUI()});try{const savedModule=localStorage.getItem(ACTIVE_MODULE_KEY);if(Object.prototype.hasOwnProperty.call(MODULE_KEYS,savedModule))activeModule=savedModule}catch(e){}load();if(activeModule==='plan')migrateLegacyPlanWorkCategory();else{const selectedModule=activeModule,selectedState=state;activeModule='plan';state=loadModuleState('plan');migrateLegacyPlanWorkCategory();activeModule=selectedModule;state=selectedState}// Automatic one-star migration is disabled; Memo remains independent.
    if(activeModule==='plan')expireRandomPlans();moduleCache[activeModule]=cloneState(state);renderCategoryOptions();renderCategoryList();cleanExpiredTrash();updateTrashCount();updateDate();render();updateCloudUI();notifyDuePlans();setInterval(()=>{expireRandomPlans();cleanExpiredTrash();updateDate();notifyDuePlans();render()},60000);updateModuleUI();// Recode development host intentionally does not register a service worker.
    }
    if(window.PlannerModules)window.PlannerModules.register({id:'planner',name:'慢慢计划',owner:'项目所有者',mount:'#app-shell',startNow:true,init:startPlanner});else startPlanner();
  })();
  