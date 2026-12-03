import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  PrescriptionService,
  ReviewService
} from './core/services';

describe('MediCare Clinic App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)]
    }).compileComponents();
  });

  it('should create the app shell with navbar and router outlet', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance).toBeTruthy();
    expect(compiled.querySelector('app-navbar')).toBeTruthy();
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  it('should enforce the 2-hour cancellation policy on imminent appointments', () => {
    const apptService = TestBed.inject(AppointmentService);
    const imminentCheck = apptService.checkCancellationPolicy('appt_2');
    expect(imminentCheck.allowed).toBe(false);
    expect(imminentCheck.requiredHours).toBe(2);

    const futureCheck = apptService.checkCancellationPolicy('appt_1');
    expect(futureCheck.allowed).toBe(true);
  });

  it('should support fixed + variable dates and constrain available dates for patients', async () => {
    const clinicService = TestBed.inject(ClinicService);
    const cfg = clinicService.getScheduleConfig('doc_1');

    // Add a custom variable date 10 days from now (even if that weekday is closed in fixed schedule)
    const custom = new Date();
    custom.setDate(custom.getDate() + 10);
    const customYmd = custom.toISOString().slice(0, 10);

    await clinicService.updateScheduleConfig({
      ...cfg,
      variableDates: [
        ...cfg.variableDates,
        { id: 'var_test', date: customYmd, startTime: '15:00', endTime: '17:00', note: 'Test Custom' }
      ]
    });

    const availableDates = clinicService.getAvailableDates('doc_1', 21);
    const foundCustom = availableDates.find((d) => d.date === customYmd);
    expect(foundCustom).toBeTruthy();
    expect(foundCustom?.source).toBe('variable');
    expect(foundCustom?.availableCount).toBeGreaterThan(0);
  });

  it('should allow doctor to send prescription with attached scans and patient to submit feedback', async () => {
    const rxService = TestBed.inject(PrescriptionService);
    const reviewService = TestBed.inject(ReviewService);
    const clinicService = TestBed.inject(ClinicService);

    const rx = await rxService.createPrescription({
      appointmentId: 'appt_4',
      patientId: 'u_patient_2',
      patientName: 'نورا حسام الدين',
      doctorId: 'doc_1',
      format: 'text',
      diagnosis: 'Stable',
      medications: [{ name: 'Med A', dosage: '1', frequency: '1x', duration: '5d' }],
      additionalAttachments: [
        {
          category: 'lab',
          title: 'CBC Result',
          fileName: 'cbc.png',
          mimeType: 'image/png',
          fileSizeBytes: 100,
          dataUrl: 'data:image/png;base64,AA=='
        }
      ]
    });
    expect(rx.attachedScanIds?.length).toBe(1);

    await reviewService.submitReview({
      appointmentId: 'appt_4',
      doctorId: 'doc_1',
      patientId: 'u_patient_2',
      patientName: 'نورا حسام الدين',
      rating: 4,
      comment: 'Great doctor'
    });
    const doc = clinicService.getDoctorById('doc_1');
    expect(doc?.reviewCount).toBe(3);
  });

  it('should enforce receptionist permissions', async () => {
    const authService = TestBed.inject(AuthService);
    await authService.quickLogin('u_rec_priv');
    expect(authService.hasPermission('checkin_patient')).toBe(true);
    expect(authService.hasPermission('create_walkin_booking')).toBe(false);
  });
});
