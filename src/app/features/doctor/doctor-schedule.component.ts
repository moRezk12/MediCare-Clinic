import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DoctorScheduleConfig, VariableDateSchedule } from '../../core/models';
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

        <!-- 1. Fixed Recurring Weekly Schedule -->
        <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div>
            <h2 class="text-base font-extrabold text-slate-900">{{ i18n.t('sched.fixedDays') }}</h2>
            <p class="text-xs text-slate-500 mt-0.5">
              {{ i18n.lang() === 'ar' ? 'الأيام الثابتة أسبوعياً (مثلاً السبت والثلاثاء تتكرر تلقائياً كل أسبوع)' : 'Fixed weekly recurring days (e.g. Saturday & Tuesday repeat every week)' }}
            </p>
          </div>

          <div class="divide-y divide-slate-100">
            @for (day of cfg.weeklyDays; track day.dayOfWeek) {
              <div class="py-3.5 grid sm:grid-cols-12 items-center gap-3">
                <label class="sm:col-span-3 flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" [(ngModel)]="day.isOpen" class="h-4 w-4 accent-teal-600" />
                  <span class="text-sm font-bold text-slate-800">{{ dayLabel(day.dayOfWeek) }}</span>
                </label>

                @if (day.isOpen) {
                  <div class="sm:col-span-4 flex flex-wrap items-center gap-2">
                    <span class="text-xs text-slate-500">{{ i18n.lang() === 'ar' ? 'من' : 'From' }}</span>
                    <input type="time" [(ngModel)]="day.startTime" class="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold" />
                    <span class="text-xs text-slate-500">{{ i18n.lang() === 'ar' ? 'إلى' : 'To' }}</span>
                    <input type="time" [(ngModel)]="day.endTime" class="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold" />
                  </div>
                  <div class="sm:col-span-5 flex flex-wrap items-center gap-2">
                    <span class="text-xs text-slate-500">{{ i18n.lang() === 'ar' ? 'استراحة:' : 'Break:' }}</span>
                    <input type="time" [(ngModel)]="day.breakStart" class="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs" />
                    <input type="time" [(ngModel)]="day.breakEnd" class="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs" />
                  </div>
                } @else {
                  <span class="sm:col-span-9 text-xs font-semibold text-slate-400">
                    {{ i18n.lang() === 'ar' ? 'مغلق (يمكنك فتحه كميعاد متغير لتاريخ محدد بالأسفل)' : 'Closed (can still add a variable date below)' }}
                  </span>
                }
              </div>
            }
          </div>
        </div>

        <!-- 2. Variable / Custom Dates (Add / Edit / Delete) -->
        <div class="rounded-3xl border border-sky-200 bg-white p-6 shadow-xs space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-extrabold text-slate-900">{{ i18n.t('sched.variableDates') }}</h2>
              <p class="text-xs text-slate-500 mt-0.5">
                {{ i18n.lang() === 'ar' ? 'أضف مواعيد متغيرة لتواريخ محددة، أو عدّل ساعات يوم معين، أو احذفها في أي وقت' : 'Add, edit, or delete custom hours for specific dates' }}
              </p>
            </div>
          </div>

          <!-- Add / Edit Variable Form -->
          <div class="grid sm:grid-cols-12 gap-2.5 rounded-2xl bg-sky-50/70 p-4 border border-sky-200/80 items-end">
            <div class="sm:col-span-3">
              <label class="block text-[11px] font-bold text-slate-700 mb-1">{{ i18n.t('book.selectDate') }}</label>
              <input type="date" [min]="minDate" [(ngModel)]="varForm.date" class="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-bold text-slate-700 mb-1">{{ i18n.lang() === 'ar' ? 'من' : 'From' }}</label>
              <input type="time" [(ngModel)]="varForm.startTime" class="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-bold text-slate-700 mb-1">{{ i18n.lang() === 'ar' ? 'إلى' : 'To' }}</label>
              <input type="time" [(ngModel)]="varForm.endTime" class="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold" />
            </div>
            <div class="sm:col-span-3">
              <label class="block text-[11px] font-bold text-slate-700 mb-1">{{ i18n.lang() === 'ar' ? 'ملاحظة (اختياري)' : 'Note' }}</label>
              <input type="text" [(ngModel)]="varForm.note" [placeholder]="i18n.lang() === 'ar' ? 'فترة مسائية إضافية' : 'Extra shift'" class="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs" />
            </div>
            <div class="sm:col-span-2 flex gap-1.5">
              <button
                type="button"
                (click)="saveVariableDate()"
                class="w-full rounded-xl bg-sky-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-sky-700 cursor-pointer"
              >
                {{ editingVarId() ? i18n.t('common.save') : '+ ' + i18n.t('common.add') }}
              </button>
              @if (editingVarId()) {
                <button
                  type="button"
                  (click)="cancelVarEdit()"
                  class="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  ✕
                </button>
              }
            </div>
          </div>

          <!-- List of Variable Dates -->
          <div class="space-y-2">
            @for (v of cfg.variableDates; track v.id) {
              <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3">
                <div>
                  <span class="rounded-lg bg-sky-100 px-2.5 py-0.5 text-xs font-extrabold text-sky-900">{{ v.date }}</span>
                  <span class="mx-2 text-xs font-bold text-slate-800">{{ v.startTime }} - {{ v.endTime }}</span>
                  @if (v.note) {
                    <span class="text-xs text-slate-500">• {{ v.note }}</span>
                  }
                </div>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="editVariableDate(v)"
                    class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    {{ i18n.t('common.edit') }}
                  </button>
                  <button
                    type="button"
                    (click)="deleteVariableDate(v.id)"
                    class="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    {{ i18n.t('common.delete') }}
                  </button>
                </div>
              </div>
            } @empty {
              <p class="text-xs text-slate-400">{{ i18n.t('common.noData') }}</p>
            }
          </div>
        </div>

        <!-- 3. Blocked Dates -->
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
  readonly editingVarId = signal<string | null>(null);
  readonly minDate = new Date().toISOString().slice(0, 10);

  newBlockedDate = '';
  varForm = {
    date: '',
    startTime: '14:00',
    endTime: '20:00',
    note: ''
  };

  ngOnInit(): void {
    const docId = this.auth.currentUser()?.doctorId;
    if (!docId) return;
    const loaded = this.clinicService.getScheduleConfig(docId);
    this.config.set(JSON.parse(JSON.stringify(loaded)));
  }

  dayLabel(dayOfWeek: number): string {
    const ar = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const en = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return this.i18n.lang() === 'ar' ? ar[dayOfWeek] : en[dayOfWeek];
  }

  async saveVariableDate(): Promise<void> {
    const cfg = this.config();
    if (!cfg || !this.varForm.date) return;

    const editId = this.editingVarId();
    if (editId) {
      cfg.variableDates = cfg.variableDates.map((v) =>
        v.id === editId
          ? {
              ...v,
              date: this.varForm.date,
              startTime: this.varForm.startTime,
              endTime: this.varForm.endTime,
              note: this.varForm.note.trim() || undefined
            }
          : v
      );
      this.editingVarId.set(null);
    } else {
      cfg.variableDates = [
        ...cfg.variableDates.filter((v) => v.date !== this.varForm.date),
        {
          id: `var_${Date.now()}`,
          date: this.varForm.date,
          startTime: this.varForm.startTime,
          endTime: this.varForm.endTime,
          note: this.varForm.note.trim() || undefined
        }
      ];
    }

    this.varForm = { date: '', startTime: '14:00', endTime: '20:00', note: '' };
    await this.clinicService.updateScheduleConfig(cfg);
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم تحديث الميعاد المتغير' : 'Variable schedule saved'
    );
  }

  editVariableDate(v: VariableDateSchedule): void {
    this.editingVarId.set(v.id);
    this.varForm = {
      date: v.date,
      startTime: v.startTime,
      endTime: v.endTime,
      note: v.note || ''
    };
  }

  cancelVarEdit(): void {
    this.editingVarId.set(null);
    this.varForm = { date: '', startTime: '14:00', endTime: '20:00', note: '' };
  }

  async deleteVariableDate(id: string): Promise<void> {
    const cfg = this.config();
    if (!cfg) return;
    cfg.variableDates = cfg.variableDates.filter((v) => v.id !== id);
    await this.clinicService.updateScheduleConfig(cfg);
    this.toast.info(
      this.i18n.lang() === 'ar' ? 'تم حذف الميعاد المتغير' : 'Variable date deleted'
    );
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
