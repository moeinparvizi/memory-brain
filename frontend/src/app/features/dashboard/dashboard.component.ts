import { IconComponent } from '../../shared/components/icon/icon.component';
import { Subscription } from 'rxjs';
import { LocaleService } from '../../core/services/locale.service';
import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { ApiService } from '../../core/services/api.service';
import { NotificationService } from '../../core/services/notification.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { HeatmapComponent } from '../../shared/components/heatmap/heatmap.component';
import { Phase } from '../../shared/models/roadmap.model';
import { ScheduleBlock } from '../../shared/models/schedule.model';
import { Habit, HabitLog } from '../../shared/models/habit.model';
import { TimeSlot, SupplementLog } from '../../shared/models/supplement.model';
import { WorkoutLog } from '../../shared/models/workout.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [IconComponent, EmptyStateComponent, HeatmapComponent],
  template: `
    <div class="space-y-6">
      <!-- Stats Cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="card animate-slide-up">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-primary-500/15 flex items-center justify-center text-2xl"><app-icon name="map"></app-icon></div>
            <div>
              <p class="text-slate-400 text-xs">{{ i18n.t('نقشه راه') }}</p>
              <p class="text-xl font-bold text-primary-400">{{ currentPhase()?.title || i18n.t('ندارد') }}</p>
            </div>
          </div>
        </div>

        <div class="card animate-slide-up" style="animation-delay:0.1s">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-green-500/15 flex items-center justify-center text-2xl"><app-icon name="habit"></app-icon></div>
            <div>
              <p class="text-slate-400 text-xs">{{ i18n.t('عادت‌ها') }}</p>
              <p class="text-xl font-bold text-green-400">{{ i18n.number(completedHabits()) }}/{{ i18n.number(totalHabits()) }}</p>
            </div>
          </div>
        </div>

        <div class="card animate-slide-up" style="animation-delay:0.2s">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-blue-500/15 flex items-center justify-center text-2xl"><app-icon name="pill"></app-icon></div>
            <div>
              <p class="text-slate-400 text-xs">{{ i18n.t('مکمل‌ها') }}</p>
              <p class="text-xl font-bold text-blue-400">{{ i18n.number(takenSupplements()) }}/{{ i18n.number(totalSupplements()) }}</p>
            </div>
          </div>
        </div>

        <div class="card animate-slide-up" style="animation-delay:0.3s">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-amber-500/15 flex items-center justify-center text-2xl"><app-icon name="workout"></app-icon></div>
            <div>
              <p class="text-slate-400 text-xs">{{ i18n.t('تمرین این هفته') }}</p>
              <p class="text-xl font-bold text-amber-400">{{ i18n.number(weekWorkouts()) }}/{{ i18n.number(weeklyWorkoutGoal()) }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Charts Row -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Roadmap Donut -->
        <div class="card animate-slide-up">
          <h3 class="text-sm font-semibold mb-4 text-slate-300">{{ i18n.t('پیشرفت نقشه راه') }}</h3>
          <div class="flex items-center justify-center">
            <div class="relative">
              <svg width="140" height="140" viewBox="0 0 140 140">
                <circle cx="70" cy="70" r="58" fill="none" stroke="rgba(139,92,246,0.1)" stroke-width="10"/>
                <circle cx="70" cy="70" r="58" fill="none" stroke="#8b5cf6" stroke-width="10"
                  [attr.stroke-dasharray]="(roadmapProgress() / 100) * 364.4 + ' 364.4'"
                  stroke-linecap="round"
                  transform="rotate(-90 70 70)"
                  style="transition: stroke-dasharray 1s ease"/>
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center">
                <span class="text-2xl font-bold text-primary-400">{{ i18n.number(roadmapProgress()) }}%</span>
                <span class="text-xs text-slate-400">{{ currentPhase()?.title }}</span>
              </div>
            </div>
          </div>
          <div class="mt-4 space-y-2">
            @for (phase of phases(); track phase.id) {
              <div class="flex items-center gap-2 text-xs">
                <div class="w-2 h-2 rounded-full" [class]="phase.status === 'in-progress' ? 'bg-primary-400' : phase.status === 'completed' ? 'bg-green-400' : 'bg-slate-600'"></div>
                <span class="flex-1 text-slate-400 truncate">{{ phase.title }}</span>
                <span class="text-slate-500">{{ i18n.number(phase.progress) }}%</span>
              </div>
            }
          </div>
        </div>

        <!-- Habit Bar Chart -->
        <div class="card animate-slide-up" style="animation-delay:0.1s">
          <h3 class="text-sm font-semibold mb-4 text-slate-300">{{ i18n.t('عادت‌های ۷ روز اخیر') }}</h3>
          <div class="flex items-end justify-between gap-1 h-32">
            @for (day of weekDaysHabits(); track day.date) {
              <div class="flex-1 h-full flex flex-col justify-end items-center gap-1">
                <div class="w-full rounded-t transition-all duration-500"
                  [style.height.%]="day.percent"
                  [style.background-color]="day.percent >= 80 ? '#22c55e' : day.percent >= 40 ? '#f59e0b' : day.percent > 0 ? '#ef4444' : '#334155'">
                </div>
                <span class="text-[10px] text-slate-500">{{ i18n.t(day.label) }}</span>
              </div>
            }
          </div>
          <div class="flex justify-between mt-2 text-[10px] text-slate-500">
            <span>{{ i18n.t('۰٪') }}</span>
            <span>{{ i18n.t('۱۰۰٪') }}</span>
          </div>
        </div>

        <!-- Workout Weekly -->
        <div class="card animate-slide-up" style="animation-delay:0.2s">
          <h3 class="text-sm font-semibold mb-4 text-slate-300">{{ i18n.t('ورزش این هفته') }}</h3>
          <div class="space-y-3">
            @for (day of weekWorkoutDays(); track day.label) {
              <div class="flex items-center gap-3">
                <span class="text-xs text-slate-400 w-16">{{ i18n.t(day.label) }}</span>
                <div class="flex-1 h-6 bg-slate-800 rounded-lg overflow-hidden">
                  @if (day.logged) {
                    <div class="h-full bg-gradient-to-l from-green-500 to-green-400 rounded-lg flex items-center justify-center">
                      <span class="text-[10px] text-white font-medium"><app-icon name="check"></app-icon> {{ i18n.t('انجام شده') }}</span>
                    </div>
                  } @else {
                    <div class="h-full flex items-center justify-center">
                      <span class="text-[10px] text-slate-600">{{ i18n.t('انجام نشده') }}</span>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Activity & Quick Actions -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="card animate-slide-up">
          <h3 class="text-sm font-semibold mb-4 text-slate-300 flex items-center gap-2">
            <span><app-icon name="clock"></app-icon></span> {{ i18n.t('الان چه کار کنم؟') }}
          </h3>
          @if (currentActivity()) {
            <div class="bg-primary-500/10 border border-primary-500/20 rounded-xl p-4">
              <p class="text-primary-300 font-medium">{{ currentActivity() }}</p>
              @if (currentBlock()) {
                <p class="text-xs text-slate-400 mt-1">{{ currentBlock()!.startTime }} - {{ currentBlock()!.endTime }}</p>
              }
            </div>
          } @else {
            <p class="text-slate-500 text-sm">{{ i18n.t('برنامه‌ای ثبت نشده') }}</p>
          }
        </div>

        <div class="card animate-slide-up" style="animation-delay:0.1s">
          <h3 class="text-sm font-semibold mb-4 text-slate-300 flex items-center gap-2">
            <span><app-icon name="warning"></app-icon></span> {{ i18n.t('هشدار امروز') }}
          </h3>
          <div class="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
            <p class="text-amber-300 text-sm">{{ i18n.t(todayWarning) }}</p>
          </div>
        </div>
      </div>

      <!-- Habits & Supplements -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="card animate-slide-up">
          <h3 class="text-sm font-semibold mb-4 text-slate-300 flex items-center gap-2">
            <span><app-icon name="habit"></app-icon></span> {{ i18n.t('عادت‌های امروز') }}
          </h3>
          @if (habits().length > 0) {
            <div class="space-y-2">
              @for (habit of habits(); track habit.id) {
                <label class="flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors"
                  [class]="isHabitDone(habit.id) ? 'bg-green-500/10' : 'bg-slate-800/50 hover:bg-slate-800'">
                  <input
                    type="checkbox"
                    [checked]="isHabitDone(habit.id)"
                    (change)="toggleHabit(habit.id, $any($event.target).checked)"
                    class="w-4 h-4 rounded border-dark-border text-green-500 focus:ring-green-500"
                  >
                  <span class="text-lg"><app-icon [name]="habit.emoji" fallback="habit"></app-icon></span>
                  <span class="font-medium text-sm" [class]="isHabitDone(habit.id) ? 'text-green-400' : ''">{{ habit.name }}</span>
                </label>
              }
            </div>
          } @else {
            <app-empty-state [message]="i18n.t('عادتی ثبت نشده')" icon="habit"></app-empty-state>
          }
        </div>

        <div class="card animate-slide-up" style="animation-delay:0.1s">
          <h3 class="text-sm font-semibold mb-4 text-slate-300 flex items-center gap-2">
            <span><app-icon name="pill"></app-icon></span> {{ i18n.t('مکمل‌های امروز') }}
          </h3>
          @if (supplementSlots().length > 0) {
            <div class="space-y-3">
              @for (slot of supplementSlots(); track slot.id) {
                <div class="bg-slate-800/50 rounded-xl p-3">
                  <div class="flex items-center gap-2 mb-2">
                    <span><app-icon [name]="slot.emoji" fallback="pill"></app-icon></span>
                    <span class="font-medium text-sm">{{ slot.label }}</span>
                    <span class="text-[10px] text-slate-500">{{ slot.time }}</span>
                  </div>
                  @for (supplement of slot.supplements; track supplement.id) {
                    <label class="flex items-center gap-3 py-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        [checked]="isSupplementTaken(supplement.id)"
                        (change)="toggleSupplement(supplement.id, $any($event.target).checked)"
                        class="w-4 h-4 rounded border-dark-border text-blue-500 focus:ring-blue-500"
                      >
                      <span class="text-sm" [class]="isSupplementTaken(supplement.id) ? 'text-blue-400 line-through' : ''">{{ supplement.name }}</span>
                      @if (supplement.dose) {
                        <span class="text-[10px] text-slate-500">{{ supplement.dose }}</span>
                      }
                    </label>
                  }
                </div>
              }
            </div>
          } @else {
            <app-empty-state [message]="i18n.t('مکملی ثبت نشده')" icon="pill"></app-empty-state>
          }
        </div>
      </div>

      <!-- Notifications -->
      <div class="card animate-slide-up">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-indigo-500/15 flex items-center justify-center text-2xl"><app-icon name="bell"></app-icon></div>
            <div>
              <p class="text-sm font-semibold text-slate-300">{{ i18n.t('یادآوری‌ها') }}</p>
              <p class="text-xs text-slate-500">{{ i18n.t('اعلان‌های مرورگر برای یادآوری برنامه‌ها') }}</p>
            </div>
          </div>
          @if (notif.permission() === 'default') {
            <button (click)="enableNotifications()" class="btn-primary text-sm">{{ i18n.t('فعال‌سازی') }}</button>
          } @else if (notif.permission() === 'granted') {
            <span class="badge-green">{{ i18n.t('فعال') }}</span>
          } @else {
            <span class="badge-red">{{ i18n.t('مسدود شده') }}</span>
          }
        </div>
      </div>

      <!-- Heatmap -->
      <div class="card animate-slide-up">
        <h3 class="text-sm font-semibold mb-4 text-slate-300 flex items-center gap-2">
          <span><app-icon name="calendar"></app-icon></span> {{ i18n.t('نقشه حرارتی عادت‌ها (۳۶۵ روز اخیر)') }}
        </h3>
        <app-heatmap title="" [data]="heatmapData()"></app-heatmap>
      </div>

      <!-- AI Summary -->
      @if (summary()) {
        <div class="card animate-slide-up">
          <h3 class="text-sm font-semibold mb-4 text-slate-300 flex items-center gap-2">
            <span><app-icon name="sparkle"></app-icon></span> {{ i18n.t('خلاصه هوشمند امروز') }}
          </h3>
          <div class="mb-3 p-3 rounded-xl" [class]="summary().overall.score >= 50 ? 'bg-green-500/10 border border-green-500/20' : 'bg-amber-500/10 border border-amber-500/20'">
            <p class="text-sm font-medium" [class]="summary().overall.score >= 50 ? 'text-green-400' : 'text-amber-400'">{{ summary().overall.mood }}</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            @for (section of summary().sections; track $index) {
              <div class="flex items-start gap-3 p-3 rounded-xl bg-slate-800/30">
                <span class="text-lg"><app-icon [name]="section.icon"></app-icon></span>
                <div>
                  <p class="text-xs font-medium text-slate-300">{{ section.title }}</p>
                  <p class="text-xs text-slate-500">{{ section.text }}</p>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Weekly Report -->
      @if (weeklyReport()) {
        <div class="card animate-slide-up">
          <h3 class="text-sm font-semibold mb-4 text-slate-300 flex items-center gap-2">
            <span><app-icon name="chart"></app-icon></span> {{ i18n.t('گزارش هفتگی ({p0} تا {p1})', { p0: weeklyReport().weekStart, p1: weeklyReport().weekEnd }) }}
          </h3>
          <p class="text-xs text-slate-400 mb-4">{{ weeklyReport().summary }}</p>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div class="text-center p-3 rounded-xl bg-slate-800/30">
              <p class="text-2xl font-bold text-green-400">{{ i18n.number(weeklyReport().stats.habitCompletion) }}%</p>
              <p class="text-[10px] text-slate-500">{{ i18n.t('عادت‌ها') }}</p>
            </div>
            <div class="text-center p-3 rounded-xl bg-slate-800/30">
              <p class="text-2xl font-bold text-blue-400">{{ i18n.number(weeklyReport().stats.workoutDays) }}</p>
              <p class="text-[10px] text-slate-500">{{ i18n.t('روز ورزش') }}</p>
            </div>
            <div class="text-center p-3 rounded-xl bg-slate-800/30">
              <p class="text-2xl font-bold text-purple-400">{{ i18n.number(weeklyReport().stats.supplementRate) }}%</p>
              <p class="text-[10px] text-slate-500">{{ i18n.t('مکمل‌ها') }}</p>
            </div>
            <div class="text-center p-3 rounded-xl bg-slate-800/30">
              <p class="text-2xl font-bold text-amber-400">{{ i18n.number(weeklyReport().stats.totalSpent) }}</p>
              <p class="text-[10px] text-slate-500">{{ i18n.t('هزینه ماه جاری') }}</p>
            </div>
          </div>
          <div class="flex items-end justify-between gap-1 h-24">
            @for (day of weeklyReport().dailyHabits; track day.day) {
              <div class="flex-1 h-full flex flex-col justify-end items-center gap-1">
                <div class="w-full rounded-t transition-all duration-500"
                  [style.height.%]="day.percent"
                  [style.background-color]="day.percent >= 80 ? '#22c55e' : day.percent >= 40 ? '#f59e0b' : day.percent > 0 ? '#ef4444' : '#334155'">
                </div>
                <span class="text-[10px] text-slate-500">{{ i18n.t(day.day) }}</span>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  i18n = inject(LocaleService);
  private api = inject(ApiService);
  notif = inject(NotificationService);

  phases = signal<Phase[]>([]);
  currentPhase = signal<Phase | null>(null);
  habits = signal<Habit[]>([]);
  habitLogs = signal<HabitLog[]>([]);
  supplementSlots = signal<TimeSlot[]>([]);
  supplementLogs = signal<SupplementLog[]>([]);
  scheduleBlocks = signal<ScheduleBlock[]>([]);
  currentBlock = signal<ScheduleBlock | null>(null);
  currentActivity = signal<string | null>(null);
  workoutLogs = signal<WorkoutLog[]>([]);

  completedHabits = signal(0);
  totalHabits = signal(0);
  takenSupplements = signal(0);
  totalSupplements = signal(0);
  weekWorkouts = signal(0);
  weeklyWorkoutGoal = signal(3);
  allHabitLogs = signal<HabitLog[]>([]);
  roadmapProgress = signal(0);
  heatmapData = signal<Record<string, number>>({});
  summary = signal<any>(null);
  weeklyReport = signal<any>(null);

  warnings = [
    'فراموش نکنید آب بنوشید!',
    'وقت استراحته، چند دقیقه نفس بکش',
    'حالتون چطوره؟ یه لبخند بزنید!',
    'امروز یه کار مهم انجام بدید',
    'ورزش فراموش نشه!'
  ];
  todayWarning = this.warnings[Math.floor(Math.random() * this.warnings.length)];

  private languageSubscription?: Subscription;
  private clock?: ReturnType<typeof setInterval>;

  ngOnDestroy() {
    this.languageSubscription?.unsubscribe();
    if (this.clock) clearInterval(this.clock);
  }

  ngOnInit() {
    this.languageSubscription = this.i18n.languageChanges.subscribe(() => {
      this.summary.set(null);
      this.weeklyReport.set(null);
      this.loadReports();
      this.scheduleNotifications();
    });
    this.loadData();
    this.updateCurrentTime();
    this.clock = setInterval(() => this.updateCurrentTime(), 60000);
    this.scheduleNotifications();
  }

  async enableNotifications() {
    const granted = await this.notif.requestPermission();
    if (granted) {
      this.notif.show(this.i18n.t('یادآوری فعال شد!'), this.i18n.t('از این پس یادآوری‌های برنامه ارسال می‌شود'));
      this.scheduleNotifications();
    }
  }

  private scheduleNotifications() {
    this.notif.clearAll();
    if (this.notif.permission() !== 'granted') return;

    const now = new Date();
    const isWeekend = now.getDay() === 5 || now.getDay() === 6;
    const dayType = isWeekend ? 'weekend' : 'workday';

    this.api.getSchedule().subscribe({
      next: (blocks) => {
        const dayBlocks = blocks.filter(b => b.dayType === dayType);
        dayBlocks.forEach(block => {
          const [h, m] = block.startTime.split(':').map(Number);
          const blockTime = new Date();
          blockTime.setHours(h, m, 0, 0);
          const delay = blockTime.getTime() - now.getTime();
          if (delay > 0 && delay < 12 * 60 * 60 * 1000) {
            this.notif.scheduleReminder(
              this.i18n.t('یادآوری برنامه'),
              this.i18n.t('{activity} - {start} تا {end}', { activity: block.activity, start: block.startTime, end: block.endTime }),
              delay,
              `schedule-${block.id}`
            );
          }
        });
      }
    });

    this.api.getHabits().subscribe({
      next: (habits) => {
        const active = habits.filter(h => h.active);
        if (active.length > 0) {
          const reminderTime = new Date();
          reminderTime.setHours(20, 0, 0, 0);
          const delay = reminderTime.getTime() - now.getTime();
          if (delay > 0 && delay < 12 * 60 * 60 * 1000) {
            this.notif.scheduleReminder(
              this.i18n.t('یادآوری عادت‌ها'),
              this.i18n.t('{count} عادت فعال دارید. وضعیت امروز را بررسی کنید.', { count: active.length }),
              delay,
              'habits-daily'
            );
          }
        }
      }
    });
  }

  private loadData() {
    this.api.getSettings().subscribe({ next: settings => { const goal = Number(settings['weeklyWorkoutGoal']); if (Number.isInteger(goal) && goal >= 1 && goal <= 7) this.weeklyWorkoutGoal.set(goal); } });
    this.api.getPhases().subscribe({
      next: (phases) => {
        this.phases.set(phases);
        const inProgress = phases.find(p => p.status === 'in-progress');
        this.currentPhase.set(inProgress || phases[0] || null);
        if (phases.length > 0) {
          const total = phases.reduce((sum, p) => sum + p.progress, 0);
          this.roadmapProgress.set(Math.round(total / phases.length));
        }
      }
    });

    this.loadReports();

    this.api.getHabits().subscribe({
      next: (habits) => {
        this.habits.set(habits.filter(h => h.active));
        this.totalHabits.set(habits.filter(h => h.active).length);
        this.refreshHabitCounts();
      }
    });

    this.api.getHabitLogs(this.getToday()).subscribe({
      next: (logs) => {
        this.habitLogs.set(logs.filter(l => this.formatDate(new Date(l.date)) === this.getToday()));
        this.refreshHabitCounts();
      }
    });

    this.api.getTimeSlots().subscribe({
      next: (slots) => {
        this.supplementSlots.set(slots);
        let total = 0;
        slots.forEach(s => total += s.supplements.length);
        this.totalSupplements.set(total);
        this.refreshSupplementCount();
      }
    });

    this.api.getSupplementLogs(this.getToday()).subscribe({
      next: (logs) => {
        this.supplementLogs.set(logs);
        this.refreshSupplementCount();
      }
    });

    this.api.getSchedule().subscribe({
      next: (blocks) => { this.scheduleBlocks.set(blocks); this.updateCurrentTime(); }
    });

    this.api.getWorkoutLogs().subscribe({
      next: (logs) => {
        this.workoutLogs.set(logs);
        const weekAgo = new Date();
        weekAgo.setHours(0, 0, 0, 0);
        weekAgo.setDate(weekAgo.getDate() - ((weekAgo.getDay() + 1) % 7));
        const weekEnd = new Date(weekAgo); weekEnd.setDate(weekEnd.getDate() + 7);
        const weekLogs = logs.filter(l => new Date(l.date) >= weekAgo && new Date(l.date) < weekEnd && l.completed);
        const uniqueDays = new Set(weekLogs.map(l => new Date(l.date).toDateString()));
        this.weekWorkouts.set(uniqueDays.size);
      }
    });

    this.api.getHabitLogs().subscribe({ next: logs => { this.allHabitLogs.set(logs); this.refreshHabitCounts(); } });
  }

  private habitPercent(date: string): number {
    const ids = new Set(this.habits().map(h => h.id));
    if (!ids.size) return 0;
    const done = new Set(this.allHabitLogs().filter(l => l.done && ids.has(l.habitId) && this.formatDate(new Date(l.date)) === date).map(l => l.habitId));
    return Math.round(done.size / ids.size * 100);
  }

  private loadReports() {
    const language = this.i18n.language();
    this.api.getDailySummary().subscribe({ next: summary => { if (this.i18n.language() === language) this.summary.set(summary); } });
    this.api.getWeeklyReport().subscribe({ next: report => { if (this.i18n.language() === language) this.weeklyReport.set(report); } });
  }

  private refreshSupplementCount() {
    const ids = new Set(this.supplementSlots().flatMap(slot => slot.supplements.map(s => s.id)));
    this.takenSupplements.set(new Set(this.supplementLogs().filter(log => log.taken && ids.has(log.supplementId)).map(log => log.supplementId)).size);
  }

  private refreshHabitCounts() {
    const ids = new Set(this.habits().map(h => h.id));
    this.completedHabits.set(new Set(this.habitLogs().filter(l => l.done && ids.has(l.habitId)).map(l => l.habitId)).size);
    const heatmap: Record<string, number> = {};
    for (let i = 0; i < 365; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const date = this.formatDate(d); heatmap[date] = this.habitPercent(date);
    }
    this.heatmapData.set(heatmap);
  }

  weekDaysHabits() {
    const labels = ['یک', 'دو', 'سه', 'چهار', 'پنج', 'جمعه', 'شنبه'];
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const date = this.formatDate(d);
      return { date, label: i === 6 ? 'امروز' : labels[d.getDay()], percent: this.habitPercent(date) };
    });
  }

  weekWorkoutDays() {
    const persianDays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - ((today.getDay() + 1) % 7));

    return persianDays.map((label, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dateStr = this.formatDate(d);
      const logged = this.workoutLogs().some(l => {
        const logDate = this.formatDate(new Date(l.date));
        return logDate === dateStr && l.completed;
      });
      return { label, logged };
    });
  }

  private updateCurrentTime() {
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const isWeekend = now.getDay() === 5 || now.getDay() === 6;
    const dayType = isWeekend ? 'weekend' : 'workday';
    const blocks = this.scheduleBlocks().filter(b => b.dayType === dayType);
    const current = blocks.find(b => currentTime >= b.startTime && currentTime < b.endTime);
    this.currentBlock.set(current || null);
    this.currentActivity.set(current?.activity || null);
  }

  isHabitDone(habitId: number): boolean {
    return this.habitLogs().some(l => l.habitId === habitId && l.done);
  }

  toggleHabit(habitId: number, done: boolean) {
    const today = this.getToday();
    this.api.logHabit(habitId, today, done).subscribe({
      next: (saved) => {
        this.habitLogs.update(logs => [...logs.filter(log => log.habitId !== habitId), saved]);
        this.allHabitLogs.update(logs => [...logs.filter(log => !(log.habitId === habitId && this.formatDate(new Date(log.date)) === today)), saved]);
        this.refreshHabitCounts();
        this.loadReports();
      }
    });
  }

  isSupplementTaken(supplementId: number): boolean {
    return this.supplementLogs().some(l => l.supplementId === supplementId && l.taken);
  }

  toggleSupplement(supplementId: number, taken: boolean) {
    this.api.logSupplement(supplementId, taken).subscribe({
      next: (saved) => {
        this.supplementLogs.update(logs => [...logs.filter(log => log.supplementId !== supplementId), saved]);
        this.refreshSupplementCount();
        this.loadReports();
      }
    });
  }

  private formatDate(date: Date): string {
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
  }

  private getToday(): string {
    return this.formatDate(new Date());
  }
}
