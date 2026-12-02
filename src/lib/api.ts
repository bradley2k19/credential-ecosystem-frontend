import type { RenderSnapshot, TemplateDesign } from "@/lib/certificateDesign";
import { clearSession, getSessionToken, getSessionUser, updateSession } from "@/lib/session";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");

/**
 * A 401 on a request that sent this tab's token means the session is no longer valid (expired or invalid
 * token): sign this tab out and go to the login page. A 403 (signed in, but not allowed) keeps the session.
 */
function endExpiredSession() {
  clearSession();
  if (typeof window !== "undefined" && window.location.pathname !== "/login") window.location.replace("/login");
}

/**
 * The server refused because this account still has its temporary password: keep the session, mark it, and go
 * to the password change page (every layout also sends a marked session there).
 */
function requirePasswordChange() {
  updateSession({ mustChangePassword: true });
  if (typeof window !== "undefined" && window.location.pathname !== "/change-password") window.location.replace("/change-password");
}

function isPasswordChangeRequired(status: number, body: unknown) {
  return status === 403 && Boolean(body) && typeof body === "object" && (body as { code?: unknown }).code === "PASSWORD_CHANGE_REQUIRED";
}

export interface InstitutionRegistrationData {
  email: string;
  password: string;
  name: string;
  registrationNumber: string;
  address: string;
  contactEmail: string;
}

export interface EmployerRegistrationData {
  email: string;
  password: string;
  companyName: string;
  registrationNumber: string;
  industry: string;
  contactEmail: string;
}

export interface LoginResponse {
  token?: string;
  accessToken?: string;
  access_token?: string;
  user?: { id?: string; email?: string; role?: string; mustChangePassword?: boolean };
  data?: {
    token?: string;
    accessToken?: string;
    access_token?: string;
    user?: { id?: string; email?: string; role?: string; mustChangePassword?: boolean };
    id?: string;
    email?: string;
    role?: string;
  };
  id?: string;
  email?: string;
  role?: string;
  [key: string]: unknown;
}

async function request<T>(path: string, options: RequestInit, requiresAuth = false, acceptedStatuses: number[] = []): Promise<T> {
  if (!API_URL) throw new Error("The API URL is not configured.");

  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  // Read from this tab's session on every request; the token is never kept anywhere else.
  const sentToken = requiresAuth ? getSessionToken() : null;
  if (sentToken) headers.set("Authorization", `Bearer ${sentToken}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
  const body = await response.json().catch(() => null);

  if (response.status === 401 && sentToken) endExpiredSession();
  if (sentToken && isPasswordChangeRequired(response.status, body)) requirePasswordChange();
  // Too many requests: say when to try again. Never retried automatically.
  if (response.status === 429) {
    const retryAfterSeconds = retryAfterOf(body, response);
    const serverMessage = body && typeof body.error === "string" ? body.error : null;
    throw new ApiError(rateLimitMessage(serverMessage, retryAfterSeconds), 429, retryAfterSeconds);
  }
  if (!response.ok && !acceptedStatuses.includes(response.status)) {
    const errorMessage =
      (body && typeof body.message === "string" && body.message) ||
      (body && Array.isArray(body.message) && body.message.join(" ")) ||
      (body && typeof body.error === "string" && body.error) ||
      "Something went wrong. Please try again.";
    throw new ApiError(errorMessage, response.status);
  }
  return body as T;
}

/** Seconds until a rate-limited request may be made again: from the body, else the Retry-After header. */
function retryAfterOf(body: unknown, response: Response) {
  const fromBody = body && typeof body === "object" ? (body as { retryAfterSeconds?: unknown }).retryAfterSeconds : undefined;
  if (typeof fromBody === "number" && Number.isFinite(fromBody) && fromBody > 0) return Math.ceil(fromBody);
  const fromHeader = Number.parseInt(response.headers.get("Retry-After") ?? "", 10);
  return Number.isFinite(fromHeader) && fromHeader > 0 ? fromHeader : null;
}

/** A wait as people say it: "about a minute", "about 15 minutes", "about an hour", "about 2 hours". */
export function describeWait(seconds: number) {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  if (minutes === 1) return "about a minute";
  if (minutes < 60) return `about ${minutes} minutes`;
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? "about an hour" : `about ${hours} hours`;
}

/** "Too many attempts. Please try again in about 15 minutes.": the server's first sentence, then the wait. */
function rateLimitMessage(serverMessage: string | null, retryAfterSeconds: number | null) {
  const headline = serverMessage?.match(/^[^.]*\./)?.[0] ?? "Too many attempts.";
  return retryAfterSeconds ? `${headline} Please try again in ${describeWait(retryAfterSeconds)}.` : `${headline} Please try again later.`;
}

export function registerInstitution(data: InstitutionRegistrationData) {
  return request<unknown>("/api/auth/register/institution", { method: "POST", body: JSON.stringify(data) });
}

export function registerEmployer(data: EmployerRegistrationData) {
  return request<unknown>("/api/auth/register/employer", { method: "POST", body: JSON.stringify(data) });
}

export function login(email: string, password: string) {
  return request<LoginResponse>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
}

export interface InstitutionProfile {
  id: string;
  name: string;
  walletAddress: string | null;
  isVerified: boolean;
  [key: string]: unknown;
}

export interface IssuerStatus {
  hasWallet: boolean;
  isIssuer?: boolean;
  // Checksummed linked wallet, or null when none is linked. The single source of truth for the linked address.
  walletAddress?: string | null;
}

export interface CreateStudentData {
  fullName: string;
  studentNumber: string;
  dateOfBirth?: string;
  programName: string;
  enrollmentYear: number;
  email: string;
}

export interface StudentRecord {
  id: string;
  fullName: string;
  studentNumber: string;
  programName: string;
  enrollmentYear: number;
  dateOfBirth?: string | null;
  user: { email: string };
}

/** The student details an institution can edit. The student number cannot change. */
export interface UpdateStudentData {
  fullName?: string;
  programName?: string;
  enrollmentYear?: number;
  dateOfBirth?: string | null;
}

export interface CreateStudentResponse {
  id: string;
  fullName: string;
  studentNumber: string;
  email: string;
  temporaryPassword: string;
}

export interface StudentListResponse {
  students: StudentRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface CreateCertificateData {
  studentId: string;
  certificateType: string;
  programName: string;
  classification?: string;
  issueDate: string;
  graduationDate?: string;
  /** One of the institution's active templates. Left out, the backend uses the default template, or Classic. */
  templateId?: string;
  /** Issuing a replacement for this approved correction request (same student as the original). */
  correctionRequestId?: string;
}

export interface CertificateRecord {
  id: string;
  certificateUid: string;
  studentId: string;
  certificateType: string;
  programName: string;
  classification: string | null;
  issueDate: string;
  graduationDate: string | null;
  certificateHash: string;
  status: "ACTIVE" | "REVOKED" | string;
  revokedReason?: string | null;
  student: { fullName: string; studentNumber: string };
  templateId?: string | null;
  /** The template name frozen at issuance ("Classic (built-in)" for the built-in one); null before templates existed. */
  templateName?: string | null;
  // Only included by the list endpoint: the confirmed (or latest) transaction of each type.
  onChain?: { issue: OnChainTransactionSummary | null; revoke: OnChainTransactionSummary | null };
}

export type BlockchainTxType = "ISSUE" | "REVOKE";

export interface OnChainTransactionSummary {
  txHash: string;
  status: "PENDING" | "CONFIRMED" | "FAILED" | string;
  submittedAt: string;
}

export interface CertificateListResponse {
  certificates: CertificateRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface BlockchainTransactionRecord {
  txType: "ISSUE" | "REVOKE" | string;
  txHash: string;
  status: "PENDING" | "CONFIRMED" | "FAILED" | string;
  blockNumber?: number | null;
}

export interface BlockchainStatusResponse {
  certificateId: string;
  certificateUid: string;
  transactions: BlockchainTransactionRecord[];
}

export type VerificationResult = "valid" | "revoked" | "not_found" | "tampered" | "pending-chain";

export interface CertificateVerificationResult {
  result: VerificationResult;
  message?: string;
  /** Tampered results only: the identifier that was checked. They carry no certificate details at all. */
  certificateUid?: string;
  /** Valid, revoked and pending-chain results. Pending-chain results have no classification. */
  certificate?: {
    certificateUid: string;
    studentName: string;
    studentNumber: string;
    certificateType: string;
    programName: string;
    classification?: string | null;
    issueDate: string;
    institutionName: string;
  };
  revokedReason?: string | null;
  /**
   * Revoked results only: whether the revocation is recorded on the blockchain, and whether the blockchain says
   * revoked while the issuer's records say active (then the certificate is treated as revoked).
   */
  revocation?: { onChain: boolean; statusMismatch: boolean };
  /** Only for valid and revoked results: what is needed to draw the certificate as it was issued. */
  render?: VerificationRender;
}

export interface VerificationRender {
  /**
   * The snapshot frozen at issuance, or a computed fallback for certificates issued before templates, without
   * internal ids: the template has no id (read as null) and design.signatories.ids is empty. The renderer draws
   * the signatories from `signatories`, so they are unaffected.
   */
  snapshot: RenderSnapshot;
  snapshotIsFallback: boolean;
  data: {
    studentName: string;
    studentNumber: string;
    certificateType: string;
    programName: string;
    classification: string | null;
    issueDate: string;
    graduationDate: string | null;
    certificateUid: string;
    institutionName: string;
  };
}

export interface EmployerVerificationRecord {
  id: string;
  certificateUidQueried: string;
  method: "QR" | "MANUAL_ID" | string;
  result: "VALID" | "REVOKED" | "NOT_FOUND" | "TAMPERED" | "PENDING_CHAIN" | string;
  verifiedAt: string;
  certificate: {
    certificateUid: string;
    certificateType: string;
    programName: string;
  } | null;
}

export interface EmployerVerificationHistoryResponse {
  verifications: EmployerVerificationRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    /** For 429 (too many requests): seconds until trying again is allowed, when the server said. */
    public readonly retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isRateLimited() {
    return this.status === 429;
  }
}

export function linkInstitutionWallet(walletAddress: string) {
  return request<InstitutionProfile>("/api/institutions/wallet", {
    method: "PUT",
    body: JSON.stringify({ walletAddress }),
  }, true);
}

export function getInstitutionIssuerStatus() {
  return request<IssuerStatus>("/api/institutions/me/issuer-status", { method: "GET" }, true);
}

export function createInstitutionStudent(data: CreateStudentData) {
  return request<CreateStudentResponse>("/api/institutions/students", {
    method: "POST",
    body: JSON.stringify(data),
  }, true);
}

export function getInstitutionStudents(page = 1, limit = 20) {
  return request<StudentListResponse>(`/api/institutions/students?page=${page}&limit=${limit}`, { method: "GET" }, true);
}

export function getInstitutionStudent(studentId: string) {
  return request<StudentRecord>(`/api/institutions/students/${encodeURIComponent(studentId)}`, { method: "GET" }, true);
}

/** Edits a student's record. Only future certificates use the new details; issued ones keep theirs. */
export function updateInstitutionStudent(studentId: string, data: UpdateStudentData) {
  return request<StudentRecord>(`/api/institutions/students/${encodeURIComponent(studentId)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }, true);
}

export function createInstitutionCertificate(data: CreateCertificateData) {
  return request<CertificateRecord>("/api/institutions/certificates", {
    method: "POST",
    body: JSON.stringify(data),
  }, true);
}

export function getInstitutionCertificates({ studentId }: { studentId?: string } = {}) {
  const query = new URLSearchParams({ limit: "100", ...(studentId ? { studentId } : {}) });
  return request<CertificateListResponse>(`/api/institutions/certificates?${query}`, { method: "GET" }, true);
}

/** The institution's single-certificate response. It never includes the certificate hash. */
export interface InstitutionCertificateDetail {
  id: string;
  certificateUid: string;
  certificateType: string;
  programName: string;
  classification: string | null;
  issueDate: string;
  graduationDate: string | null;
  status: "ACTIVE" | "REVOKED" | string;
  revokedReason?: string | null;
  student: { fullName: string; studentNumber: string };
  studentId?: string;
  templateId?: string | null;
  institutionName: string;
  templateName: string | null;
  renderSnapshot: RenderSnapshot;
  snapshotIsFallback: boolean;
}

export function getInstitutionCertificate(certificateId: string) {
  return request<InstitutionCertificateDetail>(`/api/institutions/certificates/${encodeURIComponent(certificateId)}`, { method: "GET" }, true);
}

export function revokeInstitutionCertificate(certificateId: string, revokedReason: string) {
  return request<CertificateRecord>(`/api/institutions/certificates/${encodeURIComponent(certificateId)}/revoke`, {
    method: "PATCH",
    body: JSON.stringify({ revokedReason }),
  }, true);
}

export function recordInstitutionCertificateTransaction(certificateId: string, txType: BlockchainTxType, txHash: string) {
  return request<BlockchainTransactionRecord>(`/api/institutions/certificates/${encodeURIComponent(certificateId)}/blockchain-record`, {
    method: "POST",
    body: JSON.stringify({ txType, txHash }),
  }, true);
}

export function getInstitutionCertificateBlockchainStatus(certificateId: string) {
  return request<BlockchainStatusResponse>(`/api/institutions/certificates/${encodeURIComponent(certificateId)}/blockchain-status`, {
    method: "GET",
  }, true);
}

/** This tab's token, only when this tab is signed in as an employer. Never throws. */
function getEmployerSessionToken() {
  return getSessionUser()?.role === "employer" ? getSessionToken() : null;
}

/**
 * Public verification. It needs no login: an employer's token is attached only so the check is
 * attributed to them, and any other (or missing) session sends no token at all.
 */
export function verifyCertificate(certificateUid: string, method: "qr" | "manual_id" = "manual_id") {
  const token = getEmployerSessionToken();
  return request<CertificateVerificationResult>(
    `/api/verify/${encodeURIComponent(certificateUid)}?method=${method}`,
    { method: "GET", headers: token ? { Authorization: `Bearer ${token}` } : undefined },
    false,
    [404],
  );
}

export interface StudentProfile {
  fullName: string;
  studentNumber: string;
  programName: string;
  enrollmentYear: number;
  email: string;
  institutionName: string;
  /** Whether the student is notified when one of their certificates is verified. */
  notifyOnVerification?: boolean;
}

export function updateStudentPreferences(preferences: { notifyOnVerification: boolean }) {
  return request<{ notifyOnVerification: boolean }>("/api/students/me/preferences", {
    method: "PATCH",
    body: JSON.stringify(preferences),
  }, true);
}

// ----- Notifications (in-app only) -----

export type NotificationType = "CERT_ISSUED" | "CERT_REVOKED" | "VERIFICATION_REQUEST" | "CORRECTION_REQUEST" | "CORRECTION_RESOLVED";

export interface AppNotification {
  id: string;
  type: NotificationType | string;
  message: string;
  isRead: boolean;
  createdAt: string;
  relatedCertificateId: string | null;
  relatedCorrectionRequestId: string | null;
}

export interface NotificationListResponse {
  notifications: AppNotification[];
  unreadCount: number;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function getNotifications({ page = 1, limit = 20, unreadOnly = false }: { page?: number; limit?: number; unreadOnly?: boolean } = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), ...(unreadOnly ? { unread: "true" } : {}) });
  return request<NotificationListResponse>(`/api/notifications?${query}`, { method: "GET" }, true);
}

export function getUnreadNotificationCount() {
  return request<{ unreadCount: number }>("/api/notifications/unread-count", { method: "GET" }, true);
}

export function markNotificationRead(notificationId: string) {
  return request<{ id: string; isRead: boolean }>(`/api/notifications/${encodeURIComponent(notificationId)}/read`, { method: "PATCH" }, true);
}

export function markAllNotificationsRead() {
  return request<{ updated: number }>("/api/notifications/read-all", { method: "POST" }, true);
}

// ----- Correction requests -----

/**
 * Where a correction request stands: waiting for the institution, rejected, approved but not yet reissued, a
 * replacement issued while the original is still active, or completed (replacement issued, original revoked).
 */
export type CorrectionStage = "pending" | "rejected" | "approved_awaiting_reissue" | "replacement_issued" | "completed";

export interface CorrectionRequest {
  id: string;
  requestDetails: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  stage: CorrectionStage;
  resolutionNote: string | null;
  requestedAt: string;
  resolvedAt: string | null;
  certificate: { id: string; certificateUid: string; certificateType: string; programName: string; status: "ACTIVE" | "REVOKED" | string };
  replacement: { id: string; certificateUid: string; certificateType: string } | null;
}

/** The institution's view: the same, plus the student as printed on the original certificate. */
export interface InstitutionCorrectionRequest extends CorrectionRequest {
  student: { fullName: string; studentNumber: string };
}

export const CORRECTION_DETAILS_MIN = 20;
export const CORRECTION_DETAILS_MAX = 1000;

export function requestCertificateCorrection(certificateId: string, requestDetails: string) {
  return request<CorrectionRequest>(`/api/students/me/certificates/${encodeURIComponent(certificateId)}/correction-requests`, {
    method: "POST",
    body: JSON.stringify({ requestDetails }),
  }, true);
}

export function getStudentCorrectionRequests() {
  return request<{ correctionRequests: CorrectionRequest[] }>("/api/students/me/correction-requests", { method: "GET" }, true);
}

export function getInstitutionCorrectionRequests({ status = "", page = 1, limit = 20 }: { status?: "" | "pending" | "approved" | "rejected"; page?: number; limit?: number } = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), ...(status ? { status } : {}) });
  return request<{ correctionRequests: InstitutionCorrectionRequest[]; pendingCount: number; pagination: { page: number; limit: number; total: number; totalPages: number } }>(
    `/api/institutions/correction-requests?${query}`,
    { method: "GET" },
    true,
  );
}

export function getInstitutionCorrectionRequest(requestId: string) {
  return request<InstitutionCorrectionRequest>(`/api/institutions/correction-requests/${encodeURIComponent(requestId)}`, { method: "GET" }, true);
}

export function approveCorrectionRequest(requestId: string, note?: string) {
  return request<InstitutionCorrectionRequest>(`/api/institutions/correction-requests/${encodeURIComponent(requestId)}/approve`, {
    method: "POST",
    body: JSON.stringify(note ? { note } : {}),
  }, true);
}

export function rejectCorrectionRequest(requestId: string, note: string) {
  return request<InstitutionCorrectionRequest>(`/api/institutions/correction-requests/${encodeURIComponent(requestId)}/reject`, {
    method: "POST",
    body: JSON.stringify({ note }),
  }, true);
}

export interface StudentCertificate {
  id: string;
  certificateUid: string;
  certificateType: string;
  programName: string;
  classification: string | null;
  issueDate: string;
  graduationDate: string | null;
  status: "ACTIVE" | "REVOKED" | string;
  revokedReason?: string | null;
  institutionName: string;
  onChain: { issue: OnChainTransactionSummary | null; revoke: OnChainTransactionSummary | null };
}

export interface StudentCertificateListResponse {
  certificates: StudentCertificate[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface StudentVerificationRecord {
  id: string;
  method: "QR" | "MANUAL_ID" | string;
  result: "VALID" | "REVOKED" | "TAMPERED" | "PENDING_CHAIN" | string;
  verifiedAt: string;
  certificate: { certificateUid: string; certificateType: string } | null;
  verifiedBy: string;
}

export interface StudentVerificationHistoryResponse {
  verifications: StudentVerificationRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function getStudentProfile() {
  return request<StudentProfile>("/api/students/me", { method: "GET" }, true);
}

export function getStudentCertificates() {
  return request<StudentCertificateListResponse>("/api/students/me/certificates?limit=100", { method: "GET" }, true);
}

/** The single-certificate response: everything the renderer needs, including the frozen (or fallback) snapshot. */
export interface StudentCertificateDetail extends StudentCertificate {
  student: { fullName: string; studentNumber: string };
  renderSnapshot: RenderSnapshot;
  /** True for certificates issued before templates: the backend computed a plain Classic snapshot. */
  snapshotIsFallback: boolean;
}

export function getStudentCertificate(certificateId: string) {
  return request<StudentCertificateDetail>(`/api/students/me/certificates/${encodeURIComponent(certificateId)}`, { method: "GET" }, true);
}

export function getStudentVerificationHistory(page = 1, limit = 20) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return request<StudentVerificationHistoryResponse>(`/api/students/me/verifications?${query}`, { method: "GET" }, true);
}

/** `token` is returned only when a temporary password was replaced: it is the new, unrestricted session token. */
export function changePassword(currentPassword: string, newPassword: string) {
  return request<{ message: string; token?: string }>("/api/auth/change-password", {
    method: "PATCH",
    body: JSON.stringify({ currentPassword, newPassword }),
  }, true);
}

export interface InstitutionVerificationRecord {
  id: string;
  verifiedAt: string;
  result: "VALID" | "REVOKED" | "TAMPERED" | "PENDING_CHAIN" | string;
  method: "QR" | "MANUAL_ID" | string;
  certificate: { certificateUid: string; certificateType: string; programName: string } | null;
  student: { fullName: string; studentNumber: string } | null;
  verifiedBy: string;
}

export interface InstitutionVerificationListResponse {
  verifications: InstitutionVerificationRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

/** Dates are YYYY-MM-DD from a date input, interpreted as whole days in the browser's time zone. */
export interface InstitutionVerificationFilters {
  result?: string;
  from?: string;
  to?: string;
}

export function getInstitutionVerifications(page = 1, limit = 20, filters: InstitutionVerificationFilters = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (filters.result) query.set("result", filters.result);
  // Verification times are timestamps, so send local day boundaries rather than UTC dates.
  if (filters.from) query.set("from", new Date(`${filters.from}T00:00:00`).toISOString());
  if (filters.to) query.set("to", new Date(`${filters.to}T23:59:59.999`).toISOString());
  return request<InstitutionVerificationListResponse>(`/api/institutions/verifications?${query}`, { method: "GET" }, true);
}

export interface InstitutionReportSummary {
  certificates: {
    total: number;
    active: number;
    revoked: number;
    issueConfirmed: number;
    issuePending: number;
    issueMissingOrFailed: number;
  };
  verifications: {
    total: number;
    last30Days: number;
    byResult: Record<"VALID" | "REVOKED" | "TAMPERED" | "PENDING_CHAIN", number>;
  };
}

export function getInstitutionReportSummary() {
  return request<InstitutionReportSummary>("/api/institutions/reports/summary", { method: "GET" }, true);
}

/** Issue dates are stored as UTC calendar dates, so YYYY-MM-DD values are sent unchanged. */
export interface CertificateExportFilters {
  status?: "ACTIVE" | "REVOKED" | "";
  from?: string;
  to?: string;
}

/** Fetches the CSV export with the stored token. The endpoint needs the Authorization header, so a plain link can't be used. */
export async function downloadInstitutionCertificatesCsv(filters: CertificateExportFilters = {}) {
  if (!API_URL) throw new Error("The API URL is not configured.");

  const query = new URLSearchParams();
  if (filters.status) query.set("status", filters.status);
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);

  const token = getSessionToken();
  const response = await fetch(`${API_URL}/api/institutions/reports/certificates.csv?${query}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (response.status === 401 && token) endExpiredSession();
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (token && isPasswordChangeRequired(response.status, body)) requirePasswordChange();
    throw new ApiError((body && typeof body.error === "string" && body.error) || "The export could not be downloaded. Please try again.", response.status);
  }
  return response.blob();
}

export function getEmployerVerificationHistory(page = 1, limit = 20, filters: EmployerReportFilters = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), ...Object.fromEntries(reportQuery(filters)) });
  return request<EmployerVerificationHistoryResponse>(`/api/employers/verifications?${query}`, { method: "GET" }, true);
}

export type BatchVerificationResult = VerificationResult | "invalid_format";

export interface BatchVerificationItem {
  certificateUid: string;
  result: BatchVerificationResult;
  /** Valid, revoked and pending-chain results only. Tampered, not-found and invalid IDs never carry details. */
  summary?: {
    certificateType: string;
    programName: string;
    studentName: string;
    studentNumber: string;
    institutionName: string;
    issueDate: string;
  };
}

export interface BatchVerificationResponse {
  results: BatchVerificationItem[];
  /** IDs the server did not get to in time (or could not check); they can be sent again. */
  skipped: string[];
}

/** The most certificate IDs the server accepts in one batch request. */
export const BATCH_SIZE = 10;

/** Verifies up to BATCH_SIZE certificates exactly as single verification would, attributed to this employer. */
export function verifyCertificatesBatch(certificateUids: string[]) {
  return request<BatchVerificationResponse>("/api/employers/verify-batch", { method: "POST", body: JSON.stringify({ certificateUids }) }, true);
}

export type EmployerReportResult = "VALID" | "REVOKED" | "TAMPERED" | "PENDING_CHAIN" | "NOT_FOUND";

export interface EmployerReportSummary {
  range: { from: string; to: string; days: number };
  totals: { verifications: number; distinctCertificates: number };
  byResult: Record<EmployerReportResult, number>;
  byMethod: { QR: number; MANUAL_ID: number };
  topInstitutions: { name: string; certificates: number }[];
  perDay: { date: string; count: number }[];
}

/** Report dates are whole days (YYYY-MM-DD), sent unchanged. */
export interface EmployerReportFilters {
  from?: string;
  to?: string;
  result?: EmployerReportResult | "";
}

function reportQuery(filters: EmployerReportFilters) {
  const query = new URLSearchParams();
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);
  if (filters.result) query.set("result", filters.result);
  return query;
}

export function getEmployerReportSummary(filters: EmployerReportFilters = {}) {
  const { from, to } = filters;
  return request<EmployerReportSummary>(`/api/employers/reports/summary?${reportQuery({ from, to })}`, { method: "GET" }, true);
}

/** Fetches the verification report CSV with this tab's token (the endpoint needs the Authorization header). */
export async function downloadEmployerVerificationsCsv(filters: EmployerReportFilters = {}) {
  if (!API_URL) throw new Error("The API URL is not configured.");
  const token = getSessionToken();
  const response = await fetch(`${API_URL}/api/employers/reports/verifications.csv?${reportQuery(filters)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (response.status === 401 && token) endExpiredSession();
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (token && isPasswordChangeRequired(response.status, body)) requirePasswordChange();
    throw new ApiError((body && typeof body.error === "string" && body.error) || "The report could not be downloaded. Please try again.", response.status);
  }
  return response.blob();
}

export interface AdminOverview {
  institutions: { total: number; verified: number; awaitingVerification: number };
  students: { total: number };
  certificates: { total: number; active: number; revoked: number };
  verifications: { total: number };
}

export interface AdminInstitution {
  id: string;
  name: string;
  registrationNumber: string;
  contactEmail: string | null;
  isVerified: boolean;
  walletAddress: string | null;
  logoUrl: string | null;
  createdAt: string;
  certificatesIssued: number;
  // Live on-chain role; null when there is no wallet or the chain could not be read.
  isIssuer: boolean | null;
}

export interface AdminInstitutionListResponse {
  institutions: AdminInstitution[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface AdminInstitutionFilters {
  verified?: "true" | "false" | "";
  search?: string;
}

/** A confirmed role change, or one submitted but not mined within the backend's wait (HTTP 202). */
export interface AdminRoleChangeResponse {
  institutionId: string;
  walletAddress: string;
  transactionHash: string;
  status: "CONFIRMED" | "PENDING";
  blockNumber?: number | null;
  message?: string;
}

export type AdminAuditAction =
  | "INSTITUTION_VERIFIED"
  | "INSTITUTION_UNVERIFIED"
  | "ISSUER_GRANTED"
  | "ISSUER_REVOKED"
  | "VERIFICATION_STATUS_MISMATCH";

export interface AdminAuditLog {
  id: string;
  createdAt: string;
  adminEmail: string | null;
  /** True for entries the system wrote itself (no administrator), such as a status mismatch found by verification. */
  system?: boolean;
  action: AdminAuditAction | string;
  institution: { id: string | null; name: string | null } | null;
  /** System entries about a certificate. */
  certificate?: { id: string | null; uid: string | null };
  details: {
    transactionHash?: string | null;
    outcome?: string;
    failure?: string;
    certificateUid?: string | null;
    databaseStatus?: string | null;
    onChainRevoked?: boolean | null;
    [key: string]: unknown;
  };
}

export interface AdminAuditLogListResponse {
  auditLogs: AdminAuditLog[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function getAdminOverview() {
  return request<AdminOverview>("/api/admin/overview", { method: "GET" }, true);
}

export function getAdminInstitutions(page = 1, limit = 20, filters: AdminInstitutionFilters = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (filters.verified) query.set("verified", filters.verified);
  if (filters.search?.trim()) query.set("search", filters.search.trim());
  return request<AdminInstitutionListResponse>(`/api/admin/institutions?${query}`, { method: "GET" }, true);
}

export function setAdminInstitutionVerification(institutionId: string, isVerified: boolean) {
  return request<AdminInstitution>(`/api/admin/institutions/${encodeURIComponent(institutionId)}/verification`, {
    method: "PATCH",
    body: JSON.stringify({ isVerified }),
  }, true);
}

export function grantAdminInstitutionIssuer(institutionId: string) {
  return request<AdminRoleChangeResponse>(`/api/admin/institutions/${encodeURIComponent(institutionId)}/grant-issuer`, { method: "POST" }, true);
}

export function revokeAdminInstitutionIssuer(institutionId: string) {
  return request<AdminRoleChangeResponse>(`/api/admin/institutions/${encodeURIComponent(institutionId)}/revoke-issuer`, { method: "POST" }, true);
}

/** Absolute URL for an image path returned by the API (e.g. /api/assets/<id>), or null. */
export function apiAssetUrl(path: string | null | undefined) {
  if (!path || !API_URL) return null;
  return `${API_URL}${path}`;
}

/** An image ready to upload: base64 without the data: prefix. */
export interface ImageUpload {
  data: string;
  mimeType: "image/png" | "image/jpeg";
}

export interface InstitutionProfileDetails {
  name: string;
  registrationNumber: string;
  address: string | null;
  contactEmail: string | null;
  brandColor: string | null;
  walletAddress: string | null;
  isVerified: boolean;
  logoUrl: string | null;
  sealUrl: string | null;
  signatoryCount: number;
}

export interface InstitutionProfileUpdate {
  address?: string | null;
  contactEmail?: string | null;
  brandColor?: string | null;
}

export interface Signatory {
  id: string;
  name: string;
  title: string;
  signatureUrl: string | null;
  displayOrder: number;
}

export interface CreateSignatoryData {
  name: string;
  title: string;
  signature?: ImageUpload;
  confirmAuthorised?: boolean;
}

export function getInstitutionProfile() {
  return request<InstitutionProfileDetails>("/api/institutions/me/profile", { method: "GET" }, true);
}

export function updateInstitutionProfile(data: InstitutionProfileUpdate) {
  return request<InstitutionProfileDetails>("/api/institutions/me/profile", { method: "PATCH", body: JSON.stringify(data) }, true);
}

export function setInstitutionBrandImage(kind: "logo" | "seal", image: ImageUpload) {
  return request<InstitutionProfileDetails>(`/api/institutions/me/${kind}`, { method: "PUT", body: JSON.stringify(image) }, true);
}

/** Only unlinks the image; the stored asset is kept. */
export function removeInstitutionBrandImage(kind: "logo" | "seal") {
  return request<InstitutionProfileDetails>(`/api/institutions/me/${kind}`, { method: "DELETE" }, true);
}

export function getSignatories() {
  return request<{ signatories: Signatory[] }>("/api/institutions/me/signatories", { method: "GET" }, true);
}

export function createSignatory(data: CreateSignatoryData) {
  return request<Signatory>("/api/institutions/me/signatories", { method: "POST", body: JSON.stringify(data) }, true);
}

export function updateSignatory(signatoryId: string, data: { name?: string; title?: string; displayOrder?: number }) {
  return request<Signatory>(`/api/institutions/me/signatories/${encodeURIComponent(signatoryId)}`, { method: "PATCH", body: JSON.stringify(data) }, true);
}

/** `ids` must list every active signatory exactly once, in the new order. */
export function reorderSignatories(ids: string[]) {
  return request<{ signatories: Signatory[] }>("/api/institutions/me/signatories/order", { method: "PATCH", body: JSON.stringify({ ids }) }, true);
}

export function setSignatorySignature(signatoryId: string, image: ImageUpload, confirmAuthorised: boolean) {
  return request<Signatory>(`/api/institutions/me/signatories/${encodeURIComponent(signatoryId)}/signature`, {
    method: "PUT",
    body: JSON.stringify({ ...image, confirmAuthorised }),
  }, true);
}

export function removeSignatorySignature(signatoryId: string) {
  return request<Signatory>(`/api/institutions/me/signatories/${encodeURIComponent(signatoryId)}/signature`, { method: "DELETE" }, true);
}

/** Archives the signatory; it is never deleted. */
export function archiveSignatory(signatoryId: string) {
  return request<{ message: string }>(`/api/institutions/me/signatories/${encodeURIComponent(signatoryId)}`, { method: "DELETE" }, true);
}

export interface NumericRange {
  min: number;
  max: number;
}

/** The limits of design format version 1, as sent by GET /api/templates/options (inclusive). */
export interface DesignLimits {
  borderWidthMm: NumericRange;
  borderInsetMm: NumericRange;
  watermarkOpacity: NumericRange;
  logoHeightMm: NumericRange;
  institutionNameSizePt: NumericRange;
  titleSizePt: NumericRange;
  titleLetterSpacing: NumericRange;
  bodySizePt: NumericRange;
  bodyLineHeight: NumericRange;
  nameSizePt: NumericRange;
  footerSizePt: NumericRange;
  qrSizeMm: NumericRange;
  titleTextMaxLength: number;
  bodyTextMaxLength: number;
  footerTextMaxLength: number;
  maxSignatories: number;
  maxDesignBytes: number;
}

export interface TemplateOptions {
  fonts: { id: string; label: string; role: "heading" | "body" | "script" }[];
  placeholders: { name: string; label: string; sample: string }[];
  dateFormats: { id: TemplateDesign["fields"]["dateFormat"]; example: string }[];
  limits: DesignLimits;
  starters: { id: string; name: string; description: string; design: TemplateDesign }[];
}

export interface CertificateTemplateRecord {
  id: string;
  name: string;
  isDefault: boolean;
  isArchived: boolean;
  design: TemplateDesign;
  updatedAt: string;
}

export function getTemplateOptions() {
  return request<TemplateOptions>("/api/templates/options", { method: "GET" }, true);
}

export function getInstitutionTemplates(includeArchived = false) {
  return request<{ templates: CertificateTemplateRecord[] }>(`/api/institutions/me/templates?includeArchived=${includeArchived}`, { method: "GET" }, true);
}

export function getInstitutionTemplate(templateId: string) {
  return request<CertificateTemplateRecord>(`/api/institutions/me/templates/${encodeURIComponent(templateId)}`, { method: "GET" }, true);
}

export function createInstitutionTemplate(data: { name: string; design: TemplateDesign }) {
  return request<CertificateTemplateRecord>("/api/institutions/me/templates", { method: "POST", body: JSON.stringify(data) }, true);
}

export function updateInstitutionTemplate(templateId: string, data: { name: string; design: TemplateDesign }) {
  return request<CertificateTemplateRecord>(`/api/institutions/me/templates/${encodeURIComponent(templateId)}`, { method: "PUT", body: JSON.stringify(data) }, true);
}

export function cloneInstitutionTemplate(templateId: string, name: string) {
  return request<CertificateTemplateRecord>(`/api/institutions/me/templates/${encodeURIComponent(templateId)}/clone`, { method: "POST", body: JSON.stringify({ name }) }, true);
}

/** Makes the template the default, or clears the default when templateId is null. */
export function setDefaultInstitutionTemplate(templateId: string | null) {
  return request<{ defaultTemplateId: string | null }>("/api/institutions/me/templates/default", { method: "PUT", body: JSON.stringify({ templateId }) }, true);
}

export function setInstitutionTemplateArchived(templateId: string, archived: boolean) {
  return request<CertificateTemplateRecord>(`/api/institutions/me/templates/${encodeURIComponent(templateId)}/${archived ? "archive" : "unarchive"}`, { method: "POST" }, true);
}

export function getAdminAuditLogs(page = 1, limit = 20, action = "") {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (action) query.set("action", action);
  return request<AdminAuditLogListResponse>(`/api/admin/audit-logs?${query}`, { method: "GET" }, true);
}
// ----- Institution staff (managed by the owner) and institution activity -----

export interface InstitutionStaffMember {
  id: string;
  fullName: string;
  position: string | null;
  email: string;
  isActive: boolean;
  /** Still has the temporary password (has not signed in and changed it yet). */
  mustChangePassword: boolean;
  createdAt: string;
}

/** The active staff member, else the most recently added inactive one, else null. */
export function getInstitutionStaff() {
  return request<{ staff: InstitutionStaffMember | null }>("/api/institutions/me/staff", { method: "GET" }, true);
}

/** The temporary password is returned once, here. */
export function createInstitutionStaff(data: { fullName: string; position: string; email: string }) {
  return request<{ staff: InstitutionStaffMember; temporaryPassword: string }>("/api/institutions/me/staff", { method: "POST", body: JSON.stringify(data) }, true);
}

export function updateInstitutionStaff(staffId: string, data: { fullName?: string; position?: string; isActive?: boolean }) {
  return request<{ staff: InstitutionStaffMember }>(`/api/institutions/me/staff/${encodeURIComponent(staffId)}`, { method: "PATCH", body: JSON.stringify(data) }, true);
}

/** A new temporary password, returned once; the staff member must change it at their next sign-in. */
export function resetInstitutionStaffPassword(staffId: string) {
  return request<{ staff: InstitutionStaffMember; temporaryPassword: string }>(`/api/institutions/me/staff/${encodeURIComponent(staffId)}/reset-password`, { method: "POST" }, true);
}

export interface InstitutionActivityItem {
  id: string;
  createdAt: string;
  action: string;
  actionLabel: string;
  actor: { name: string; role: "owner" | "staff" };
  studentName?: string | null;
  staffName?: string | null;
}

export interface InstitutionActivityResponse {
  activity: InstitutionActivityItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function getInstitutionActivity(page = 1, limit = 10) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return request<InstitutionActivityResponse>(`/api/institutions/me/activity?${query}`, { method: "GET" }, true);
}
