(() => {
"use strict";
const API="https://kopvznygsqsheibsjjvv.supabase.co/functions/v1/agent-api";
const $=id=>document.getElementById(id), dialog=$("agent-workspace-dialog");
if(!dialog||!$("open-agent-workspace"))return;
let auth=null,runId=null;
let session=0; // changes when the dialog closes; replies to earlier requests are then ignored
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function status(s,error){$("agent-status").textContent=s;$("agent-status").dataset.error=error?"true":"false";}
function lock(v){dialog.querySelectorAll("button").forEach(b=>b.disabled=v);}
// Runs one user action with the buttons locked. Nothing is shown once the dialog has been closed.
async function run(action){
 const current=session;lock(true);
 try{await action();}catch(e){if(current===session)status(e.message,true);}finally{if(current===session)lock(false);}
}
async function request(path,method,body){
 if(!auth)throw Error("请先连接 Agent。");
 const current=session;
 const token=btoa(unescape(encodeURIComponent(auth.username+":"+auth.password)));
 const r=await fetch(API+path,{method:method||"GET",headers:{Authorization:"Basic "+token,"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
 const p=await r.json().catch(()=>({}));
 if(current!==session)throw Error("连接已断开。");
 if(!r.ok)throw Error(({AUTHENTICATION_FAILED:"账号或密码错误。",RATE_LIMITED:"请求过于频繁。",RUN_ALREADY_OPEN:"该任务已有未结束的 Run。",STEP_IN_PROGRESS:"上一个步骤仍在执行，或者中断后没有结束。请等待约 1 分钟后重试；如果仍然如此，请先点“暂停”，再点“恢复”，然后重新执行。"}[p.error])||("Agent API 错误："+(p.error||r.status)));
 return p.data;
}
function renderTasks(items){
 $("agent-task-list").innerHTML=items.length?items.map(t=>'<article class="agent-task-item"><div><strong>'+esc(t.title)+'</strong><small>'+esc(t.target_repository)+' · '+esc(t.status)+'</small></div><div class="agent-task-actions"><button class="secondary" data-agent-run="'+esc(t.id)+'">创建 Run</button><button class="secondary" data-agent-detail="'+esc(t.id)+'">详情</button></div></article>').join(""):'<p class="agent-empty">还没有任务。</p>';
}
async function refresh(){const d=await request("/agent/tasks?limit=50");renderTasks(d.items||[]);}
async function loadRun(id){
 const r=await request("/agent/runs/"+encodeURIComponent(id));runId=r.id;
 $("agent-run-panel").hidden=false;$("agent-run-title").textContent="Run #"+r.run_number+" · "+r.status;
 $("agent-run-steps").innerHTML=(r.steps||[]).map(s=>'<li class="agent-step"><span><strong>'+esc(s.title)+'</strong><small>'+esc(s.step_key)+'</small></span><span>'+esc(s.status)+'</span></li>').join("");
 const summary=(r.steps||[]).find(s=>s.step_key==="summarize");
 $("agent-report").textContent=summary&&summary.result&&summary.result.report_markdown||"报告将在汇总步骤完成后生成。";
 $("agent-execute").hidden=!["queued","running"].includes(r.status);
 $("agent-pause").hidden=!["queued","running"].includes(r.status);
 $("agent-resume").hidden=r.status!=="paused";
}
// All listeners are bound in init(), called by the module registry (batch 9). Agent keeps its own
// sign-in (separate agent-api credentials), so it does not use ctx.auth.
function init(){
$("open-agent-workspace").addEventListener("click",()=>{dialog.showModal();if(auth)refresh().catch(e=>status(e.message,true));});
$("agent-close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{session++;lock(false);auth=null;runId=null;$("agent-password").value="";$("agent-login-panel").hidden=false;$("agent-main-panel").hidden=true;$("agent-run-panel").hidden=true;status("已断开连接，密码已从页面内存清除。");});
$("agent-connect").addEventListener("click",async()=>{
 const username=$("agent-username").value.trim(),password=$("agent-password").value;
 if(!username||!password)return status("请输入账号和密码。",true);
 auth={username,password};
 await run(async()=>{const current=session;
 try{await refresh();}catch(e){if(current===session)auth=null;throw e;}
 $("agent-login-panel").hidden=true;$("agent-main-panel").hidden=false;status("连接成功。密码仅保留在当前页面内存中。");
 });
});
$("agent-refresh").addEventListener("click",()=>run(async()=>{await refresh();status("任务列表已刷新。");}));
$("agent-create-task").addEventListener("submit",e=>{
 e.preventDefault();
 run(async()=>{
  const task=await request("/agent/tasks","POST",{title:$("agent-task-title").value.trim(),description:$("agent-task-description").value.trim(),task_type:"repository_audit",target_repository:$("agent-target-repository").value.trim(),scope:{standard_repository:$("agent-standard-repository").value.trim()}});
  $("agent-create-task").reset();$("agent-standard-repository").value="ouyangxinwei/oooo_Dev_Standard";await refresh();status("Task 已创建："+task.id);
 });
});
$("agent-task-list").addEventListener("click",e=>{
 const create=e.target.closest("[data-agent-run]"),detail=e.target.closest("[data-agent-detail]");if(!create&&!detail)return;
 run(async()=>{
  if(create){const r=await request("/agent/tasks/"+encodeURIComponent(create.dataset.agentRun)+"/runs","POST",{reason:"manual"});await loadRun(r.id);status("Run 已创建。");}
  else{const t=await request("/agent/tasks/"+encodeURIComponent(detail.dataset.agentDetail));if(t.runs&&t.runs.length)await loadRun(t.runs[0].id);else status("该任务尚无 Run。");}
  await refresh();
 });
});
$("agent-execute").addEventListener("click",()=>{if(!runId)return;run(async()=>{
 let result,count=0;
 try{do{result=await request("/agent/runs/"+encodeURIComponent(runId)+"/execute","POST",{});count++;if(count>=5||!result.next_step_available)break;}while(true);}
 catch(e){await loadRun(runId).catch(()=>{});throw e;} // show the steps that did finish
 await loadRun(runId);await refresh();status("本次执行 "+count+" 个 Step。每次最多 5 步，可继续点击。");
 });});
$("agent-pause").addEventListener("click",()=>{if(runId)run(async()=>{await request("/agent/runs/"+encodeURIComponent(runId)+"/pause","POST",{});await loadRun(runId);status("Run 已暂停。");});});
$("agent-resume").addEventListener("click",()=>{if(runId)run(async()=>{await request("/agent/runs/"+encodeURIComponent(runId)+"/resume","POST",{});await loadRun(runId);status("Run 已恢复。");});});
}
if(window.PlannerModules)window.PlannerModules.register({id:"agent",name:"Agent 管理",owner:"项目所有者",mount:"#agent-workspace-dialog",init});
else init();
})();