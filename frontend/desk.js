import { renderBulletin } from './bulletin.js';

// 根站点（原班次）与 /second-shift/（新班次）在同一浏览器、同一源下访问，
// localStorage 按源共享而不按路径隔离，因此简报键必须按部署前缀分开：
// 根地址继续使用历史键 field-bulletin（北岭通知），前缀使用独立键（南坡通知），
// 两个班次各自保存、重开，互不覆盖。
const SHIFT_PREFIX = '/second-shift';
const underShiftPrefix =
  location.pathname === SHIFT_PREFIX || location.pathname.startsWith(`${SHIFT_PREFIX}/`);
const STORAGE_KEY = underShiftPrefix ? 'field-bulletin:second-shift' : 'field-bulletin';
const DEFAULT_BULLETIN = '<p>北岭步道开放</p>';

const draft = document.querySelector('#draft');
const article = document.querySelector('#published');
draft.value = localStorage.getItem(STORAGE_KEY) ?? DEFAULT_BULLETIN;
renderBulletin(article, draft.value);
document.querySelector('#save').addEventListener('click', () => {
  localStorage.setItem(STORAGE_KEY, draft.value);
  renderBulletin(article, draft.value);
});
