import { Component, Input } from '@angular/core';

// Shared line icons use a 24 px grid and inherit their surrounding color.
const paths: Record<string, string> = {
  more: 'M5 12h.01m7 0h.01m7 0h.01',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2',
  workout: 'M2 12h3m14 0h3M5 8h3v8H5zm11 0h3v8h-3zm-8 4h8',
  pill: 'M9 20a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7zM7 8l7 7',
  habit: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM8 12l3 3 5-6',
  wallet: 'M19 8V5H5a2 2 0 0 0 0 4h15v11H5a2 2 0 0 1-2-2V7m17 6h-5v4h5m-4-2h1',
  books: 'M4 4h4v16H4zm5 0h4v16H9zm5 2l4-1 4 14-4 1z',
  clipboard: 'M8 5H5v16h14V5h-3M8 3h8v4H8zM8 12h8m-8 4h6',
  settings: 'M10 3h4l.6 3 2 .9 2.7-1.6 2 3.4-2.1 2.1v2.4l2.1 2.1-2 3.4-2.7-1.6-2 .9-.6 3h-4l-.6-3-2-.9-2.7 1.6-2-3.4 2.1-2.1v-2.4L2.7 8.7l2-3.4L7.4 7l2-.9zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  logout: 'M11 4H4v16h7m-1-8h11m-4-4 4 4-4 4',
  search: 'M16.5 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM15 15l5 5',
  inbox: 'M3 13l3-7h12l3 7v7H3zM3 13h5l1 3h6l1-3h5',
  upload: 'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5',
  download: 'M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2',
  folder: 'M3 6h7l2 2h9l-2 12H3z',
  warning: 'M12 3 2 20h20zM12 9v4m0 3v.1',
  trash: 'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7',
  book: 'M12 6C8 3 4 4 2 5v14c4-2 7-1 10 1 3-2 6-3 10-1V5c-2-1-6-2-10 1zm0 0v14',
  course: 'M2 9l10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6m4-2v7',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18z',
  video: 'M3 5h18v14H3zM10 9l5 3-5 3z',
  link: 'M10 14l4-4m-5 6-2 2a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2-1 2-2a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0',
  edit: 'M4 16l-1 5 5-1L21 7l-4-4zM14 6l4 4',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
  chart: 'M4 4v16h16M8 16v-4m4 4V8m4 8v-6m4 6V5',
  trend: 'M3 19h18M4 15l5-5 4 3 7-8m-5 0h5v5',
  note: 'M4 4h16v12l-4 4H4zM16 20v-4h4M8 8h8m-8 4h6',
  refresh: 'M19 8A8 8 0 0 0 5 7L3 10m0-5v5h5m-3 6a8 8 0 0 0 14 1l2-3m0 5v-5h-5',
  attach: 'M9 13l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l8-8m-5 9a1.5 1.5 0 0 0 2 2l6-6',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  moon: 'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z',
  bell: 'M5 17h14l-2-3V9A5 5 0 0 0 7 9v5zM10 20h4',
  sparkle: 'M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM12 12h.01',
  walk: 'M15 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM4 12l4-1 3-3 3 2 2 4h4m-9-5-1 6 5 3 1 4m-6-7-3 6H4',
  check: 'M5 12l4 4L19 6',
  square: 'M5 5h14v14H5z',
  grip: 'M9 5h.01m6 0h.01M9 12h.01m6 0h.01M9 19h.01m6 0h.01',
  leaf: 'M4 20c0-7 6-14 16-15 0 10-6 15-12 13m-4 2 9-9',
  heart: 'M12 21 4 13C-2 7 6 1 12 7c6-6 14 0 8 6z',
};

const legacyIcons = new Map([
  ['🏠', 'home'], ['🗺', 'map'], ['📅', 'calendar'], ['🗓', 'calendar'],
  ['🏋', 'workout'], ['💪', 'workout'], ['💊', 'pill'], ['✅', 'habit'],
  ['☑', 'habit'], ['☐', 'square'], ['💰', 'wallet'], ['💸', 'wallet'],
  ['📚', 'books'], ['📋', 'clipboard'], ['⚙', 'settings'], ['🚪', 'logout'],
  ['🔍', 'search'], ['📭', 'inbox'], ['📤', 'upload'], ['📥', 'download'],
  ['⏳', 'clock'], ['⏰', 'clock'], ['📂', 'folder'], ['⚠', 'warning'],
  ['🗑', 'trash'], ['📖', 'book'], ['🎓', 'course'], ['🌐', 'globe'],
  ['🎬', 'video'], ['🔗', 'link'], ['✏', 'edit'], ['📄', 'file'],
  ['📊', 'chart'], ['📈', 'trend'], ['📝', 'note'], ['🔄', 'refresh'],
  ['📎', 'attach'], ['☀', 'sun'], ['🌙', 'moon'], ['🔔', 'bell'],
  ['🤖', 'sparkle'], ['🌟', 'sparkle'], ['👍', 'habit'], ['🌱', 'leaf'],
  ['🎯', 'target'], ['🚶', 'walk'], ['❤', 'heart'],
]);

@Component({
  selector: 'app-icon',
  standalone: true,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">
      <path [attr.d]="path"/>
    </svg>
  `,
  styles: [`
    :host { display: inline-flex; width: 1.15em; height: 1.15em; flex: none; vertical-align: -.2em; }
    svg { display: block; width: 100%; height: 100%; }
  `],
})
export class IconComponent {
  @Input() name: string | null | undefined;
  @Input() fallback = 'sparkle';

  get path(): string {
    const name = this.name?.replace(/\uFE0F|\uFE0E|[\u{1F3FB}-\u{1F3FF}]/gu, '') ?? '';
    const icon = legacyIcons.get(name) ?? name;
    return Object.prototype.hasOwnProperty.call(paths, icon) ? paths[icon] : paths[this.fallback];
  }
}
