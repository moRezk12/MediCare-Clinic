import { TestBed } from '@angular/core/testing';
import { PrescriptionModalComponent } from './prescription-modal.component';

describe('PrescriptionModalComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrescriptionModalComponent]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(PrescriptionModalComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
