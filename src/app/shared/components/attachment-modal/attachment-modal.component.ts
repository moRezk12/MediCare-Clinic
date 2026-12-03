import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { MedicalAttachment } from '../../../core/models';
import { I18nService } from '../../../core/services';
import { formatBytes, triggerDataUrlDownload } from '../../../core/utils/file-reader.util';

@Component({
  selector: 'app-attachment-modal',
  standalone: true,
  template: `
    @if (attachment) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
        <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
          <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <span class="inline-block rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 mb-1">
                {{ i18n.t('att.' + attachment.category) }}
              </span>
              <h3 class="text-base font-extrabold text-slate-900">{{ attachment.title }}</h3>
              <p class="text-xs text-slate-500">
                {{ attachment.fileName }} • {{ formatSize(attachment.fileSizeBytes) }}
              </p>
            </div>
            <button
              type="button"
              (click)="closed.emit()"
              class="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div class="p-6 space-y-4">
            @if (attachment.mimeType.startsWith('image/')) {
              <div class="rounded-xl border border-slate-200 bg-slate-950 p-3 flex justify-center">
                <img
                  [src]="attachment.dataUrl"
                  [alt]="attachment.title"
                  class="max-h-[55vh] rounded-lg object-contain"
                />
              </div>
            } @else {
              <div class="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center space-y-3">
                <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 font-extrabold">
                  PDF
                </div>
                <p class="text-sm font-bold text-slate-800">{{ attachment.fileName }}</p>
                <button
                  type="button"
                  (click)="download()"
                  class="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
                >
                  {{ i18n.t('common.download') }}
                </button>
              </div>
            }

            @if (attachment.notes) {
              <div class="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700 border border-slate-200/70">
                {{ attachment.notes }}
              </div>
            }
          </div>

          <div class="flex justify-end gap-2 border-t border-slate-100 px-6 py-3.5 bg-slate-50 rounded-b-2xl">
            <button
              type="button"
              (click)="download()"
              class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {{ i18n.t('common.download') }}
            </button>
            <button
              type="button"
              (click)="closed.emit()"
              class="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
            >
              {{ i18n.t('common.close') }}
            </button>
          </div>
        </div>
      </div>
    }
  `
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
