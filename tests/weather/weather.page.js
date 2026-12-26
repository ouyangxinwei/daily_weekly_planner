import { openApp } from '../shared/app.js';
import { check, contains, equal, noErrors } from '../shared/check.js';
import { weatherCity } from '../shared/data.js';
import { createCloud, json, offline } from '../shared/fake-cloud.js';

const KEY = 'planner:weather-dashboard:v2';
const MINUTE = 60000;
const API = 'open-meteo';
const saved = (ageMinutes, data = [weatherCity(18), weatherCity(17)]) =>
  ({ [KEY]: JSON.stringify({ fetchedAt: Date.now() - ageMinutes * MINUTE, data }) });
const status = app => app.text('[data-weather-status]');
const cardCount = app => app.$$('.weather-day-card').length;
const requestCount = app => app.cloud.find(API).length;

function cloudWith(answer) {
  const cloud = createCloud();
  cloud.on(API, answer);
  return cloud;
}
async function leaveAndReturn(app) {
  await app.click('#workspace-language');
  await app.click('#workspace-plan');
}

const FAILURES = { '断网': offline, '服务出错': () => json({}, 500), '无效回应': () => json([]) };
const failureTests = Object.fromEntries(Object.entries(FAILURES).map(([name, answer]) => [
  name + '：有缓存时显示缓存，没有时提示并可重试', async () => {
    let app = await openApp({ storage: saved(12), cloud: cloudWith(answer) });
    equal(cardCount(app), 14, 'cached days');
    contains(status(app), '离线缓存', 'offline notice');
    app = await openApp({ cloud: cloudWith(answer) });
    equal(cardCount(app), 0, 'no days');
    contains(status(app), '暂时无法获取', 'failure message');
    check(!app.$('[data-weather-refresh]').disabled, 'refresh can be used');
  }
]));

export const tests = {
  async '首次打开：请求一次，显示两个城市各 7 天，按是否适合外出排列'() {
    const app = await openApp();
    equal(requestCount(app), 1, 'one request');
    contains(app.cloud.find(API)[0].url, /timezone=Asia%2FTokyo.*forecast_days=7/, '7 days in Japan time');
    equal(cardCount(app), 14, '14 days');
    const order = [...app.$('.weather-city-card').querySelectorAll('.weather-day-priority')].map(node => node.textContent);
    equal(order, ['适合外出', '适合外出', '适合外出', '适合外出', '较适合外出', '留意天气', '留意天气'], 'order');
    noErrors(app);
  },
  async '再次进入：10 分钟内用缓存，超过后重新请求；手动刷新总是请求'() {
    const app = await openApp({ storage: saved(5) });
    equal(requestCount(app), 0, 'young cache');
    contains(status(app), '缓存有效', 'cache notice');
    await app.click('[data-weather-refresh]');
    equal(requestCount(app), 1, 'manual refresh');
    await leaveAndReturn(app);
    equal(requestCount(app), 1, 'return within 10 minutes');
    localStorage.setItem(KEY, saved(12)[KEY]);
    await leaveAndReturn(app);
    equal(requestCount(app), 2, 'return after 10 minutes');
  },
  ...failureTests,
  async '离线时不显示已经过去的日期'() {
    let app = await openApp({ storage: saved(12, [weatherCity(18, -3), weatherCity(17, -3)]), cloud: cloudWith(offline) });
    equal(cardCount(app), 8, 'four days per city are left');
    app = await openApp({ storage: saved(12, [weatherCity(18, -9), weatherCity(17, -9)]), cloud: cloudWith(offline) });
    equal(cardCount(app), 0, 'everything is over');
    check(!app.text('#weather-dashboard').includes('现在'), 'no old current weather');
  },
  async '缺少数据时显示“—”，不当作好天气'() {
    const data = [weatherCity(18), weatherCity(17)];
    data[0].daily.weather_code[0] = null;
    data[1].current = { temperature_2m: null, weather_code: null, wind_speed_10m: null };
    const app = await openApp({ storage: saved(1, data) });
    const firstCity = [...app.$('.weather-city-card').querySelectorAll('.weather-day-card')];
    contains(firstCity.at(-1).textContent, '数据不完整', 'incomplete day comes last');
    contains(app.text('#weather-dashboard'), '现在 —°C', 'missing temperature');
  },
  async '缓存损坏时忽略缓存'() {
    const app = await openApp({ storage: { [KEY]: '{broken' }, cloud: cloudWith(offline) });
    contains(status(app), '暂时无法获取', 'failure message');
    noErrors(app);
  },
  async '英文和日文没有中文残留；手机宽度不溢出'() {
    const app = await openApp({ width: 375 });
    const box = app.$('#weather-dashboard');
    check(box.clientWidth > 0 && box.scrollWidth <= box.clientWidth + 1, 'fits 375px', [box.scrollWidth, box.clientWidth]);
    await app.language('en');
    check(!/[\u4e00-\u9fff]/.test(box.textContent), 'English only', box.textContent);
    await app.language('ja');
    check(!/东京|横滨|刷新/.test(box.textContent), 'Japanese only', box.textContent);
  }
};
