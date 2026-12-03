import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DoctorScheduleConfig, VariableDateSchedule } from '../../../core/models';
import { AuthService, ClinicService, I18nService, ToastService } from '../../../core/services';

@Component({
  selector: 'app-doctor-schedule',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './doctor-schedule.component.html',
  styleUrl: './doctor-schedule.component.css'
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
