import { IconComponent } from '../icon/icon.component';
import { LocaleService } from '../../../core/services/locale.service';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [IconComponent, RouterLink, RouterLinkActive],
  template: `
    <aside class="hidden lg:block fixed z-40 sidebar-glass">
      <div class="flex flex-col h-full min-h-0">
        <!-- Logo -->
        <div class="p-5 border-b border-galaxy-border">
          <div class="flex items-center gap-3">
            <img src="assets/icons/logo.svg" [alt]="i18n.t('مموری مغز')" class="w-10 h-10 rounded-xl">
            <div>
              <h1 class="text-lg font-bold brand-title">
                {{ i18n.t('مموری مغز') }}
              </h1>
              <p class="text-xs text-slate-500">{{ i18n.t('مدیریت زندگی') }}</p>
            </div>
          </div>
        </div>

        <!-- Navigation -->
        <nav class="flex-1 overflow-y-auto p-3">
          <div class="nav-track">
            <div class="nav-lens" aria-hidden="true"
              [class.nav-lens-visible]="activeIndex() >= 0"
              [style.--nav-index]="activeIndex()">
              <div class="nav-lens-surface"></div>
            </div>
            @for (item of navItems; track item.path; let index = $index) {
              <a
                [routerLink]="item.path"
                routerLinkActive="nav-active"
                ariaCurrentWhenActive="page"
                (isActiveChange)="$event && activeIndex.set(index)"
                class="nav-item"
              >
                <span class="nav-icon"><app-icon [name]="item.icon"></app-icon></span>
                <span class="nav-label">{{ i18n.t(item.label) }}</span>
              </a>
            }
          </div>
        </nav>

        <!-- Footer -->
        <div class="p-4 border-t border-galaxy-border">
          @if (authService.user()) {
            <div class="flex items-center gap-3 mb-3 px-2">
              @if (authService.user()?.avatar) {
                <img [src]="authService.user().avatar" class="w-8 h-8 rounded-full border border-galaxy-border" alt="avatar">
              } @else {
                <div class="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-sm font-bold">
                  {{ authService.user()?.name?.charAt(0) || i18n.t('م') }}
                </div>
              }
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-white truncate">{{ authService.user()?.name }}</p>
                <p class="text-xs text-slate-500 truncate">{{ authService.user()?.email }}</p>
              </div>
            </div>
          }
          <button
            (click)="onLogout()"
            class="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors text-sm"
          >
            <span><app-icon name="logout"></app-icon></span>
            <span>{{ i18n.t('خروج') }}</span>
          </button>
        </div>
      </div>
    </aside>

    <nav class="mobile-nav lg:hidden" [attr.aria-label]="i18n.t('ناوبری اصلی')">
      <div class="mobile-lens" aria-hidden="true"
        [class.mobile-lens-visible]="mobileIndex() >= 0"
        [style.--mobile-index]="mobileIndex()"></div>
      @for (item of mobileItems; track item.path) {
        <a class="mobile-tab" [routerLink]="item.path" routerLinkActive="mobile-tab-active"
          ariaCurrentWhenActive="page" [attr.aria-label]="i18n.t(item.label)">
          <app-icon [name]="item.icon"></app-icon>
          <span>{{ i18n.t(item.mobileLabel || item.label) }}</span>
        </a>
      }
      <button type="button" class="mobile-tab" popovertarget="mobile-more"
        [class.mobile-tab-active]="mobileIndex() === mobileItems.length">
        <app-icon name="more"></app-icon>
        <span>{{ i18n.t('بیشتر') }}</span>
      </button>
      <div id="mobile-more" class="mobile-more" popover #morePanel>
        @for (item of moreItems; track item.path) {
          <a class="nav-item" [routerLink]="item.path" routerLinkActive="more-active"
            ariaCurrentWhenActive="page" (click)="morePanel.hidePopover()">
            <span class="nav-icon"><app-icon [name]="item.icon"></app-icon></span>
            <span class="nav-label">{{ i18n.t(item.label) }}</span>
          </a>
        }
        <button type="button" class="nav-item w-full" (click)="morePanel.hidePopover(); onLogout()">
          <span class="nav-icon"><app-icon name="logout"></app-icon></span>
          <span class="nav-label">{{ i18n.t('خروج') }}</span>
        </button>
      </div>
    </nav>
  `,
  styles: [`
    :host {
      display: block;
    }

    .sidebar-glass {
      inset-block: 14px;
      inset-inline-start: 14px;
      width: 242px;
      border-radius: 30px;
      background: var(--glass-reflections), var(--clear-glass);
      backdrop-filter: var(--glass-blur);
      -webkit-backdrop-filter: var(--glass-blur);
      border: 1px solid var(--edge);
      box-shadow: var(--glass-rim), 0 16px 38px var(--shadow);
    }


    .brand-title { color: var(--ink); }

    .nav-track {
      --nav-row: 44px;
      --nav-gap: 4px;
      position: relative;
      display: grid;
      gap: var(--nav-gap);
      padding-block: 4px;
    }

    /* A single lens persists as RouterLinkActive moves between rows. */
    .nav-lens {
      position: absolute;
      inset: 4px 0 auto;
      height: var(--nav-row);
      pointer-events: none;
      opacity: 0;
      transform: translateY(calc(var(--nav-index) * (var(--nav-row) + var(--nav-gap))));
    }

    .nav-lens-visible {
      opacity: 1;
      transition: transform 420ms var(--motion-glide);
    }

    .nav-lens-surface {
      height: 100%;
      border-radius: 999px;
      background: var(--glass-reflections), var(--lens-fill);
      box-shadow: var(--glass-rim), 0 5px 11px var(--shadow);
      transition: transform 240ms cubic-bezier(.24, 1.34, .44, 1), filter 220ms ease;
    }

    .nav-track:has(.nav-item:active) .nav-lens-surface {
      transform: scale(.96, 1.09);
      filter: brightness(1.34);
    }

    .nav-item {
      position: relative;
      display: flex;
      align-items: center;
      height: var(--nav-row);
      gap: 12px;
      padding-inline: 13px;
      border-radius: 999px;
      color: var(--muted);
      transition: background-color .18s ease, color .18s ease;
    }

    .nav-item:not(.nav-active):hover { background-color: var(--control); color: var(--ink); }
    .nav-active { color: var(--ink); }

    .nav-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 23px;
      font-size: 1rem;
      color: var(--accent-ink);
    }

    .nav-label {
      font-size: 0.875rem;
      font-weight: 500;
    }

    .mobile-nav {
      position: fixed;
      z-index: 30;
      inset-inline: max(12px, env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px));
      bottom: var(--mobile-nav-bottom);
      margin-inline: auto;
      max-width: 26rem;
      height: var(--mobile-nav-height);
      padding: 5px;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border-radius: 999px;
      background: var(--glass-reflections), var(--clear-glass);
      box-shadow: var(--glass-rim), 0 7px 26px var(--shadow);
      backdrop-filter: var(--glass-blur);
      -webkit-backdrop-filter: var(--glass-blur);
    }

    .mobile-lens {
      --direction: 1;
      position: absolute;
      inset-block: 5px;
      inset-inline-start: 5px;
      width: calc((100% - 10px) / 4);
      border-radius: 999px;
      opacity: 0;
      pointer-events: none;
      transform: translateX(calc(var(--direction) * var(--mobile-index) * 100%));
      background: var(--glass-reflections), var(--lens-fill);
      box-shadow: var(--glass-rim), 0 3px 8px var(--shadow);
    }

    .mobile-lens:dir(rtl) { --direction: -1; }
    .mobile-lens-visible {
      opacity: 1;
      transition: transform 420ms var(--motion-glide);
    }

    .mobile-tab {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 2px;
      min-height: 44px;
      border-radius: 999px;
      color: var(--muted);
      font-size: .73rem;
      font-weight: 650;
      line-height: 1.3;
    }

    .mobile-tab app-icon { font-size: 1.1rem; }
    .mobile-tab-active, .mobile-tab:hover { color: var(--ink); }
    .mobile-tab:active { transform: scale(.95); }

    .mobile-more {
      position: fixed;
      inset: auto max(12px, env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px))
        calc(var(--mobile-nav-bottom) + var(--mobile-nav-height) + 8px);
      margin: 0 auto;
      width: min(calc(100% - 24px), 26rem);
      max-height: min(60dvh, 29rem);
      overflow: auto;
      padding: 8px;
      border-radius: 26px;
      background: var(--glass-reflections), var(--overlay);
      color: var(--ink);
      box-shadow: var(--glass-rim), 0 14px 30px var(--shadow);
      backdrop-filter: var(--glass-blur);
      -webkit-backdrop-filter: var(--glass-blur);
    }

    .mobile-more {
      opacity: 0;
      transform: translateY(8px) scale(.96);
      transform-origin: bottom center;
      transition: opacity 180ms ease, transform 260ms var(--motion-enter);
      transition: opacity 180ms ease, transform 260ms var(--motion-enter),
        display 260ms allow-discrete, overlay 260ms allow-discrete;
    }
    .mobile-more:popover-open { opacity: 1; transform: none; }
    @starting-style {
      .mobile-more:popover-open { opacity: 0; transform: translateY(8px) scale(.96); }
    }
    .more-active { background: var(--control); color: var(--ink); }

    @media (min-width: 1024px) {
      .mobile-nav, .mobile-more:popover-open { display: none; }
    }
  `]
})
export class SidebarComponent {
  i18n = inject(LocaleService);

  authService = inject(AuthService);

  readonly activeIndex = signal(-1);
  readonly navItems = [
    { path: '/dashboard', icon: 'home', label: 'داشبورد', mobileLabel: 'داشبورد' },
    { path: '/roadmap', icon: 'map', label: 'نقشه راه' },
    { path: '/schedule', icon: 'calendar', label: 'برنامه روزانه', mobileLabel: 'برنامه' },
    { path: '/workout', icon: 'workout', label: 'ورزش' },
    { path: '/supplements', icon: 'pill', label: 'مکمل‌ها' },
    { path: '/habits', icon: 'habit', label: 'عادت‌ها', mobileLabel: 'عادت‌ها' },
    { path: '/finance', icon: 'wallet', label: 'مالی' },
    { path: '/resources', icon: 'books', label: 'منابع' },
    { path: '/checklist', icon: 'clipboard', label: 'چک‌لیست' },
    { path: '/settings', icon: 'settings', label: 'تنظیمات' },
  ];

  readonly mobileItems = this.navItems.filter(item => item.mobileLabel);
  readonly moreItems = this.navItems.filter(item => !item.mobileLabel);
  readonly mobileIndex = computed(() => {
    const current = this.navItems[this.activeIndex()];
    if (!current) return -1;
    const index = this.mobileItems.indexOf(current);
    return index < 0 ? this.mobileItems.length : index;
  });

  onLogout() {
    this.authService.logout();
  }
}
