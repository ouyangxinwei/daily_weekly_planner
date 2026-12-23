// company-api /repositories access. PUT replaces the whole list, as in the live module.
// Not reported (user or account states): not signed in, wrong project, AUTHENTICATION_FAILED, VALIDATION_ERROR.
const API='/repositories';
const PROJECT_URL='https://kopvznygsqsheibsjjvv.supabase.co';
function basicToken(user,pass){const bytes=new TextEncoder().encode(user+':'+pass);let binary='';bytes.forEach(b=>binary+=String.fromCharCode(b));return btoa(binary)}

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
 let payload={};try{payload=await response.json()}catch{}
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
