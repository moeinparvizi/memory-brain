import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { ThemeService } from './core/services/theme.service';
import { filter } from 'rxjs';
import { SidebarComponent } from './shared/components/sidebar/sidebar.component';
import { HeaderComponent } from './shared/components/header/header.component';
import { SearchComponent } from './shared/components/search/search.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, SearchComponent],
  template: `
    <div class="glass-wallpaper" aria-hidden="true">
      <span class="wallpaper-orb wallpaper-orb--large"></span>
      <span class="wallpaper-orb wallpaper-orb--side"></span>
      <span class="wallpaper-orb wallpaper-orb--small"></span>
    </div>
    @if (!isLoginPage) {
      <div class="flex min-h-screen">
        <app-sidebar></app-sidebar>
        <div class="flex-1 min-w-0 flex flex-col min-h-screen ms-0 lg:ms-64">
          <app-header></app-header>
          <main class="app-content flex-1 p-4 lg:p-6">
            <router-outlet></router-outlet>
          </main>
        </div>
      </div>
    } @else {
      <router-outlet></router-outlet>
    }
    <app-search></app-search>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
    }
    @media (max-width: 1023px) {
      .app-content { padding-bottom: calc(var(--mobile-nav-bottom) + var(--mobile-nav-height) + 1rem); }
    }
  `]
})
export class AppComponent implements OnInit {
  private router = inject(Router);
  readonly theme = inject(ThemeService);

  isLoginPage = false;

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.isLoginPage = event.urlAfterRedirects.startsWith('/login') || event.url.startsWith('/login');
    });

    this.isLoginPage = this.router.url.startsWith('/login');
  }
}
