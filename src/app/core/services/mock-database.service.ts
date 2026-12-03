import { Injectable, inject, signal } from '@angular/core';
import {
  Appointment,
  Clinic,
  DoctorProfile,
  DoctorReview,
  DoctorScheduleConfig,
  MedicalAttachment,
  Prescription,
  Specialty,
  UserAccount
} from '../models';
import { StorageService } from './storage.service';

export interface MockDbState {
  users: UserAccount[];
  specialties: Specialty[];
  clinics: Clinic[];
  doctors: DoctorProfile[];
  schedules: DoctorScheduleConfig[];
  appointments: Appointment[];
  prescriptions: Prescription[];
  attachments: MedicalAttachment[];
  reviews: DoctorReview[];
}

function formatYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function makeSampleSvgDataUrl(title: string, subtitle: string, bg: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
    <rect width="600" height="400" fill="${bg}"/>
    <rect x="24" y="24" width="552" height="352" rx="16" fill="none" stroke="${accent}" stroke-width="3" stroke-dasharray="8 6"/>
    <circle cx="300" cy="175" r="72" fill="none" stroke="${accent}" stroke-width="4" opacity="0.7"/>
    <path d="M265 175 L335 175 M300 140 L300 210" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
    <text x="300" y="285" font-family="sans-serif" font-size="22" font-weight="bold" fill="${accent}" text-anchor="middle">${title}</text>
    <text x="300" y="318" font-family="sans-serif" font-size="15" fill="#94a3b8" text-anchor="middle">${subtitle}</text>
  </svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

@Injectable({ providedIn: 'root' })
export class MockDatabaseService {
  private readonly storage = inject(StorageService);
  private readonly STORAGE_KEY = 'db_state_v2';
  readonly state = signal<MockDbState>(this.loadOrSeed());

  private loadOrSeed(): MockDbState {
    const existing = this.storage.get<MockDbState | null>(this.STORAGE_KEY, null);
    if (existing && existing.clinics?.length) {
      return existing;
    }
    const seeded = this.buildSeedData();
    this.storage.set(this.STORAGE_KEY, seeded);
    return seeded;
  }

  commit(updater: (prev: MockDbState) => MockDbState): void {
    const next = updater(this.state());
    this.state.set(next);
    this.storage.set(this.STORAGE_KEY, next);
  }

  resetDemo(): void {
    const fresh = this.buildSeedData();
    this.state.set(fresh);
    this.storage.set(this.STORAGE_KEY, fresh);
  }

  private buildSeedData(): MockDbState {
    const now = new Date();
    const todayStr = formatYmd(now);
    const tomorrowStr = formatYmd(addDays(now, 1));
    const dayAfterStr = formatYmd(addDays(now, 2));
    const threeDaysStr = formatYmd(addDays(now, 3));
    const yesterdayStr = formatYmd(addDays(now, -2));
    const lastWeekStr = formatYmd(addDays(now, -7));

    // Near-term time (~65 min from now) to demonstrate the 2-hour lock rule cleanly
    const soonDate = new Date(now.getTime() + 65 * 60 * 1000);
    const soonDateStr = formatYmd(soonDate);
    const soonTimeStr = `${String(soonDate.getHours()).padStart(2, '0')}:${soonDate.getMinutes() >= 30 ? '30' : '00'}`;

    const sampleHistoryReportUrl = makeSampleSvgDataUrl(
      'Previous ECG & Blood Pressure Log',
      'Patient Medical History Record - 2025',
      '#f8fafc',
      '#0284c7'
    );

    const specialties: Specialty[] = [
      { id: 'spec_cardio', name: { ar: 'أمراض القلب والأوعية', en: 'Cardiology' }, icon: 'heart' },
      { id: 'spec_derma', name: { ar: 'الأمراض الجلدية والتجميل', en: 'Dermatology' }, icon: 'sparkles' },
      { id: 'spec_ortho', name: { ar: 'جراحة العظام والمفاصل', en: 'Orthopedics' }, icon: 'bone' },
      { id: 'spec_peds', name: { ar: 'طب الأطفال وحديثي الولادة', en: 'Pediatrics' }, icon: 'baby' },
      { id: 'spec_internal', name: { ar: 'الباطنة والجهاز الهضمي', en: 'Internal Medicine' }, icon: 'stethoscope' },
      { id: 'spec_dental', name: { ar: 'طب وجراحة الأسنان', en: 'Dentistry' }, icon: 'smile' }
    ];

    const users: UserAccount[] = [
      {
        id: 'u_patient_1',
        name: { ar: 'كريم محمود السيد', en: 'Kareem Mahmoud' },
        email: 'patient@clinic.com',
        phone: '01012345678',
        password: '123456',
        role: 'patient',
        medicalHistoryText:
          'ارتفاع بسيط في ضغط الدم منذ عامين (يتناول Concor 5mg). لا توجد حساسية دوائية معروفة. عملية زائدة دودية سابقة 2019.',
        medicalHistoryFiles: [
          {
            id: 'mh_1',
            title: 'تقرير رسم قلب سابق وتاريخ الضغط',
            fileName: 'previous-ecg-history.svg',
            mimeType: 'image/svg+xml',
            fileSizeBytes: 18420,
            dataUrl: sampleHistoryReportUrl,
            uploadedAt: lastWeekStr
          }
        ],
        isActive: true,
        createdAt: lastWeekStr
      },
      {
        id: 'u_patient_2',
        name: { ar: 'نورا حسام الدين', en: 'Noura Hossam' },
        email: 'noura@clinic.com',
        phone: '01122334455',
        password: '123456',
        role: 'patient',
        medicalHistoryText: 'حساسية موسمية بالصدر.',
        medicalHistoryFiles: [],
        isActive: true,
        createdAt: lastWeekStr
      },
      {
        id: 'u_priv_doc_1',
        name: { ar: 'د. أحمد المصري', en: 'Dr. Ahmed El-Masry' },
        email: 'private.doc@clinic.com',
        phone: '01099887766',
        password: '123456',
        role: 'private_doctor',
        clinicId: 'clinic_priv_1',
        doctorId: 'doc_1',
        isActive: true,
        createdAt: lastWeekStr
      },
      {
        id: 'u_priv_doc_2',
        name: { ar: 'د. سارة نبيل', en: 'Dr. Sara Nabil' },
        email: 'sara.doc@clinic.com',
        phone: '01055443322',
        password: '123456',
        role: 'private_doctor',
        clinicId: 'clinic_priv_2',
        doctorId: 'doc_2',
        isActive: true,
        createdAt: lastWeekStr
      },
      {
        id: 'u_grp_admin_1',
        name: { ar: 'أ. طارق منصور (مدير المركز)', en: 'Tarek Mansour (Center Admin)' },
        email: 'admin@shifa.com',
        phone: '01200001111',
        password: '123456',
        role: 'clinic_admin',
        clinicId: 'clinic_group_1',
        isActive: true,
        createdAt: lastWeekStr
      },
      {
        id: 'u_grp_doc_1',
        name: { ar: 'د. عمر الشاذلي', en: 'Dr. Omar El-Shazly' },
        email: 'omar.doc@shifa.com',
        phone: '01234567890',
        password: '123456',
        role: 'clinic_doctor',
        clinicId: 'clinic_group_1',
        doctorId: 'doc_3',
        isActive: true,
        createdAt: lastWeekStr
      },
      {
        id: 'u_grp_doc_2',
        name: { ar: 'د. ليلى عبد الرحمن', en: 'Dr. Laila Abdelrahman' },
        email: 'laila.doc@shifa.com',
        phone: '01234567891',
        password: '123456',
        role: 'clinic_doctor',
        clinicId: 'clinic_group_1',
        doctorId: 'doc_4',
        isActive: true,
        createdAt: lastWeekStr
      },
      {
        id: 'u_grp_doc_3',
        name: { ar: 'د. يوسف قنديل', en: 'Dr. Youssef Kandil' },
        email: 'youssef.doc@shifa.com',
        phone: '01234567892',
        password: '123456',
        role: 'clinic_doctor',
        clinicId: 'clinic_group_1',
        doctorId: 'doc_5',
        isActive: true,
        createdAt: lastWeekStr
      },
      {
        id: 'u_rec_1',
        name: { ar: 'منى عادل (استقبال)', en: 'Mona Adel (Reception)' },
        email: 'reception@shifa.com',
        phone: '01511223344',
        password: '123456',
        role: 'receptionist',
        clinicId: 'clinic_group_1',
        permissions: [
          'view_appointments',
          'create_walkin_booking',
          'checkin_patient',
          'collect_payment',
          'view_patient_contact',
          'manage_queue'
        ],
        isActive: true,
        createdAt: lastWeekStr
      },
      {
        id: 'u_rec_priv',
        name: { ar: 'هدى سالم (استقبال عيادة خاصة)', en: 'Hoda Salem (Private Reception)' },
        email: 'reception.priv@clinic.com',
        phone: '01599887766',
        password: '123456',
        role: 'receptionist',
        clinicId: 'clinic_priv_1',
        permissions: ['view_appointments', 'checkin_patient', 'collect_payment'],
        isActive: true,
        createdAt: lastWeekStr
      }
    ];

    const clinics: Clinic[] = [
      {
        id: 'clinic_priv_1',
        mode: 'private',
        name: { ar: 'عيادة د. أحمد المصري للقلب', en: 'Dr. Ahmed El-Masry Heart Clinic' },
        description: {
          ar: 'عيادة خاصة متخصصة في تشخيص وعلاج أمراض القلب، رسم القلب والإيكو، ومتابعة ضغط الدم.',
          en: 'Private cardiology clinic specializing in ECG, Echocardiography, and hypertension management.'
        },
        city: { ar: 'القاهرة - المهندسين', en: 'Cairo - Mohandessin' },
        address: { ar: '45 شارع جامعة الدول العربية - الدور الثالث', en: '45 Gameat El-Dowal St, 3rd Floor' },
        phone: '01099887766',
        logoColor: 'from-teal-500 to-emerald-600',
        rating: 4.9,
        reviewCount: 2,
        acceptsOnlinePayment: true,
        acceptsClinicPayment: true,
        ownerUserId: 'u_priv_doc_1',
        specialtyIds: ['spec_cardio'],
        createdAt: lastWeekStr
      },
      {
        id: 'clinic_priv_2',
        mode: 'private',
        name: { ar: 'عيادة د. سارة نبيل للجلدية والليزر', en: 'Dr. Sara Nabil Dermatology & Laser' },
        description: {
          ar: 'عيادة خاصة متكاملة للأمراض الجلدية والعناية بالبشرة والشعر بأحدث الأجهزة.',
          en: 'Specialized private dermatology, hair care, and modern laser treatment clinic.'
        },
        city: { ar: 'القاهرة - مدينة نصر', en: 'Cairo - Nasr City' },
        address: { ar: '18 شارع عباس العقاد - برج الأطباء', en: '18 Abbas El-Akkad St, Doctors Tower' },
        phone: '01055443322',
        logoColor: 'from-rose-500 to-pink-600',
        rating: 4.8,
        reviewCount: 1,
        acceptsOnlinePayment: true,
        acceptsClinicPayment: true,
        ownerUserId: 'u_priv_doc_2',
        specialtyIds: ['spec_derma'],
        createdAt: lastWeekStr
      },
      {
        id: 'clinic_group_1',
        mode: 'group',
        name: { ar: 'مجموعة عيادات الشفاء التخصصية', en: 'Al-Shifa Polyclinic & Medical Group' },
        description: {
          ar: 'مركز طبي متكامل يضم نخبة من الاستشاريين في العظام والأطفال والباطنة مع نظام حجز واستقبال ذكي.',
          en: 'Multi-specialty medical group featuring senior consultants in Orthopedics, Pediatrics, and Internal Medicine.'
        },
        city: { ar: 'القاهرة - التجمع الخامس', en: 'New Cairo - 5th Settlement' },
        address: { ar: 'ميديكال بارك بريميير - مبنى B', en: 'Medical Park Premier, Building B' },
        phone: '19888',
        logoColor: 'from-sky-500 to-indigo-600',
        rating: 4.9,
        reviewCount: 2,
        acceptsOnlinePayment: true,
        acceptsClinicPayment: true,
        ownerUserId: 'u_grp_admin_1',
        specialtyIds: ['spec_ortho', 'spec_peds', 'spec_internal'],
        createdAt: lastWeekStr
      }
    ];

    const doctors: DoctorProfile[] = [
      {
        id: 'doc_1',
        userId: 'u_priv_doc_1',
        clinicId: 'clinic_priv_1',
        mode: 'private',
        name: { ar: 'د. أحمد المصري', en: 'Dr. Ahmed El-Masry' },
        title: { ar: 'استشاري أمراض القلب والقسطرة', en: 'Cardiology & Catheterization Consultant' },
        bio: {
          ar: 'خبرة أكثر من 15 عاماً في تشخيص أمراض الشرايين التاجية، رسم القلب بالمجهود، ومتابعة حالات الضغط المزمن.',
          en: '15+ years of clinical experience in coronary artery disease, stress ECG, and chronic hypertension care.'
        },
        specialtyId: 'spec_cardio',
        consultationFee: 450,
        currency: 'EGP',
        experienceYears: 15,
        rating: 4.9,
        reviewCount: 2,
        avatarColor: 'bg-teal-600',
        qualifications: [
          { ar: 'دكتوراه أمراض القلب - جامعة القاهرة', en: 'PhD in Cardiology - Cairo University' },
          { ar: 'زميل الجمعية الأوروبية لأمراض القلب', en: 'Fellow of the European Society of Cardiology' }
        ],
        languages: ['العربية', 'English'],
        acceptsOnlinePayment: true,
        acceptsClinicPayment: true
      },
      {
        id: 'doc_2',
        userId: 'u_priv_doc_2',
        clinicId: 'clinic_priv_2',
        mode: 'private',
        name: { ar: 'د. سارة نبيل', en: 'Dr. Sara Nabil' },
        title: { ar: 'استشاري الأمراض الجلدية والتجميل', en: 'Dermatology & Aesthetic Consultant' },
        bio: {
          ar: 'متخصصة في علاج أمراض الجلدية المزمنة، الحساسية، تساقط الشعر، وتقنيات الليزر الحديثة.',
          en: 'Specialist in chronic dermatological disorders, allergies, hair loss, and modern laser therapy.'
        },
        specialtyId: 'spec_derma',
        consultationFee: 350,
        currency: 'EGP',
        experienceYears: 11,
        rating: 4.8,
        reviewCount: 1,
        avatarColor: 'bg-rose-600',
        qualifications: [
          { ar: 'ماجستير ودكتوراه الجلدية - عين شمس', en: 'MSc & MD Dermatology - Ain Shams Univ.' }
        ],
        languages: ['العربية', 'English'],
        acceptsOnlinePayment: true,
        acceptsClinicPayment: true
      },
      {
        id: 'doc_3',
        userId: 'u_grp_doc_1',
        clinicId: 'clinic_group_1',
        mode: 'group',
        name: { ar: 'د. عمر الشاذلي', en: 'Dr. Omar El-Shazly' },
        title: { ar: 'استشاري جراحة العظام والمفاصل', en: 'Orthopedics & Joint Surgery Consultant' },
        bio: {
          ar: 'استشاري إصابات الملاعب، مناظير الركبة، وآلام العمود الفقري والمفاصل.',
          en: 'Consultant in sports injuries, knee arthroscopy, and spine & joint rehabilitation.'
        },
        specialtyId: 'spec_ortho',
        consultationFee: 400,
        currency: 'EGP',
        experienceYears: 14,
        rating: 4.9,
        reviewCount: 1,
        avatarColor: 'bg-sky-600',
        qualifications: [
          { ar: 'زمالة جراحة العظام - ألمانيا', en: 'Orthopedic Surgery Fellowship - Germany' }
        ],
        languages: ['العربية', 'English'],
        acceptsOnlinePayment: true,
        acceptsClinicPayment: true
      },
      {
        id: 'doc_4',
        userId: 'u_grp_doc_2',
        clinicId: 'clinic_group_1',
        mode: 'group',
        name: { ar: 'د. ليلى عبد الرحمن', en: 'Dr. Laila Abdelrahman' },
        title: { ar: 'أخصائي طب الأطفال وحديثي الولادة', en: 'Pediatrics & Neonatology Specialist' },
        bio: {
          ar: 'رعاية شاملة للأطفال، متابعة النمو والتغذية، التطعيمات، وحالات حساسية الصدر.',
          en: 'Comprehensive pediatric care, growth & nutrition follow-up, vaccinations, and pediatric asthma.'
        },
        specialtyId: 'spec_peds',
        consultationFee: 300,
        currency: 'EGP',
        experienceYears: 9,
        rating: 4.9,
        reviewCount: 1,
        avatarColor: 'bg-indigo-600',
        qualifications: [
          { ar: 'ماجستير طب الأطفال - جامعة الإسكندرية', en: 'MSc Pediatrics - Alexandria University' }
        ],
        languages: ['العربية', 'English'],
        acceptsOnlinePayment: true,
        acceptsClinicPayment: true
      },
      {
        id: 'doc_5',
        userId: 'u_grp_doc_3',
        clinicId: 'clinic_group_1',
        mode: 'group',
        name: { ar: 'د. يوسف قنديل', en: 'Dr. Youssef Kandil' },
        title: { ar: 'استشاري الباطنة والغدد الصماء', en: 'Internal Medicine & Endocrinology Consultant' },
        bio: {
          ar: 'متابعة أمراض السكري، الغدة الدرقية، واضطرابات الجهاز الهضمي والكبد.',
          en: 'Diabetes management, thyroid disorders, and gastrointestinal care.'
        },
        specialtyId: 'spec_internal',
        consultationFee: 350,
        currency: 'EGP',
        experienceYears: 12,
        rating: 4.7,
        reviewCount: 0,
        avatarColor: 'bg-amber-600',
        qualifications: [
          { ar: 'دكتوراه الباطنة العامة - القصر العيني', en: 'MD Internal Medicine - Kasr Al-Ainy' }
        ],
        languages: ['العربية', 'English'],
        acceptsOnlinePayment: true,
        acceptsClinicPayment: true
      }
    ];

    // Fixed weekly days (e.g., Sat & Tue open by default + other days configurable)
    const defaultWeekly = [
      { dayOfWeek: 0, isOpen: true, startTime: '10:00', endTime: '18:00', breakStart: '14:00', breakEnd: '15:00' },
      { dayOfWeek: 1, isOpen: false, startTime: '10:00', endTime: '18:00' },
      { dayOfWeek: 2, isOpen: true, startTime: '11:00', endTime: '19:00', breakStart: '14:30', breakEnd: '15:30' },
      { dayOfWeek: 3, isOpen: false, startTime: '10:00', endTime: '18:00' },
      { dayOfWeek: 4, isOpen: true, startTime: '10:00', endTime: '17:00' },
      { dayOfWeek: 5, isOpen: false, startTime: '12:00', endTime: '17:00' },
      { dayOfWeek: 6, isOpen: true, startTime: '10:00', endTime: '16:00' }
    ];

    const schedules: DoctorScheduleConfig[] = doctors.map((d, idx) => ({
      doctorId: d.id,
      slotDurationMinutes: 30,
      weeklyDays: defaultWeekly.map((day) => ({ ...day })),
      variableDates:
        idx === 0
          ? [
              {
                id: 'var_1',
                date: tomorrowStr,
                startTime: '11:00',
                endTime: '20:00',
                note: 'عيادة مسائية إضافية (ميعاد متغير)'
              },
              {
                id: 'var_2',
                date: threeDaysStr,
                startTime: '16:00',
                endTime: '21:00',
                note: 'فترة مسائية خاصة'
              }
            ]
          : [
              {
                id: `var_doc_${idx}`,
                date: tomorrowStr,
                startTime: '10:00',
                endTime: '18:00',
                note: 'ميعاد متاح غداً'
              }
            ],
      blockedDates: [],
      policy: {
        minHoursBeforeCancel: 2,
        minHoursBeforeReschedule: 2,
        allowPatientReschedule: true
      }
    }));

    const sampleXrayUrl = makeSampleSvgDataUrl(
      'Chest X-Ray (PA View)',
      'Uploaded by Kareem Mahmoud - Normal Cardiac Silhouette',
      '#0f172a',
      '#38bdf8'
    );

    const sampleRxImageUrl = makeSampleSvgDataUrl(
      'Dr. Ahmed El-Masry - Digital Rx',
      'Concor 5mg (1x1) | Lipitor 20mg (Night) | Follow-up in 14 days',
      '#f8fafc',
      '#0f766e'
    );

    const attachments: MedicalAttachment[] = [
      {
        id: 'att_1',
        patientId: 'u_patient_1',
        appointmentId: 'appt_1',
        doctorId: 'doc_1',
        uploadedByRole: 'patient',
        category: 'xray',
        title: 'أشعة على الصدر (Chest X-Ray)',
        fileName: 'chest-xray-kareem.svg',
        mimeType: 'image/svg+xml',
        fileSizeBytes: 24580,
        dataUrl: sampleXrayUrl,
        notes: 'أشعة حديثة قبل زيارة المتابعة',
        uploadedAt: now.toISOString()
      }
    ];

    const prescriptions: Prescription[] = [
      {
        id: 'rx_1',
        appointmentId: 'appt_past_1',
        patientId: 'u_patient_1',
        patientName: 'كريم محمود السيد',
        doctorId: 'doc_1',
        doctorName: { ar: 'د. أحمد المصري', en: 'Dr. Ahmed El-Masry' },
        clinicName: { ar: 'عيادة د. أحمد المصري للقلب', en: 'Dr. Ahmed El-Masry Heart Clinic' },
        format: 'text',
        diagnosis: 'ارتفاع بسيط في ضغط الدم - حالة مستقرة',
        medications: [
          {
            name: 'Concor 5 mg',
            dosage: 'قرص واحد',
            frequency: 'مرة يومياً صباحاً',
            duration: '30 يوم',
            instructions: 'قبل أو بعد الإفطار'
          },
          {
            name: 'Aspocid 75 mg',
            dosage: 'قرص واحد',
            frequency: 'مرة بعد الغداء',
            duration: '30 يوم'
          }
        ],
        generalInstructions: 'تقليل الملح في الطعام، قياس الضغط مرتين أسبوعياً، وشرب مياه كافية.',
        issuedAt: yesterdayStr
      },
      {
        id: 'rx_2',
        appointmentId: 'appt_past_2',
        patientId: 'u_patient_1',
        patientName: 'كريم محمود السيد',
        doctorId: 'doc_3',
        doctorName: { ar: 'د. عمر الشاذلي', en: 'Dr. Omar El-Shazly' },
        clinicName: { ar: 'مجموعة عيادات الشفاء التخصصية', en: 'Al-Shifa Polyclinic & Medical Group' },
        format: 'image',
        diagnosis: 'التهاب خفيف بأربطة الركبة',
        medications: [],
        generalInstructions: 'كمادات ثلج 15 دقيقة مرتين يومياً مع راحة لمدة أسبوع.',
        fileUrl: sampleRxImageUrl,
        fileName: 'rx-orthopedics-scan.svg',
        mimeType: 'image/svg+xml',
        issuedAt: lastWeekStr
      }
    ];

    const reviews: DoctorReview[] = [
      {
        id: 'rev_1',
        doctorId: 'doc_1',
        appointmentId: 'appt_past_1',
        patientId: 'u_patient_1',
        patientName: 'كريم محمود السيد',
        rating: 5,
        comment: 'دكتور ممتاز جداً ومستمع جيد وبيشرح الحالة بالتفصيل، العيادة منظمة والميعاد مضبوط.',
        createdAt: yesterdayStr
      },
      {
        id: 'rev_2',
        doctorId: 'doc_1',
        appointmentId: 'appt_seed_rev',
        patientId: 'u_patient_2',
        patientName: 'نورا حسام الدين',
        rating: 5,
        comment: 'تشخيص دقيق واهتمام رائع بالمريض ومتابعة مستمرة بعد الكشف.',
        createdAt: lastWeekStr
      },
      {
        id: 'rev_3',
        doctorId: 'doc_3',
        appointmentId: 'appt_past_2',
        patientId: 'u_patient_1',
        patientName: 'كريم محمود السيد',
        rating: 5,
        comment: 'استشاري متمكن جداً في إصابات الملاعب، العلاج جاب نتيجة سريعة.',
        createdAt: lastWeekStr
      }
    ];

    const appointments: Appointment[] = [
      {
        id: 'appt_1',
        bookingCode: 'MC-1042',
        patientId: 'u_patient_1',
        patientName: 'كريم محمود السيد',
        patientPhone: '01012345678',
        clinicId: 'clinic_priv_1',
        clinicName: clinics[0].name,
        doctorId: 'doc_1',
        doctorName: doctors[0].name,
        doctorTitle: doctors[0].title,
        specialtyName: specialties[0].name,
        date: tomorrowStr,
        time: '11:30',
        durationMinutes: 30,
        status: 'confirmed',
        bookingSource: 'patient_by_doctor',
        reasonForVisit: 'متابعة ضغط الدم وعرض أشعة الصدر',
        fee: 450,
        currency: 'EGP',
        paymentMethod: 'online_card',
        paymentStatus: 'paid',
        paymentRef: 'TXN-884120',
        attachmentIds: ['att_1'],
        queueNumber: 4,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: 'appt_2',
        bookingCode: 'MC-1043',
        patientId: 'u_patient_1',
        patientName: 'كريم محمود السيد',
        patientPhone: '01012345678',
        clinicId: 'clinic_group_1',
        clinicName: clinics[2].name,
        doctorId: 'doc_3',
        doctorName: doctors[2].name,
        doctorTitle: doctors[2].title,
        specialtyName: specialties[2].name,
        date: soonDateStr,
        time: soonTimeStr,
        durationMinutes: 30,
        status: 'confirmed',
        bookingSource: 'patient_by_clinic',
        reasonForVisit: 'ألم مفاجئ في الركبة اليمنى (حجز قريب لتجربة شرط الساعتين)',
        fee: 400,
        currency: 'EGP',
        paymentMethod: 'clinic_cash',
        paymentStatus: 'pending',
        attachmentIds: [],
        queueNumber: 2,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: 'appt_3',
        bookingCode: 'MC-1044',
        patientId: 'u_patient_2',
        patientName: 'نورا حسام الدين',
        patientPhone: '01122334455',
        clinicId: 'clinic_group_1',
        clinicName: clinics[2].name,
        doctorId: 'doc_4',
        doctorName: doctors[3].name,
        doctorTitle: doctors[3].title,
        specialtyName: specialties[3].name,
        date: todayStr,
        time: '16:00',
        durationMinutes: 30,
        status: 'checked_in',
        bookingSource: 'receptionist_walkin',
        reasonForVisit: 'كشف أطفال - حرارة وسعال خفيف',
        fee: 300,
        currency: 'EGP',
        paymentMethod: 'clinic_cash',
        paymentStatus: 'paid',
        paymentRef: 'CASH-309',
        attachmentIds: [],
        queueNumber: 1,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: 'appt_4',
        bookingCode: 'MC-1045',
        patientId: 'u_patient_2',
        patientName: 'نورا حسام الدين',
        patientPhone: '01122334455',
        clinicId: 'clinic_priv_1',
        clinicName: clinics[0].name,
        doctorId: 'doc_1',
        doctorName: doctors[0].name,
        doctorTitle: doctors[0].title,
        specialtyName: specialties[0].name,
        date: dayAfterStr,
        time: '13:00',
        durationMinutes: 30,
        status: 'confirmed',
        bookingSource: 'patient_by_doctor',
        reasonForVisit: 'فحص رسم قلب دوري',
        fee: 450,
        currency: 'EGP',
        paymentMethod: 'online_wallet',
        paymentStatus: 'paid',
        paymentRef: 'WALLET-5120',
        attachmentIds: [],
        queueNumber: 2,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: 'appt_past_1',
        bookingCode: 'MC-0981',
        patientId: 'u_patient_1',
        patientName: 'كريم محمود السيد',
        patientPhone: '01012345678',
        clinicId: 'clinic_priv_1',
        clinicName: clinics[0].name,
        doctorId: 'doc_1',
        doctorName: doctors[0].name,
        doctorTitle: doctors[0].title,
        specialtyName: specialties[0].name,
        date: yesterdayStr,
        time: '12:00',
        durationMinutes: 30,
        status: 'completed',
        bookingSource: 'patient_by_doctor',
        reasonForVisit: 'كشف قلب أول مرة وقياس ضغط',
        fee: 450,
        currency: 'EGP',
        paymentMethod: 'online_card',
        paymentStatus: 'paid',
        paymentRef: 'TXN-770122',
        attachmentIds: [],
        prescriptionId: 'rx_1',
        reviewId: 'rev_1',
        queueNumber: 3,
        createdAt: yesterdayStr,
        updatedAt: yesterdayStr
      },
      {
        id: 'appt_past_2',
        bookingCode: 'MC-0940',
        patientId: 'u_patient_1',
        patientName: 'كريم محمود السيد',
        patientPhone: '01012345678',
        clinicId: 'clinic_group_1',
        clinicName: clinics[2].name,
        doctorId: 'doc_3',
        doctorName: doctors[2].name,
        doctorTitle: doctors[2].title,
        specialtyName: specialties[2].name,
        date: lastWeekStr,
        time: '15:30',
        durationMinutes: 30,
        status: 'completed',
        bookingSource: 'patient_by_clinic',
        reasonForVisit: 'إصابة خفيفة أثناء التمرين',
        fee: 400,
        currency: 'EGP',
        paymentMethod: 'clinic_cash',
        paymentStatus: 'paid',
        paymentRef: 'CASH-198',
        attachmentIds: [],
        prescriptionId: 'rx_2',
        reviewId: 'rev_3',
        queueNumber: 5,
        createdAt: lastWeekStr,
        updatedAt: lastWeekStr
      }
    ];

    return {
      users,
      specialties,
      clinics,
      doctors,
      schedules,
      appointments,
      prescriptions,
      attachments,
      reviews
    };
  }
}
