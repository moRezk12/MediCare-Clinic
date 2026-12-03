import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AppointmentService, AuthService, ClinicService } from './core/services';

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
    // appt_2 is seeded ~65 minutes in the future (< 2 hours)
    const imminentCheck = apptService.checkCancellationPolicy('appt_2');
    expect(imminentCheck.allowed).toBe(false);
    expect(imminentCheck.requiredHours).toBe(2);

    // appt_1 is seeded tomorrow (> 2 hours)
    const futureCheck = apptService.checkCancellationPolicy('appt_1');
    expect(futureCheck.allowed).toBe(true);
  });

  it('should generate available time slots and support receptionist permissions', async () => {
    const clinicService = TestBed.inject(ClinicService);
    const authService = TestBed.inject(AuthService);

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const ymd = tomorrow.toISOString().slice(0, 10);
    const slots = clinicService.getAvailableSlots('doc_1', ymd);
    expect(slots.length).toBeGreaterThan(0);

    await authService.quickLogin('u_rec_priv');
    expect(authService.hasPermission('checkin_patient')).toBe(true);
    expect(authService.hasPermission('create_walkin_booking')).toBe(false);
  });
});
