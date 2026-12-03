import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import {
  APPOINTMENT_REPOSITORY,
  ATTACHMENT_REPOSITORY,
  AUTH_REPOSITORY,
  CLINIC_REPOSITORY,
  PRESCRIPTION_REPOSITORY,
  REVIEW_REPOSITORY,
  STAFF_REPOSITORY
} from './core/models';
import {
  AppointmentService,
  AttachmentService,
  AuthService,
  ClinicService,
  PrescriptionService,
  ReviewService,
  StaffService
} from './core/services';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    { provide: AUTH_REPOSITORY, useExisting: AuthService },
    { provide: CLINIC_REPOSITORY, useExisting: ClinicService },
    { provide: APPOINTMENT_REPOSITORY, useExisting: AppointmentService },
    { provide: PRESCRIPTION_REPOSITORY, useExisting: PrescriptionService },
    { provide: ATTACHMENT_REPOSITORY, useExisting: AttachmentService },
    { provide: STAFF_REPOSITORY, useExisting: StaffService },
    { provide: REVIEW_REPOSITORY, useExisting: ReviewService }
  ]
};
