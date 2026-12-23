// Texts of the customer page. Chinese texts are translated by the host i18n;
// LABELS are the ones that carry their own three languages.
import { locale } from '../shared/company-dom.js';

const API_MESSAGES = {
  AUTHENTICATION_FAILED: '账号或密码验证失败，请返回计划工作区重新登录。',
  ORIGIN_NOT_ALLOWED: '当前网页来源不在允许范围内。',
  RATE_LIMITED: '请求过于频繁，请稍后再试。',
  VALIDATION_ERROR: '提交内容不符合要求，请检查填写内容。',
  INVALID_JSON: '请求格式错误，请重新操作。',
  REQUEST_TOO_LARGE: '提交内容过大。',
  RECORD_NOT_FOUND: '客户记录不存在，可能已被删除。',
  RECORD_IN_USE_OR_INVALID_RELATION: '该客户仍被其他业务记录关联，暂时不能删除。',
  DATABASE_UNAVAILABLE: '数据库暂时不可用，请稍后重试。',
  SERVER_CONFIGURATION_ERROR: '服务端配置暂不可用，请稍后重试。',
  INTERNAL_ERROR: '服务暂时发生错误，请稍后重试。',
  NOT_FOUND: '请求的功能不存在。',
  METHOD_NOT_ALLOWED: '当前操作不受支持。'
};
export const apiMessage = code => API_MESSAGES[code] || '操作失败，请稍后重试。';

const BUSINESS_TYPES = { trade: '贸易', software: '软件开发', ecommerce: '电子商务' };
const STATUSES = { active: '合作中', prospect: '潜在客户', inactive: '暂停合作' };
export const businessLabel = value => BUSINESS_TYPES[value] || '未分类';
export const statusLabel = value => STATUSES[value] || value || '未设置';

const LABELS = {
  viewProjects: { zh: '查看项目', en: 'View projects', ja: 'プロジェクト一覧' },
  viewFollowups: { zh: '查看跟进', en: 'View follow-ups', ja: 'フォローを見る' },
  attachments: { zh: '附件', en: 'Attachments', ja: '添付ファイル' },
  activityHistory: { zh: '活动历史', en: 'Activity history', ja: '活動履歴' },
  relatedOverview: { zh: '关联概况', en: 'Related overview', ja: '関連情報' },
  relatedProjects: { zh: '关联项目', en: 'Related projects', ja: '関連プロジェクト' },
  relatedTasks: { zh: '关联任务', en: 'Related tasks', ja: '関連タスク' },
  relatedFollowups: { zh: '跟进记录', en: 'Follow-ups', ja: 'フォロー記録' },
  noRelatedRecords: { zh: '暂无关联记录', en: 'No related records', ja: '関連記録はありません' },
  relationLoadFailed: { zh: '关联信息暂时无法读取，请稍后刷新。', en: 'Related information is temporarily unavailable. Please refresh later.', ja: '関連情報を一時的に読み込めません。後で更新してください。' }
};
export const label = key => LABELS[key]?.[locale()] || key;
