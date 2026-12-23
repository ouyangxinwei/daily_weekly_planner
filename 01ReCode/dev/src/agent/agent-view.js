// Markup only.
const SHELL=`
  <div class="dialog-inner">
    <div class="dialog-head">
      <div><h2 id="agent-workspace-title">Agent 工作流</h2><p>连接独立 Agent 服务，管理任务、执行 Run 并查看执行报告。</p></div>
      <button class="close-btn" id="agent-close" type="button" aria-label="关闭">×</button>
    </div>
    <p id="agent-status" role="status" aria-live="polite">尚未连接 Agent。</p>
    <section id="agent-login-panel" class="agent-login-panel">
      <h3>连接 Agent</h3>
      <div class="agent-form-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
        <label for="agent-username">Agent 用户名
          <input id="agent-username" name="username" type="text" autocomplete="username" required>
        </label>
        <label for="agent-password">Agent 密码
          <input id="agent-password" name="password" type="password" autocomplete="current-password" required>
        </label>
      </div>
      <button class="primary" id="agent-connect" type="button">连接 Agent</button>
    </section>
    <section id="agent-main-panel" hidden>
      <div class="agent-create-panel">
        <h3>创建任务</h3>
        <form id="agent-create-task" class="agent-form-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
          <label>任务标题
            <input id="agent-task-title" name="title" type="text" maxlength="160" required>
          </label>
          <label>目标仓库
            <input id="agent-target-repository" name="target_repository" type="text" placeholder="owner/repository" required>
          </label>
          <label>标准仓库
            <input id="agent-standard-repository" name="standard_repository" type="text" value="ouyangxinwei/oooo_Dev_Standard">
          </label>
          <label style="grid-column:1/-1;">任务说明
            <textarea id="agent-task-description" name="description" rows="3"></textarea>
          </label>
          <div><button class="primary" type="submit">创建任务</button></div>
        </form>
      </div>
      <div class="agent-task-toolbar" style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:20px;">
        <h3>任务列表</h3>
        <button class="secondary" id="agent-refresh" type="button">刷新</button>
      </div>
      <div id="agent-task-list" aria-live="polite"><p class="agent-empty">连接后加载任务列表。</p></div>
    </section>
    <section id="agent-run-panel" hidden>
      <div class="agent-run-toolbar" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <h3 id="agent-run-title">Run 详情</h3>
        <div class="agent-run-actions">
          <button class="primary" id="agent-execute" type="button" hidden>执行下一步</button>
          <button class="secondary" id="agent-pause" type="button" hidden>暂停</button>
          <button class="secondary" id="agent-resume" type="button" hidden>恢复</button>
        </div>
      </div>
      <ol id="agent-run-steps" class="agent-run-steps"></ol>
      <h4>执行报告</h4>
      <pre id="agent-report" class="agent-report" style="white-space:pre-wrap;overflow-wrap:anywhere;">报告将在汇总步骤完成后生成。</pre>
    </section>
  </div>
`;
// index.html only needs the empty dialog; markup that already exists is reused.
export function mountShell(dialog){if(!dialog.querySelector('#agent-status'))dialog.innerHTML=SHELL;}

const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function taskListHtml(items){
 return items.length?items.map(t=>'<article class="agent-task-item"><div><strong>'+esc(t.title)+'</strong><small>'+esc(t.target_repository)+' · '+esc(t.status)+'</small></div><div class="agent-task-actions"><button class="secondary" data-agent-run="'+esc(t.id)+'">创建 Run</button><button class="secondary" data-agent-detail="'+esc(t.id)+'">详情</button></div></article>').join(""):'<p class="agent-empty">还没有任务。</p>';
}
export function stepListHtml(steps){
 return steps.map(s=>'<li class="agent-step"><span><strong>'+esc(s.title)+'</strong><small>'+esc(s.step_key)+'</small></span><span>'+esc(s.status)+'</span></li>').join("");
}
