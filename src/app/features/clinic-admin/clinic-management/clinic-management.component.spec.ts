import { TestBed } from '@angular/core/testing';
import { ClinicManagementComponent } from './clinic-management.component';

describe('ClinicManagementComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ClinicManagementComponent]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ClinicManagementComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
