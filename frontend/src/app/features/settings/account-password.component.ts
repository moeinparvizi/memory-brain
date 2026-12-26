import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { FirebaseAuthService } from '../../core/services/firebase-auth.service';
import { LocaleService } from '../../core/services/locale.service';

@Component({
  selector: 'app-account-password',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (account(); as profile) {
      <section class="card">
        <h3 class="font-semibold">{{ i18n.t('تنظیم یا تغییر رمز عبور') }}</h3>
        <p class="text-sm text-slate-400 mt-2">{{ i18n.t('با رمز عبور و همین ایمیل می‌توانید وارد حساب فعلی خود شوید.') }}</p>
        <p class="text-sm mt-1" dir="ltr" style="text-align: start">{{ profile.email }}</p>
        <form class="grid gap-3 max-w-md mt-4" (ngSubmit)="save()">
          <div>
            <label for="password-verification" class="label">{{ i18n.t('روش تأیید هویت') }}</label>
            <select id="password-verification" name="verification" class="select-field"
              [(ngModel)]="method" (ngModelChange)="currentPassword = ''" [disabled]="saving()">
              <option value="google">{{ i18n.t('تأیید با گوگل') }}</option>
              <option value="password">{{ i18n.t('تأیید با رمز فعلی') }}</option>
            </select>
          </div>
          @if (method === 'password') {
            <div>
              <label for="current-account-password" class="label">{{ i18n.t('رمز عبور فعلی') }}</label>
              <input id="current-account-password" name="currentPassword" type="password" dir="ltr"
                class="input-field" [(ngModel)]="currentPassword" autocomplete="current-password"
                [disabled]="saving()" required>
            </div>
          }
          <div>
            <label for="new-account-password" class="label">{{ i18n.t('رمز عبور جدید') }}</label>
            <input id="new-account-password" name="newPassword" type="password" dir="ltr"
              class="input-field" [(ngModel)]="newPassword" autocomplete="new-password"
              [disabled]="saving()" minlength="6" required>
          </div>
          <div>
            <label for="confirm-account-password" class="label">{{ i18n.t('تکرار رمز عبور جدید') }}</label>
            <input id="confirm-account-password" name="confirmation" type="password" dir="ltr"
              class="input-field" [(ngModel)]="confirmation" autocomplete="new-password"
              [disabled]="saving()" minlength="6" required>
          </div>
          <button type="submit" class="btn-primary justify-self-start" [disabled]="saving()">
            {{ i18n.t('ذخیره رمز عبور') }}
          </button>
          @if (error()) { <p role="alert" class="text-sm text-red-400">{{ i18n.t(error()) }}</p> }
          @if (saved()) { <p role="status" class="text-sm text-green-400">{{ i18n.t('رمز عبور ذخیره شد.') }}</p> }
        </form>
      </section>
    } @else if (loadFailed()) {
      <section class="card">
        <p role="alert" class="text-sm mb-3">{{ i18n.t('دریافت اطلاعات حساب انجام نشد.') }}</p>
        <button type="button" class="btn-secondary" (click)="loadAccount()">{{ i18n.t('تلاش دوباره') }}</button>
      </section>
    }
  `,
})
export class AccountPasswordComponent implements OnInit {
  readonly i18n = inject(LocaleService);
  private readonly auth = inject(AuthService);
  private readonly firebase = inject(FirebaseAuthService);
  private active = true;
  private accountToken: string | null = null;
  readonly account = signal<{ firebaseUid: string; email: string } | null>(null);
  readonly loadFailed = signal(false);
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly error = signal('');
  method: 'google' | 'password' = 'google';
  currentPassword = '';
  newPassword = '';
  confirmation = '';

  constructor() {
    inject(DestroyRef).onDestroy(() => { this.active = false; });
  }

  ngOnInit() {
    if (this.firebase.available && !this.auth.user()?.isDemo) void this.loadAccount();
  }

  async loadAccount() {
    this.loadFailed.set(false);
    const token = this.auth.getToken();
    try {
      const account = await firstValueFrom(this.auth.getAccount());
      if (this.active && token === this.auth.getToken() && account.firebaseUid && account.email) {
        this.accountToken = token;
        this.account.set({ firebaseUid: account.firebaseUid, email: account.email });
      }
    } catch {
      this.loadFailed.set(true);
    }
  }

  async save() {
    const account = this.account();
    if (this.saving() || !account) return;
    this.saved.set(false);
    this.error.set('');
    if (this.newPassword.length < 6) {
      this.error.set('رمز عبور قوی‌تری انتخاب کنید؛ حداقل ۶ نویسه.');
      return;
    }
    if (this.newPassword !== this.confirmation) {
      this.error.set('رمز جدید و تکرار آن یکسان نیستند.');
      return;
    }
    if (this.method === 'password' && !this.currentPassword) {
      this.error.set('رمز عبور فعلی را وارد کنید.');
      return;
    }

    const token = this.accountToken;
    if (!token || this.auth.getToken() !== token) return;
    const verification = this.method === 'google'
      ? { method: 'google' as const }
      : { method: 'password' as const, currentPassword: this.currentPassword };

    this.saving.set(true);
    try {
      await this.firebase.setPassword(
        account, this.newPassword, verification,
        () => this.active && this.auth.getToken() === token,
      );
      this.newPassword = '';
      this.confirmation = '';
      this.saved.set(true);
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'auth/account-mismatch') {
        this.error.set('برای تأیید از همان حسابی استفاده کنید که با آن وارد برنامه شده‌اید.');
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        this.error.set('رمز عبور فعلی نادرست است.');
      } else if (code === 'auth/weak-password' || code === 'auth/password-does-not-meet-requirements') {
        this.error.set('رمز عبور قوی‌تری انتخاب کنید؛ حداقل ۶ نویسه.');
      } else if (code === 'auth/popup-blocked') {
        this.error.set('مرورگر پنجره گوگل را مسدود کرد. پنجره‌های بازشو را مجاز کنید و دوباره تلاش کنید.');
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        this.error.set('ذخیره رمز عبور انجام نشد. دوباره تلاش کنید.');
      }
    } finally {
      this.currentPassword = '';
      this.saving.set(false);
    }
  }
}
