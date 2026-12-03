import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DoctorScheduleConfig } from '../../../core/models';
import { AuthService, ClinicService, I18nService, ToastService } from '../../../core/services';

@Component({
  selector: 'app-doctor-schedule',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.docSchedule') }}</h1>
        <p class="text-xs text-slate-500 mt-1">
          {{ i18n.lang() === 'ar'
            ? 'تحكم في أيام وساعات العمل ومدة الكشف وشرط الساعات قبل الإلغاء أو التعديل'
            : 'Configure working hours, slot duration, holidays, and cancellation/reschedule policies' }}
        </p>
      </div>

      @if (config(); as cfg) {
        <!-- General Slot & Cancellation Policy -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h2 class="text-base font-extrabold text-slate-900">{{ i18n.t('sched.slotDuration') }}</h2>
            <select
              [(ngModel)]="cfg.slotDurationMinutes"
              class="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold outline-none focus:border-teal-500"
            >
              <option [ngValue]="15">15 {{ i18n.t('common.minutes') }}</option>
              <option [ngValue]="20">20 {{ i18n.t('common.minutes') }}</option>
              <option [ngValue]="30">30 {{ i18n.t('common.minutes') }}</option>
              <option [ngValue]="45">45 {{ i18n.t('common.minutes') }}</option>
              <option [ngValue]="60">60 {{ i18n.t('common.minutes') }}</option>
            </select>
          </div>

          <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h2 class="text-base font-extrabold text-slate-900">{{ i18n.t('appt.policyNote') }}</h2>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-600 mb-1">
                  {{ i18n.lang() === 'ar' ? 'ساعات قبل الإلغاء' : 'Hours before cancel' }}
                </label>
                <input
                  type="number"
                  min="0"
                  max="48"
                  [(ngModel)]="cfg.policy.minHoursBeforeCancel"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-600 mb-1">
                  {{ i18n.lang() === 'ar' ? 'ساعات قبل التعديل' : 'Hours before reschedule' }}
                </label>
                <input
                  type="number"
                  min="0"
                  max="48"
                  [(ngModel)]="cfg.policy.minHoursBeforeReschedule"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>
            <label class="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" [(ngModel)]="cfg.policy.allowPatientReschedule" class="h-4 w-4 accent-teal-600" />
              {{ i18n.lang() === 'ar' ? 'السماح للمريض بتغيير الموعد إلكترونياً' : 'Allow patients to reschedule online' }}
            </label>
          </div>
        </div>

        <!-- Weekly Working Hours -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 class="text-base font-extrabold text-slate-900">{{ i18n.t('sched.weeklyHours') }}</h2>
          <div class="divide-y divide-slate-100">
            @for (day of cfg.weeklyDays; track day.dayOfWeek) {
              <div class="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label class="flex items-center gap-3 min-w-[140px] cursor-pointer">
                  <input type="checkbox" [(ngModel)]="day.isOpen" class="h-4 w-4 accent-teal-600" />
                  <span class="text-sm font-extrabold text-slate-800">{{ dayName(day.dayOfWeek) }}</span>
                </label>

                @if (day.isOpen) {
                  <div class="flex flex-wrap items-center gap-2 text-xs">
                    <span class="text-slate-500">{{ i18n.lang() === 'ar' ? 'من' : 'From' }}</span>
                    <input
                      type="time"
                      [(ngModel)]="day.startTime"
                      class="rounded-xl border border-slate-300 px-2.5 py-1.5 font-bold"
                    />
                    <span class="text-slate-500">{{ i18n.lang() === 'ar' ? 'إلى' : 'To' }}</span>
                    <input
                      type="time"
                      [(ngModel)]="day.endTime"
                      class="rounded-xl border border-slate-300 px-2.5 py-1.5 font-bold"
                    />
                    <span class="text-slate-400 ms-2">{{ i18n.lang() === 'ar' ? 'استراحة:' : 'Break:' }}</span>
                    <input
                      type="time"
                      [(ngModel)]="day.breakStart"
                      class="rounded-xl border border-slate-200 px-2 py-1.5"
                    />
                    <span>-</span>
                    <input
                      type="time"
                      [(ngModel)]="day.breakEnd"
                      class="rounded-xl border border-slate-200 px-2 py-1.5"
                    />
                  </div>
                } @else {
                  <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
                    {{ i18n.lang() === 'ar' ? 'إجازة أسبوعية' : 'Closed' }}
                  </span>
                }
              </div>
            }
          </div>
        </div>

        <!-- Blocked Dates -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 class="text-base font-extrabold text-slate-900">{{ i18n.t('sched.blockedDates') }}</h2>
          <div class="flex flex-wrap gap-2">
            <input
              type="date"
              [(ngModel)]="newBlockedDate"
              class="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
            <button
              type="button"
              (click)="addBlockedDate()"
              class="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
            >
              + {{ i18n.t('common.add') }}
            </button>
          </div>
          @if (cfg.blockedDates.length) {
            <div class="flex flex-wrap gap-2">
              @for (d of cfg.blockedDates; track d) {
                <span class="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                  {{ d }}
                  <button type="button" (click)="removeBlockedDate(d)" class="hover:text-rose-950 cursor-pointer">✕</button>
                </span>
              }
            </div>
          }
        </div>

        <div class="flex justify-end">
          <button
            type="button"
            (click)="saveSchedule()"
            class="rounded-2xl bg-teal-600 px-8 py-3 text-sm font-extrabold text-white shadow-md shadow-teal-600/20 hover:bg-teal-700 cursor-pointer"
          >
            {{ i18n.t('common.save') }}
          </button>
        </div>
      }
    </div>
  `
})
export class DoctorScheduleComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly clinicService = inject(ClinicService);
  private readonly toast = inject(ToastService);

  readonly config = signal<DoctorScheduleConfig | null>(null);
  newBlockedDate = '';

  ngOnInit(): void {
    const docId = this.auth.currentUser()?.doctorId;
    if (!docId) return;
    const raw = this.clinicService.getScheduleConfig(docId);
    this.config.set(structuredClone(raw));
  }

  dayName(dayOfWeek: number): string {
    const arDays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const enDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return this.i18n.lang() === 'ar' ? arDays[dayOfWeek] : enDays[dayOfWeek];
  }

  addBlockedDate(): void {
    const cfg = this.config();
    if (!cfg || !this.newBlockedDate) return;
    if (!cfg.blockedDates.includes(this.newBlockedDate)) {
      cfg.blockedDates.push(this.newBlockedDate);
    }
    this.newBlockedDate = '';
  }

  removeBlockedDate(date: string): void {
    const cfg = this.config();
    if (!cfg) return;
    cfg.blockedDates = cfg.blockedDates.filter((d) => d !== date);
  }

  async saveSchedule(): Promise<void> {
    const cfg = this.config();
    if (!cfg) return;
    await this.clinicService.updateScheduleConfig(structuredClone(cfg));
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم حفظ جدول المواعيد والسياسات' : 'Schedule & policy saved'
    );
  }
}
