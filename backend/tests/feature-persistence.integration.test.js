const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const express = require('express');
const jwt = require('jsonwebtoken');
const prisma = require('../src/config/db');
const routes = [
  'roadmap', 'schedule', 'workout', 'supplements', 'habits', 'finance',
  'resources', 'checklist', 'settings', 'data', 'search', 'summary',
];

let server, base, user, otherUser;
const today = new Date();
const date = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');

before(async () => {
  user = await prisma.user.create({ data: { name: 'Temporary feature persistence account' } });
  otherUser = await prisma.user.create({ data: { name: 'Temporary account for isolation checks' } });
  const app = express();
  app.use(express.json());
  for (const route of routes) app.use('/' + route, require('../src/routes/' + route + '.routes'));
  app.use(require('../src/middleware/errorHandler'));
  await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
  base = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  const ids = [user?.id, otherUser?.id].filter(Boolean);
  if (ids.length) await prisma.user.deleteMany({ where: { id: { in: ids } } });
  if (server) await new Promise(resolve => server.close(resolve));
  await prisma.$disconnect();
});

async function request(method, route, body, { status, account = user } = {}) {
  const token = jwt.sign({ userId: account.id }, process.env.JWT_SECRET, { expiresIn: '5m' });
  const res = await fetch(base + route, {
    method,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  assert.ok(status ? res.status === status : res.ok, method + ' ' + route + ': ' + res.status + ' ' + text);
  return text ? JSON.parse(text) : undefined;
}

const get = route => request('GET', route);
const post = (route, body) => request('POST', route, body);
const put = (route, body) => request('PUT', route, body);
const patch = (route, body) => request('PATCH', route, body);
const remove = route => request('DELETE', route);
const row = (model, id) => prisma[model].findUnique({ where: { id } });

test('roadmap persists phase and task edits, reordered tasks and completion', async () => {
  const phases = '/roadmap/phases';
  const phase = await post(phases, { title: 'QA phase', goal: 'Test', duration: '1 week' });
  const second = await post(phases, { title: 'QA second phase', goal: 'Test', duration: '1 week' });
  await patch(phases + '/reorder', { orderedIds: [second.id, phase.id] });
  assert.equal((await get(phases))[0].id, second.id);
  const phasePath = phases + '/' + phase.id;
  await put(phasePath, { title: 'QA updated phase' });
  assert.equal((await get(phasePath)).title, 'QA updated phase');

  const tasks = phasePath + '/tasks';
  const task = await post(tasks, { month: 1, topic: 'QA task' });
  const nextTask = await post(tasks, { month: 1, topic: 'QA second task' });
  await put(tasks + '/' + task.id, { notes: 'Saved' });
  await patch(tasks + '/reorder', { orderedIds: [nextTask.id, task.id] });
  assert.equal((await get(tasks))[0].id, nextTask.id);
  await patch(tasks + '/' + task.id + '/toggle', { done: true });
  await patch(tasks + '/' + task.id + '/toggle', { done: true });
  assert.equal((await row('task', task.id)).done, true);
  assert.equal((await row('task', task.id)).notes, 'Saved');
  assert.ok((await get('/search?q=QA%20task')).results.some(result => result.type === 'task' && result.label === task.topic));

  await remove(tasks + '/' + task.id);
  assert.equal(await row('task', task.id), null);
  await remove(phasePath);
  assert.equal(await row('task', nextTask.id), null);
});

test('schedule, resources and checklist create, edit, reload and delete records', async () => {
  const cases = [
    ['/schedule', 'scheduleBlock', { dayType: 'workday', startTime: '10:00', endTime: '11:00', activity: 'QA block', category: 'work' }, 'activity'],
    ['/resources', 'resource', { topic: 'QA group', name: 'QA resource', type: 'book' }, 'name'],
    ['/checklist', 'checklistItem', { text: 'QA item', category: 'QA group' }, 'text'],
  ];

  for (const [route, model, input, field] of cases) {
    const item = await post(route, input);
    const itemPath = route + '/' + item.id;
    await put(itemPath, { [field]: 'QA edited' });
    assert.equal((await get(route)).find(record => record.id === item.id)[field], 'QA edited');
    if (model === 'checklistItem') {
      await patch(itemPath + '/toggle', { done: true });
      assert.equal((await row(model, item.id)).done, true);
    }
    await remove(itemPath);
    assert.equal(await row(model, item.id), null);
  }
});

test('habit tracking persists icon, order, and a single updated daily record', async () => {
  const first = await post('/habits', { name: 'QA habit', emoji: 'book' });
  const second = await post('/habits', { name: 'QA next habit' });
  await put('/habits/' + first.id, { emoji: 'sun' });
  await patch('/habits/reorder', { habitIds: [second.id, first.id] });
  assert.deepEqual((await get('/habits')).map(habit => habit.id), [second.id, first.id]);
  assert.equal((await row('habit', first.id)).emoji, 'sun');
  await post('/habits/' + first.id + '/log', { date, done: true });
  await post('/habits/' + first.id + '/log', { date, done: false });
  const logs = (await get('/habits/log')).filter(log => log.habitId === first.id);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].done, false);
  assert.equal((await get('/habits/streak/' + first.id)).streak, 0);
  await remove('/habits/' + first.id);
  assert.equal(await row('habitLog', logs[0].id), null);
});

test('supplement scheduling and intake updates survive later reads', async () => {
  const slot = await post('/supplements/timeslots', { label: 'QA morning', time: '08:00' });
  await put('/supplements/timeslots/' + slot.id, { time: '09:00' });
  const supplement = await post('/supplements', { timeSlotId: slot.id, name: 'QA sample' });
  await put('/supplements/' + supplement.id, { dose: 'QA dose' });
  const intake = await post('/supplements/log', { supplementId: supplement.id, date, taken: true });
  await post('/supplements/log', { supplementId: supplement.id, date, taken: false });
  assert.equal((await get('/supplements/timeslots'))[0].time, '09:00');
  assert.equal((await get('/supplements?timeSlotId=' + slot.id))[0].dose, 'QA dose');
  assert.equal((await row('supplementLog', intake.id)).taken, false);
  await get('/supplements/stats');
  await remove('/supplements/' + supplement.id);
  assert.equal(await row('supplementLog', intake.id), null);
  await remove('/supplements/timeslots/' + slot.id);
  assert.equal(await row('timeSlot', slot.id), null);
});

test('workout order survives reads, rejects foreign IDs atomically, and backs up the order', async () => {
  const route = '/workout/sessions';
  const session = { day: 'شنبه', startTime: '09:00', endTime: '10:00', type: 'QA workout', duration: '60' };
  const first = await post(route, session);
  const second = await post(route, { ...session, type: 'QA next session' });
  const foreign = await request('POST', route, session, { account: otherUser });
  await patch(route + '/reorder', { orderedIds: [second.id, first.id] });
  const expected = [second.id, first.id];
  assert.deepEqual((await get(route)).map(item => item.id), expected);

  await request('PATCH', route + '/reorder', { orderedIds: [first.id, foreign.id] }, { status: 404 });
  assert.deepEqual((await get(route)).map(item => item.id), expected);

  await put(route + '/' + first.id, { duration: '45' });
  const exercise = await post(route + '/' + first.id + '/exercises', { name: 'QA exercise', sets: 2 });
  await put('/workout/exercises/' + exercise.id, { sets: 4 });
  const log = await post('/workout/log', { sessionId: first.id, completed: true, date });
  assert.equal((await get('/workout/log')).find(item => item.id === log.id).completed, true);
  assert.equal((await row('exercise', exercise.id)).sets, 4);
  const exported = (await get('/data/export')).data.workoutSessions;
  assert.equal(exported.find(item => item.id === first.id).duration, '45');
  assert.equal(exported.find(item => item.id === second.id).order, 0);
  await remove('/workout/log/' + log.id);
  await remove('/workout/exercises/' + exercise.id);
  assert.equal(await row('workoutLog', log.id), null);
  assert.equal(await row('exercise', exercise.id), null);
  await remove(route + '/' + first.id);
  assert.equal(await row('workoutSession', first.id), null);
});

test('finance, reports, search, backup and account data deletion respect persistence and ownership', async () => {
  const month = date.slice(0, 7);
  const finance = await post('/finance', { month, income: 100 });
  await put('/finance/' + finance.id, { income: 275, expenses: { food: 55 } });
  assert.equal((await get('/finance?month=' + month)).income, 275);
  const debt = await post('/finance/debts', { title: 'QA debt', totalAmount: 100, monthlyPay: 20 });
  await put('/finance/debts/' + debt.id, { paidAmount: 20 });
  assert.equal((await get('/finance/debts'))[0].paidAmount, 20);
  await remove('/finance/debts/' + debt.id);
  assert.equal(await row('debt', debt.id), null);

  await put('/settings', { weeklyWorkoutGoal: 6 });
  const item = await post('/checklist', { text: 'QA backup marker' });
  assert.ok((await get('/search?q=QA%20backup%20marker')).results.some(result => result.route === '/checklist'));
  assert.ok((await get('/summary/daily?lang=en')).overall);
  assert.ok((await get('/summary/weekly')).stats);
  const backup = await get('/data/export');
  await request('POST', '/data/import', { data: backup.data }, { account: otherUser });
  const restored = await request('GET', '/data/export', undefined, { account: otherUser });
  assert.ok(restored.data.checklistItems.some(candidate => candidate.text === item.text && candidate.id !== item.id));
  assert.equal(restored.data.settings.find(setting => setting.key === 'weeklyWorkoutGoal').value, 6);
  assert.ok(restored.data.workoutSessions.some(candidate => candidate.order === 0));

  await request('DELETE', '/data', undefined, { status: 204 });
  assert.ok(Object.values((await get('/data/export')).data).every(collection => collection.length === 0));
  assert.ok(await row('user', user.id), 'the account remains signed in');
  assert.ok((await request('GET', '/checklist', undefined, { account: otherUser })).some(candidate => candidate.text === item.text));
});
