import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ExploreClinicsComponent } from './explore-clinics.component';

describe('ExploreClinicsComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ExploreClinicsComponent],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ExploreClinicsComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
