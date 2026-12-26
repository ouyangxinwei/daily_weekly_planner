// Texts of the customer page: key -> [Chinese, English, Japanese].
// The keys in capitals are error codes of company-api.
import { locale } from '../shared/company-dom.js';

const LANGUAGES = ['zh', 'en', 'ja'];
export const WORDS = {
  // Page
  eyebrow: ['BUSINESS WORKSPACE', 'BUSINESS WORKSPACE', '会社ワークスペース'],
  title: ['个人公司网站', 'Company Website', '個人会社サイト'],
  subtitle: ['从客户资料开始，逐步管理贸易、软件开发与电商业务。', 'Start with customer records, then manage trade, software development, and ecommerce.', '顧客情報から始めて、貿易・ソフトウェア開発・EC事業を管理します。'],
  refresh: ['刷新', 'Refresh', '更新'],
  overview: ['客户概况', 'Customer overview', '顧客概要'],
  total: ['客户总数', 'Total customers', '顧客総数'],
  showing: ['当前显示', 'Showing', '表示中'],
  businessType: ['业务类型', 'Business type', '事業種別'],
  allTypesShort: ['贸易 · 软件 · 电商', 'Trade · Software · Ecommerce', '貿易・ソフトウェア・EC'],
  searchCustomers: ['搜索客户', 'Search customers', '顧客を検索'],
  searchHint: ['搜索客户名称', 'Search customer names', '顧客名を検索'],
  search: ['搜索', 'Search', '検索'],
  filterType: ['业务类型筛选', 'Filter by business type', '事業種別で絞り込み'],
  filterStatus: ['客户状态筛选', 'Filter by customer status', '顧客の状態で絞り込み'],
  allTypes: ['全部业务类型', 'All business types', 'すべての事業種別'],
  allStatuses: ['全部状态', 'All statuses', 'すべての状態'],
  pagination: ['客户列表分页', 'Customer list pages', '顧客一覧のページ'],
  previous: ['上一页', 'Previous', '前のページ'],
  next: ['下一页', 'Next', '次のページ'],
  addCustomer: ['＋ 新增客户', '＋ Add customer', '＋ 顧客を追加'],
  footnote: ['客户资料独立保存在公司业务数据库中，不会进入计划模块的云端备份。', 'Customer records are stored separately and are not included in planner cloud backups.', '顧客情報は会社業務用データベースに個別保存され、計画モジュールのクラウドバックアップには含まれません。'],

  // Values
  trade: ['贸易', 'Trade', '貿易'],
  software: ['软件开发', 'Software development', 'ソフトウェア開発'],
  ecommerce: ['电子商务', 'Ecommerce', 'Eコマース'],
  uncategorized: ['未分类', 'Uncategorized', '未分類'],
  active: ['合作中', 'Active', '取引中'],
  prospect: ['潜在客户', 'Prospect', '見込み顧客'],
  inactive: ['暂停合作', 'Inactive', '取引停止'],
  notSet: ['未设置', 'Not set', '未設定'],

  // Cards
  contactPrefix: ['联系人：', 'Contact: ', '担当者：'],
  viewProjects: ['查看项目', 'View projects', 'プロジェクト一覧'],
  viewFollowups: ['查看跟进', 'View follow-ups', 'フォローを見る'],
  attachments: ['附件', 'Attachments', '添付ファイル'],
  activityHistory: ['活动历史', 'Activity history', '活動履歴'],
  edit: ['编辑', 'Edit', '編集'],
  delete: ['删除', 'Delete', '削除'],
  relatedOverview: ['关联概况', 'Related overview', '関連情報'],
  relatedProjects: ['关联项目', 'Related projects', '関連プロジェクト'],
  relatedTasks: ['关联任务', 'Related tasks', '関連タスク'],
  relatedFollowups: ['跟进记录', 'Follow-ups', 'フォロー記録'],
  noRelatedRecords: ['暂无关联记录', 'No related records', '関連記録はありません'],
  relationLoadFailed: ['关联信息暂时无法读取，请稍后刷新。', 'Related information is temporarily unavailable. Please refresh later.', '関連情報を一時的に読み込めません。後で更新してください。'],
  noMatches: ['没有找到符合条件的客户', 'No customers match your filters', '条件に一致する顧客がありません'],
  noCustomers: ['还没有客户资料', 'No customer records yet', '顧客情報はまだありません'],
  addHint: ['新增第一位客户，开始建立你的业务资料库。', 'Add your first customer to start building your business records.', '最初の顧客を追加して、業務データベースを作成しましょう。'],

  // Editor
  editorEyebrow: ['CUSTOMER PROFILE', 'CUSTOMER PROFILE', '顧客情報'],
  newCustomer: ['新增客户', 'Add customer', '顧客を追加'],
  editCustomer: ['编辑客户', 'Edit customer', '顧客を編集'],
  name: ['客户名称', 'Customer name', '顧客名'],
  nameHint: ['公司或客户名称', 'Company or customer name', '会社名または顧客名'],
  status: ['客户状态', 'Customer status', '顧客の状態'],
  contact: ['联系人', 'Contact', '担当者'],
  email: ['电子邮箱', 'Email', 'メールアドレス'],
  phone: ['电话', 'Phone', '電話番号'],
  website: ['网站', 'Website', 'ウェブサイト'],
  address: ['地址', 'Address', '住所'],
  notes: ['备注', 'Notes', 'メモ'],
  close: ['关闭', 'Close', '閉じる'],
  cancel: ['取消', 'Cancel', 'キャンセル'],
  save: ['保存客户', 'Save customer', '顧客を保存'],
  nameRequired: ['请填写客户名称。', 'Enter a customer name.', '顧客名を入力してください。'],
  emailInvalid: ['请填写有效的电子邮箱。', 'Enter a valid email address.', '有効なメールアドレスを入力してください。'],
  websiteInvalid: ['网站地址必须以 http:// 或 https:// 开头。', 'Website must start with http:// or https://.', 'ウェブサイトは http:// または https:// で始めてください。'],

  // Messages
  chooseWorkspace: ['选择「个人公司网站」工作区即可开始管理客户。', 'Choose the Company Website workspace to manage customers.', '「個人会社サイト」ワークスペースを選択して顧客管理を開始します。'],
  loginRequired: ['请先在计划工作区使用现有账号登录，再进入个人公司网站。', 'Sign in with your existing account in the Planner Workspace before opening the Company Website.', '先に計画ワークスペースで既存アカウントにログインしてください。'],
  accountHint: ['公司网站使用慢慢计划现有账号，不需要重新注册。', 'The Company Website uses your existing Manman Planner account. No separate registration is needed.', '個人会社サイトは既存のアカウントを使用します。新規登録は不要です。'],
  wrongProject: ['个人公司网站固定使用慢慢计划的 Supabase 项目。请恢复正确的项目 URL 后重新登录。', 'The Company Website is pinned to the Manman Planner Supabase project. Restore the correct project URL and sign in again.', '個人会社サイトは Manman Planner の Supabase プロジェクトに固定されています。正しいプロジェクト URL に戻して再ログインしてください。'],
  networkFailed: ['无法连接公司网站服务，请检查网络后重试。', 'Could not connect to the Company Website service. Check your connection and retry.', '会社サイトのサービスに接続できません。ネットワークを確認してください。'],
  verifying: ['正在验证当前账号…', 'Verifying your account…', 'アカウントを確認しています…'],
  verifyFailed: ['账号验证失败，请重新登录。', 'Account verification failed. Please sign in again.', 'アカウント確認に失敗しました。再ログインしてください。'],
  connected: ['已连接公司业务数据库', 'Connected to the company database', '会社業務データベースに接続済み'],
  loading: ['正在读取客户资料…', 'Loading customer records…', '顧客情報を読み込んでいます…'],
  loaded: ['客户资料已加载。', 'Customer records loaded.', '顧客情報を読み込みました。'],
  added: ['客户已新增。', 'Customer added.', '顧客を追加しました。'],
  updated: ['客户资料已更新。', 'Customer updated.', '顧客情報を更新しました。'],
  deleted: ['客户已删除。', 'Customer deleted.', '顧客を削除しました。'],
  confirmDelete: ['确定删除客户吗？此操作无法撤销。', 'Delete this customer? This cannot be undone.', 'この顧客を削除しますか？この操作は取り消せません。'],
  failed: ['操作失败，请稍后重试。', 'Operation failed. Please try again.', '処理に失敗しました。もう一度お試しください。'],

  AUTHENTICATION_FAILED: ['账号或密码验证失败，请返回计划工作区重新登录。', 'Account or password verification failed. Return to the Planner Workspace and sign in again.', 'アカウントまたはパスワードが正しくありません。計画ワークスペースから再ログインしてください。'],
  ORIGIN_NOT_ALLOWED: ['当前网页来源不在允许范围内。', 'This website origin is not allowed.', 'このウェブサイトのオリジンは許可されていません。'],
  RATE_LIMITED: ['请求过于频繁，请稍后再试。', 'Too many requests. Please try again later.', 'リクエストが多すぎます。しばらくしてから再試行してください。'],
  VALIDATION_ERROR: ['提交内容不符合要求，请检查填写内容。', 'Some submitted fields are invalid. Please check them.', '入力内容を確認してください。'],
  INVALID_JSON: ['请求格式错误，请重新操作。', 'Invalid request format. Please try again.', 'リクエスト形式が正しくありません。再試行してください。'],
  REQUEST_TOO_LARGE: ['提交内容过大。', 'Submitted content is too large.', '送信データが大きすぎます。'],
  RECORD_NOT_FOUND: ['客户记录不存在，可能已被删除。', 'Customer record not found. It may have been deleted.', '顧客情報が見つかりません。削除された可能性があります。'],
  RECORD_IN_USE_OR_INVALID_RELATION: ['该客户仍被其他业务记录关联，暂时不能删除。', 'This customer is linked to other business records and cannot be deleted yet.', 'この顧客は他の業務記録と関連付けられているため、削除できません。'],
  DATABASE_UNAVAILABLE: ['数据库暂时不可用，请稍后重试。', 'The database is temporarily unavailable. Please try again later.', 'データベースを一時的に利用できません。後でもう一度お試しください。'],
  SERVER_CONFIGURATION_ERROR: ['服务端配置暂不可用，请稍后重试。', 'The service is temporarily unavailable. Please try again later.', 'サービスを一時的に利用できません。後でもう一度お試しください。'],
  INTERNAL_ERROR: ['服务暂时发生错误，请稍后重试。', 'A service error occurred. Please try again later.', 'サービスエラーが発生しました。後でもう一度お試しください。'],
  NOT_FOUND: ['请求的功能不存在。', 'The requested endpoint was not found.', '要求された機能が見つかりません。'],
  METHOD_NOT_ALLOWED: ['当前操作不受支持。', 'This operation is not supported.', 'この操作はサポートされていません。']
};

export const t = key => WORDS[key][LANGUAGES.indexOf(locale())];

// Errors of the customer page carry a text key as their message, so that a message that is already
// shown can follow a change of the language.
export const errorKey = error => (Object.hasOwn(WORDS, error?.message) ? error.message : 'failed');

export const BUSINESS_TYPES = ['trade', 'software', 'ecommerce'];
export const STATUSES = ['active', 'prospect', 'inactive'];
export const businessLabel = value => t(BUSINESS_TYPES.includes(value) ? value : 'uncategorized');
export const statusLabel = value => (STATUSES.includes(value) ? t(value) : value || t('notSet'));
