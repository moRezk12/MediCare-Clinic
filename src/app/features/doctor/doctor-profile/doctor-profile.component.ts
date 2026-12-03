import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DoctorProfile } from '../../../core/models';
import { AuthService, ClinicService, I18nService, ReviewService, ToastService } from '../../../core/services';
import { readFileAsDataUrl } from '../../../core/utils/file-reader.util';

@Component({
  selector: 'app-doctor-profile',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './doctor-profile.component.html',
  styleUrl: './doctor-profile.component.css'
})
export class DoctorProfileComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly clinicService = inject(ClinicService);
  private readonly reviewService = inject(ReviewService);
  private readonly toast = inject(ToastService);

  readonly specialties = this.clinicService.specialties;
  readonly profile = signal<DoctorProfile | null>(null);

  readonly reviews = computed(() => {
    const docId = this.auth.currentUser()?.doctorId;
    return docId ? this.reviewService.getReviewsByDoctor(docId) : [];
  });

  ngOnInit(): void {
    const docId = this.auth.currentUser()?.doctorId;
    if (!docId) return;
    const found = this.clinicService.getDoctorById(docId);
    if (found) {
      this.profile.set(JSON.parse(JSON.stringify(found)));
    }
  }

  async onAvatarChange(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    const doc = this.profile();
    if (!file || !doc) return;
    doc.avatarUrl = await readFileAsDataUrl(file);
  }

  async save(): Promise<void> {
    const doc = this.profile();
    if (!doc) return;
    await this.clinicService.updateDoctorProfile(doc.id, doc);
    this.toast.success(this.i18n.lang() === 'ar' ? 'تم تحديث البروفايل بنجاح' : 'Profile updated');
  }
}
