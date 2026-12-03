import { TestBed } from '@angular/core/testing';
import { ClinicService } from '../../../core/services';
import { BookingWizardComponent } from './booking-wizard.component';

describe('BookingWizardComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [BookingWizardComponent]
    }).compileComponents();
  });

  it('should create with a clinic input', () => {
    const clinic = TestBed.inject(ClinicService).getClinics()[0];
    const fixture = TestBed.createComponent(BookingWizardComponent);
    fixture.componentInstance.clinic = clinic;
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
