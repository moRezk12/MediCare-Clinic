import { TestBed } from '@angular/core/testing';
import { DoctorPublicProfileModalComponent } from './doctor-public-profile-modal.component';

describe('DoctorPublicProfileModalComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [DoctorPublicProfileModalComponent]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(DoctorPublicProfileModalComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
