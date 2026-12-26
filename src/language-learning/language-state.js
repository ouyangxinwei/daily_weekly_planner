// Page state shared by the store, the views and the entry module.
import { fresh } from './language-model.js';

export const state = {
  data: fresh(),
  readOnly: false,       // 数据无法识别时只读打开，不写回
  rawUnreadable: null,   // 无法识别时保留的原始字符串，供导出
  tab: 'home',
  detailId: null,
  detailFrom: 'content',
  reveal: false,
  quizId: null,
  noteEditing: null,
  editing: null
};
export const filters = { q: '', lang: '', type: '', unit: '', status: '', sort: 'studied' };
export const pages = { content: 1, mistakes: 1, records: 1 };
export const toeic = { set: null, test: null, part: null, page: 0 };  // 托业题库的当前位置（仅内存）
export const openScripts = new Set();   // 已展开原文的题组
export const shownAnswers = new Set();  // 已点「查看答案」的题目
