import { Component, EventEmitter, Input, OnInit, Output, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AttachmentCategory,
  Clinic,
  DoctorProfile,
  PaymentMethod,
  VisitType
} from '../../../core/models';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  I18nService,
  ToastService
} from '../../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../../core/utils/file-reader.util';

interface PendingAttachment {
  category: AttachmentCategory;
  title: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  dataUrl: string;
  notes?: string;
}

@Component({
  selector: 'app-booking-wizard',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './booking-wizard.component.html',
  styleUrl: './booking-wizard.component.css'
})
export class BookingWizardComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly clinicService = inject(ClinicService);
  private readonly apptService = inject(AppointmentService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  @Input({ required: true }) clinic!: Clinic;
  @Input() preselectedDoctorId?: string;
  @Output() closed = new EventEmitter<void>();
  @Output() booked = new EventEmitter<void>();

  readonly step = signal<number>(1);
  readonly visitType = signal<VisitType>('consultation');
  readonly selectedDoctorId = signal<string>('');
  readonly selectedDate = signal<string>('');
  readonly selectedTime = signal<string>('');
  readonly pendingAttachments = signal<PendingAttachment[]>([]);

  reasonForVisit = '';
  uploadCategory: AttachmentCategory = 'xray';
  uploadTitle = '';
  paymentMethod: PaymentMethod = 'online_card';
  cardNumber = '4242 4242 4242 4242';
  cardCvv = '456';
  walletNumber = '01012345678';

  readonly clinicDoctors = computed(() => this.clinicService.getDoctorsByClinic(this.clinic.id));
  readonly activeDoctor = computed(() =>
    this.clinicDoctors().find((d) => d.id === this.selectedDoctorId())
  );
  readonly effectiveFee = computed(() => {
    const doc = this.activeDoctor();
    if (!doc) return 0;
    if (this.visitType() === 'follow_up') {
      return doc.followUpIsFree ? 0 : Math.max(0, doc.followUpFee ?? 0);
    }
    return doc.consultationFee;
  });
  readonly doctorPolicyHours = computed(() => {
    const id = this.selectedDoctorId();
    return id ? this.clinicService.getScheduleConfig(id).policy.minHoursBeforeCancel : 2;
  });

  readonly scheduleGroups = computed(() => {
    const docId = this.selectedDoctorId();
    return docId
      ? this.clinicService.getPatientScheduleOptions(docId)
      : { fixedDays: [], variableDates: [] };
  });

  readonly availableSlots = computed(() => {
    const docId = this.selectedDoctorId();
    const date = this.selectedDate();
    if (!docId || !date) return [];
    return this.clinicService.getAvailableSlots(docId, date);
  });

  ngOnInit(): void {
    if (this.preselectedDoctorId) {
      this.selectDoctorById(this.preselectedDoctorId);
      this.step.set(2);
    } else if (this.clinicDoctors().length === 1) {
      this.selectDoctorById(this.clinicDoctors()[0].id);
      this.step.set(2);
    }
  }

  selectDoctor(doc: DoctorProfile): void {
    this.selectDoctorById(doc.id);
  }

  private selectDoctorById(docId: string): void {
    this.selectedDoctorId.set(docId);
    const groups = this.clinicService.getPatientScheduleOptions(docId);
    const firstDate = groups.fixedDays[0]?.date ?? groups.variableDates[0]?.date ?? '';
    this.selectedDate.set(firstDate);
    this.selectedTime.set('');
  }

  onDateChange(date: string): void {
    this.selectedDate.set(date);
    this.selectedTime.set('');
  }

  formatDayName(dateStr: string): string {
    const [y, m, d] = dateStr.split('-').map(Number);
    const day = new Date(y, m - 1, d).getDay();
    const ar = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return this.i18n.lang() === 'ar' ? ar[day] : en[day];
  }

  canProceed(): boolean {
    if (this.step() === 1) return !!this.selectedDoctorId();
    if (this.step() === 2) return !!this.selectedDate() && !!this.selectedTime();
    return true;
  }

  nextStep(): void {
    if (this.canProceed()) {
      this.step.update((s) => s + 1);
    }
  }

  prevStep(): void {
    if (this.step() === 2 && this.preselectedDoctorId) {
      this.closed.emit();
      return;
    }
    this.step.update((s) => Math.max(1, s - 1));
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;

    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      this.pendingAttachments.update((list) => [
        ...list,
        {
          category: this.uploadCategory,
          title: this.uploadTitle.trim() ? `${this.uploadTitle.trim()} - ${file.name}` : file.name,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSizeBytes: file.size,
          dataUrl
        }
      ]);
    }
    this.uploadTitle = '';
    input.value = '';
  }

  removePending(index: number): void {
    this.pendingAttachments.update((list) => list.filter((_, i) => i !== index));
  }

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  async confirmBooking(): Promise<void> {
    const user = this.auth.currentUser();
    if (!user) return;
    try {
      await this.apptService.createBooking({
        patientId: user.id,
        patientName: this.i18n.pick(user.name),
        patientPhone: user.phone,
        clinicId: this.clinic.id,
        doctorId: this.selectedDoctorId(),
        date: this.selectedDate(),
        time: this.selectedTime(),
        visitType: this.visitType(),
        reasonForVisit: this.reasonForVisit,
        paymentMethod: this.paymentMethod,
        bookingSource: this.preselectedDoctorId ? 'patient_by_doctor' : 'patient_by_clinic',
        pendingAttachments: this.pendingAttachments()
      });
      this.toast.success(this.i18n.t('book.bookingSuccess'));
      this.booked.emit();
    } catch {
      this.toast.error(
        this.i18n.lang() === 'ar' ? 'تعذر تأكيد الحجز، ربما الموعد محجوز' : 'Slot no longer available'
      );
    }
  }
}
