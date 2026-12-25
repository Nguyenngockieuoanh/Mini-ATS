export const STAGE_ORDER = ['applied', 'interview', 'offer', 'hired'];

export const ALL_STAGES = ['applied', 'interview', 'offer', 'hired', 'rejected'];

export const DEFAULT_DEPARTMENTS = [
  'Engineering',
  'Human Resources',
  'Marketing',
  'Sales',
  'Design',
  'Product',
  'Finance',
  'Operations'
];

export const LEVEL_OPTIONS = ['Intern', 'Fresher', 'Junior', 'Middle', 'Senior'];

export const EMPLOYMENT_TYPE_OPTIONS = ['Full-time', 'Part-time', 'Intern'];

export const STAGE_META = {
  applied: {
    label: 'Mới nộp',
    description: 'Đã tiếp nhận hồ sơ',
    antColor: 'blue',
    chakraColor: 'blue',
    hex: '#2563eb',
    bgSoft: '#eff6ff'
  },
  interview: {
    label: 'Phỏng vấn',
    description: 'Đang trong vòng phỏng vấn',
    antColor: 'purple',
    chakraColor: 'purple',
    hex: '#7c3aed',
    bgSoft: '#f5f3ff'
  },
  offer: {
    label: 'Đề nghị nhận việc',
    description: 'Đã gửi thư mời nhận việc',
    antColor: 'orange',
    chakraColor: 'orange',
    hex: '#ea580c',
    bgSoft: '#fff7ed'
  },
  hired: {
    label: 'Đã nhận việc',
    description: 'Bắt đầu quy trình onboarding',
    antColor: 'green',
    chakraColor: 'green',
    hex: '#16a34a',
    bgSoft: '#f0fdf4'
  },
  rejected: {
    label: 'Từ chối',
    description: 'Hồ sơ chưa phù hợp',
    antColor: 'red',
    chakraColor: 'red',
    hex: '#dc2626',
    bgSoft: '#fef2f2'
  }
};

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('vi-VN');
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function daysUntil(value) {
  if (!value) return null;
  const target = new Date(value);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
}

export function isDeadlinePassed(value) {
  const days = daysUntil(value);
  return days !== null && days < 0;
}

export function getInitials(fullName) {
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isHttpUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(String(value).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
