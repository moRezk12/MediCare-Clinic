import { Component, EventEmitter, Input, OnInit, Output, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AttachmentCategory,
  Clinic,
  DoctorProfile,
  PaymentMethod,
  VisitType
} from '../../core/models';
import {
  AppointmentService,
  AuthService,
  ClinicService,
  I18nService,
  ToastService
} from '../../core/services';
import { formatBytes, readFileAsDataUrl } from '../../core/utils/file-reader.util';

interface PendingAttachment {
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
        <div class="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4 rounded-t-3xl">
          <div>
            <!-- MULTI-CLINIC MODE BADGE COMMENTED OUT FOR SINGLE CLINIC MODE
            <span class="inline-block rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700 mb-1">
              {{ i18n.t('mode.' + clinic.mode) }}
            </span>
            -->
            <h3 class="text-lg font-extrabold text-slate-900">
              {{ i18n.pick(clinic.name) }}
            </h3>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            class="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <!-- Stepper Pills (3 steps in Single Clinic mode) -->
        <div class="border-b border-slate-100 bg-slate-50/70 px-6 py-3">
          <div class="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
            @for (s of [2, 3, 4]; track s) {
              <div
                class="rounded-xl py-1.5 px-2 transition"
                [class]="step() === s ? 'bg-teal-600 text-white shadow-xs' : step() > s ? 'bg-teal-100 text-teal-800' : 'bg-white text-slate-400 border border-slate-200'"
              >
                {{ i18n.t('book.step' + s) }}
              </div>
            }
          </div>
        </div>

        <!-- Body -->
        <div class="p-6 space-y-5">
          <!-- Step 1: Select Doctor -->
          @if (step() === 1) {
            <div class="space-y-3">
              <h4 class="text-sm font-extrabold text-slate-800">{{ i18n.t('book.step1') }}</h4>
              <div class="grid gap-3 sm:grid-cols-2">
                @for (doc of clinicDoctors(); track doc.id) {
                  <button
                    type="button"
                    (click)="selectDoctor(doc)"
                    class="flex items-start gap-3 rounded-2xl border p-4 text-start transition cursor-pointer"
                    [class]="selectedDoctorId() === doc.id ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-500/20' : 'border-slate-200 hover:border-teal-300'"
                  >
                    @if (doc.avatarUrl) {
                      <img [src]="doc.avatarUrl" alt="" class="h-12 w-12 shrink-0 rounded-2xl object-cover" />
                    } @else {
                      <div
                        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white font-extrabold text-base"
                        [class]="doc.avatarColor"
                      >
                        {{ i18n.pick(doc.name).slice(0, 2) }}
                      </div>
                    }
                    <div class="min-w-0 flex-1">
                      <p class="font-extrabold text-slate-900 text-sm">{{ i18n.pick(doc.name) }}</p>
                      <p class="text-xs text-slate-500 truncate">{{ i18n.pick(doc.title) }}</p>
                      <div class="mt-2 flex items-center justify-between text-xs">
                        <span class="font-bold text-teal-700">
                          {{ doc.consultationFee }} {{ i18n.t('common.currency') }}
                        </span>
                        <span class="text-amber-600 font-bold">★ {{ doc.rating }}</span>
                      </div>
                    </div>
                  </button>
                }
              </div>
            </div>
          }

          <!-- Step 2: Constrained Available Dates & Time Slots -->
          @if (step() === 2) {
            @if (activeDoctor(); as doc) {
              <div class="flex items-center justify-between rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80">
                <div>
                  <p class="font-extrabold text-slate-900 text-sm">{{ i18n.pick(doc.name) }}</p>
                  <p class="text-xs text-slate-500">{{ i18n.pick(doc.title) }}</p>
                </div>
                <span class="rounded-xl bg-teal-100 px-3 py-1 text-xs font-extrabold text-teal-800">
                  {{ effectiveFee() === 0 ? i18n.t('visit.free') : effectiveFee() + ' ' + i18n.t('common.currency') }}
                </span>
              </div>

              <!-- Visit Type: New Consultation vs Follow-up -->
              @if (doc.followUpEnabled) {
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-2">{{ i18n.t('visit.type') }}</label>
                  <div class="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      (click)="visitType.set('consultation')"
                      class="rounded-2xl border p-3 text-start transition cursor-pointer"
                      [class]="visitType() === 'consultation' ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20' : 'border-slate-200 bg-white'"
                    >
                      <p class="text-xs font-extrabold text-slate-900">{{ i18n.t('visit.consultation') }}</p>
                      <p class="text-xs font-bold text-teal-700 mt-1">{{ doc.consultationFee }} {{ i18n.t('common.currency') }}</p>
                    </button>
                    <button
                      type="button"
                      (click)="visitType.set('follow_up')"
                      class="rounded-2xl border p-3 text-start transition cursor-pointer"
                      [class]="visitType() === 'follow_up' ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20' : 'border-slate-200 bg-white'"
                    >
                      <p class="text-xs font-extrabold text-slate-900">{{ i18n.t('visit.followUp') }}</p>
                      <p class="text-xs font-bold text-emerald-700 mt-1">
                        {{ doc.followUpIsFree ? i18n.t('visit.free') : doc.followUpFee + ' ' + i18n.t('common.currency') }}
                      </p>
                    </button>
                  </div>
                </div>
              }
            }

            <div class="rounded-2xl bg-amber-50/70 border border-amber-200/70 p-3 text-xs text-amber-900 flex items-center justify-between">
              <span>{{ i18n.t('appt.policyNote') }}: <strong>{{ doctorPolicyHours() }} {{ i18n.t('common.hours') }}</strong></span>
              <span class="font-semibold">{{ i18n.t('book.onlyAvailableDates') }}</span>
            </div>

            <!-- Select from Doctor-Configured Schedules ONLY (Fixed & Variable stacked vertically) -->
            @let groups = scheduleGroups();
            @if (groups.fixedDays.length === 0 && groups.variableDates.length === 0) {
              <div class="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                {{ i18n.t('book.noSlots') }}
              </div>
            } @else {
              <div class="space-y-4">
                <!-- Section 1: Fixed Weekly Days (each recurring day appears ONCE ONLY) -->
                @if (groups.fixedDays.length) {
                  <div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5">
                    <div class="flex items-center justify-between">
                      <h5 class="text-xs font-extrabold text-slate-800">
                        📅 {{ i18n.t('sched.fixedDays') }}
                      </h5>
                      <span class="text-[10px] font-bold text-slate-500">
                        {{ i18n.lang() === 'ar' ? 'كل يوم متكرر يظهر مرة واحدة' : 'Each recurring day shown once' }}
                      </span>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      @for (opt of groups.fixedDays; track opt.date) {
                        <button
                          type="button"
                          (click)="onDateChange(opt.date)"
                          class="rounded-xl border px-3 py-2.5 text-start transition cursor-pointer"
                          [class]="selectedDate() === opt.date ? 'border-teal-600 bg-teal-600 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-800 hover:border-teal-400'"
                        >
                          <div class="flex items-center justify-between gap-1">
                            <span class="text-xs font-extrabold">{{ formatDayName(opt.date) }}</span>
                            <span class="text-[10px] font-bold opacity-85">{{ opt.startTime }} - {{ opt.endTime }}</span>
                          </div>
                          <p class="text-[11px] font-semibold mt-1 opacity-90">{{ opt.date }}</p>
                          <p class="text-[10px] mt-0.5 opacity-80">
                            {{ opt.availableCount }} {{ i18n.lang() === 'ar' ? 'ميعاد متاح' : 'slots' }}
                          </p>
                        </button>
                      }
                    </div>
                  </div>
                }

                <!-- Section 2: Variable / Custom Dates (stacked directly underneath Fixed Days) -->
                @if (groups.variableDates.length) {
                  <div class="rounded-2xl border border-sky-200 bg-sky-50/50 p-3.5 space-y-2.5">
                    <div class="flex items-center justify-between">
                      <h5 class="text-xs font-extrabold text-sky-900">
                        🗓️ {{ i18n.t('sched.variableDates') }}
                      </h5>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      @for (opt of groups.variableDates; track opt.date) {
                        <button
                          type="button"
                          (click)="onDateChange(opt.date)"
                          class="rounded-xl border px-3 py-2.5 text-start transition cursor-pointer"
                          [class]="selectedDate() === opt.date ? 'border-sky-600 bg-sky-600 text-white shadow-sm' : 'border-sky-200 bg-white text-slate-800 hover:border-sky-400'"
                        >
                          <div class="flex items-center justify-between gap-1">
                            <span class="text-xs font-extrabold">{{ formatDayName(opt.date) }}</span>
                            <span class="text-[10px] font-bold opacity-85">{{ opt.startTime }} - {{ opt.endTime }}</span>
                          </div>
                          <p class="text-[11px] font-semibold mt-1 opacity-90">{{ opt.date }}</p>
                          @if (opt.note) {
                            <p class="text-[10px] truncate opacity-85">{{ opt.note }}</p>
                          }
                          <p class="text-[10px] mt-0.5 opacity-80">
                            {{ opt.availableCount }} {{ i18n.lang() === 'ar' ? 'ميعاد متاح' : 'slots' }}
                          </p>
                        </button>
                      }
                    </div>
                  </div>
                }
              </div>
            }

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-2">
                {{ i18n.t('book.availableSlots') }}
              </label>
              @if (availableSlots().length === 0) {
                <div class="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  {{ i18n.t('book.noSlots') }}
                </div>
              } @else {
                <div class="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  @for (slot of availableSlots(); track slot.time) {
                    <button
                      type="button"
                      [disabled]="!slot.isAvailable"
                      (click)="selectedTime.set(slot.time)"
                      class="rounded-xl py-2.5 px-2 text-xs font-bold transition"
                      [class]="
                        !slot.isAvailable
                          ? 'bg-slate-100 text-slate-400 line-through cursor-not-allowed'
                          : selectedTime() === slot.time
                            ? 'bg-teal-600 text-white shadow-sm cursor-pointer'
                            : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-400 cursor-pointer'
                      "
                    >
                      {{ slot.time }}
                    </button>
                  }
                </div>
              }
            </div>
          }

          <!-- Step 3: Reason & Multi-Upload X-Rays / Lab Tests together -->
          @if (step() === 3) {
            <div class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1.5">
                  {{ i18n.t('book.reasonLabel') }}
                </label>
                <textarea
                  rows="2"
                  [(ngModel)]="reasonForVisit"
                  [placeholder]="i18n.t('book.reasonPlaceholder')"
                  class="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-teal-500 focus:outline-none"
                ></textarea>
              </div>

              <div class="rounded-2xl border border-dashed border-teal-300 bg-teal-50/40 p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h4 class="text-sm font-extrabold text-teal-950">
                    {{ i18n.t('book.uploadMedical') }}
                  </h4>
                  <select
                    [(ngModel)]="uploadCategory"
                    class="rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700"
                  >
                    <option value="xray">{{ i18n.t('att.xray') }}</option>
                    <option value="lab">{{ i18n.t('att.lab') }}</option>
                    <option value="report">{{ i18n.t('att.report') }}</option>
                  </select>
                </div>

                <div class="grid sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    [(ngModel)]="uploadTitle"
                    [placeholder]="i18n.t('att.titlePlaceholder')"
                    class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                  <label class="flex items-center justify-center gap-2 rounded-xl bg-white border border-teal-300 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50 cursor-pointer">
                    <span>+ {{ i18n.t('att.uploadMultiTitle') }}</span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      multiple
                      class="hidden"
                      (change)="onFileSelected($event)"
                    />
                  </label>
                </div>

                @if (pendingAttachments().length) {
                  <div class="space-y-2 pt-1">
                    @for (att of pendingAttachments(); track $index) {
                      <div class="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-slate-200 text-xs">
                        <div>
                          <span class="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 mx-1">
                            {{ i18n.t('att.' + att.category) }}
                          </span>
                          <span class="font-bold text-slate-800">{{ att.title }}</span>
                          <span class="text-slate-400 mx-2">{{ att.fileName }} ({{ formatSize(att.fileSizeBytes) }})</span>
                        </div>
                        <button
                          type="button"
                          (click)="removePending($index)"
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

          <!-- Step 4: Payment & Confirm -->
          @if (step() === 4) {
            <div class="space-y-4">
              @if (activeDoctor(); as doc) {
                <div class="rounded-2xl bg-slate-900 p-4 text-white flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p class="text-xs text-slate-300">{{ i18n.pick(clinic.name) }}</p>
                    <p class="font-extrabold text-base">{{ i18n.pick(doc.name) }}</p>
                    <p class="text-xs text-teal-300 mt-0.5">
                      {{ selectedDate() }} • {{ selectedTime() }} •
                      {{ visitType() === 'follow_up' ? i18n.t('visit.followUp') : i18n.t('visit.consultation') }}
                    </p>
                  </div>
                  <div class="text-end">
                    <p class="text-xs text-slate-300">{{ i18n.t('auth.fee') }}</p>
                    <p class="text-xl font-extrabold text-teal-300">
                      {{ effectiveFee() === 0 ? i18n.t('visit.free') : effectiveFee() + ' ' + i18n.t('common.currency') }}
                    </p>
                  </div>
                </div>
              }

              @if (effectiveFee() === 0) {
                <div class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-900">
                  ✓ {{ i18n.t('visit.freeNoPayment') }}
                </div>
              } @else {
                <div>
                  <label class="block text-xs font-bold text-slate-700 mb-2">
                    {{ i18n.t('book.paymentMethod') }}
                  </label>
                  <div class="grid gap-2.5 sm:grid-cols-3">
                    <button
                      type="button"
                      (click)="paymentMethod = 'online_card'"
                      class="rounded-2xl border p-3.5 text-start transition cursor-pointer"
                      [class]="paymentMethod === 'online_card' ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20' : 'border-slate-200'"
                    >
                      <p class="text-xs font-extrabold text-slate-900">{{ i18n.t('book.payOnlineCard') }}</p>
                      <p class="text-[11px] text-slate-500 mt-1">Visa / Mastercard</p>
                    </button>
                    <button
                      type="button"
                      (click)="paymentMethod = 'online_wallet'"
                      class="rounded-2xl border p-3.5 text-start transition cursor-pointer"
                      [class]="paymentMethod === 'online_wallet' ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20' : 'border-slate-200'"
                    >
                      <p class="text-xs font-extrabold text-slate-900">{{ i18n.t('book.payOnlineWallet') }}</p>
                      <p class="text-[11px] text-slate-500 mt-1">InstaPay / Wallet</p>
                    </button>
                    <button
                      type="button"
                      (click)="paymentMethod = 'clinic_cash'"
                      class="rounded-2xl border p-3.5 text-start transition cursor-pointer"
                      [class]="paymentMethod === 'clinic_cash' ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20' : 'border-slate-200'"
                    >
                      <p class="text-xs font-extrabold text-slate-900">{{ i18n.t('book.payClinic') }}</p>
                      <p class="text-[11px] text-slate-500 mt-1">Cash at Reception</p>
                    </button>
                  </div>
                </div>

                @if (paymentMethod === 'online_card') {
                  <div class="grid sm:grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-200">
                    <div class="sm:col-span-2">
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">
                        {{ i18n.t('book.cardNumber') }}
                      </label>
                      <input
                        type="text"
                        [(ngModel)]="cardNumber"
                        placeholder="4242 •••• •••• 4242"
                        class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label class="block text-[11px] font-bold text-slate-600 mb-1">CVV</label>
                      <input
                        type="text"
                        [(ngModel)]="cardCvv"
                        placeholder="123"
                        maxlength="4"
                        class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                }

                @if (paymentMethod === 'online_wallet') {
                  <div class="rounded-2xl bg-slate-50 p-4 border border-slate-200">
                    <label class="block text-[11px] font-bold text-slate-600 mb-1">
                      {{ i18n.t('book.walletNumber') }}
                    </label>
                    <input
                      type="tel"
                      [(ngModel)]="walletNumber"
                      placeholder="01012345678"
                      class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                }
              }
            </div>
          }
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-4 rounded-b-3xl">
          <button
            type="button"
            (click)="step() > 2 ? prevStep() : closed.emit()"
            class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {{ step() <= 2 ? i18n.t('common.cancel') : i18n.t('common.back') }}
          </button>

          @if (step() < 4) {
            <button
              type="button"
              [disabled]="!canProceed()"
              (click)="nextStep()"
              class="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-teal-700 disabled:opacity-40 cursor-pointer"
            >
              {{ i18n.t('common.next') }}
            </button>
          } @else {
            <button
              type="button"
              (click)="confirmBooking()"
              class="rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 cursor-pointer"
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
  private readonly apptService = inject(AppointmentService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  @Input({ required: true }) clinic!: Clinic;
  @Input() preselectedDoctorId?: string;
  @Output() closed = new EventEmitter<void>();
  @Output() booked = new EventEmitter<void>();

  readonly step = signal<number>(1);
  readonly visitType = signal<VisitType>('consultation');
  readonly selectedDoctorId = signal<string>('');
  readonly selectedDate = signal<string>('');
  readonly selectedTime = signal<string>('');
  readonly pendingAttachments = signal<PendingAttachment[]>([]);

  reasonForVisit = '';
  uploadCategory: AttachmentCategory = 'xray';
  uploadTitle = '';
  paymentMethod: PaymentMethod = 'online_card';
  cardNumber = '4242 4242 4242 4242';
  cardCvv = '456';
  walletNumber = '01012345678';

  readonly clinicDoctors = computed(() => this.clinicService.getDoctorsByClinic(this.clinic.id));
  readonly activeDoctor = computed(() =>
    this.clinicDoctors().find((d) => d.id === this.selectedDoctorId())
  );
  readonly effectiveFee = computed(() => {
    const doc = this.activeDoctor();
    if (!doc) return 0;
    if (this.visitType() === 'follow_up') {
      return doc.followUpIsFree ? 0 : Math.max(0, doc.followUpFee ?? 0);
    }
    return doc.consultationFee;
  });
  readonly doctorPolicyHours = computed(() => {
    const id = this.selectedDoctorId();
    return id ? this.clinicService.getScheduleConfig(id).policy.minHoursBeforeCancel : 2;
  });

  readonly scheduleGroups = computed(() => {
    const docId = this.selectedDoctorId();
    return docId
      ? this.clinicService.getPatientScheduleOptions(docId)
      : { fixedDays: [], variableDates: [] };
  });

  readonly availableSlots = computed(() => {
    const docId = this.selectedDoctorId();
    const date = this.selectedDate();
    if (!docId || !date) return [];
    return this.clinicService.getAvailableSlots(docId, date);
  });

  ngOnInit(): void {
    if (this.preselectedDoctorId) {
      this.selectDoctorById(this.preselectedDoctorId);
      this.step.set(2);
    } else if (this.clinicDoctors().length === 1) {
      this.selectDoctorById(this.clinicDoctors()[0].id);
      this.step.set(2);
    }
  }

  selectDoctor(doc: DoctorProfile): void {
    this.selectDoctorById(doc.id);
  }

  private selectDoctorById(docId: string): void {
    this.selectedDoctorId.set(docId);
    const groups = this.clinicService.getPatientScheduleOptions(docId);
    const firstDate = groups.fixedDays[0]?.date ?? groups.variableDates[0]?.date ?? '';
    this.selectedDate.set(firstDate);
    this.selectedTime.set('');
  }

  onDateChange(date: string): void {
    this.selectedDate.set(date);
    this.selectedTime.set('');
  }

  formatDayName(dateStr: string): string {
    const [y, m, d] = dateStr.split('-').map(Number);
    const day = new Date(y, m - 1, d).getDay();
    const ar = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return this.i18n.lang() === 'ar' ? ar[day] : en[day];
  }

  canProceed(): boolean {
    if (this.step() === 1) return !!this.selectedDoctorId();
    if (this.step() === 2) return !!this.selectedDate() && !!this.selectedTime();
    return true;
  }

  nextStep(): void {
    if (this.canProceed()) {
      this.step.update((s) => s + 1);
    }
  }

  prevStep(): void {
    if (this.step() === 2 && this.preselectedDoctorId) {
      this.closed.emit();
      return;
    }
    this.step.update((s) => Math.max(1, s - 1));
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;

    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file);
      this.pendingAttachments.update((list) => [
        ...list,
        {
          category: this.uploadCategory,
          title: this.uploadTitle.trim() ? `${this.uploadTitle.trim()} - ${file.name}` : file.name,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileSizeBytes: file.size,
          dataUrl
        }
      ]);
    }
    this.uploadTitle = '';
    input.value = '';
  }

  removePending(index: number): void {
    this.pendingAttachments.update((list) => list.filter((_, i) => i !== index));
  }

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  async confirmBooking(): Promise<void> {
    const user = this.auth.currentUser();
    if (!user) return;
    try {
      await this.apptService.createBooking({
        patientId: user.id,
        patientName: this.i18n.pick(user.name),
        patientPhone: user.phone,
        clinicId: this.clinic.id,
        doctorId: this.selectedDoctorId(),
        date: this.selectedDate(),
        time: this.selectedTime(),
        visitType: this.visitType(),
        reasonForVisit: this.reasonForVisit,
        paymentMethod: this.paymentMethod,
        bookingSource: this.preselectedDoctorId ? 'patient_by_doctor' : 'patient_by_clinic',
        pendingAttachments: this.pendingAttachments()
      });
      this.toast.success(this.i18n.t('book.bookingSuccess'));
      this.booked.emit();
    } catch {
      this.toast.error(
        this.i18n.lang() === 'ar' ? 'تعذر تأكيد الحجز، ربما الموعد محجوز' : 'Slot no longer available'
      );
    }
  }
}
