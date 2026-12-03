import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DoctorScheduleConfig } from '../../core/models';
import { AuthService, ClinicService, I18nService, ToastService } from '../../core/services';

@Component({
  selector: 'app-doctor-schedule',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-5xl px-4 py-7 sm:px-6 space-y-6">
      @if (config(); as cfg) {
        <div class="flex flex-wrap items-center justify-between gap-4">
          <h1 class="text-2xl font-extrabold text-slate-900">{{ i18n.t('nav.docSchedule') }}</h1>
          <button
            type="button"
            (click)="save()"
            class="rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-teal-700 cursor-pointer"
          >
            {{ i18n.t('common.save') }}
          </button>
        </div>

        <!-- General Settings & Policy -->
        <div class="grid gap-4 sm:grid-cols-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">{{ i18n.t('sched.slotDuration') }}</label>
            <select
              [(ngModel)]="cfg.slotDurationMinutes"
              class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
            >
              <option [ngValue]="15">15 {{ i18n.t('common.minutes') }}</option>
              <option [ngValue]="20">20 {{ i18n.t('common.minutes') }}</option>
              <option [ngValue]="30">30 {{ i18n.t('common.minutes') }}</option>
              <option [ngValue]="45">45 {{ i18n.t('common.minutes') }}</option>
              <option [ngValue]="60">60 {{ i18n.t('common.minutes') }}</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">{{ i18n.t('sched.policyHours') }}</label>
            <input
              type="number"
              min="0"
              max="48"
              [(ngModel)]="cfg.policy.minHoursBeforeCancel"
              (ngModelChange)="cfg.policy.minHoursBeforeReschedule = $event"
              class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
            />
          </div>

          <div class="flex items-end">
            <label class="flex items-center gap-2.5 rounded-xl border border-slate-200 px-4 py-2.5 w-full cursor-pointer">
              <input
                type="checkbox"
                [(ngModel)]="cfg.policy.allowPatientReschedule"
                class="h-4 w-4 accent-teal-600"
              />
              <span class="text-xs font-bold text-slate-800">
                {{ i18n.lang() === 'ar' ? 'السماح للمريض بتعديل الموعد' : 'Allow patient reschedule' }}
              </span>
            </label>
          </div>
        </div>

        <!-- Weekly Working Hours -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 class="text-base font-extrabold text-slate-900">{{ i18n.t('sched.weeklyHours') }}</h2>
          <div class="divide-y divide-slate-100">
            @for (day of cfg.weeklyDays; track day.dayOfWeek) {
              <div class="py-3.5 grid sm:grid-cols-12 items-center gap-3">
                <label class="sm:col-span-3 flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="day.isOpen" class="h-4 w-4 accent-teal-600" />
                  <span class="text-sm font-bold text-slate-800">{{ dayLabel(day.dayOfWeek) }}</span>
                </label>

                @if (day.isOpen) {
                  <div class="sm:col-span-4 flex items-center gap-2">
                    <span class="text-xs text-slate-500">{{ i18n.lang() === 'ar' ? 'من' : 'From' }}</span>
                    <input type="time" [(ngModel)]="day.startTime" class="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold" />
                    <span class="text-xs text-slate-500">{{ i18n.lang() === 'ar' ? 'إلى' : 'To' }}</span>
                    <input type="time" [(ngModel)]="day.endTime" class="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold" />
                  </div>
                  <div class="sm:col-span-5 flex items-center gap-2">
                    <span class="text-xs text-slate-500">{{ i18n.lang() === 'ar' ? 'استراحة:' : 'Break:' }}</span>
                    <input type="time" [(ngModel)]="day.breakStart" class="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs" />
                    <input type="time" [(ngModel)]="day.breakEnd" class="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs" />
                  </div>
                } @else {
                  <span class="sm:col-span-9 text-xs font-semibold text-rose-500">
                    {{ i18n.lang() === 'ar' ? 'مغلق / إجازة أسبوعية' : 'Closed / Day Off' }}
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
              class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            />
            <button
              type="button"
              (click)="addBlockedDate()"
              class="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              + {{ i18n.t('common.add') }}
            </button>
          </div>
          <div class="flex flex-wrap gap-2">
            @for (d of cfg.blockedDates; track d) {
              <span class="inline-flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 border border-rose-200">
                {{ d }}
                <button type="button" (click)="removeBlockedDate(d)" class="cursor-pointer">✕</button>
              </span>
            }
          </div>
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
    const loaded = this.clinicService.getScheduleConfig(docId);
    // Deep clone for clean form editing
    this.config.set(JSON.parse(JSON.stringify(loaded)));
  }

  dayLabel(dayOfWeek: number): string {
    const ar = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const en = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return this.i18n.lang() === 'ar' ? ar[dayOfWeek] : en[dayOfWeek];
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

  async save(): Promise<void> {
    const cfg = this.config();
    if (!cfg) return;
    await this.clinicService.updateScheduleConfig(cfg);
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم حفظ جدول المواعيد والسياسات' : 'Schedule & policy saved'
    );
  }
}
