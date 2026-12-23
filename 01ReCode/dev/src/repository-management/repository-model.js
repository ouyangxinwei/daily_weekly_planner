// Repository records: normalisation, validation, import merge. No DOM and no network.
import { T } from './repository-text.js';

export function now(){return new Date().toISOString()}
export function cleanList(value){return Array.isArray(value)?value.map(x=>String(x).trim()).filter(Boolean):String(value||'').split(/[,，;；\n]/).map(x=>x.trim()).filter(Boolean)}
export function normalizeUrl(value){const u=new URL(String(value||''));if(u.protocol!=='https:'||u.hostname.toLowerCase()!=='github.com')throw new Error(T('badUrl'));const parts=u.pathname.split('/').filter(Boolean);if(parts.length<2)throw new Error(T('badUrl'));return 'https://github.com/'+parts[0]+'/'+parts[1].replace(/\.git$/i,'')}
export function normalizeRepo(input,stamp){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error(T('invalid'));
 const name=String(input.name||'').trim();if(!name)throw new Error(T('badName'));
 const url=normalizeUrl(input.url);
 const parts=url.split('/').slice(-2);
 const id=String(input.id||('github:'+parts[0]+'/'+parts[1])).trim();
 const allowed=['待整理','进行中','已暂停','已完成','未完成'];
 const status=allowed.includes(input.status)?input.status:'待整理';
 const priority=['高','中','低'].includes(input.priority)?input.priority:'中';
 return {id,name,url,defaultBranch:String(input.defaultBranch||input.default_branch||'').trim(),category:String(input.category||'待分类').trim()||'待分类',techStack:cleanList(input.techStack||input.tech_stack),status,priority,tags:[...new Set(cleanList(input.tags))],notes:String(input.notes||'').trim(),createdAt:String(input.createdAt||stamp||now()),updatedAt:String(input.updatedAt||stamp||now())};
}
export function validateEnvelope(raw){
 if(!raw||raw.type!=='oooo.repository-management'||raw.version!==1||!Array.isArray(raw.repositories)||raw.repositories.length>1000)throw new Error(T('invalid'));
 const seenIds=new Set(),seenUrls=new Set();
 const normalized=raw.repositories.map(item=>normalizeRepo(item));
 for(const item of normalized){const url=item.url.toLowerCase();if(seenIds.has(item.id)||seenUrls.has(url))throw new Error(T('invalid'));seenIds.add(item.id);seenUrls.add(url)}
 return normalized;
}

function comparable(x){return JSON.stringify([x.name,x.url,x.defaultBranch,x.category,x.techStack,x.status,x.priority,x.tags,x.notes])}
// Merges imported records into the current list; nothing is removed.
export function mergeImport(records,incoming){
 const next=records.slice(),added=[],updated=[],skipped=[];
 for(const item of incoming){
  const index=next.findIndex(x=>x.id===item.id||x.url.toLowerCase()===item.url.toLowerCase());
  if(index<0){next.push({...item,createdAt:item.createdAt||now(),updatedAt:now()});added.push(item.name)}
  else if(comparable(next[index])===comparable(item)){skipped.push(item.name)}
  else{next[index]={...item,id:next[index].id,createdAt:next[index].createdAt,updatedAt:now()};updated.push(item.name)}
 }
 return {next,added,updated,skipped};
}
