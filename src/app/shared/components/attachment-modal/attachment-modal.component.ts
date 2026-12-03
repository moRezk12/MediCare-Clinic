import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { MedicalAttachment } from '../../../core/models';
import { I18nService } from '../../../core/services';
import { formatBytes, triggerDataUrlDownload } from '../../../core/utils/file-reader.util';

@Component({
  selector: 'app-attachment-modal',
  standalone: true,
  templateUrl: './attachment-modal.component.html',
  styleUrl: './attachment-modal.component.css'
})
export class AttachmentModalComponent {
  readonly i18n = inject(I18nService);

  @Input() attachment: MedicalAttachment | null = null;
  @Output() closed = new EventEmitter<void>();

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  download(): void {
    if (!this.attachment) return;
    triggerDataUrlDownload(this.attachment.dataUrl, this.attachment.fileName);
  }
}
