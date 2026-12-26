const express = require('express');
const prisma = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const { q } = req.query;
    if (typeof q !== 'string' || q.trim().length < 2) {
      return res.json({ results: [] });
    }

    const query = q.trim();
    const userId = req.userId;

    const [phases, tasks, habits, timeSlots, supplements, financeEntries, debts, resources, checklistItems, scheduleBlocks, workoutSessions] = await Promise.all([
      prisma.phase.findMany({
        where: { userId, OR: [{ title: { contains: query } }, { goal: { contains: query } }] },
      }),
      prisma.task.findMany({
        where: { phase: { userId }, OR: [{ topic: { contains: query } }, { notes: { contains: query } }] },
        include: { phase: { select: { title: true } } },
      }),
      prisma.habit.findMany({
        where: { userId, OR: [{ name: { contains: query } }] },
      }),
      prisma.timeSlot.findMany({
        where: { userId, OR: [{ label: { contains: query } }] },
        include: { supplements: true },
      }),
      prisma.supplement.findMany({
        where: { timeSlot: { userId }, OR: [{ name: { contains: query } }, { notes: { contains: query } }] },
      }),
      prisma.financeEntry.findMany({
        where: { userId, OR: [{ month: { contains: query } }, { notes: { contains: query } }] },
      }),
      prisma.debt.findMany({
        where: { userId, OR: [{ title: { contains: query } }] },
      }),
      prisma.resource.findMany({
        where: { userId, OR: [{ name: { contains: query } }, { topic: { contains: query } }] },
      }),
      prisma.checklistItem.findMany({
        where: { userId, OR: [{ text: { contains: query } }] },
      }),
      prisma.scheduleBlock.findMany({
        where: { userId, OR: [{ activity: { contains: query } }] },
      }),
      prisma.workoutSession.findMany({
        where: { userId, OR: [{ type: { contains: query } }, { day: { contains: query } }] },
      }),
    ]);

    const results = [];

    phases.forEach(p => results.push({ type: 'phase', icon: 'map', label: p.title, detail: p.goal, route: '/roadmap' }));
    tasks.forEach(task => results.push({
      type: 'task', icon: task.done ? 'habit' : 'note', label: task.topic,
      detail: task.phase.title, route: '/roadmap',
    }));
    habits.forEach(h => results.push({ type: 'habit', icon: h.emoji || 'habit', label: h.name, detail: '', route: '/habits' }));
    timeSlots.forEach(s => results.push({ type: 'supplement-slot', icon: s.emoji || 'pill', label: s.label, detail: s.time, route: '/supplements' }));
    supplements.forEach(s => results.push({ type: 'supplement', icon: 'pill', label: s.name, detail: s.dose || '', route: '/supplements' }));
    financeEntries.forEach(e => results.push({ type: 'finance', icon: 'wallet', label: e.month, detail: e.notes || '', route: '/finance' }));
    debts.forEach(d => results.push({ type: 'debt', icon: 'wallet', label: d.title, detail: `${d.totalAmount} تومان`, route: '/finance' }));
    resources.forEach(r => results.push({ type: 'resource', icon: 'books', label: r.name, detail: r.topic, route: '/resources' }));
    checklistItems.forEach(i => results.push({ type: 'checklist', icon: i.done ? 'habit' : 'square', label: i.text, detail: '', route: '/checklist' }));
    scheduleBlocks.forEach(b => results.push({ type: 'schedule', icon: 'calendar', label: b.activity, detail: `${b.startTime}-${b.endTime}`, route: '/schedule' }));
    workoutSessions.forEach(s => results.push({ type: 'workout', icon: 'workout', label: s.type, detail: `${s.day} ${s.startTime}-${s.endTime}`, route: '/workout' }));

    res.json({ results: results.slice(0, 50) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
