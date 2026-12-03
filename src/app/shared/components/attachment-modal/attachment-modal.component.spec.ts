import { TestBed } from '@angular/core/testing';
import { AttachmentModalComponent } from './attachment-modal.component';

describe('AttachmentModalComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AttachmentModalComponent]
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(AttachmentModalComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
