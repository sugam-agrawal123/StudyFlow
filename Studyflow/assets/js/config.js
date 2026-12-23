/**
 * StudyFlow Configuration
 * ---------------------------------------------------------------------------
 * Paste your Supabase Project URL and Publishable (anon) Key below, OR
 * configure them directly in the browser using the built-in Setup dialog.
 *
 * SECURITY WARNING:
 * NEVER place your Supabase `service_role` secret key in frontend code!
 * Only the public `anon` / publishable key is safe for browser clients,
 * protected by PostgreSQL Row Level Security (RLS).
 */

export const DEFAULT_SUPABASE_CONFIG = {
  url: 'https://finonbbqldtxhzhjqaer.supabase.co',
  anonKey: 'sb_publishable_0MPSoBFm0rf9hF5tPO8-1Q_LDThuKZT'
};

export const STORAGE_BUCKET = 'study-materials';
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_FILE_TYPES = {
  'application/pdf': 'PDF',
  'application/msword': 'DOC',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.ms-powerpoint': 'PPT',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX',
  'image/jpeg': 'JPG',
  'image/png': 'PNG'
};

export const SUBJECT_COLORS = [
  '#6257D9',
  '#16845B',
  '#D88925',
  '#C94B55',
  '#2563EB',
  '#0891B2',
  '#9333EA',
  '#DB2777'
];
