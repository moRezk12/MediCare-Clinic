import { TestBed } from '@angular/core/testing';
import { ReceptionistDeskComponent } from './receptionist-desk.component';

describe('ReceptionistDeskComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ReceptionistDeskComponent]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ReceptionistDeskComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
