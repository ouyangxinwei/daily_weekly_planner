// Entry: state, editor, import/export and lifecycle. Shared capabilities come only from the registry ctx.
import { createElement } from '../platform/shared/dom.js';
import { T, setI18n } from './repository-text.js';
import { mergeImport, normalizeRepo, now, validateEnvelope } from './repository-model.js';
import { createRepositoryApi } from './repository-api.js';
import { addOption, button, mountShell, pill, stat } from './repository-view.js';

let dialog=null;
let api=null;
let reportError=()=>{};
const $=id=>dialog.querySelector('#'+id);

function applyTranslations(){dialog.querySelectorAll('[data-rm-i18n]').forEach(el=>{el.textContent=T(el.dataset.rmI18n)});dialog.querySelectorAll('[data-rm-placeholder]').forEach(el=>{el.placeholder=T(el.dataset.rmPlaceholder)});const btn=document.getElementById('open-repository-management');if(btn)btn.textContent=T('title');const status=$('repository-status');if(status)Array.from(status.options).forEach(o=>{const labels={'待整理':'statusTodo','进行中':'statusDoing','已暂停':'statusPaused','已完成':'statusDone','未完成':'statusUnfinished'};if(labels[o.value])o.textContent=T(labels[o.value])});const priority=$('repository-priority');if(priority)Array.from(priority.options).forEach(o=>{const labels={'高':'priorityHigh','中':'priorityMedium','低':'priorityLow'};if(labels[o.value])o.textContent=T(labels[o.value])})}

let records=[];
let pendingImport=null;
let initialized=false;   // true only while records holds the list read from the cloud
let session=0;           // changes on open, close and account change; late responses are ignored

// Saving replaces the whole cloud list, so it is refused until that list has been read.
async function persist(next){
 if(!initialized)throw new Error('云端清单尚未读取成功，不能保存。请关闭后重新打开仓库管理。');
 const current=session;
 await api.save(next);
 if(current===session)records=next;
}
function setMessage(message,danger){const el=$('repository-status-message');el.textContent=message||'';el.classList.toggle('rm-danger',Boolean(danger))}
// The buttons that need the cloud list stay disabled until it has been read.
function updateAccess(){['repository-add','repository-import','repository-export'].forEach(id=>{$(id).disabled=!initialized})}
// Returns false when the dialog was closed or the account changed while loading.
async function initialize(current){
 try{
  const cloud=await api.load();
  if(current!==session)return false;
  // null means that nothing has been saved yet; anything else without a list is an error.
  if(cloud!==null&&!Array.isArray(cloud?.repositories)){const error=new Error('云端返回了无法识别的数据。');reportError(error,'load');throw error}
  const list=cloud?cloud.repositories:[];
  try{records=validateEnvelope({type:'oooo.repository-management',version:1,repositories:list})}catch(error){reportError(error,'load');throw error}
  initialized=true;
  return true;
 }catch(error){if(current!==session)return false;throw error}
}
function updateFilters(){
 const category=$('repository-category-filter'),status=$('repository-status-filter'),tag=$('repository-tag-filter');
 const selectedCategory=category.value,selectedStatus=status.value,selectedTag=tag.value;
 category.textContent='';addOption(category,'all',T('category'));[...new Set(records.map(x=>x.category).filter(Boolean))].sort().forEach(x=>addOption(category,x,x,x===selectedCategory));
 status.textContent='';addOption(status,'all',T('status'));[['待整理',T('statusTodo')],['进行中',T('statusDoing')],['已暂停',T('statusPaused')],['已完成',T('statusDone')],['未完成',T('statusUnfinished')]].forEach(([v,l])=>addOption(status,v,l,v===selectedStatus));
 tag.textContent='';addOption(tag,'all',T('tag'));[...new Set(records.flatMap(x=>x.tags))].sort().forEach(x=>addOption(tag,x,x,x===selectedTag));
 if([...category.options].some(x=>x.value===selectedCategory))category.value=selectedCategory;
 if([...status.options].some(x=>x.value===selectedStatus))status.value=selectedStatus;
 if([...tag.options].some(x=>x.value===selectedTag))tag.value=selectedTag;
}
function render(){
 applyTranslations();updateFilters();updateAccess();
 const clearButton=$('repository-clear');if(clearButton)clearButton.disabled=records.length===0;
 const stats=$('repository-stats');stats.textContent='';
 stats.append(stat(T('total'),records.length),stat(T('active'),records.filter(x=>x.status==='进行中').length),stat(T('paused'),records.filter(x=>x.status==='已暂停').length),stat(T('done'),records.filter(x=>x.status==='已完成').length),stat(T('unfinished'),records.filter(x=>x.tags.includes('未完成')||x.status==='未完成').length));
 const query=$('repository-search').value.trim().toLowerCase(),category=$('repository-category-filter').value,status=$('repository-status-filter').value,tag=$('repository-tag-filter').value;
 const filtered=records.filter(x=>(category==='all'||x.category===category)&&(status==='all'||x.status===status)&&(tag==='all'||x.tags.includes(tag))&&(!query||[x.name,x.url,x.defaultBranch,x.category,x.status,x.priority,x.notes,...x.techStack,...x.tags].join(' ').toLowerCase().includes(query)));
 const priorityRank={'高':0,'中':1,'低':2};
 filtered.sort((a,b)=>(priorityRank[a.priority]-priorityRank[b.priority])||a.name.localeCompare(b.name));
 const host=$('repository-list');host.textContent='';
 if(!filtered.length){
  host.appendChild(createElement('div',{className:'rm-empty',text:records.length?T('empty'):T('noData')}));
  return;
 }
 for(const item of filtered){
  const card=createElement('article',{className:'rm-card'});
  const head=createElement('div',{className:'rm-card-head'},[
   createElement('h3',{text:item.name}),
   pill(T(item.priority==='高'?'priorityHigh':item.priority==='低'?'priorityLow':'priorityMedium')+' · '+T('priority'))
  ]);
  card.appendChild(head);
  card.appendChild(createElement('a',{href:item.url,target:'_blank',rel:'noopener noreferrer',text:item.url}));
  const meta=createElement('div',{className:'rm-meta'},[
   pill(item.category),
   pill(T(({待整理:'statusTodo',进行中:'statusDoing',已暂停:'statusPaused',已完成:'statusDone',未完成:'statusUnfinished'})[item.status]||'statusTodo'))
  ]);
  item.tags.forEach(tag=>meta.appendChild(pill(tag,tag==='未完成')));
  card.appendChild(meta);
  if(item.defaultBranch)card.appendChild(createElement('p',{text:T('branch')+': '+item.defaultBranch}));
  if(item.techStack.length)card.appendChild(createElement('p',{text:T('tech')+': '+item.techStack.join(' · ')}));
  if(item.notes)card.appendChild(createElement('p',{text:T('notes')+': '+item.notes}));
  const actions=createElement('div',{className:'rm-card-actions'},[
   button(T('edit'),()=>openEditor(item.id)),
   button(T('delete'),()=>deleteRecord(item.id),'secondary')
  ]);
  card.appendChild(actions);
  host.appendChild(card);
 }
}
function openEditor(id){
 const item=id?records.find(x=>x.id===id):null;
 $('repository-editor').classList.remove('rm-hidden');$('repository-import-preview').classList.add('rm-hidden');
 $('repository-editor-title').textContent=item?T('editTitle'):T('newTitle');
 $('repository-id').value=item?item.id:'';
 $('repository-name').value=item?item.name:'';
 $('repository-url').value=item?item.url:'';
 $('repository-branch').value=item?item.defaultBranch:'';
 $('repository-category').value=item?item.category:'待分类';
 $('repository-tech').value=item?item.techStack.join(', '):'';
 $('repository-status').value=item?item.status:'待整理';
 $('repository-priority').value=item?item.priority:'中';
 $('repository-tags').value=item?item.tags.join(', '):'';
 $('repository-notes').value=item?item.notes:'';
 $('repository-name').focus();
}
function closeEditor(){$('repository-editor').classList.add('rm-hidden')}
async function saveEditor(event){
 event.preventDefault();
 try{
  const id=$('repository-id').value||('manual:'+((crypto.randomUUID&&crypto.randomUUID())||Date.now().toString(36)));
  const old=records.find(x=>x.id===id),stamp=now();
  const item=normalizeRepo({id,name:$('repository-name').value,url:$('repository-url').value,defaultBranch:$('repository-branch').value,category:$('repository-category').value,techStack:$('repository-tech').value,status:$('repository-status').value,priority:$('repository-priority').value,tags:$('repository-tags').value,notes:$('repository-notes').value,createdAt:old?old.createdAt:stamp,updatedAt:stamp});
  const duplicate=records.find(x=>x.id!==id&&x.url.toLowerCase()===item.url.toLowerCase());if(duplicate)throw new Error('该 GitHub 地址已存在：'+duplicate.name);
  const next=old?records.map(x=>x.id===id?item:x):records.concat(item);
  await persist(next);closeEditor();render();setMessage(T('saved'));
 }catch(error){setMessage(error.message||T('invalid'),true)}
}
async function deleteRecord(id){const item=records.find(x=>x.id===id);if(!item||!window.confirm(T('confirmDelete')))return;try{await persist(records.filter(x=>x.id!==id));render();setMessage(T('deleted'))}catch(error){setMessage(error.message||'云端删除失败。',true)}}
async function clearRecords(){
 const count=records.length;if(!count)return;
 if(!window.confirm(T('clearConfirm').replace('{count}',String(count))))return;
 try{await persist([]);render();setMessage(T('clearDone').replace('{count}',String(count)))}
 catch(error){render();setMessage(error.message||'云端清空失败，现有记录未改变。',true)}
}
function showImportPreview(incoming){
 const {next,added,updated,skipped}=mergeImport(records,incoming);
 pendingImport=next;
 $('repository-import-preview').classList.remove('rm-hidden');$('repository-editor').classList.add('rm-hidden');
 const box=$('repository-import-summary');box.textContent='';
 box.append(stat(T('added'),added.length),stat(T('updated'),updated.length),stat(T('skipped'),skipped.length));
 $('repository-import-details').textContent=[T('importSummary'),T('added')+': '+added.join('、'),T('updated')+': '+updated.join('、'),T('skipped')+': '+skipped.join('、')].join('\n');
}
async function readImport(file){
 try{if(!initialized)throw new Error('请先登录并成功加载云端仓库资料，再导入 JSON。');const raw=JSON.parse(await file.text());showImportPreview(validateEnvelope(raw));setMessage('')}
 catch(error){pendingImport=null;$('repository-import-preview').classList.add('rm-hidden');setMessage(error.message||T('invalid'),true)}
}
async function confirmImport(){if(!pendingImport)return;try{await persist(pendingImport);pendingImport=null;$('repository-import-preview').classList.add('rm-hidden');render();setMessage(T('importDone'))}catch(error){setMessage(error.message||'云端导入失败，现有云端数据未改变。',true)}}
function exportJson(){
 const payload={type:'oooo.repository-management',version:1,exportedAt:now(),repositories:records};
 const blob=new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='oooo_repositories_'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
// Every visit starts empty: nothing typed or shown last time may stay visible.
async function openManager(){
 const current=++session;
 initialized=false;
 records=[];
 pendingImport=null;
 closeEditor();
 $('repository-import-preview').classList.add('rm-hidden');
 $('repository-list').textContent='';
 setMessage('');
 updateAccess();
 dialog.showModal();
 try{
  if(await initialize(current))render();
 }catch(error){
  records=[];
  render();
  setMessage(error.message||'无法读取个人云端仓库资料。',true);
 }
}
function init(ctx){
 dialog=ctx.root;
 reportError=ctx.reportError;
 setI18n(ctx.i18n);
 api=createRepositoryApi({auth:ctx.auth,reportError:ctx.reportError});
 mountShell(dialog);
document.getElementById('open-repository-management').addEventListener('click',openManager);
$('repository-close').addEventListener('click',()=>dialog.close());
$('repository-add').addEventListener('click',()=>openEditor(''));
$('repository-export').addEventListener('click',exportJson);
$('repository-import').addEventListener('click',()=>$('repository-import-file').click());
$('repository-clear').addEventListener('click',clearRecords);
$('repository-import-file').addEventListener('change',event=>{const file=event.target.files&&event.target.files[0];event.target.value='';if(file)readImport(file)});
$('repository-editor').addEventListener('submit',saveEditor);
$('repository-cancel-edit').addEventListener('click',closeEditor);
$('repository-import-confirm').addEventListener('click',confirmImport);
$('repository-import-cancel').addEventListener('click',()=>{pendingImport=null;$('repository-import-preview').classList.add('rm-hidden')});
['repository-search','repository-category-filter','repository-status-filter','repository-tag-filter'].forEach(id=>$(id).addEventListener(id==='repository-search'?'input':'change',render));
window.addEventListener('planner-language-change',()=>{if(dialog.open)render();else applyTranslations()});
window.addEventListener('planner-auth-change',()=>{session++;initialized=false;records=[];pendingImport=null;closeEditor();$('repository-import-preview').classList.add('rm-hidden');if(dialog.open){render();setMessage('登录状态已变化，请重新打开仓库管理。',true)}});
// A native close event can arrive after the dialog has been opened again; ignore it then.
dialog.addEventListener('close',()=>{if(dialog.open)return;session++;initialized=false;records=[];pendingImport=null});
}
window.PlannerModules.register({id:'repository-management',name:'仓库管理',owner:'项目所有者',mount:'#repository-management-dialog',init});
