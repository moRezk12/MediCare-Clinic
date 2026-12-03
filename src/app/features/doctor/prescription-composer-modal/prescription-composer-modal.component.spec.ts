import { TestBed } from '@angular/core/testing';
import { AppointmentService } from '../../../core/services';
import { PrescriptionComposerModalComponent } from './prescription-composer-modal.component';

describe('PrescriptionComposerModalComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [PrescriptionComposerModalComponent]
    }).compileComponents();
  });

  it('should create with an appointment input', () => {
    const appt = TestBed.inject(AppointmentService).getAll()[0];
    const fixture = TestBed.createComponent(PrescriptionComposerModalComponent);
    fixture.componentInstance.appointment = appt;
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
