import { test, expect } from '@playwright/test';
import { openLocalTestApp } from './helpers.js';

const CUSTOMER_ID = '00000000-0000-4000-8000-000000000061';
const PROJECT_ID = '00000000-0000-4000-8000-000000000062';
const OTHER_PROJECT_ID = '00000000-0000-4000-8000-000000000065';
const TASK_ID = '00000000-0000-4000-8000-000000000063';
const FOLLOWUP_ID = '00000000-0000-4000-8000-000000000064';

test('shared header stays consistent across all personal workspaces and plan modules', async ({ page }) => {
  await openLocalTestApp(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#module-work').click();
  await expect(page.locator('#brand-title')).toHaveText('慢慢计划');
  await expect(page.locator('#brand-tagline')).toHaveText('把想做的事，一件件完成');
  await page.locator('#module-plan').click();

  for (const workspace of ['plan', 'language', 'company', 'ai']) {
    await page.locator('#workspace-' + workspace).click();
    await expect(page.locator('#shared-workspace-header')).toBeVisible();
    await expect(page.locator('#brand-title')).toHaveText('慢慢计划');
    await expect(page.locator('#brand-tagline')).toHaveText('把想做的事，一件件完成');
    await expect(page.locator('#language-select-home')).toBeVisible();
    await expect(page.locator('#theme-toggle')).toBeVisible();
    await expect(page.locator('#workspace-logout')).toBeVisible();
    await expect(page.locator('#workspace-switch')).toHaveCSS('display', 'grid');
    const navTops = await Promise.all(
      ['plan', 'language', 'company', 'ai'].map(id =>
        page.locator('#workspace-' + id).evaluate(el => Math.round(el.getBoundingClientRect().top))
      )
    );
    expect(new Set(navTops).size).toBe(1);
  }
});

test('company workspace supports navigation between customers, projects, tasks and follow-ups', async ({ page }) => {
  await openLocalTestApp(page);
  const customer = { id:CUSTOMER_ID, record_type:'customer', title:'Navigation Customer', business_type:'software', status:'active', data:{} };
  const project = { id:PROJECT_ID, record_type:'project', title:'Navigation Project', parent_record_id:CUSTOMER_ID, status:'active', data:{progress_percent:50,progress_mode:'manual'} };
  const otherProject = { id:OTHER_PROJECT_ID, record_type:'project', title:'Unrelated Project', parent_record_id:'00000000-0000-4000-8000-000000000066', status:'planned', data:{} };
  const task = { id:TASK_ID, record_type:'task', title:'Navigation Task', parent_record_id:PROJECT_ID, status:'in_progress', data:{} };
  const followup = { id:FOLLOWUP_ID, record_type:'follow_up', title:'Navigation Follow-up', parent_record_id:PROJECT_ID, related_record_ids:[CUSTOMER_ID], status:'pending', data:{customer_id:CUSTOMER_ID,project_id:PROJECT_ID,method:'meeting',outcome:'Discussed project scope'} };
  const records = [project, otherProject, task, followup];

  await page.evaluate(() => {
    window.PlannerCompanyContext = Object.freeze({ getAuth: () => ({
      url:'https://kopvznygsqsheibsjjvv.supabase.co', key:'playwright-public-key',
      username:'oooo', password:'not-a-real-password'
    }) });
  });
  const cors = (route, options) => route.fulfill({ ...options, headers:{ 'Access-Control-Allow-Origin':'http://127.0.0.1:4173', ...(options.headers||{}) } });
  await page.route('**/functions/v1/company-api/**', async route => {
    const req=route.request(), url=new URL(req.url()), path=url.pathname.replace('/functions/v1/company-api',''), method=req.method();
    if(method==='OPTIONS'){await cors(route,{status:204,headers:{'Access-Control-Allow-Methods':'GET, POST, PATCH, DELETE, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info'}});return;}
    if(method==='POST'&&path==='/auth/verify'){await cors(route,{status:200,contentType:'application/json',body:JSON.stringify({data:{authenticated:true,username:'oooo'}})});return;}
    if(method==='GET'&&path==='/customers'){await cors(route,{status:200,contentType:'application/json',body:JSON.stringify({data:{items:[customer],total:1,limit:100,offset:0}})});return;}
    if(method==='GET'&&path==='/customers/'+CUSTOMER_ID){await cors(route,{status:200,contentType:'application/json',body:JSON.stringify({data:customer})});return;}
    if(method==='GET'&&path==='/records'){
      const type=url.searchParams.get('record_type');
      const rows=records.filter(item=>item.record_type===type);
      await cors(route,{status:200,contentType:'application/json',body:JSON.stringify({data:{items:rows,total:rows.length,limit:Number(url.searchParams.get('limit')||20),offset:Number(url.searchParams.get('offset')||0)}})});return;
    }
    const taskRoute=path.match(/^\/projects\/([^/]+)\/tasks$/);
    if(method==='GET'&&taskRoute){const rows=records.filter(item=>item.record_type==='task'&&item.parent_record_id===taskRoute[1]);await cors(route,{status:200,contentType:'application/json',body:JSON.stringify({data:{items:rows,total:rows.length,limit:20,offset:0}})});return;}
    await cors(route,{status:404,contentType:'application/json',body:JSON.stringify({error:'NOT_FOUND'})});
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#workspace-company').click();
  await expect(page.locator('#company-workspace-root')).toBeVisible();
  await expect(page.locator('#shared-workspace-header')).toBeVisible();
  await expect(page.locator('#brand-title')).toHaveText('慢慢计划');
  await expect(page.locator('#brand-tagline')).toHaveText('把想做的事，一件件完成');
  await expect(page.locator('#language-select-home')).toBeVisible();
  await expect(page.locator('#theme-toggle')).toBeVisible();
  await expect(page.locator('#shared-workspace-navigation')).toBeVisible();
  await expect(page.locator('#workspace-logout')).toBeVisible();
  await expect(page.locator('#workspace-switch')).toHaveCSS('display', 'grid');
  await expect(page.locator('#top-secondary')).toBeHidden();
  const workspaceButtonTops = await Promise.all(
    ['plan', 'language', 'company', 'ai'].map(id =>
      page.locator(`#workspace-${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top))
    )
  );
  expect(new Set(workspaceButtonTops).size).toBe(1);
  await expect(page.locator('.cw-customer-relations')).toContainText('Navigation Project');
  await expect(page.locator('.cw-customer-relations')).toContainText('Navigation Task');
  await expect(page.locator('.cw-customer-relations')).toContainText('Navigation Follow-up');

  // Customer relation previews open the exact related record for editing.
  await page.locator(`.cw-customer-relations [data-related-record-id="${PROJECT_ID}"]`).click();
  await expect(page.locator('#cw-business-editor')).toBeVisible();
  await expect(page.locator('#cw-biz-title')).toHaveValue('Navigation Project');
  await expect(page.locator('#cw-biz-customer')).toHaveValue(CUSTOMER_ID);
  await page.locator('#cw-business-cancel').click();
  await page.locator('#cw-business-nav button[data-tab="customers"]').click();
  await expect(page.locator('.cw-customer-relations')).toBeVisible();

  await page.locator(`.cw-customer-relations [data-related-record-id="${TASK_ID}"]`).click();
  await expect(page.locator('#cw-business-editor')).toBeVisible();
  await expect(page.locator('#cw-biz-title')).toHaveValue('Navigation Task');
  await expect(page.locator('#cw-biz-project')).toHaveValue(PROJECT_ID);
  await page.locator('#cw-business-cancel').click();
  await page.locator('#cw-business-nav button[data-tab="customers"]').click();
  await expect(page.locator('.cw-customer-relations')).toBeVisible();

  await page.locator(`.cw-customer-relations [data-related-record-id="${FOLLOWUP_ID}"]`).click();
  await expect(page.locator('#cw-business-editor')).toBeVisible();
  await expect(page.locator('#cw-biz-title')).toHaveValue('Navigation Follow-up');
  await expect(page.locator('#cw-biz-customer')).toHaveValue(CUSTOMER_ID);
  await expect(page.locator('#cw-biz-project')).toHaveValue(PROJECT_ID);
  await page.locator('#cw-business-cancel').click();
  await page.locator('#cw-business-nav button[data-tab="customers"]').click();
  await expect(page.locator('#cw-customer-panel')).toBeVisible();

  // Customer -> projects and follow-ups.
  await page.locator(`.cw-customer[data-customer-id="${CUSTOMER_ID}"]`).getByRole('button',{name:'查看项目'}).click();
  await expect(page.locator('#cw-business-nav button[data-tab="projects"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#cw-business-list')).toContainText('Navigation Project');
  await expect(page.locator('#cw-business-list')).not.toContainText('Unrelated Project');
  await expect(page.locator('#cw-business-relation-context')).toContainText('Navigation Customer');
  await page.locator('#cw-business-relation-context').getByRole('button',{name:'清除关联筛选'}).click();
  await expect(page.locator('#cw-business-relation-context')).toBeHidden();
  await expect(page.locator('#cw-business-list')).toContainText('Unrelated Project');

  // Project -> customer.
  await page.locator(`.cw-business-card[data-record-id="${PROJECT_ID}"]`).getByRole('button',{name:'查看详情'}).click();
  await expect(page.locator('#cw-project-details')).toBeVisible();
  await expect(page.locator('#cw-project-related-tasks')).toContainText('Navigation Task');
  await expect(page.locator('#cw-project-related-followups')).toContainText('Navigation Follow-up');

  // Project detail previews also open the related task and follow-up editor.
  await page.locator(`#cw-project-related-tasks [data-related-record-id="${TASK_ID}"]`).click();
  await expect(page.locator('#cw-business-editor')).toBeVisible();
  await expect(page.locator('#cw-biz-title')).toHaveValue('Navigation Task');
  await expect(page.locator('#cw-biz-project')).toHaveValue(PROJECT_ID);
  await page.locator('#cw-business-cancel').click();
  // Opening a related task intentionally closes the native project-details dialog.
  // Reopen the project details before interacting with its follow-up previews.
  await expect(page.locator('#cw-project-details')).toBeHidden();
  await page.locator('#cw-business-nav button[data-tab="projects"]').click();
  const projectCard = page.locator(`.cw-business-card[data-record-id="${PROJECT_ID}"]`);
  await expect(projectCard).toBeVisible();
  await projectCard.getByRole('button', { name: '查看详情' }).click();
  await expect(page.locator('#cw-project-details')).toBeVisible();
  const relatedFollowup = page.locator(`#cw-project-related-followups [data-related-record-id="${FOLLOWUP_ID}"]`);
  await expect(relatedFollowup).toBeVisible();
  await relatedFollowup.click();
  await expect(page.locator('#cw-business-editor')).toBeVisible();
  await expect(page.locator('#cw-biz-title')).toHaveValue('Navigation Follow-up');
  await expect(page.locator('#cw-biz-customer')).toHaveValue(CUSTOMER_ID);
  await expect(page.locator('#cw-biz-project')).toHaveValue(PROJECT_ID);
  await page.locator('#cw-business-cancel').click();
  // Opening a related follow-up also closes the native project-details dialog.
  // Reopen it before using the project -> customer shortcut.
  await expect(page.locator('#cw-project-details')).toBeHidden();
  await page.locator('#cw-business-nav button[data-tab="projects"]').click();
  const projectCardAfterFollowup = page.locator(`.cw-business-card[data-record-id="${PROJECT_ID}"]`);
  await expect(projectCardAfterFollowup).toBeVisible();
  await projectCardAfterFollowup.getByRole('button', { name: '查看详情' }).click();
  await expect(page.locator('#cw-project-details')).toBeVisible();
  await page.locator('#cw-project-details-customer-action').click();
  await expect(page.locator('#cw-customer-panel')).toBeVisible();
  await expect(page.locator('#cw-customer-list')).toContainText('Navigation Customer');

  // Customer navigation switches the workspace tab; return to tasks before
  // using the task card's project shortcut.
  await page.locator('#cw-business-nav button[data-tab="tasks"]').click();
  await expect(page.locator('#cw-business-list')).toContainText('Navigation Task');

  // Project -> tasks -> project details.
  // The task's "view project" shortcut opens the project details dialog directly
  // when the project is already present in the workspace cache.
  await page.locator(`.cw-business-card[data-record-id="${TASK_ID}"]`).getByRole('button',{name:'查看项目'}).click();
  await expect(page.locator('#cw-project-details')).toBeVisible();
  await expect(page.locator('#cw-project-details-title')).toHaveText('Navigation Project');
  await page.locator('#cw-project-details-tasks').click();
  await expect(page.locator('#cw-business-nav button[data-tab="tasks"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#cw-business-list')).toContainText('Navigation Task');
  await expect(page.locator('#cw-business-relation-context')).toContainText('Navigation Project');
  await page.locator('#cw-business-relation-context').getByRole('button',{name:'清除关联筛选'}).click();
  await expect(page.locator('#cw-business-relation-context')).toBeHidden();
  await page.locator('.cw-business-card').getByRole('button',{name:'查看项目'}).click();
  await expect(page.locator('#cw-project-details')).toBeVisible();
  await expect(page.locator('#cw-project-details-title')).toHaveText('Navigation Project');
  await page.locator('#cw-project-details-close-action').click();

  // Project -> follow-ups; follow-up -> customer and project.
  await page.locator('#cw-business-nav button[data-tab="projects"]').click();
  await page.locator(`.cw-business-card[data-record-id="${PROJECT_ID}"]`).getByRole('button',{name:'查看详情'}).click();
  await page.locator('#cw-project-details-followups').click();
  await expect(page.locator('#cw-business-nav button[data-tab="followups"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#cw-business-list')).toContainText('Navigation Follow-up');
  await expect(page.locator('#cw-business-relation-context')).toContainText('Navigation Project');
  await page.locator('#cw-business-relation-context').getByRole('button',{name:'清除关联筛选'}).click();
  await expect(page.locator('#cw-business-relation-context')).toBeHidden();
  await page.locator('.cw-business-card').getByRole('button',{name:'查看客户'}).click();
  await expect(page.locator('#cw-customer-list')).toContainText('Navigation Customer');
  await page.getByRole('button',{name:'查看跟进'}).click();
  await expect(page.locator('#cw-business-list')).toContainText('Navigation Follow-up');
  await page.locator('.cw-business-card').getByRole('button',{name:'查看项目'}).click();
  await expect(page.locator('#cw-project-details-title')).toHaveText('Navigation Project');
});
