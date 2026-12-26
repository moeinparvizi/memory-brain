import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { LocaleService } from '../../../core/services/locale.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-icon-picker',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div role="group" [attr.aria-label]="i18n.t('آیکن')" class="flex flex-wrap gap-2">
      <span class="icon-choice-preview" [title]="i18n.t('آیکن فعلی')">
        <app-icon [name]="value" [fallback]="fallback"></app-icon>
      </span>
      @for (option of options; track option.name) {
        <button type="button" class="icon-choice" [attr.aria-pressed]="(value || '') === option.name"
          [attr.aria-label]="i18n.t(option.label)" [title]="i18n.t(option.label)"
          (click)="valueChange.emit(option.name)">
          <app-icon [name]="option.name || fallback"></app-icon>
        </button>
      }
    </div>
  `,
})
export class IconPickerComponent {
  @Input() value: string | null | undefined;
  @Input() fallback = 'habit';
  @Output() valueChange = new EventEmitter<string>();

  readonly i18n = inject(LocaleService);
  readonly options = [
    { name: '', label: 'پیش‌فرض' },
    { name: 'book', label: 'کتاب' },
    { name: 'walk', label: 'پیاده‌روی' },
    { name: 'workout', label: 'ورزش' },
    { name: 'sun', label: 'خورشید' },
    { name: 'moon', label: 'ماه شب' },
    { name: 'heart', label: 'قلب' },
    { name: 'leaf', label: 'برگ' },
    { name: 'target', label: 'هدف' },
  ];
}
