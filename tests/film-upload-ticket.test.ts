import { check } from './assert';
import { signDeleteRequest, signListRequest, signUploadTicket, type UploadTicketPayload } from '../lib/film/upload-ticket';
import { filmDeleteQuerySchema, filmTicketRequestSchema, filmListQuerySchema } from '../lib/validations/admin-films';

const SECRET = 'test_secret_0123456789_abcdefghijklmnop';
const JOB = '6f1d3c0e-1111-4aaa-9bbb-222233334444';
const NOW = 1_700_000_000;

// Vector cố định, khớp từng ký tự với tests/admin-upload.test.ts bên VPS.
// Đổi định dạng vé hoặc chữ ký danh sách thì phải đổi cả hai phía.
const VECTOR_PAYLOAD: UploadTicketPayload = {
  v: 1, jobId: JOB, nodeId: 'video-1', index: 1,
  sha256: 'a'.repeat(64), size: 1024, iat: NOW, exp: NOW + 600,
};
const VECTOR_TICKET =
  'eyJ2IjoxLCJqb2JJZCI6IjZmMWQzYzBlLTExMTEtNGFhYS05YmJiLTIyMjIzMzMzNDQ0NCIsIm5vZGVJZCI6InZpZGVvLTEiLCJpbmRleCI6MSwic2hhMjU2IjoiYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYSIsInNpemUiOjEwMjQsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxNzAwMDAwNjAwfQ.7b6008cc69d50b3b2f5784170749c82c945d8de09d98069b28b70af27870569f';
const VECTOR_LIST_SIG = '1b7cc1250ed68561b10962375219ddfdb98381f9759e675b6d761adac7602db0';

export function runFilmUploadTicketTests() {
  console.log('\n--- Testing admin film upload ticket (web side, khớp với VPS) ---');

  check(signUploadTicket(SECRET, VECTOR_PAYLOAD) === VECTOR_TICKET, 'Ticket format must match VPS vector');
  check(
    signListRequest(SECRET, NOW, `/admin/films/${JOB}`) === VECTOR_LIST_SIG,
    'List signature must match VPS vector',
  );
  check(
    signListRequest(SECRET, NOW, `/admin/films/${JOB}`) !== signListRequest(SECRET, NOW, '/admin/films/other'),
    'List signature must bind the path',
  );
  console.log('✓ Vé và chữ ký danh sách khớp vector với VPS');

  const good = { jobId: JOB, nodeId: 'video-1', index: 1, sha256: 'b'.repeat(64), size: 1024 };
  check(filmTicketRequestSchema.safeParse(good).success, 'Valid ticket request must parse');
  check(!filmTicketRequestSchema.safeParse({ ...good, index: 0 }).success, 'Index 0 must be rejected');
  check(!filmTicketRequestSchema.safeParse({ ...good, index: 13 }).success, 'Index 13 must be rejected');
  check(!filmTicketRequestSchema.safeParse({ ...good, nodeId: '../etc' }).success, 'Path-like node id must be rejected');
  check(!filmTicketRequestSchema.safeParse({ ...good, nodeId: 'Bad_Node' }).success, 'Uppercase/underscore node id must be rejected');
  check(!filmTicketRequestSchema.safeParse({ ...good, sha256: 'B'.repeat(64) }).success, 'Uppercase sha must be rejected');
  check(!filmTicketRequestSchema.safeParse({ ...good, size: 0 }).success, 'Empty file must be rejected');
  check(!filmTicketRequestSchema.safeParse({ ...good, size: 300 * 1024 * 1024 + 1 }).success, 'File over 300 MB must be rejected');
  check(!filmTicketRequestSchema.safeParse({ ...good, jobId: 'not-a-uuid' }).success, 'Invalid job id must be rejected');
  check(filmListQuerySchema.safeParse({ jobId: JOB }).success, 'Valid list query must parse');
  check(!filmListQuerySchema.safeParse({ jobId: '' }).success, 'Empty list query must be rejected');
  console.log('✓ Schema: chặn index, node id, sha, kích thước và job id không hợp lệ');

  // Xóa: chữ ký phải khớp vector với VPS (tests/admin-upload.test.ts), ràng buộc đúng đường dẫn file.
  const DELETE_FILE = '6f1d3c0e-1111-4aaa-9bbb-222233334444_film-video-1-1.mp4';
  check(
    signDeleteRequest(SECRET, NOW, `/admin/films/${JOB}/${DELETE_FILE}`) === 'c97146d86ea0a63ae6ffa2c660d9fae72746fb79695f5a5a2e4c558aa7e3aa7f',
    'Delete signature must match VPS vector',
  );
  check(
    signDeleteRequest(SECRET, NOW, `/admin/films/${JOB}/${DELETE_FILE}`) !== signListRequest(SECRET, NOW, `/admin/films/${JOB}/${DELETE_FILE}`),
    'Delete and list signatures must not be interchangeable',
  );
  check(filmDeleteQuerySchema.safeParse({ jobId: JOB, file: DELETE_FILE }).success, 'Valid delete query must parse');
  check(!filmDeleteQuerySchema.safeParse({ jobId: JOB, file: '../' + DELETE_FILE }).success, 'Path traversal file name must be rejected');
  check(!filmDeleteQuerySchema.safeParse({ jobId: JOB, file: 'other.mp4' }).success, 'File name not in job pattern must be rejected');
  check(!filmDeleteQuerySchema.safeParse({ jobId: '6f1d3c0e-9999-4aaa-9bbb-222233334444', file: DELETE_FILE }).success, 'File of another job must be rejected');
  check(!filmDeleteQuerySchema.safeParse({ jobId: JOB, file: DELETE_FILE.replace('.mp4', '.exe') }).success, 'Non-mp4 file must be rejected');
  console.log('✓ Xóa: chữ ký khớp VPS, và chặn tên file lạ, đường dẫn, file của job khác');
}
