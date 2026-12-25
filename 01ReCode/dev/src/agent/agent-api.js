// agent-api access. Agent has its own sign-in; the credentials stay in memory only.
import { basicToken } from '../platform/shared/basic-auth.js';
import { functionUrl } from '../platform/shared/project.js';
const API=functionUrl("agent-api");
let auth=null;
export function connect(username,password){auth={username,password};}
export function disconnect(){auth=null;}
export function isConnected(){return auth!==null;}
export async function request(path,method,body){
 if(!auth)throw Error("请先连接 Agent。");
 const token=basicToken(auth.username,auth.password);
 const r=await fetch(API+path,{method:method||"GET",headers:{Authorization:"Basic "+token,"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
 const p=await r.json().catch(()=>({}));
 if(!r.ok)throw Error(({AUTHENTICATION_FAILED:"账号或密码错误。",RATE_LIMITED:"请求过于频繁。",RUN_ALREADY_OPEN:"该任务已有未结束的 Run。"}[p.error])||("Agent API 错误："+(p.error||r.status)));
 return p.data;
}
