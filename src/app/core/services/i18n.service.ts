import { Injectable, effect, signal } from '@angular/core';
import { LocalizedText } from '../models';
import { StorageService } from './storage.service';

export type Lang = 'ar' | 'en';

const DICTIONARY: Record<string, LocalizedText> = {
  // Brand & Global
  'app.name': { ar: 'ميدي كير كلينيك', en: 'MediCare Clinic' },
  'app.tagline': {
    ar: 'منصة حجز وإدارة العيادات والمراكز الطبية المتكاملة',
    en: 'Integrated Clinic & Medical Group Booking Platform'
  },
  'common.save': { ar: 'حفظ التغييرات', en: 'Save Changes' },
  'common.cancel': { ar: 'إلغاء', en: 'Cancel' },
  'common.close': { ar: 'إغلاق', en: 'Close' },
  'common.confirm': { ar: 'تأكيد', en: 'Confirm' },
  'common.search': { ar: 'بحث...', en: 'Search...' },
  'common.all': { ar: 'الكل', en: 'All' },
  'common.actions': { ar: 'الإجراءات', en: 'Actions' },
  'common.loading': { ar: 'جاري التحميل...', en: 'Loading...' },
  'common.resetDemo': { ar: 'إعادة ضبط البيانات التجريبية', en: 'Reset Demo Data' },
  'common.logout': { ar: 'تسجيل الخروج', en: 'Sign Out' },
  'common.currency': { ar: 'ج.م', en: 'EGP' },
  'common.minutes': { ar: 'دقيقة', en: 'min' },
  'common.yearsExp': { ar: 'سنة خبرة', en: 'yrs exp' },
  'common.hours': { ar: 'ساعات', en: 'hours' },
  'common.download': { ar: 'تحميل', en: 'Download' },
  'common.printPdf': { ar: 'طباعة / حفظ PDF', en: 'Print / Save PDF' },
  'common.view': { ar: 'عرض', en: 'View' },
  'common.delete': { ar: 'حذف', en: 'Delete' },
  'common.add': { ar: 'إضافة', en: 'Add' },
  'common.edit': { ar: 'تعديل', en: 'Edit' },
  'common.back': { ar: 'رجوع', en: 'Back' },
  'common.next': { ar: 'التالي', en: 'Next' },
  'common.noData': { ar: 'لا توجد بيانات متاحة حالياً', en: 'No data available yet' },

  // Roles
  'role.patient': { ar: 'مريض', en: 'Patient' },
  'role.private_doctor': { ar: 'دكتور (عيادة خاصة)', en: 'Private Doctor' },
  'role.clinic_doctor': { ar: 'دكتور (مجموعة طبية)', en: 'Group Doctor' },
  'role.clinic_admin': { ar: 'مدير مركز / مجموعة طبية', en: 'Medical Center Admin' },
  'role.receptionist': { ar: 'موظف استقبال', en: 'Receptionist' },

  // Clinic modes
  'mode.private': { ar: 'عيادة خاصة', en: 'Private Clinic' },
  'mode.group': { ar: 'مركز / مجموعة دكاترة', en: 'Medical Group' },

  // Auth Page
  'auth.loginTab': { ar: 'تسجيل الدخول', en: 'Sign In' },
  'auth.registerTab': { ar: 'إنشاء حساب جديد', en: 'Create Account' },
  'auth.welcomeTitle': { ar: 'مرحباً بك في منصة العيادات الذكية', en: 'Welcome to Smart Clinic Platform' },
  'auth.welcomeSub': {
    ar: 'سواء كنت مريضاً تبحث عن أفضل رعاية، أو طبيباً بعيادة خاصة، أو مركزاً طبياً متكاملاً بطاقم استقبال.',
    en: 'Whether you are a patient seeking care, a private practice doctor, or a multi-doctor medical group with front-desk staff.'
  },
  'auth.emailOrPhone': { ar: 'البريد الإلكتروني أو رقم الهاتف', en: 'Email or Phone Number' },
  'auth.password': { ar: 'كلمة المرور', en: 'Password' },
  'auth.signInBtn': { ar: 'دخول للنظام', en: 'Sign In' },
  'auth.quickDemoTitle': { ar: 'دخول سريع لتجربة كل الصلاحيات (Static Demo)', en: 'Quick One-Click Demo Access' },
  'auth.quickDemoHint': {
    ar: 'اختر أي حساب لتجربة الدورة الكاملة (المريض يحجز -> يظهر عند الدكتور والاستقبال)',
    en: 'Pick any persona to test the connected end-to-end workflow'
  },
  'auth.accountType': { ar: 'نوع الحساب', en: 'Account Type' },
  'auth.typePatient': { ar: 'حساب مريض', en: 'Patient Account' },
  'auth.typePrivateDoc': { ar: 'دكتور (عيادة خاصة)', en: 'Private Clinic Doctor' },
  'auth.typeGroupClinic': { ar: 'مركز طبي (مجموعة دكاترة)', en: 'Medical Group / Polyclinic' },
  'auth.fullNameAr': { ar: 'الاسم بالعربية', en: 'Full Name (Arabic)' },
  'auth.fullNameEn': { ar: 'الاسم بالإنجليزية', en: 'Full Name (English)' },
  'auth.phone': { ar: 'رقم الموبايل', en: 'Mobile Number' },
  'auth.email': { ar: 'البريد الإلكتروني', en: 'Email Address' },
  'auth.clinicNameAr': { ar: 'اسم العيادة / المركز بالعربية', en: 'Clinic / Center Name (AR)' },
  'auth.clinicNameEn': { ar: 'اسم العيادة / المركز بالإنجليزية', en: 'Clinic / Center Name (EN)' },
  'auth.specialty': { ar: 'التخصص الطبي', en: 'Medical Specialty' },
  'auth.cityAr': { ar: 'المدينة / المنطقة', en: 'City / District' },
  'auth.fee': { ar: 'سعر الكشف', en: 'Consultation Fee' },
  'auth.registerBtn': { ar: 'إنشاء الحساب والدخول', en: 'Create Account & Continue' },
  'auth.invalidCreds': { ar: 'بيانات الدخول غير صحيحة أو الحساب معطل', en: 'Invalid credentials or inactive account' },

  // Navigation
  'nav.explore': { ar: 'حجز عيادة أو دكتور', en: 'Book Clinic / Doctor' },
  'nav.myAppointments': { ar: 'حجوزاتي', en: 'My Appointments' },
  'nav.myRecords': { ar: 'الأشعة والتحاليل والروشتات', en: 'Scans, Labs & Rx' },
  'nav.myProfile': { ar: 'ملفي وتاريخي المرضي', en: 'Profile & Medical History' },
  'nav.docAppointments': { ar: 'الحجوزات والمرضى', en: 'Appointments' },
  'nav.docSchedule': { ar: 'المواعيد والسياسات', en: 'Schedule & Policy' },
  'nav.docProfile': { ar: 'البروفايل الشخصي', en: 'Doctor Profile' },
  'nav.clinicManage': { ar: 'إدارة المركز والاستقبال', en: 'Center & Staff' },
  'nav.receptionDesk': { ar: 'مكتب الاستقبال', en: 'Reception Desk' },

  // Patient Explore & Booking
  'explore.title': { ar: 'احجز موعدك الطبي بكل سهولة', en: 'Book Your Medical Appointment Easily' },
  'explore.subtitle': {
    ar: 'اختر الحجز مباشرة بالعيادة / المركز الطبي أو ابحث عن الدكتور المناسب لتخصصك',
    en: 'Choose to book by Clinic / Medical Center or directly by Doctor'
  },
  'explore.browseByDoctor': { ar: 'تصفح حسب الدكاترة', en: 'Browse by Doctor' },
  'explore.browseByClinic': { ar: 'تصفح حسب العيادات والمراكز', en: 'Browse by Clinic / Center' },
  'explore.filterSpecialty': { ar: 'كل التخصصات', en: 'All Specialties' },
  'explore.filterMode': { ar: 'النوع: الكل', en: 'Mode: All' },
  'explore.bookNow': { ar: 'احجز موعد', en: 'Book Appointment' },
  'explore.viewDoctors': { ar: 'اختر دكتور واحجز', en: 'Choose Doctor & Book' },
  'explore.doctorsCount': { ar: 'أطباء متاحين', en: 'Doctors Available' },

  // Booking Wizard
  'book.step1': { ar: '1. اختيار الطبيب', en: '1. Select Doctor' },
  'book.step2': { ar: '2. التاريخ والميعاد', en: '2. Date & Time' },
  'book.step3': { ar: '3. السبب والأشعة/التحاليل', en: '3. Reason & Scans/Labs' },
  'book.step4': { ar: '4. الدفع والتأكيد', en: '4. Payment & Confirm' },
  'book.selectDate': { ar: 'اختر اليوم', en: 'Select Date' },
  'book.availableSlots': { ar: 'المواعيد المتاحة', en: 'Available Time Slots' },
  'book.noSlots': { ar: 'لا توجد مواعيد متاحة في هذا اليوم (إجازة أو مكتمل)', en: 'No available slots on this day' },
  'book.reasonLabel': { ar: 'سبب الزيارة / الأعراض (اختياري)', en: 'Reason for Visit / Symptoms' },
  'book.reasonPlaceholder': { ar: 'مثال: متابعة دورية، ألم بالصدر، كشف جديد...', en: 'e.g. Routine checkup, consultation...' },
  'book.uploadMedical': { ar: 'رفع أشعة أو تحاليل مسبقاً للطبيب (اختياري)', en: 'Upload X-Rays or Lab Results for Doctor (Optional)' },
  'book.paymentMethod': { ar: 'طريقة الدفع', en: 'Payment Method' },
  'book.payOnlineCard': { ar: 'دفع أونلاين بالبطاقة البنكية', en: 'Pay Online (Credit / Debit Card)' },
  'book.payOnlineWallet': { ar: 'محفظة إلكترونية (فودافون كاش / انستاباي)', en: 'Mobile Wallet / InstaPay' },
  'book.payClinic': { ar: 'الدفع نقداً في العيادة عند الحضور', en: 'Pay Cash at the Clinic' },
  'book.cardNumber': { ar: 'رقم البطاقة (تجريبي)', en: 'Card Number (Demo)' },
  'book.walletNumber': { ar: 'رقم المحفظة', en: 'Wallet Mobile Number' },
  'book.confirmBooking': { ar: 'تأكيد الحجز الآن', en: 'Confirm Booking' },
  'book.bookingSuccess': { ar: 'تم تأكيد الحجز بنجاح! سيظهر فوراً لدى الطبيب والاستقبال.', en: 'Appointment confirmed! Now visible to the doctor & reception.' },

  // Appointments Status & Payment
  'status.pending': { ar: 'قيد الانتظار', en: 'Pending' },
  'status.confirmed': { ar: 'مؤكد', en: 'Confirmed' },
  'status.checked_in': { ar: 'تم الوصول للعيادة', en: 'Checked In' },
  'status.in_progress': { ar: 'داخل الكشف الآن', en: 'In Consultation' },
  'status.completed': { ar: 'مكتمل', en: 'Completed' },
  'status.cancelled': { ar: 'ملغي', en: 'Cancelled' },
  'payStatus.paid': { ar: 'مدفوع', en: 'Paid' },
  'payStatus.pending': { ar: 'الدفع عند الحضور', en: 'Unpaid (Pay at Clinic)' },
  'payStatus.refunded': { ar: 'تم الاسترداد', en: 'Refunded' },

  // Patient Appointments & Policy
  'appt.upcoming': { ar: 'الحجوزات القادمة (الجديدة)', en: 'Upcoming (New)' },
  'appt.past': { ar: 'الحجوزات السابقة (القديمة)', en: 'Past (History)' },
  'appt.reschedule': { ar: 'تغيير الموعد', en: 'Reschedule' },
  'appt.cancelBooking': { ar: 'إلغاء الحجز', en: 'Cancel Booking' },
  'appt.policyLocked': {
    ar: 'غير متاح الإلغاء/التعديل: متبقي أقل من الحد الأدنى المسموح قبل الموعد',
    en: 'Locked: Remaining time is below the minimum cancellation/reschedule window'
  },
  'appt.policyNote': { ar: 'سياسة الإلغاء والتعديل', en: 'Cancellation Policy' },
  'appt.cancelReason': { ar: 'سبب الإلغاء', en: 'Reason for cancellation' },
  'appt.viewRx': { ar: 'عرض الروشتة', en: 'View Prescription' },
  'appt.uploadScan': { ar: 'إرفاق أشعة / تحليل', en: 'Attach X-Ray / Lab' },
  'appt.attachedFiles': { ar: 'المرفقات الطبية', en: 'Medical Attachments' },

  // Doctor Views
  'doc.statsToday': { ar: 'حجوزات اليوم', en: 'Today Bookings' },
  'doc.statsUpcoming': { ar: 'حجوزات قادمة', en: 'Upcoming' },
  'doc.statsCompleted': { ar: 'كشوفات مكتملة', en: 'Completed' },
  'doc.statsRx': { ar: 'روشتات صادرة', en: 'Prescriptions Sent' },
  'doc.startVisit': { ar: 'بدء الكشف', en: 'Start Visit' },
  'doc.completeVisit': { ar: 'إنهاء الكشف', en: 'Complete Visit' },
  'doc.sendRx': { ar: 'إرسال روشتة', en: 'Send Prescription' },
  'doc.editRx': { ar: 'تعديل / عرض الروشتة', en: 'View / Sent Rx' },
  'doc.rxFormatText': { ar: 'روشتة نصية / أدوية', en: 'Text & Medications' },
  'doc.rxFormatImage': { ar: 'رفع صورة روشتة', en: 'Upload Image Rx' },
  'doc.rxFormatPdf': { ar: 'ملف PDF (رفع أو إنشاء)', en: 'PDF Rx (Upload or Generate)' },
  'doc.diagnosis': { ar: 'التشخيص المبدئي', en: 'Diagnosis' },
  'doc.medications': { ar: 'الأدوية والجرعات', en: 'Medications & Dosage' },
  'doc.addMedication': { ar: 'إضافة دواء', en: 'Add Medication' },
  'doc.generalNotes': { ar: 'تعليمات وإرشادات للمريض', en: 'General Instructions' },
  'doc.sendRxBtn': { ar: 'إرسال الروشتة للمريض', en: 'Send Prescription to Patient' },

  // Schedule
  'sched.slotDuration': { ar: 'مدة الكشف للمريض الواحد', en: 'Appointment Slot Duration' },
  'sched.policyHours': { ar: 'الحد الأدنى للإلغاء/التعديل قبل الموعد (بالساعات)', en: 'Min Hours Before Cancel/Reschedule' },
  'sched.weeklyHours': { ar: 'جدول العمل الأسبوعي', en: 'Weekly Working Hours' },
  'sched.blockedDates': { ar: 'تواريخ الإجازات المغلقة', en: 'Blocked / Holiday Dates' },

  // Receptionist & Permissions
  'perm.view_appointments': { ar: 'عرض جدول الحجوزات', en: 'View Appointments List' },
  'perm.create_walkin_booking': { ar: 'إضافة حجز حضوري / تليفوني', en: 'Create Walk-in / Phone Booking' },
  'perm.checkin_patient': { ar: 'تأكيد وصول المريض (Check-in)', en: 'Check-in Arrived Patients' },
  'perm.cancel_reschedule': { ar: 'إلغاء أو تعديل المواعيد', en: 'Cancel / Reschedule Appointments' },
  'perm.collect_payment': { ar: 'تحصيل الدفع النقدي بالعيادة', en: 'Collect In-Clinic Cash Payment' },
  'perm.view_patient_contact': { ar: 'عرض رقم هاتف المريض', en: 'View Patient Contact Info' },
  'perm.manage_queue': { ar: 'إدارة طابور الانتظار', en: 'Manage Waiting Queue' },
  'rec.noPermission': { ar: 'ليس لديك صلاحية لهذا الإجراء (تواصل مع مدير العيادة)', en: 'Action restricted by clinic admin permissions' },
  'rec.walkinBtn': { ar: 'حجز مريض جديد (استقبال)', en: 'New Walk-in Booking' },
  'rec.collectCash': { ar: 'تحصيل الكشف نقداً', en: 'Collect Cash' },
  'rec.checkIn': { ar: 'تسجيل حضور', en: 'Check In' },

  // Attachments
  'att.xray': { ar: 'أشعة', en: 'X-Ray / Scan' },
  'att.lab': { ar: 'تحاليل معملية', en: 'Lab Test' },
  'att.report': { ar: 'تقرير طبي', en: 'Medical Report' },
  'att.uploadTitle': { ar: 'رفع ملف طبي (صورة أو PDF)', en: 'Upload Medical File (Image or PDF)' },
  'att.uploadMultiTitle': { ar: 'رفع ملفات (أشعة / تحاليل معاً)', en: 'Upload Files (Scans / Labs)' },
  'att.titlePlaceholder': { ar: 'مثال: أشعة على الصدر أو تحليل CBC', en: 'e.g. Chest X-Ray or CBC Lab' },

  // Medical History
  'medHistory.title': { ar: 'التاريخ المرضي (أمراض مزمنة / حساسية / عمليات)', en: 'Medical History (Chronic / Allergies / Surgeries)' },
  'medHistory.placeholder': { ar: 'اكتب أي أمراض مزمنة أو حساسية أو أدوية حالية ليراها الطبيب عند الحجز...', en: 'Describe any chronic conditions, allergies, or medications...' },
  'medHistory.uploadHint': { ar: 'أو ارفع صور تقارير/تحاليل سابقة:', en: 'Or upload previous medical reports/images:' },
  'medHistory.uploadBtn': { ar: 'رفع صور التاريخ المرضي', en: 'Upload History Files' },
  'medHistory.viewPatientHistory': { ar: 'التاريخ المرضي للمريض', en: 'Patient Medical History' },

  // Schedule & Booking extras
  'book.onlyAvailableDates': { ar: 'متاح الحجز في الأيام المفتوحة لدى الطبيب فقط', en: 'Only doctor available dates are selectable' },
  'sched.fixedDays': { ar: 'المواعيد الأسبوعية الثابتة (تتكرر كل أسبوع)', en: 'Fixed Weekly Recurring Days' },
  'sched.variableDates': { ar: 'المواعيد المتغيرة (تواريخ محددة - إضافة / تعديل / حذف)', en: 'Variable / Custom Dates (Add / Edit / Delete)' },
  'doc.attachWithRx': { ar: 'إرفاق أشعة أو تحاليل مع الروشتة (اختياري - متعدد)', en: 'Attach X-Rays or Labs with Prescription (Optional)' },

  // Reviews & Feedback
  'review.reviewsCount': { ar: 'تقييم', en: 'reviews' },
  'review.patientFeedback': { ar: 'تقييمات وآراء المرضى', en: 'Patient Reviews & Feedback' },
  'review.noReviewsYet': { ar: 'لا توجد تقييمات بعد لهذا الطبيب', en: 'No reviews yet for this doctor' },
  'review.viewProfile': { ar: 'البروفايل والتقييمات', en: 'Profile & Reviews' },
  'review.rateDoctor': { ar: 'تقييم الطبيب بعد الكشف', en: 'Rate & Review Doctor' },
  'review.commentPlaceholder': { ar: 'اكتب تجربتك ورأيك في الكشف والطبيب...', en: 'Share your feedback about this visit...' },
  'review.submitBtn': { ar: 'إرسال التقييم', en: 'Submit Feedback' }
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>('ar');

  constructor(private readonly storage: StorageService) {
    const saved = this.storage.get<Lang>('lang', 'ar');
    this.lang.set(saved === 'en' ? 'en' : 'ar');

    effect(() => {
      const current = this.lang();
      this.storage.set('lang', current);
      if (typeof document !== 'undefined') {
        document.documentElement.lang = current;
        document.documentElement.dir = current === 'ar' ? 'rtl' : 'ltr';
      }
    });
  }

  toggle(): void {
    this.lang.update((l) => (l === 'ar' ? 'en' : 'ar'));
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
  }

  t(key: string): string {
    const entry = DICTIONARY[key];
    if (!entry) return key;
    return entry[this.lang()];
  }

  pick(text?: LocalizedText | null): string {
    if (!text) return '';
    return text[this.lang()] || text.ar || text.en;
  }
}
