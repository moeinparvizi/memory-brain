import { IconComponent } from '../icon/icon.component';
import { LocaleService } from '../../../core/services/locale.service';
import { Component, inject, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { PersianDatePipe } from '../../pipes/persian-date.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [IconComponent, PersianDatePipe],
  template: `
    <header class="header-glass px-3 sm:px-5 py-2.5">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2 sm:gap-4">
          <div>
            <h2 class="text-lg font-semibold text-white">{{ i18n.t(pageTitle) }}</h2>
            <p class="text-sm text-slate-400">{{ currentDate | persianDate }}</p>
          </div>
        </div>

        <div class="flex items-center gap-2 sm:gap-4">
          <button
            (click)="openSearch()"
            [attr.aria-label]="i18n.t('جستجو...')"
            class="btn-secondary"
          >
            <span><app-icon name="search"></app-icon></span>
            <span class="hidden md:inline">{{ i18n.t('جستجو...') }}</span>
            <kbd class="hidden md:inline text-[10px] bg-slate-700/50 px-1.5 py-0.5 rounded">⌘K</kbd>
          </button>
          @if (currentActivity) {
            <div class="hidden md:flex activity-badge">
              <span class="activity-dot"></span>
              <span class="text-sm text-primary-300">{{ i18n.t(currentActivity) }}</span>
            </div>
          }
        </div>
      </div>
    </header>
  `,
  styles: [`
    :host {
      display: block;
      position: sticky;
      top: env(safe-area-inset-top, 0px);
      z-index: 20;
      padding: 12px 16px 0;
    }

    .header-glass {
      background: var(--glass-reflections), var(--clear-glass);
      backdrop-filter: var(--glass-blur);
      -webkit-backdrop-filter: var(--glass-blur);
      border: 1px solid var(--edge);
      border-top-color: var(--edge-lit);
      border-radius: 26px;
      box-shadow: var(--glass-rim), 0 7px 25px var(--shadow);
    }

    .activity-badge {
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      background: var(--control);
      border: 1px solid var(--edge);
      border-radius: 999px;
    }

    .activity-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #22c55e;
      animation: pulse 2s ease-in-out infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.6; transform: scale(1.2); }
    }
  `]
})
export class HeaderComponent implements OnInit {
  i18n = inject(LocaleService);

  private router = inject(Router);

  pageTitle = 'داشبورد';
  currentDate = new Date();
  currentActivity: string | null = null;

  private pageTitles: Record<string, string> = {
    '/dashboard': 'داشبورد',
    '/roadmap': 'نقشه راه',
    '/schedule': 'برنامه روزانه',
    '/workout': 'ورزش',
    '/supplements': 'مکمل‌ها',
    '/habits': 'عادت‌ها',
    '/finance': 'مالی',
    '/resources': 'منابع',
    '/checklist': 'چک‌لیست',
    '/login': 'ورود',
    '/settings': 'تنظیمات'
  };

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.pageTitle = this.pageTitles[event.url] || 'داشبورد';
      this.updateCurrentActivity();
    });

    this.pageTitle = this.pageTitles[this.router.url] || 'داشبورد';
    this.updateCurrentActivity();
    setInterval(() => {
      this.currentDate = new Date();
      this.updateCurrentActivity();
    }, 60000);
  }

  openSearch() {
    window.dispatchEvent(new Event('open-search'));
  }

  private updateCurrentActivity() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 7) {
      this.currentActivity = 'بیدار شدن و صبحانه';
    } else if (hour >= 7 && hour < 9) {
      this.currentActivity = 'یادگیری و مطالعه';
    } else if (hour >= 9 && hour < 17) {
      this.currentActivity = 'کار';
    } else if (hour >= 17 && hour < 19) {
      this.currentActivity = 'ورزش';
    } else if (hour >= 19 && hour < 21) {
      this.currentActivity = 'یادگیری و پروژه';
    } else if (hour >= 21 && hour < 23) {
      this.currentActivity = 'استراحت و تفریح';
    } else {
      this.currentActivity = 'خواب';
    }
  }
}
