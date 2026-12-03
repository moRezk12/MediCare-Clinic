import { TestBed } from '@angular/core/testing';
import { DoctorFinancesComponent } from './doctor-finances.component';

describe('DoctorFinancesComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [DoctorFinancesComponent]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(DoctorFinancesComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
