import { Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';
import { DoctorProfile } from '../../../core/models';
import { ClinicService, I18nService, ReviewService } from '../../../core/services';

@Component({
  selector: 'app-doctor-public-profile-modal',
  standalone: true,
  templateUrl: './doctor-public-profile-modal.component.html',
  styleUrl: './doctor-public-profile-modal.component.css'
})
export class DoctorPublicProfileModalComponent {
  readonly i18n = inject(I18nService);
  private readonly clinicService = inject(ClinicService);
  private readonly reviewService = inject(ReviewService);

  @Input() doctor: DoctorProfile | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() bookClicked = new EventEmitter<DoctorProfile>();

  readonly reviews = computed(() =>
    this.doctor ? this.reviewService.getReviewsByDoctor(this.doctor.id) : []
  );

  readonly fixedOpenDays = computed(() => {
    if (!this.doctor) return [];
    return this.clinicService
      .getScheduleConfig(this.doctor.id)
      .weeklyDays.filter((d) => d.isOpen);
  });

  readonly variableDates = computed(() => {
    if (!this.doctor) return [];
    const today = new Date().toISOString().slice(0, 10);
    return (this.clinicService.getScheduleConfig(this.doctor.id).variableDates ?? []).filter(
      (v) => v.date >= today
    );
  });

  dayName(dayOfWeek: number): string {
    const ar = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return this.i18n.lang() === 'ar' ? ar[dayOfWeek] : en[dayOfWeek];
  }
}
