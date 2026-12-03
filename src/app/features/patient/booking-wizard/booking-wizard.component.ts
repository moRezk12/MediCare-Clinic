import { Component, EventEmitter, Input, OnInit, Output, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AttachmentCategory,
  Clinic,
  DoctorProfile,
  PaymentMethod
} from '../../../core/models';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  I18nService,
  ToastService
} from '../../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../../core/utils/file-reader.util';

interface PendingAttachmentItem {
  category: AttachmentCategory;
  title: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  dataUrl: string;
  notes?: string;
}

@Component({
  selector: 'app-booking-wizard',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div class="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <!-- Header -->
        <div class="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-xs">
          <div>
            <h2 class="text-lg font-extrabold text-slate-900">
              {{ clinic ? i18n.pick(clinic.name) : '' }}
            </h2>
            <p class="text-xs text-slate-500">
              {{ selectedDoctor() ? i18n.pick(selectedDoctor()!.name) + ' • ' + i18n.pick(selectedDoctor()!.title) : i18n.t('book.step1') }}
            </p>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            class="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <!-- Stepper Pills -->
        <div class="grid grid-cols-4 gap-2 border-b border-slate-100 bg-slate-50/70 px-6 py-3">
          @for (st of [1, 2, 3, 4]; track st) {
            <div
              class="rounded-xl px-2.5 py-2 text-center text-[11px] font-bold transition"
              [class.bg-teal-600]="step() === st"
              [class.text-white]="step() === st"
              [class.bg-emerald-100]="step() > st"
              [class.text-emerald-800]="step() > st"
              [class.bg-white]="step() < st"
              [class.text-slate-400]="step() < st"
            >
              {{ i18n.t('book.step' + st) }}
            </div>
          }
        </div>

        <div class="p-6 space-y-6">
          <!-- Step 1: Select Doctor (for group clinics) -->
          @if (step() === 1) {
            <div class="space-y-3">
              <h3 class="text-sm font-extrabold text-slate-900">{{ i18n.t('book.step1') }}</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                @for (doc of clinicDoctors(); track doc.id) {
                  <button
                    type="button"
                    (click)="selectDoctor(doc)"
                    class="flex items-start gap-3 rounded-2xl border p-4 text-start transition cursor-pointer"
                    [class.border-teal-500]="selectedDoctor()?.id === doc.id"
                    [class.bg-teal-50/50]="selectedDoctor()?.id === doc.id"
                    [class.border-slate-200]="selectedDoctor()?.id !== doc.id"
                  >
                    <div
                      class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white font-extrabold"
                      [class]="doc.avatarColor"
                    >
                      {{ i18n.pick(doc.name).slice(0, 2) }}
                    </div>
                    <div class="min-w-0 flex-1">
                      <p class="font-extrabold text-slate-900 text-sm">{{ i18n.pick(doc.name) }}</p>
                      <p class="text-xs text-slate-500">{{ i18n.pick(doc.title) }}</p>
                      <div class="mt-2 flex items-center justify-between text-xs">
                        <span class="font-bold text-teal-700">
                          {{ doc.consultationFee }} {{ i18n.t('common.currency') }}
                        </span>
                        <span class="text-amber-500 font-bold">★ {{ doc.rating }}</span>
                      </div>
                    </div>
                  </button>
                }
              </div>
            </div>
          }

          <!-- Step 2: Select Date & Time -->
          @if (step() === 2 && selectedDoctor(); as doc) {
            <div class="space-y-5">
              <div>
                <label class="block text-sm font-extrabold text-slate-900 mb-2">
                  {{ i18n.t('book.selectDate') }}
                </label>
                <div class="flex gap-2 overflow-x-auto pb-2">
                  @for (day of upcomingDays; track day.ymd) {
                    <button
                      type="button"
                      (click)="selectDate(day.ymd)"
                      class="flex min-w-[82px] flex-col items-center rounded-2xl border px-3 py-2.5 text-center transition cursor-pointer"
                      [class.border-teal-600]="selectedDate() === day.ymd"
                      [class.bg-teal-600]="selectedDate() === day.ymd"
                      [class.text-white]="selectedDate() === day.ymd"
                      [class.border-slate-200]="selectedDate() !== day.ymd"
                      [class.bg-white]="selectedDate() !== day.ymd"
                    >
                      <span class="text-[11px] opacity-80">{{ day.label }}</span>
                      <span class="text-sm font-extrabold">{{ day.dayNum }}</span>
                    </button>
                  }
                </div>
              </div>

              <div>
                <div class="flex items-center justify-between mb-2">
                  <h4 class="text-sm font-extrabold text-slate-900">{{ i18n.t('book.availableSlots') }}</h4>
                  <span class="text-xs text-slate-500">
                    {{ policyInfo().minHoursBeforeCancel }} {{ i18n.t('common.hours') }} ({{ i18n.t('appt.policyNote') }})
                  </span>
                </div>

                @if (availableSlots().length === 0) {
                  <div class="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
                    {{ i18n.t('book.noSlots') }}
                  </div>
                } @else {
                  <div class="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                    @for (slot of availableSlots(); track slot.time) {
                      <button
                        type="button"
                        [disabled]="!slot.isAvailable"
                        (click)="selectedTime.set(slot.time)"
                        class="rounded-xl border py-2.5 text-xs font-bold transition"
                        [class.cursor-pointer]="slot.isAvailable"
                        [class.cursor-not-allowed]="!slot.isAvailable"
                        [class.opacity-40]="!slot.isAvailable"
                        [class.line-through]="slot.isBooked"
                        [class.border-teal-600]="selectedTime() === slot.time"
                        [class.bg-teal-600]="selectedTime() === slot.time"
                        [class.text-white]="selectedTime() === slot.time"
                        [class.border-slate-200]="selectedTime() !== slot.time && slot.isAvailable"
                        [class.hover:border-teal-400]="slot.isAvailable && selectedTime() !== slot.time"
                      >
                        {{ slot.time }}
                      </button>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <!-- Step 3: Reason & Upload X-Rays / Labs -->
          @if (step() === 3) {
            <div class="space-y-5">
              <div>
                <label class="block text-sm font-extrabold text-slate-900 mb-1.5">
                  {{ i18n.t('book.reasonLabel') }}
                </label>
                <textarea
                  [(ngModel)]="reasonForVisit"
                  rows="3"
                  [placeholder]="i18n.t('book.reasonPlaceholder')"
                  class="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                ></textarea>
              </div>

              <div class="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
                <h4 class="text-sm font-extrabold text-slate-900">{{ i18n.t('book.uploadMedical') }}</h4>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    [(ngModel)]="attCategory"
                    class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold outline-none"
                  >
                    <option value="xray">{{ i18n.t('att.xray') }}</option>
                    <option value="lab">{{ i18n.t('att.lab') }}</option>
                    <option value="report">{{ i18n.t('att.report') }}</option>
                  </select>
                  <input
                    type="text"
                    [(ngModel)]="attTitle"
                    [placeholder]="i18n.t('att.titlePlaceholder')"
                    class="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                  />
                </div>

                <label class="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-teal-300 bg-white p-4 text-center hover:bg-teal-50/40">
                  <span class="text-xs font-bold text-teal-700">{{ i18n.t('att.uploadTitle') }}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    (change)="onFileSelected($event)"
                    class="hidden"
                  />
                </label>

                @if (pendingAttachments().length) {
                  <div class="space-y-2">
                    @for (att of pendingAttachments(); track $index) {
                      <div class="flex items-center justify-between rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs">
                        <div>
                          <span class="font-bold text-teal-700">[{{ i18n.t('att.' + att.category) }}]</span>
                          <span class="font-semibold text-slate-800 mx-1">{{ att.title }}</span>
                          <span class="text-slate-400">({{ formatSize(att.fileSizeBytes) }})</span>
                        </div>
                        <button
                          type="button"
                          (click)="removeAttachment($index)"
                          class="text-rose-600 font-bold hover:underline cursor-pointer"
                        >
                          {{ i18n.t('common.delete') }}
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <!-- Step 4: Payment & Summary -->
          @if (step() === 4 && selectedDoctor(); as doc) {
            <div class="space-y-5">
              <!-- Summary Card -->
              <div class="rounded-2xl bg-slate-900 p-5 text-white space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-xs text-slate-400">{{ i18n.pick(clinic!.name) }}</span>
                  <span class="rounded-full bg-teal-500/20 px-2.5 py-0.5 text-xs font-bold text-teal-300">
                    {{ selectedDate() }} • {{ selectedTime() }}
                  </span>
                </div>
                <p class="text-base font-extrabold">{{ i18n.pick(doc.name) }}</p>
                <div class="flex items-center justify-between pt-2 border-t border-white/10">
                  <span class="text-xs text-slate-300">{{ i18n.t('auth.fee') }}</span>
                  <span class="text-lg font-extrabold text-emerald-400">
                    {{ doc.consultationFee }} {{ i18n.t('common.currency') }}
                  </span>
                </div>
              </div>

              <!-- Payment Options -->
              <div class="space-y-3">
                <h4 class="text-sm font-extrabold text-slate-900">{{ i18n.t('book.paymentMethod') }}</h4>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    (click)="paymentMethod = 'online_card'"
                    class="rounded-2xl border p-3.5 text-start transition cursor-pointer"
                    [class.border-teal-600]="paymentMethod === 'online_card'"
                    [class.bg-teal-50]="paymentMethod === 'online_card'"
                    [class.border-slate-200]="paymentMethod !== 'online_card'"
                  >
                    <div class="text-xs font-extrabold text-slate-900">{{ i18n.t('book.payOnlineCard') }}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Visa / Mastercard</div>
                  </button>

                  <button
                    type="button"
                    (click)="paymentMethod = 'online_wallet'"
                    class="rounded-2xl border p-3.5 text-start transition cursor-pointer"
                    [class.border-teal-600]="paymentMethod === 'online_wallet'"
                    [class.bg-teal-50]="paymentMethod === 'online_wallet'"
                    [class.border-slate-200]="paymentMethod !== 'online_wallet'"
                  >
                    <div class="text-xs font-extrabold text-slate-900">{{ i18n.t('book.payOnlineWallet') }}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Vodafone Cash / InstaPay</div>
                  </button>

                  <button
                    type="button"
                    (click)="paymentMethod = 'clinic_cash'"
                    class="rounded-2xl border p-3.5 text-start transition cursor-pointer"
                    [class.border-teal-600]="paymentMethod === 'clinic_cash'"
                    [class.bg-teal-50]="paymentMethod === 'clinic_cash'"
                    [class.border-slate-200]="paymentMethod !== 'clinic_cash'"
                  >
                    <div class="text-xs font-extrabold text-slate-900">{{ i18n.t('book.payClinic') }}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">Cash / POS</div>
                  </button>
                </div>

                @if (paymentMethod === 'online_card') {
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div class="sm:col-span-2">
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">
                        {{ i18n.t('book.cardNumber') }}
                      </label>
                      <input
                        type="text"
                        [(ngModel)]="cardNumber"
                        placeholder="4242 •••• •••• 4242"
                        class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">MM/YY • CVV</label>
                      <input
                        type="text"
                        [(ngModel)]="cardExpiry"
                        placeholder="12/28 • 123"
                        class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>
                }

                @if (paymentMethod === 'online_wallet') {
                  <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">
                      {{ i18n.t('book.walletNumber') }}
                    </label>
                    <input
                      type="tel"
                      [(ngModel)]="walletNumber"
                      placeholder="010XXXXXXXX"
                      class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none"
                    />
                  </div>
                }
              </div>
            </div>
          }
        </div>

        <!-- Footer Controls -->
        <div class="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-4 rounded-b-3xl">
          <button
            type="button"
            (click)="prevStep()"
            class="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {{ step() === 1 ? i18n.t('common.cancel') : i18n.t('common.back') }}
          </button>

          @if (step() < 4) {
            <button
              type="button"
              [disabled]="!canProceed()"
              (click)="nextStep()"
              class="rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-teal-700 disabled:opacity-40 cursor-pointer"
            >
              {{ i18n.t('common.next') }}
            </button>
          } @else {
            <button
              type="button"
              (click)="confirmBooking()"
              class="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 cursor-pointer"
            >
              {{ i18n.t('book.confirmBooking') }}
            </button>
          }
        </div>
      </div>
    </div>
  `
})
export class BookingWizardComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private readonly clinicService = inject(ClinicService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  @Input({ required: true }) clinic!: Clinic;
  @Input() preselectedDoctor?: DoctorProfile;
  @Input() bookingSource: 'patient_by_doctor' | 'patient_by_clinic' = 'patient_by_doctor';

  @Output() closed = new EventEmitter<void>();
  @Output() booked = new EventEmitter<void>();

  readonly step = signal<1 | 2 | 3 | 4>(1);
  readonly selectedDoctor = signal<DoctorProfile | null>(null);
  readonly selectedDate = signal<string>('');
  readonly selectedTime = signal<string>('');
  readonly pendingAttachments = signal<PendingAttachmentItem[]>([]);

  reasonForVisit = '';
  attCategory: AttachmentCategory = 'xray';
  attTitle = '';
  paymentMethod: PaymentMethod = 'online_card';
  cardNumber = '4242 4242 4242 4242';
  cardExpiry = '08/29 • 456';
  walletNumber = '01012345678';

  readonly upcomingDays = Array.from({ length: 10 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() + idx);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const ymd = `${y}-${m}-${dd}`;
    const label = d.toLocaleDateString(this.i18n.lang() === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'short'
    });
    return { ymd, dayNum: `${dd}/${m}`, label };
  });

  readonly clinicDoctors = computed(() =>
    this.clinic ? this.clinicService.getDoctorsByClinic(this.clinic.id) : []
  );

  readonly availableSlots = computed(() => {
    const doc = this.selectedDoctor();
    const date = this.selectedDate();
    if (!doc || !date) return [];
    return this.clinicService.getAvailableSlots(doc.id, date);
  });

  readonly policyInfo = computed(() => {
    const doc = this.selectedDoctor();
    if (!doc) return { minHoursBeforeCancel: 2, minHoursBeforeReschedule: 2, allowPatientReschedule: true };
    return this.clinicService.getScheduleConfig(doc.id).policy;
  });

  ngOnInit(): void {
    this.selectedDate.set(this.upcomingDays[1].ymd);
    if (this.preselectedDoctor) {
      this.selectedDoctor.set(this.preselectedDoctor);
      this.step.set(2);
    } else {
      const docs = this.clinicDoctors();
      if (docs.length === 1) {
        this.selectedDoctor.set(docs[0]);
        this.step.set(2);
      }
    }
  }

  selectDoctor(doc: DoctorProfile): void {
    this.selectedDoctor.set(doc);
    this.selectedTime.set('');
  }

  selectDate(ymd: string): void {
    this.selectedDate.set(ymd);
    this.selectedTime.set('');
  }

  canProceed(): boolean {
    if (this.step() === 1) return !!this.selectedDoctor();
    if (this.step() === 2) return !!this.selectedDate() && !!this.selectedTime();
    return true;
  }

  nextStep(): void {
    if (!this.canProceed()) return;
    if (this.step() < 4) {
      this.step.update((s) => (s + 1) as 1 | 2 | 3 | 4);
    }
  }

  prevStep(): void {
    if (this.step() === 1 || (this.step() === 2 && this.preselectedDoctor)) {
      this.closed.emit();
      return;
    }
    this.step.update((s) => (s - 1) as 1 | 2 | 3 | 4);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const dataUrl = await readFileAsDataUrl(file);
    this.pendingAttachments.update((list) => [
      ...list,
      {
        category: this.attCategory,
        title: this.attTitle.trim() || file.name,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        fileSizeBytes: file.size,
        dataUrl
      }
    ]);
    this.attTitle = '';
    input.value = '';
  }

  removeAttachment(index: number): void {
    this.pendingAttachments.update((list) => list.filter((_, i) => i !== index));
  }

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  async confirmBooking(): Promise<void> {
    const user = this.auth.currentUser();
    const doc = this.selectedDoctor();
    if (!user || !doc) return;

    try {
      await this.appointmentService.createBooking({
        patientId: user.id,
        patientName: this.i18n.pick(user.name),
        patientPhone: user.phone,
        clinicId: this.clinic.id,
        doctorId: doc.id,
        date: this.selectedDate(),
        time: this.selectedTime(),
        reasonForVisit: this.reasonForVisit,
        paymentMethod: this.paymentMethod,
        bookingSource: this.bookingSource,
        cardLast4: this.cardNumber.slice(-4),
        walletNumber: this.walletNumber,
        pendingAttachments: this.pendingAttachments()
      });

      this.toast.success(this.i18n.t('book.bookingSuccess'));
      this.booked.emit();
    } catch {
      this.toast.error(
        this.i18n.lang() === 'ar' ? 'الموعد لم يعد متاحاً، اختر موعداً آخر' : 'Slot no longer available'
      );
    }
  }
}
