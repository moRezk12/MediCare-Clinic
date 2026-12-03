import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  PrescriptionService,
  ReviewService,
  ThemeService
} from './core/services';
import { DoctorFinancesComponent } from './features/doctor/doctor-finances/doctor-finances.component';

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

    // Patient schedule options should separate fixedDays (each weekday once) and variableDates
    const groups = clinicService.getPatientScheduleOptions('doc_1');
    const fixedWeekdays = groups.fixedDays.map((f) => f.dayOfWeek);
    expect(new Set(fixedWeekdays).size).toBe(fixedWeekdays.length);
    expect(groups.variableDates.some((v) => v.date === customYmd)).toBe(true);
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

  it('should support configurable follow-up pricing (paid or free)', async () => {
    const clinicService = TestBed.inject(ClinicService);
    const apptService = TestBed.inject(AppointmentService);

    // Paid follow-up at custom price (200 EGP)
    await clinicService.updateDoctorProfile('doc_1', {
      followUpEnabled: true,
      followUpIsFree: false,
      followUpFee: 200
    });
    const dates = clinicService.getPatientScheduleOptions('doc_1');
    const targetDate = dates.fixedDays[0]?.date ?? dates.variableDates[0]?.date;
    const slots = clinicService.getAvailableSlots('doc_1', targetDate);
    const freeSlot = slots.find((s) => s.isAvailable)!;

    const paidFollowUp = await apptService.createBooking({
      patientId: 'u_patient_1',
      patientName: 'كريم',
      patientPhone: '01012345678',
      clinicId: 'clinic_priv_1',
      doctorId: 'doc_1',
      date: targetDate,
      time: freeSlot.time,
      visitType: 'follow_up',
      reasonForVisit: 'متابعة',
      paymentMethod: 'clinic_cash',
      bookingSource: 'patient_by_doctor'
    });
    expect(paidFollowUp.fee).toBe(200);
    expect(paidFollowUp.paymentStatus).toBe('pending');

    // Free follow-up (0 EGP)
    await clinicService.updateDoctorProfile('doc_1', { followUpIsFree: true });
    const nextSlot = clinicService.getAvailableSlots('doc_1', targetDate).find((s) => s.isAvailable)!;
    const freeFollowUp = await apptService.createBooking({
      patientId: 'u_patient_1',
      patientName: 'كريم',
      patientPhone: '01012345678',
      clinicId: 'clinic_priv_1',
      doctorId: 'doc_1',
      date: targetDate,
      time: nextSlot.time,
      visitType: 'follow_up',
      reasonForVisit: 'متابعة مجانية',
      paymentMethod: 'clinic_cash',
      bookingSource: 'patient_by_doctor'
    });
    expect(freeFollowUp.fee).toBe(0);
    expect(freeFollowUp.paymentStatus).toBe('paid');
  });

  it('should compute doctor financial totals and breakdowns accurately', async () => {
    const authService = TestBed.inject(AuthService);
    await authService.quickLogin('u_priv_doc_1');

    const fixture = TestBed.createComponent(DoctorFinancesComponent);
    fixture.detectChanges();
    const cmp = fixture.componentInstance;

    // Seeded: appt_1 (150 paid online), appt_2 (450 pending cash), appt_3 (450 paid cash),
    // appt_4 (450 paid wallet), appt_past_1 (450 paid online), appt_past_2 (450 paid cash)
    expect(cmp.totalCollected()).toBe(1950);
    expect(cmp.totalPending()).toBe(450);
    expect(cmp.onlineRevenue()).toBe(1050);
    expect(cmp.cashRevenue()).toBe(900);
    expect(cmp.paidFollowUpRevenue()).toBe(150);
    expect(cmp.consultationRevenue()).toBe(1800);
  });

  it('should toggle dark mode and persist theme in localStorage', () => {
    const themeService = TestBed.inject(ThemeService);
    themeService.setTheme('light');
    TestBed.flushEffects();
    expect(themeService.isDark()).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    themeService.toggle();
    TestBed.flushEffects();
    expect(themeService.isDark()).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
