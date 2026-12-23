// Markup and small DOM helpers.
const SHELL=`
    <div class="rm-shell">
      <header class="rm-header">
        <div class="rm-header-copy">
          <h2 id="repository-management-title" data-rm-i18n="title">仓库管理</h2>
          <p class="rm-subtitle" data-rm-i18n="subtitle">独立维护 GitHub 仓库信息；不会混入计划数据或云端快照。</p>
        </div>
        <div class="rm-actions">
          <button class="secondary" id="repository-add" type="button" data-rm-i18n="add">＋ 新增仓库</button>
          <button class="secondary" id="repository-export" type="button" data-rm-i18n="export">导出 JSON</button>
          <button class="secondary" id="repository-import" type="button" data-rm-i18n="import">导入 JSON</button>
          <a class="rm-link-button" id="repository-github-prompt" href="./docs/github-repository-export-prompt.md" target="_blank" rel="noopener noreferrer" data-rm-i18n="githubPrompt">GitHub 提取提示词</a>
          <button class="secondary rm-clear-button" id="repository-clear" type="button" data-rm-i18n="clearAll" disabled>清空清单</button>
          <button class="close-btn" id="repository-close" type="button" aria-label="关闭">×</button>
        </div>
      </header>
      <div class="rm-stats" id="repository-stats" aria-live="polite"></div>
      <div class="rm-toolbar">
        <input class="rm-search" id="repository-search" type="search" data-rm-placeholder="search" placeholder="搜索仓库名称、地址、技术栈、标签或备注">
        <label><span class="sr-only">分类筛选</span><select id="repository-category-filter"><option value="all">全部分类</option></select></label>
        <label><span class="sr-only">状态筛选</span><select id="repository-status-filter"><option value="all">全部状态</option></select></label>
        <label><span class="sr-only">标记筛选</span><select id="repository-tag-filter"><option value="all">全部标记</option></select></label>
      </div>
      <p class="rm-status" id="repository-status-message" role="status" aria-live="polite"></p>
      <section class="rm-list" id="repository-list" aria-live="polite"></section>
      <form class="rm-editor rm-hidden" id="repository-editor" novalidate>
        <h3 id="repository-editor-title">新增仓库</h3>
        <input id="repository-id" type="hidden">
        <div class="rm-form-grid">
          <div class="rm-field"><label for="repository-name" data-rm-i18n="name">仓库名称</label><input id="repository-name" maxlength="120" required></div>
          <div class="rm-field"><label for="repository-url" data-rm-i18n="url">GitHub 地址</label><input id="repository-url" type="url" placeholder="https://github.com/owner/repository" required></div>
          <div class="rm-field"><label for="repository-category" data-rm-i18n="categoryLabel">分类</label><input id="repository-category" maxlength="60" list="repository-category-options" value="待分类"><datalist id="repository-category-options"><option value="计划管理"><option value="技术扩展"><option value="金融研究"><option value="数据采集"><option value="开发规范"><option value="生活工具"><option value="知识管理"><option value="外语学习"><option value="游戏"><option value="待分类"></datalist></div>
          <div class="rm-field"><label for="repository-status" data-rm-i18n="statusLabel">状态</label><select id="repository-status"><option value="待整理">待整理</option><option value="进行中">进行中</option><option value="已暂停">已暂停</option><option value="已完成">已完成</option><option value="未完成">未完成</option></select></div>
          <div class="rm-field"><label for="repository-priority" data-rm-i18n="priority">优先级</label><select id="repository-priority"><option value="高">高</option><option value="中" selected>中</option><option value="低">低</option></select></div>
          <div class="rm-field"><label for="repository-branch" data-rm-i18n="branchLabel">默认分支</label><input id="repository-branch" maxlength="120"></div>
          <div class="rm-field rm-wide"><label for="repository-tech" data-rm-i18n="stack">技术栈（逗号分隔）</label><input id="repository-tech" placeholder="JavaScript, Python, FastAPI"></div>
          <div class="rm-field rm-wide"><label for="repository-tags" data-rm-i18n="tags">特殊标记（逗号分隔）</label><input id="repository-tags" placeholder="待部署, 待测试, 未完成"></div>
          <div class="rm-field rm-wide"><label for="repository-notes" data-rm-i18n="notes">备注</label><textarea id="repository-notes" maxlength="5000"></textarea><small class="rm-hint" data-rm-i18n="notesHint">暂时卡住的问题可添加「未完成」标记，并在备注中记录原因和后续处理。</small></div>
        </div>
        <div class="rm-editor-actions"><button class="secondary" id="repository-cancel-edit" type="button" data-rm-i18n="cancel">取消</button><button class="primary" type="submit" data-rm-i18n="save">保存</button></div>
      </form>
      <section class="rm-preview rm-hidden" id="repository-import-preview">
        <h3 data-rm-i18n="importTitle">导入预览</h3>
        <div class="rm-stats" id="repository-import-summary"></div>
        <p class="rm-muted" data-rm-i18n="importSummary">导入采用合并方式：相同仓库按 GitHub 地址或 ID 匹配，不会清空未出现在文件中的现有记录。</p>
        <pre class="rm-preview-list" id="repository-import-details"></pre>
        <div class="rm-editor-actions"><button class="secondary" id="repository-import-cancel" type="button" data-rm-i18n="discard">取消导入</button><button class="primary" id="repository-import-confirm" type="button" data-rm-i18n="confirmImport">确认导入并合并</button></div>
      </section>
      <input id="repository-import-file" type="file" accept="application/json,.json" hidden>
    </div>
  
`;

// index.html only needs the empty dialog; markup that already exists is reused.
export function mountShell(dialog){if(!dialog.querySelector('.rm-shell'))dialog.innerHTML=SHELL}
export function addOption(select,value,label,selected){const option=document.createElement('option');option.value=value;option.textContent=label;if(selected)option.selected=true;select.appendChild(option)}
export function stat(label,value){const box=document.createElement('div');box.className='rm-stat';const a=document.createElement('span');a.textContent=label;const b=document.createElement('strong');b.textContent=String(value);box.append(a,b);return box}
export function pill(text,unfinished){const el=document.createElement('span');el.className='rm-pill'+(unfinished?' rm-unfinished':'');el.textContent=text;return el}
export function button(label,action,kind){const b=document.createElement('button');b.type='button';b.className=kind||'secondary';b.textContent=label;b.addEventListener('click',action);return b}
