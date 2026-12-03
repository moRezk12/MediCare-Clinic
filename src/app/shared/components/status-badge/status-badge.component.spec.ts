import { TestBed } from '@angular/core/testing';
import { StatusBadgeComponent } from './status-badge.component';

describe('StatusBadgeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusBadgeComponent]
    }).compileComponents();
  });

  it('should create and render appointment and payment badges', () => {
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentInstance.appointmentStatus = 'confirmed';
    fixture.componentInstance.paymentStatus = 'paid';
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('span').length).toBeGreaterThan(0);
  });
});
