import { API_BASE_URL } from '@/api/client';
import type { ClinicInfo, Consultation, DoctorProfile, Patient } from '@/types/models';

const escapeHtml = (value: unknown): string => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] || char);
const section = (title: string, body: string) => body ? '<section><h2>' + escapeHtml(title) + '</h2>' + body + '</section>' : '';
const assetUrl = (value?: string | null) => {
  if (!value) return '';
  if (/^https?:\/\//i.test(value) || value.startsWith('data:')) return value;
  const origin = API_BASE_URL.replace(/\/api\/?$/, '');
  return `${origin}/${value.replace(/^\/+/, '')}`;
};

export const buildPrescriptionHtml = (patient: Patient, visit: Consultation, clinic?: ClinicInfo | null, doctor?: DoctorProfile | null): string => {
  const medicines = Array.isArray(visit.medications) ? visit.medications : [];
  const tests = Array.isArray(visit.tests_recommended) ? visit.tests_recommended : [];
  const advice = Array.isArray(visit.doctor_advice) ? visit.doctor_advice : [];
  const template = String(clinic?.prescription_template || 'PrintPrescription');
  const hasHeader = !['PrintPrescriptionNoHeader', 'PrintPrescriptionNoHeaderNoFooter'].includes(template);
  const hasFooter = !['PrintPrescriptionNoFooter', 'PrintPrescriptionNoHeaderNoFooter'].includes(template);
  const isPreprinted = template === 'PrintPrescriptionPreprintedSidebar';
  const isSidebar = template === 'PrintPrescriptionSidebarLayout';
  const isBigHeader = template === 'PrintPrescriptionOnlyBigHeader';
  const headerImage = assetUrl(typeof clinic?.header_image_url === 'string' ? clinic.header_image_url : null);
  const footerImage = assetUrl(typeof clinic?.footer_image_url === 'string' ? clinic.footer_image_url : null);
  const watermarkImage = assetUrl(typeof clinic?.watermark_image_url === 'string' ? clinic.watermark_image_url : null);
  const logoUrl = assetUrl(typeof clinic?.logo_url === 'string' ? clinic.logo_url : null);
  const signatureUrl = assetUrl(doctor?.signature);
  const primaryColor = typeof clinic?.primary_color === 'string' && /^#[0-9a-f]{3,6}$/i.test(clinic.primary_color) ? clinic.primary_color : '#2b6cb0';
  const secondaryColor = typeof clinic?.secondary_color === 'string' && /^#[0-9a-f]{3,6}$/i.test(clinic.secondary_color) ? clinic.secondary_color : '#2d3748';
  const sidebarHeading = typeof clinic?.sidebar_heading === 'string' ? clinic.sidebar_heading : 'उपचार';
  const sidebarPoints = Array.isArray(clinic?.sidebar_points) ? clinic.sidebar_points : [];
  const sidebar = isSidebar ? '<aside><h2>' + escapeHtml(sidebarHeading) + '</h2><ul>' + sidebarPoints.map((point) => '<li>' + escapeHtml(point) + '</li>').join('') + '</ul></aside>' : '';
  const sidebarPosition = clinic?.preprinted_sidebar_position === 'right' ? 'right' : 'left';
  const headerHeight = isPreprinted ? Math.max(0, Number(clinic?.preprinted_header_height) || 56) : 18;
  const footerHeight = isPreprinted ? Math.max(0, Number(clinic?.preprinted_footer_height) || 30) : 18;
  const sideSpace = isPreprinted ? '27%' : '18mm';
  const bodyMargin = isPreprinted ? `margin-${sidebarPosition}:${sideSpace}` : '';
  const meds = medicines.map((m, i) => '<tr><td>' + (i + 1) + '</td><td>' + escapeHtml(m.name) + '</td><td>' + escapeHtml(m.dosage) + '</td><td>' + escapeHtml(Array.isArray(m.timing) ? m.timing.join(', ') : m.timing) + '</td><td>' + escapeHtml(m.duration) + '</td><td>' + escapeHtml(m.instructions) + '</td></tr>').join('');
  const testRows = tests.map((t) => '<li><strong>' + escapeHtml(t.name) + '</strong>' + (t.urgency ? ' — ' + escapeHtml(t.urgency) : '') + (t.instructions ? ': ' + escapeHtml(t.instructions) : '') + '</li>').join('');
  const adviceRows = advice.map((a) => '<li>' + escapeHtml(a.text) + '</li>').join('');
  const logo = logoUrl ? '<img class="logo" src="' + escapeHtml(logoUrl) + '" />' : '';
  const clinicHeader = hasHeader ? '<div class="top">' + logo + '<div><h1>' + escapeHtml(clinic?.name || 'MedBrainix Clinic') + '</h1><div class="muted">' + escapeHtml(clinic?.address || '') + (clinic?.phone ? ' · ' + escapeHtml(clinic.phone) : '') + '</div></div></div>' : '';
  const signature = signatureUrl ? '<img class="signature" src="' + escapeHtml(signatureUrl) + '" />' : '';
  const body = (headerImage && hasHeader ? '<img class="letterhead" src="' + escapeHtml(headerImage) + '" />' : '') + clinicHeader +
    '<div class="meta"><div><strong>Patient:</strong> ' + escapeHtml(patient.name) + '</div><div><strong>Date:</strong> ' + escapeHtml(new Date(visit.created_at).toLocaleDateString('en-IN')) + '</div><div><strong>Age / gender:</strong> ' + escapeHtml(patient.age || '') + ' / ' + escapeHtml(patient.gender || '') + '</div><div><strong>Doctor:</strong> ' + escapeHtml(visit.doctor_name || doctor?.name || 'Attending doctor') + '</div><div><strong>Phone:</strong> ' + escapeHtml(patient.phone || '') + '</div><div><strong>Visit ID:</strong> ' + escapeHtml(visit.id) + '</div></div>' +
    (visit.diagnosis_provisional ? '<div class="diagnosis"><strong>Diagnosis:</strong> ' + escapeHtml(visit.diagnosis_provisional) + (visit.diagnosis_notes ? '<br>' + escapeHtml(visit.diagnosis_notes) : '') + '</div>' : '') +
    section('Medications', meds ? '<table class="table"><thead><tr><th>#</th><th>Medicine</th><th>Dosage</th><th>Timing</th><th>Duration</th><th>Instructions</th></tr></thead><tbody>' + meds + '</tbody></table>' : '') +
    section('Recommended tests', testRows ? '<ul>' + testRows + '</ul>' : '') + section('Advice', adviceRows ? '<ul>' + adviceRows + '</ul>' : '') +
    (visit.follow_up_days ? section('Follow-up', '<p>In ' + escapeHtml(visit.follow_up_days) + ' days. ' + escapeHtml(visit.follow_up_instructions || '') + '</p>') : '') +
    '<div class="sign">' + signature + '<strong>' + escapeHtml(visit.doctor_name || doctor?.name || 'Doctor') + '</strong><br><span class="small">' + escapeHtml([doctor?.designation, ...(doctor?.degrees || [])].filter(Boolean).join(' · ') || 'Authorized signature') + '</span></div>' + (footerImage && hasFooter ? '<img class="letterfoot" src="' + escapeHtml(footerImage) + '" />' : '');
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
    `@page{size:A4;margin:${isPreprinted ? `${headerHeight}mm 12mm ${footerHeight}mm` : '18mm'}}body{font-family:Arial,sans-serif;color:${secondaryColor};font-size:12px;line-height:1.45;${bodyMargin}}${watermarkImage ? `body:before{content:"";position:fixed;inset:18% 20%;background:url("${escapeHtml(watermarkImage)}") center/contain no-repeat;opacity:.08;z-index:-1;pointer-events:none}` : ''}h1{font-size:${isBigHeader ? '28px' : '20px'};margin:0;color:${primaryColor}}h2{font-size:14px;border-bottom:1px solid #cbd5e1;padding-bottom:4px;margin:20px 0 8px;color:${primaryColor}}.top{display:flex;align-items:center;gap:12px;border-bottom:2px solid ${primaryColor};padding-bottom:12px}.logo{width:54px;height:54px;object-fit:contain}.muted{color:#64748b}.meta{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:16px 0}.diagnosis{background:#f3f8f8;padding:10px;border-radius:8px}.letterhead{max-width:100%;max-height:${isBigHeader ? '180px' : '110px'};object-fit:contain;display:block;margin:0 auto 12px}.letterfoot{max-width:100%;max-height:80px;object-fit:contain;display:block;margin:20px auto 0}.table{width:100%;border-collapse:collapse}.table th,.table td{border:1px solid #cbd5e1;padding:6px;text-align:left;vertical-align:top}.table th{background:#f1f5f9}.sign{margin-top:44px;text-align:right;min-height:48px}.signature{display:block;max-width:150px;max-height:55px;object-fit:contain;margin-left:auto;margin-bottom:5px}.small{font-size:10px} .layout{display:flex;gap:16px}.layout aside{width:27%;padding:12px;border-right:1px solid #cbd5e1;color:${primaryColor}}.layout main{flex:1;min-width:0}aside ul{padding-left:16px}aside li{margin:5px 0}` +
    '</style></head><body>' + (isSidebar ? '<div class="layout"><aside>' + sidebar.replace(/^<aside>|<\/aside>$/g, '') + '</aside><main>' + body + '</main></div>' : body) + '</body></html>';
};
