import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Appointment,
  AttachmentCategory,
  MedicalAttachment,
  Prescription
} from '../../../core/models';
import {
  AppointmentService,
  AttachmentService,
  AuthService,
  ClinicService,
  I18nService,
  PrescriptionService,
  ReviewService,
  ToastService
} from '../../../core/services';
import { readFileAsDataUrl } from '../../../core/utils/file-reader.util';
import { AttachmentModalComponent } from '../../../shared/components/attachment-modal/attachment-modal.component';
import { PrescriptionModalComponent } from '../../../shared/components/prescription-modal/prescription-modal.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-patient-appointments',
  standalone: true,
  imports: [
    FormsModule,
    StatusBadgeComponent,
    PrescriptionModalComponent,
    AttachmentModalComponent
  ],
  templateUrl: './patient-appointments.component.html',
  styleUrl: './patient-appointments.component.css'
})
export class PatientAppointmentsComponent {
  readonly i18n = inject(I18nService);
  readonly apptService = inject(AppointmentService);
  private readonly auth = inject(AuthService);
  private readonly clinicService = inject(ClinicService);
  private readonly rxService = inject(PrescriptionService);
  private readonly attService = inject(AttachmentService);
  private readonly reviewService = inject(ReviewService);
  private readonly toast = inject(ToastService);

  readonly activeTab = signal<'upcoming' | 'past'>('upcoming');

  readonly previewRx = signal<Prescription | null>(null);
  readonly previewAttachment = signal<MedicalAttachment | null>(null);
  readonly rescheduleTarget = signal<Appointment | null>(null);
  readonly newDate = signal<string>('');
  readonly newTime = signal<string>('');
  readonly cancelTarget = signal<Appointment | null>(null);
  readonly uploadTarget = signal<Appointment | null>(null);
  readonly reviewTarget = signal<Appointment | null>(null);
  readonly reviewRating = signal<number>(5);

  cancelReason = '';
  attCategory: AttachmentCategory = 'xray';
  attTitle = '';
  reviewComment = '';

  readonly myAppointments = computed(() => {
    const user = this.auth.currentUser();
    return user ? this.apptService.getByPatient(user.id) : [];
  });

  readonly upcomingList = computed(() =>
    this.myAppointments().filter((a) => this.apptService.isUpcoming(a))
  );

  readonly pastList = computed(() =>
    this.myAppointments().filter((a) => !this.apptService.isUpcoming(a))
  );

  readonly displayedList = computed(() =>
    this.activeTab() === 'upcoming' ? this.upcomingList() : this.pastList()
  );

  readonly rescheduleScheduleGroups = computed(() => {
    const target = this.rescheduleTarget();
    return target
      ? this.clinicService.getPatientScheduleOptions(target.doctorId)
      : { fixedDays: [], variableDates: [] };
  });

  readonly rescheduleSlots = computed(() => {
    const target = this.rescheduleTarget();
    const d = this.newDate();
    if (!target || !d) return [];
    return this.clinicService.getAvailableSlots(target.doctorId, d);
  });

  formatDayName(dateStr: string): string {
    const [y, m, d] = dateStr.split('-').map(Number);
    const day = new Date(y, m - 1, d).getDay();
    const ar = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return this.i18n.lang() === 'ar' ? ar[day] : en[day];
  }

  getRx(apptId: string): Prescription | undefined {
    return this.rxService.getByAppointment(apptId);
  }

  getAttachments(apptId: string): MedicalAttachment[] {
    return this.attService.getByAppointment(apptId);
  }

  getReview(apptId: string) {
    return this.reviewService.getReviewByAppointment(apptId);
  }

  openReschedule(appt: Appointment): void {
    this.rescheduleTarget.set(appt);
    const groups = this.clinicService.getPatientScheduleOptions(appt.doctorId);
    const firstDate = groups.fixedDays[0]?.date ?? groups.variableDates[0]?.date ?? '';
    this.newDate.set(firstDate);
    this.newTime.set('');
  }

  onNewDate(date: string): void {
    this.newDate.set(date);
    this.newTime.set('');
  }

  async confirmReschedule(): Promise<void> {
    const target = this.rescheduleTarget();
    if (!target || !this.newTime()) return;
    try {
      await this.apptService.rescheduleAppointment({
        appointmentId: target.id,
        newDate: this.newDate(),
        newTime: this.newTime(),
        requestedBy: 'patient'
      });
      this.toast.success(
        this.i18n.lang() === 'ar' ? 'تم تغيير الموعد بنجاح' : 'Appointment rescheduled'
      );
      this.rescheduleTarget.set(null);
    } catch {
      this.toast.error(this.i18n.t('appt.policyLocked'));
    }
  }

  openCancel(appt: Appointment): void {
    this.cancelReason = '';
    this.cancelTarget.set(appt);
  }

  async confirmCancel(): Promise<void> {
    const target = this.cancelTarget();
    if (!target) return;
    try {
      await this.apptService.cancelAppointment({
        appointmentId: target.id,
        reason: this.cancelReason || 'Cancelled by patient',
        cancelledBy: 'patient'
      });
      this.toast.success(
        this.i18n.lang() === 'ar' ? 'تم إلغاء الحجز بنجاح' : 'Appointment cancelled'
      );
      this.cancelTarget.set(null);
    } catch {
      this.toast.error(this.i18n.t('appt.policyLocked'));
    }
  }

  openUploadModal(appt: Appointment): void {
    this.attTitle = '';
    this.uploadTarget.set(appt);
  }

  async handleAttachmentUpload(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const target = this.uploadTarget();
    const user = this.auth.currentUser();
    if (!files.length || !target || !user) return;

    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      await this.attService.uploadAttachment({
        patientId: user.id,
        appointmentId: target.id,
        doctorId: target.doctorId,
        uploadedByRole: 'patient',
        category: this.attCategory,
        title: this.attTitle.trim() ? `${this.attTitle.trim()} - ${file.name}` : file.name,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileSizeBytes: file.size,
        dataUrl
      });
    }
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'تم رفع الملفات وإرسالها للطبيب' : 'Medical files uploaded for doctor'
    );
    this.uploadTarget.set(null);
  }

  openReviewModal(appt: Appointment): void {
    this.reviewRating.set(5);
    this.reviewComment = '';
    this.reviewTarget.set(appt);
  }

  async submitReview(): Promise<void> {
    const target = this.reviewTarget();
    const user = this.auth.currentUser();
    if (!target || !user) return;
    await this.reviewService.submitReview({
      appointmentId: target.id,
      doctorId: target.doctorId,
      patientId: user.id,
      patientName: this.i18n.pick(user.name),
      patientAvatarUrl: user.avatarUrl,
      rating: this.reviewRating(),
      comment: this.reviewComment
    });
    this.toast.success(
      this.i18n.lang() === 'ar' ? 'شكراً لتقييمك! تم نشر رأيك على بروفايل الطبيب' : 'Thank you! Review published.'
    );
    this.reviewTarget.set(null);
  }
}
