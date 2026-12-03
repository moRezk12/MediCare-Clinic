import { TestBed } from '@angular/core/testing';
import { DoctorProfileComponent } from './doctor-profile.component';

describe('DoctorProfileComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [DoctorProfileComponent]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(DoctorProfileComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
