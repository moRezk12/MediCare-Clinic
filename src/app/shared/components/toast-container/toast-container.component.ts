import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="fixed bottom-4 end-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0 no-print">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex items-start justify-between gap-3 rounded-xl border px-4 py-3 shadow-lg backdrop-blur-sm transition-all"
          [class.bg-emerald-50]="toast.type === 'success'"
          [class.border-emerald-200]="toast.type === 'success'"
          [class.text-emerald-900]="toast.type === 'success'"
          [class.bg-rose-50]="toast.type === 'error'"
          [class.border-rose-200]="toast.type === 'error'"
          [class.text-rose-900]="toast.type === 'error'"
          [class.bg-amber-50]="toast.type === 'warning'"
          [class.border-amber-200]="toast.type === 'warning'"
          [class.text-amber-900]="toast.type === 'warning'"
          [class.bg-sky-50]="toast.type === 'info'"
          [class.border-sky-200]="toast.type === 'info'"
          [class.text-sky-900]="toast.type === 'info'"
        >
          <p class="text-sm font-semibold leading-snug">{{ toast.message }}</p>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            class="text-xs opacity-60 hover:opacity-100 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
