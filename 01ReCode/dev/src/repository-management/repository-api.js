// company-api /repositories access. PUT replaces the whole list, as in the live module.
// Not reported (user or account states): not signed in, wrong project, AUTHENTICATION_FAILED, VALIDATION_ERROR.
import { basicToken } from '../platform/shared/basic-auth.js';
import { PROJECT_URL } from '../platform/shared/project.js';
const API='/repositories';

export function createRepositoryApi({auth,reportError:report}){
async function cloudRequest(method,body){
 const a=auth?.getAuth?.()||null;
 if(!a)throw new Error('请先在计划工作区登录现有账号。');
 if(!a.url||a.url.replace(/\/+$/,'')!==PROJECT_URL)throw new Error('仓库管理只能连接慢慢计划的 Supabase 项目。');
 const headers={apikey:a.key,Authorization:'Basic '+basicToken(a.username,a.password)};
 const options={method,headers,cache:'no-store'};
 if(body!==undefined){headers['Content-Type']='application/json';options.body=JSON.stringify(body)}
 let response;
 try{response=await fetch(a.url.replace(/\/+$/,'')+'/functions/v1/company-api'+API,options)}
 catch(e){report(e,'cloud-'+method.toLowerCase());throw new Error('云端连接失败，请检查网络后重试。')}
 let payload=null;
 try{payload=await response.json()}catch(error){
  if(response.ok){
   const invalid=new Error('云端返回了无法识别的数据。');
   report(invalid,'cloud-response-'+method.toLowerCase());
   throw invalid;
  }
 }
 if(response.ok&&(!payload||typeof payload!=='object'||Array.isArray(payload))){
  const invalid=new Error('云端返回了无法识别的数据。');
  report(invalid,'cloud-response-'+method.toLowerCase());
  throw invalid;
 }
 payload=payload||{};
 if(!response.ok){
  if(payload.error==='AUTHENTICATION_FAILED')throw new Error('账号验证失败，请重新登录。');
  if(payload.error==='VALIDATION_ERROR')throw new Error('云端拒绝了无效的仓库数据，请检查 JSON 内容。');
  const error=new Error(payload.error==='RATE_LIMITED'||response.status===429?'请求过于频繁，请等待约 1 分钟后重试。':'云端仓库资料读取或保存失败（'+(payload.error||response.status)+'）。');
  report(error,'cloud-'+method.toLowerCase());
  throw error;
 }
 return payload.data;
}
return {
 load:()=>cloudRequest('GET'),
 save:repositories=>cloudRequest('PUT',{repositories})
};
}
