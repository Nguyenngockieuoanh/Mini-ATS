const nodemailer = require('nodemailer');

let cachedTransporter = null;

function isEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!isEmailConfigured()) return null;
  if (!cachedTransporter) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE === 'true'
      : port === 465;

    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }
  return cachedTransporter;
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getClientBaseUrl() {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  return raw.split(',')[0].trim().replace(/\/+$/, '');
}

function buildTrackUrl(trackingCode, email) {
  const base = getClientBaseUrl();
  return `${base}/track?code=${encodeURIComponent(trackingCode)}&email=${encodeURIComponent(email)}`;
}

async function sendMailSafe({ to, subject, text, html }) {
  if (!isEmailConfigured()) {
    return 'disabled';
  }

  try {
    const transporter = getTransporter();
    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    await transporter.sendMail({
      from: `Mini ATS Careers <${from}>`,
      to,
      subject,
      text,
      html
    });
    return 'sent';
  } catch (err) {
    console.error('[mailer] Failed to send email:', err.message);
    return 'failed';
  }
}

function formatViDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

async function sendApplicationReceivedEmail({ to, fullName, jobTitle, trackingCode }) {
  const trackUrl = buildTrackUrl(trackingCode, to);
  const subject = `[Mini ATS] Xác nhận đã nhận hồ sơ — ${jobTitle} (${trackingCode})`;
  const text = [
    `Xin chào ${fullName},`,
    '',
    `Cảm ơn bạn đã ứng tuyển vị trí "${jobTitle}".`,
    `Mã tra cứu hồ sơ của bạn là: ${trackingCode}`,
    `Tra cứu trạng thái tại: ${trackUrl}`,
    '',
    'Trân trọng,',
    'Bộ phận Tuyển dụng'
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b;">
      <h2 style="color: #2563eb; margin-bottom: 8px;">Xác nhận tiếp nhận hồ sơ</h2>
      <p>Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
      <p>Cảm ơn bạn đã ứng tuyển vị trí <strong>${escapeHtml(jobTitle)}</strong>.</p>
      <p>Mã tra cứu hồ sơ của bạn là:</p>
      <p style="font-size: 20px; font-weight: bold; color: #2563eb; background: #eff6ff; display: inline-block; padding: 8px 16px; border-radius: 6px;">
        ${escapeHtml(trackingCode)}
      </p>
      <p>Bạn có thể theo dõi tiến trình xét duyệt và lịch phỏng vấn tại:</p>
      <p><a href="${escapeHtml(trackUrl)}" style="color: #2563eb;">${escapeHtml(trackUrl)}</a></p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="font-size: 13px; color: #64748b;">Trân trọng,<br/>Bộ phận Tuyển dụng — Mini ATS</p>
    </div>
  `;

  return sendMailSafe({ to, subject, text, html });
}

async function sendStageChangedEmail({ to, fullName, jobTitle, trackingCode, stageLabel, note }) {
  const trackUrl = buildTrackUrl(trackingCode, to);
  const subject = `[Mini ATS] Cập nhật trạng thái hồ sơ ${trackingCode}: ${stageLabel}`;
  const text = [
    `Xin chào ${fullName},`,
    '',
    `Hồ sơ ứng tuyển vị trí "${jobTitle}" (mã: ${trackingCode}) vừa được cập nhật sang trạng thái: ${stageLabel}.`,
    note ? `Ghi chú từ HR: ${note}` : '',
    `Xem chi tiết tại: ${trackUrl}`,
    '',
    'Trân trọng,',
    'Bộ phận Tuyển dụng'
  ]
    .filter((line) => line !== '')
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b;">
      <h2 style="color: #2563eb; margin-bottom: 8px;">Cập nhật trạng thái hồ sơ</h2>
      <p>Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
      <p>Hồ sơ ứng tuyển vị trí <strong>${escapeHtml(jobTitle)}</strong> (mã <strong>${escapeHtml(
    trackingCode
  )}</strong>) đã chuyển sang trạng thái:</p>
      <p style="font-size: 16px; font-weight: bold; color: #1d4ed8;">${escapeHtml(stageLabel)}</p>
      ${note ? `<p><strong>Ghi chú từ HR:</strong> ${escapeHtml(note)}</p>` : ''}
      <p>Xem tiến trình chi tiết tại: <a href="${escapeHtml(trackUrl)}" style="color: #2563eb;">${escapeHtml(
    trackUrl
  )}</a></p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="font-size: 13px; color: #64748b;">Trân trọng,<br/>Bộ phận Tuyển dụng — Mini ATS</p>
    </div>
  `;

  return sendMailSafe({ to, subject, text, html });
}

async function sendInterviewScheduledEmail({
  to,
  fullName,
  jobTitle,
  trackingCode,
  scheduledAt,
  locationOrLink,
  interviewerName
}) {
  const trackUrl = buildTrackUrl(trackingCode, to);
  const timeText = formatViDateTime(scheduledAt) || 'Đang cập nhật';
  const subject = `[Mini ATS] Thông báo lịch phỏng vấn — ${jobTitle} (${trackingCode})`;
  const text = [
    `Xin chào ${fullName},`,
    '',
    `Chúng tôi trân trọng thông báo lịch phỏng vấn cho vị trí "${jobTitle}" (mã hồ sơ: ${trackingCode}):`,
    `- Thời gian: ${timeText}`,
    `- Địa điểm / Link: ${locationOrLink || 'Đang cập nhật'}`,
    interviewerName ? `- Người phỏng vấn: ${interviewerName}` : '',
    `Tra cứu hồ sơ tại: ${trackUrl}`,
    '',
    'Trân trọng,',
    'Bộ phận Tuyển dụng'
  ]
    .filter((line) => line !== '')
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b;">
      <h2 style="color: #2563eb; margin-bottom: 8px;">Thông báo lịch phỏng vấn</h2>
      <p>Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
      <p>Chúng tôi trân trọng mời bạn tham gia phỏng vấn cho vị trí <strong>${escapeHtml(
        jobTitle
      )}</strong> (mã <strong>${escapeHtml(trackingCode)}</strong>):</p>
      <ul>
        <li><strong>Thời gian:</strong> ${escapeHtml(timeText)}</li>
        <li><strong>Địa điểm / Link:</strong> ${escapeHtml(locationOrLink || 'Đang cập nhật')}</li>
        ${
          interviewerName
            ? `<li><strong>Người phỏng vấn:</strong> ${escapeHtml(interviewerName)}</li>`
            : ''
        }
      </ul>
      <p>Theo dõi hồ sơ tại: <a href="${escapeHtml(trackUrl)}" style="color: #2563eb;">${escapeHtml(
    trackUrl
  )}</a></p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="font-size: 13px; color: #64748b;">Trân trọng,<br/>Bộ phận Tuyển dụng — Mini ATS</p>
    </div>
  `;

  return sendMailSafe({ to, subject, text, html });
}

module.exports = {
  isEmailConfigured,
  sendApplicationReceivedEmail,
  sendStageChangedEmail,
  sendInterviewScheduledEmail
};
