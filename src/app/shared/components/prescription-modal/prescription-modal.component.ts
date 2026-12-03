import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { Prescription } from '../../../core/models';
import { I18nService } from '../../../core/services';
import {
  generatePrescriptionPdfPreviewWindow,
  triggerDataUrlDownload
} from '../../../core/utils/file-reader.util';

@Component({
  selector: 'app-prescription-modal',
  standalone: true,
  templateUrl: './prescription-modal.component.html',
  styleUrl: './prescription-modal.component.css'
})
export class PrescriptionModalComponent {
  readonly i18n = inject(I18nService);

  @Input() prescription: Prescription | null = null;
  @Output() closed = new EventEmitter<void>();

  printAsPdf(): void {
    if (!this.prescription) return;
    generatePrescriptionPdfPreviewWindow(this.prescription, this.i18n.lang());
  }

  downloadUploadedFile(): void {
    if (!this.prescription?.fileUrl) return;
    triggerDataUrlDownload(
      this.prescription.fileUrl,
      this.prescription.fileName || `prescription-${this.prescription.id}`
    );
  }
}
