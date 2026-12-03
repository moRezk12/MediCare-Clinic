import { Injectable, computed, inject } from '@angular/core';
import { DoctorReview, IReviewRepository } from '../models';
import { MockDatabaseService } from './mock-database.service';

@Injectable({ providedIn: 'root' })
export class ReviewService implements IReviewRepository {
  private readonly db = inject(MockDatabaseService);
  readonly reviews = computed(() => this.db.state().reviews);

  getReviewsByDoctor(doctorId: string): DoctorReview[] {
    return this.reviews().filter((r) => r.doctorId === doctorId);
  }

  getReviewByAppointment(appointmentId: string): DoctorReview | undefined {
    return this.reviews().find((r) => r.appointmentId === appointmentId);
  }

  async submitReview(payload: {
    appointmentId: string;
    doctorId: string;
    patientId: string;
    patientName: string;
    patientAvatarUrl?: string;
    rating: number;
    comment: string;
  }): Promise<DoctorReview> {
    const revId = `rev_${Date.now()}`;
    const newRev: DoctorReview = {
      id: revId,
      doctorId: payload.doctorId,
      appointmentId: payload.appointmentId,
      patientId: payload.patientId,
      patientName: payload.patientName,
      patientAvatarUrl: payload.patientAvatarUrl,
      rating: Math.min(5, Math.max(1, payload.rating)),
      comment: payload.comment.trim(),
      createdAt: new Date().toISOString().slice(0, 10)
    };

    this.db.commit((s) => {
      const nextReviews = [
        newRev,
        ...s.reviews.filter((r) => r.appointmentId !== payload.appointmentId)
      ];
      const docReviews = nextReviews.filter((r) => r.doctorId === payload.doctorId);
      const avg =
        docReviews.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, docReviews.length);

      return {
        ...s,
        reviews: nextReviews,
        doctors: s.doctors.map((d) =>
          d.id === payload.doctorId
            ? {
                ...d,
                rating: Number(avg.toFixed(1)),
                reviewCount: docReviews.length
              }
            : d
        ),
        appointments: s.appointments.map((a) =>
          a.id === payload.appointmentId ? { ...a, reviewId: revId } : a
        )
      };
    });

    return newRev;
  }
}
