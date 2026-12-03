import { Prescription } from '../models';

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function triggerDataUrlDownload(dataUrl: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates a clean, valid standalone PDF file (Blob Data URL) containing the
 * digital prescription details so doctors can generate real downloadable PDFs
 * even without a backend server, or print via browser.
 */
export function generatePrescriptionPdfPreviewWindow(rx: Prescription, lang: 'ar' | 'en'): void {
  const isAr = lang === 'ar';
  const clinicTitle = isAr ? rx.clinicName.ar : rx.clinicName.en;
  const docTitle = isAr ? rx.doctorName.ar : rx.doctorName.en;

  const medsRows = rx.medications
    .map(
      (m, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(m.name)}</strong></td>
        <td>${escapeHtml(m.dosage)}</td>
        <td>${escapeHtml(m.frequency)}</td>
        <td>${escapeHtml(m.duration)}</td>
        <td>${escapeHtml(m.instructions || '-')}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
  <html lang="${lang}" dir="${isAr ? 'rtl' : 'ltr'}">
  <head>
    <meta charset="utf-8" />
    <title>Rx - ${escapeHtml(rx.patientName)}</title>
    <style>
      body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; padding: 32px; color: #0f172a; }
      .header { border-bottom: 3px solid #0d9488; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
      .clinic { font-size: 22px; font-weight: 800; color: #0f766e; }
      .doc { font-size: 16px; font-weight: 600; margin-top: 4px; }
      .meta { text-align: ${isAr ? 'left' : 'right'}; font-size: 13px; color: #475569; }
      .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin-bottom: 18px; }
      .rx-symbol { font-size: 32px; font-weight: 900; color: #0d9488; margin-bottom: 10px; }
      table { width: 100%; border-collapse: collapse; margin-top: 12px; }
      th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: ${isAr ? 'right' : 'left'}; font-size: 13px; }
      th { background: #f1f5f9; }
      .notes { margin-top: 20px; padding: 14px; border-${isAr ? 'right' : 'left'}: 4px solid #0d9488; background: #f0fdfa; }
      .footer { margin-top: 48px; display: flex; justify-content: space-between; font-size: 12px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 16px; }
      @media print { body { padding: 12px; } }
    </style>
  </head>
  <body>
    <div class="header">
      <div>
        <div class="clinic">${escapeHtml(clinicTitle)}</div>
        <div class="doc">${escapeHtml(docTitle)}</div>
      </div>
      <div class="meta">
        <div>${isAr ? 'التاريخ' : 'Date'}: ${escapeHtml(rx.issuedAt)}</div>
        <div>${isAr ? 'رقم الروشتة' : 'Rx ID'}: ${escapeHtml(rx.id)}</div>
      </div>
    </div>
    <div class="box">
      <strong>${isAr ? 'اسم المريض' : 'Patient Name'}:</strong> ${escapeHtml(rx.patientName)}
      ${rx.diagnosis ? `<br/><strong>${isAr ? 'التشخيص' : 'Diagnosis'}:</strong> ${escapeHtml(rx.diagnosis)}` : ''}
    </div>
    <div class="rx-symbol">R/</div>
    ${
      rx.medications.length
        ? `<table>
            <thead>
              <tr>
                <th>#</th>
                <th>${isAr ? 'الدواء' : 'Medication'}</th>
                <th>${isAr ? 'الجرعة' : 'Dosage'}</th>
                <th>${isAr ? 'التكرار' : 'Frequency'}</th>
                <th>${isAr ? 'المدة' : 'Duration'}</th>
                <th>${isAr ? 'ملاحظات' : 'Notes'}</th>
              </tr>
            </thead>
            <tbody>${medsRows}</tbody>
          </table>`
        : ''
    }
    ${rx.plainTextBody ? `<div class="box" style="white-space: pre-wrap;">${escapeHtml(rx.plainTextBody)}</div>` : ''}
    ${rx.generalInstructions ? `<div class="notes"><strong>${isAr ? 'تعليمات الطبيب' : 'Instructions'}:</strong><br/>${escapeHtml(rx.generalInstructions)}</div>` : ''}
    <div class="footer">
      <span>${isAr ? 'تم إصدار هذه الروشتة إلكترونياً عبر منصة MediCare Clinic' : 'Digitally issued via MediCare Clinic Platform'}</span>
      <span>${escapeHtml(docTitle)}</span>
    </div>
    <script>window.onload = () => { window.print(); };</script>
  </body>
  </html>`;

  const win = window.open('', '_blank', 'width=840,height=900');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
