import type { Page, Route } from "@playwright/test";
import templateOptions from "./template-options.json";

/**
 * One in-browser mock of the whole API with realistic sample content, shared by the screenshot, accessibility and
 * responsive specs. No backend, database, camera or wallet is needed. The older specs keep their own small mocks.
 */

// The mock's records are loose JSON on purpose (they mirror the server's responses).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = Record<string, any>;

export type Role = "institution" | "institution_staff" | "student" | "employer" | "admin";

export const USERS: Record<Role, Json> = {
  institution: { id: "institution-user", email: "registry@example.test", role: "institution" },
  institution_staff: { id: "staff-user", email: "records@example.test", role: "institution_staff" },
  student: { id: "student-user", email: "aisha.r@student.example.test", role: "student" },
  employer: { id: "employer-user", email: "hr@island-software.example.test", role: "employer" },
  admin: { id: "admin-user", email: "admin@platform.example.test", role: "admin" },
};

export const WALLET = "0x8a4f2B9C61D0e7a35F18B4C2D90E61A7C3d4e21B";
export const OTHER_WALLET = "0x31C05aeB1c8bd4B8a6BC2E3a7a7FC1c49A0F9A07";
export const LONG_NAME = "Maria-Fernanda Albuquerque Santos-Villareal de la Cruz";

/** One certificate ID per verification outcome. */
export const UIDS = {
  valid: "7f3a2c91-4b0e-4d6a-a8e5-91c2d3e4f5a6",
  revoked: "2b81d0e4-77c1-4f93-9a2d-03be1c2d3e4f",
  revokedPending: "2b81d0e4-77c1-4f93-9a2d-03be1c2d3e50",
  revokedMismatch: "2b81d0e4-77c1-4f93-9a2d-03be1c2d3e51",
  tampered: "91ac0f37-2e55-4b18-b0c4-6d7a1b2c3d4e",
  pending: "5d02b7a8-11f0-4c6e-8e33-a4f91b2c3d4e",
  notFound: "7f3a2c91-4b0e-4d6a-a8e5-91c3d3e4f5a6",
  error: "aaaaaaaa-0000-4000-8000-000000000001",
  rateLimited: "aaaaaaaa-0000-4000-8000-000000000002",
} as const;

const page1 = (total: number, limit = 20) => ({ page: 1, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });

const SEAL_COLOUR = "#7A1F3D";
const snapshot = {
  snapshotVersion: 1,
  template: { id: null, name: "Classic (built-in)" },
  design: {},
  institution: { name: "Example University", brandColor: SEAL_COLOUR, logoAssetId: null, sealAssetId: null },
  signatories: [
    { name: "Dr Anjali Beeharry", title: "Registrar", signatureAssetId: null },
    { name: "Prof. Marc Desvaux", title: "Vice-Chancellor", signatureAssetId: null },
  ],
};

const people = [
  ["Kavya Doorgakant", "kavya.d", "EU-2026-0412", "Software Engineering", 2026],
  ["Aisha Ramdin", "aisha.r", "EU-2023-0188", "Computer Science", 2023],
  [LONG_NAME, "m.albuquerque", "EU-2022-0931", "Software Engineering", 2022],
  ["Jean-Luc Moutou", "jl.moutou", "EU-2025-0057", "Data Science", 2025],
  ["Priya Seetaram", "priya.s", "EU-2023-0240", "Business Information Systems", 2023],
  ["Thomas Li Kwong Wing", "t.likwongwing", "EU-2022-0716", "Cyber Security", 2022],
  ["Nadia Bhunjun", "nadia.b", "EU-2024-0333", "Software Engineering", 2024],
  ["Ravi Gopaul", "ravi.g", "EU-2024-0349", "Computer Science", 2024],
] as const;

function student(index: number): Json {
  const [fullName, login, studentNumber, programName, enrollmentYear] = people[index % people.length];
  const copy = Math.floor(index / people.length);
  return {
    id: `student-${index + 1}`,
    fullName: copy ? `${fullName} ${copy + 1}` : fullName,
    studentNumber: copy ? `${studentNumber}-${copy}` : studentNumber,
    programName,
    enrollmentYear,
    dateOfBirth: "2004-02-02T00:00:00.000Z",
    user: { email: `${login}${copy || ""}@student.example.test` },
  };
}

const confirmedTx = { txHash: `0x${"9c".repeat(32)}`, status: "CONFIRMED", submittedAt: "2026-07-14T08:00:00.000Z" };

function certificate(overrides: Json = {}): Json {
  return {
    id: "cert-1",
    certificateUid: UIDS.valid,
    studentId: "student-3",
    certificateType: "Bachelor of Science (Honours)",
    programName: "Software Engineering",
    classification: "First Class Honours",
    issueDate: "2026-07-14T00:00:00.000Z",
    graduationDate: "2026-06-30T00:00:00.000Z",
    certificateHash: `0x${"ab".repeat(32)}`,
    status: "ACTIVE",
    revokedReason: null,
    templateId: "",
    templateName: "Classic (built-in)",
    student: { fullName: LONG_NAME, studentNumber: "EU-2022-0931" },
    institutionName: "Example University",
    renderSnapshot: snapshot,
    snapshotIsFallback: false,
    onChain: { issue: confirmedTx, revoke: null },
    ...overrides,
  };
}

const aisha = { studentId: "student-2", student: { fullName: "Aisha Ramdin", studentNumber: "EU-2023-0188" } };

const certificates: Json[] = [
  certificate(),
  certificate({ id: "cert-2", ...aisha, certificateUid: UIDS.revoked, certificateType: "Diploma", programName: "Computer Science", classification: null, status: "REVOKED", revokedReason: "Issued with the wrong programme name.", onChain: { issue: confirmedTx, revoke: confirmedTx } }),
  certificate({ id: "cert-3", studentId: "student-4", student: { fullName: "Jean-Luc Moutou", studentNumber: "EU-2025-0057" }, certificateUid: UIDS.pending, certificateType: "Master of Science", programName: "Data Science", issueDate: "2026-12-01T00:00:00.000Z", onChain: { issue: { ...confirmedTx, status: "PENDING" }, revoke: null } }),
  certificate({ id: "cert-4", studentId: "student-5", student: { fullName: "Priya Seetaram", studentNumber: "EU-2023-0240" }, certificateUid: "4c02b7a8-11f0-4c6e-8e33-a4f91b2c3d4e", programName: "Business Information Systems", onChain: { issue: { ...confirmedTx, status: "FAILED" }, revoke: null } }),
  certificate({ id: "cert-5", studentId: "student-6", student: { fullName: "Thomas Li Kwong Wing", studentNumber: "EU-2022-0716" }, certificateUid: "4c02b7a8-11f0-4c6e-8e33-a4f91b2c3d4f", certificateType: "Certificate", programName: "Cyber Security", onChain: { issue: null, revoke: null } }),
];

const studentCertificates: Json[] = [
  certificate({ ...aisha, id: "cert-1", programName: "Computer Science" }),
  certificate({ ...aisha, id: "cert-6", certificateUid: UIDS.pending, certificateType: "Certificate in Data Analytics", programName: "Data Science", issueDate: "2026-12-01T00:00:00.000Z", classification: null, onChain: { issue: { ...confirmedTx, status: "PENDING" }, revoke: null } }),
  certificates[1],
];

function correction(index: number, name: string, studentNumber: string, requestedAt: string, overrides: Json = {}): Json {
  return {
    id: `req-${index}`,
    requestDetails: "My name is spelled wrongly. It should read Aisha Ramdin, not Aisha Ramdeen.",
    status: "PENDING",
    stage: "pending",
    resolutionNote: null,
    requestedAt,
    resolvedAt: null,
    certificate: { id: "cert-1", certificateUid: UIDS.valid, certificateType: "Diploma", programName: "Computer Science", status: "ACTIVE" },
    replacement: null,
    student: { fullName: name, studentNumber },
    ...overrides,
  };
}

const corrections: Json[] = [
  correction(1, "Aisha Ramdin", "EU-2023-0188", "2026-11-30T08:04:00.000Z"),
  correction(2, "Jean-Luc Moutou", "EU-2025-0057", "2026-11-28T10:00:00.000Z", { certificate: { id: "cert-3", certificateUid: UIDS.pending, certificateType: "Master of Science", programName: "Data Science", status: "ACTIVE" } }),
  correction(3, LONG_NAME, "EU-2022-0931", "2026-11-25T10:00:00.000Z", { certificate: { id: "cert-1", certificateUid: UIDS.valid, certificateType: "Bachelor of Science (Honours)", programName: "Software Engineering", status: "ACTIVE" } }),
  correction(4, "Priya Seetaram", "EU-2023-0240", "2026-11-20T10:00:00.000Z", { status: "APPROVED", stage: "approved_awaiting_reissue", resolutionNote: "We will reissue it.", resolvedAt: "2026-11-21T10:00:00.000Z" }),
  correction(5, "Ravi Gopaul", "EU-2024-0349", "2026-11-10T10:00:00.000Z", { status: "REJECTED", stage: "rejected", resolutionNote: "The name matches our records.", resolvedAt: "2026-11-12T10:00:00.000Z" }),
];

/** What the student signed in as Aisha Ramdin asked for: one in progress, one finished with its replacement, one rejected. */
const studentCorrections: Json[] = [
  correction(11, "Aisha Ramdin", "EU-2023-0188", "2026-11-28T06:00:00.000Z", {
    requestDetails: "My graduation ceremony was on 2 August 2026, not 30 June. Please correct the graduation date.", status: "APPROVED", stage: "approved_awaiting_reissue",
    resolutionNote: "Confirmed with the ceremony register. We will reissue the certificate this week.", resolvedAt: "2026-12-01T06:15:00.000Z",
    certificate: { id: "cert-1", certificateUid: UIDS.valid, certificateType: "Bachelor of Science (Honours)", programName: "Computer Science", status: "ACTIVE" },
  }),
  correction(12, "Aisha Ramdin", "EU-2023-0188", "2026-08-30T06:00:00.000Z", {
    requestDetails: "The programme should be Computer Science, not Computing.", status: "APPROVED", stage: "completed", resolutionNote: "Reissued under the correct programme. The original is revoked.", resolvedAt: "2026-09-03T06:00:00.000Z",
    certificate: { id: "cert-2", certificateUid: UIDS.revoked, certificateType: "Diploma", programName: "Computer Science", status: "REVOKED" },
    replacement: { id: "cert-1", certificateUid: UIDS.valid, certificateType: "Bachelor of Science (Honours)" },
  }),
  correction(13, "Aisha Ramdin", "EU-2023-0188", "2026-06-02T06:00:00.000Z", {
    requestDetails: "My surname is spelt Ramdin with two letters n, please change it.", status: "REJECTED", stage: "rejected", resolutionNote: "Your name matches your national identity card.", resolvedAt: "2026-06-04T06:00:00.000Z",
    certificate: { id: "cert-6", certificateUid: UIDS.pending, certificateType: "Certificate in Data Analytics", programName: "Data Science", status: "ACTIVE" },
  }),
];

const studentNotifications: Json[] = [
  ["Your Bachelor of Science (Honours) certificate was verified: valid, by Island Software Ltd.", "VERIFICATION_REQUEST", "2026-12-02T04:04:00.000Z", false],
  ["Your correction request was approved. Confirmed with the ceremony register.", "CORRECTION_RESOLVED", "2026-12-01T06:15:00.000Z", false],
  ["Example University issued you a Certificate in Data Analytics certificate in Data Science.", "CERT_ISSUED", "2026-12-01T05:40:00.000Z", true],
  ["Your Diploma certificate was revoked. Reason: Issued with the wrong programme name.", "CERT_REVOKED", "2026-09-14T07:02:00.000Z", true],
].map(([message, type, createdAt, isRead], index) => ({ id: `sn-${index + 1}`, message, type, createdAt, isRead, relatedCertificateId: "cert-1", relatedCorrectionRequestId: type === "CORRECTION_RESOLVED" ? "req-11" : null }));

const notifications: Json[] = [
  ["Aisha Ramdin asked for a correction.", "CORRECTION_REQUEST", "2026-12-02T04:04:00.000Z", false],
  ["Your Master of Science for Jean-Luc Moutou was not recorded on the blockchain.", "CERT_ISSUED", "2026-12-01T12:40:00.000Z", false],
  ["Island Software Ltd verified a Bachelor of Science (Honours) issued to Aisha Ramdin. Result: valid.", "VERIFICATION_REQUEST", "2026-12-01T06:15:00.000Z", true],
  ["An anonymous verifier checked a Diploma. Result: revoked.", "VERIFICATION_REQUEST", "2026-11-28T12:48:00.000Z", true],
].map(([message, type, createdAt, isRead], index) => ({ id: `n-${index + 1}`, message, type, createdAt, isRead, relatedCertificateId: null, relatedCorrectionRequestId: null }));

const verifications: Json[] = (["VALID", "REVOKED", "TAMPERED", "PENDING_CHAIN", "VALID"] as const).map((result, index) => ({
  id: `v-${index + 1}`,
  result,
  method: index % 2 ? "MANUAL_ID" : "QR",
  verifiedAt: new Date(Date.UTC(2026, 11, 2 - index, 10, 32)).toISOString(),
  certificateUidQueried: certificates[index].certificateUid,
  certificate: { certificateUid: certificates[index].certificateUid, certificateType: certificates[index].certificateType, programName: certificates[index].programName },
  student: certificates[index].student,
  verifiedBy: index % 2 ? "Anonymous" : "Island Software Ltd",
}));

const institutions: Json[] = [
  { id: "inst-1", name: "Example University", registrationNumber: "MQA-2019-0412", contactEmail: "registry@example.test", isVerified: true, walletAddress: WALLET, logoUrl: null, createdAt: "2026-01-10T00:00:00.000Z", certificatesIssued: 1284, isIssuer: true },
  { id: "inst-2", name: "Island Polytechnic", registrationNumber: "MQA-2020-0077", contactEmail: "info@poly.example.test", isVerified: true, walletAddress: OTHER_WALLET, logoUrl: null, createdAt: "2026-02-10T00:00:00.000Z", certificatesIssued: 0, isIssuer: false },
  { id: "inst-3", name: "Northern College of Arts", registrationNumber: "MQA-2026-0003", contactEmail: "office@northern.example.test", isVerified: false, walletAddress: null, logoUrl: null, createdAt: "2026-11-20T00:00:00.000Z", certificatesIssued: 0, isIssuer: null },
  { id: "inst-4", name: "Southern Institute of Technology", registrationNumber: "MQA-2021-0150", contactEmail: "admin@sit.example.test", isVerified: true, walletAddress: OTHER_WALLET, logoUrl: null, createdAt: "2026-03-10T00:00:00.000Z", certificatesIssued: 86, isIssuer: null },
];

const auditLogs: Json[] = [
  { id: "a-1", createdAt: "2026-12-02T10:32:00.000Z", adminEmail: null, system: true, action: "VERIFICATION_STATUS_MISMATCH", institution: { id: "inst-1", name: "Example University" }, certificate: { id: "cert-1", uid: UIDS.valid }, details: { certificateUid: UIDS.valid, databaseStatus: "ACTIVE", onChainRevoked: true } },
  { id: "a-2", createdAt: "2026-12-01T09:10:00.000Z", adminEmail: "admin@platform.example.test", action: "ISSUER_GRANTED", institution: { id: "inst-1", name: "Example University" }, details: { outcome: "CONFIRMED", transactionHash: confirmedTx.txHash } },
  { id: "a-3", createdAt: "2026-11-30T09:10:00.000Z", adminEmail: "admin@platform.example.test", action: "INSTITUTION_VERIFIED", institution: { id: "inst-1", name: "Example University" }, details: {} },
  { id: "a-4", createdAt: "2026-11-29T09:10:00.000Z", adminEmail: "admin@platform.example.test", action: "ISSUER_REVOKED", institution: { id: "inst-2", name: "Island Polytechnic" }, details: { outcome: "FAILED", failure: "The administrator wallet has too little POL for the network fee." } },
];

/** The state behind the mock; a spec changes it to set up each case. */
export function mockState(overrides: Partial<ReturnType<typeof defaults>> = {}) {
  return { ...defaults(), ...overrides };
}

function defaults() {
  return {
    students: Array.from({ length: 46 }, (_, index) => student(index)) as Json[],
    institutions: institutions.map((item) => ({ ...item })) as Json[],
    profile: {
      id: "inst-1", name: "Example University", registrationNumber: "MQA-2019-0412", address: "Réduit, Moka, Mauritius", contactEmail: "registry@example.test",
      brandColor: SEAL_COLOUR, walletAddress: WALLET as string | null, isVerified: true, logoUrl: null as string | null, sealUrl: null as string | null, signatoryCount: 1,
    } as Json,
    issuerStatus: { hasWallet: true, isIssuer: true, walletAddress: WALLET, isVerified: true } as Json,
    staff: { id: "staff-1", fullName: "Mary Jackson", position: "Registrar assistant", email: "records@example.test", isActive: true, mustChangePassword: true, createdAt: "2026-11-30T09:00:00.000Z" } as Json | null,
    corrections: corrections as Json[],
    studentCorrections: studentCorrections as Json[],
    studentCertificates: studentCertificates as Json[],
    studentVerifications: null as Json[] | null,
    employerVerifications: null as Json[] | null,
    studentNotifications: studentNotifications.map((item) => ({ ...item })) as Json[],
    certificates: certificates as Json[],
    notifications: notifications.map((item) => ({ ...item })) as Json[],
    studentMustChangePassword: false,
    /** Paths (prefix match) answered with a 503, or never answered at all. */
    fail: [] as string[],
    hang: [] as string[],
    /** Every name, number, address and title as long as it can reasonably get. */
    longTexts: false,
    loginRateLimited: false,
    rateLimitSeconds: 240,
    calls: [] as { method: string; path: string; search: string; body: Json }[],
  };
}
export type MockState = ReturnType<typeof defaults>;

function verificationResult(uid: string): Json | null {
  const source = certificates.find((item) => item.certificateUid === uid) ?? certificates[0];
  const details = {
    certificateUid: uid, studentName: source.student.fullName, studentNumber: source.student.studentNumber, certificateType: source.certificateType,
    programName: source.programName, classification: source.classification, issueDate: source.issueDate, institutionName: source.institutionName,
  };
  const render = { snapshot, snapshotIsFallback: false, data: { ...details, graduationDate: source.graduationDate } };
  const revoked = (revocation: Json, revokedReason: string | null = "Issued with the wrong programme name.") => ({ result: "revoked", certificate: details, revokedReason, revocation, render });
  switch (uid) {
    case UIDS.valid: return { result: "valid", certificate: details, render };
    case UIDS.revoked: return revoked({ onChain: true, statusMismatch: false });
    case UIDS.revokedPending: return revoked({ onChain: false, statusMismatch: false });
    case UIDS.revokedMismatch: return revoked({ onChain: true, statusMismatch: true }, null);
    case UIDS.tampered: return { result: "tampered", certificateUid: uid };
    case UIDS.pending: return { result: "pending-chain", certificate: { ...details, classification: undefined } };
    default: return null;
  }
}

/** A day-by-day employer report for the requested range. */
function employerSummary(from: string, to: string) {
  const perDay: Json[] = [];
  for (let day = Date.parse(`${from}T00:00:00Z`), index = 0; day <= Date.parse(`${to}T00:00:00Z`); day += 86_400_000, index += 1) {
    perDay.push({ date: new Date(day).toISOString().slice(0, 10), count: [3, 8, 5, 0, 12, 7, 2][index % 7] });
  }
  return {
    range: { from, to, days: perDay.length },
    totals: { verifications: 164, distinctCertificates: 141 },
    byResult: { VALID: 148, REVOKED: 7, TAMPERED: 1, PENDING_CHAIN: 3, NOT_FOUND: 5 },
    byMethod: { QR: 61, MANUAL_ID: 103 },
    topInstitutions: [{ name: "Example University", certificates: 88 }, { name: "Island Polytechnic", certificates: 34 }, { name: "Southern Institute of Technology", certificates: 19 }],
    perDay,
  };
}

const longTexts: Record<string, string> = {
  fullName: LONG_NAME, studentName: LONG_NAME, studentNumber: "EU-2026-0412-INTERNATIONAL", verifiedBy: "Compagnie Mauricienne d’Informatique et de Télécommunications Ltée",
  programName: "International Business Administration, Telecommunications and Sustainable Development", certificateType: "Postgraduate Diploma in Interdisciplinary Engineering",
  institutionName: "École Supérieure d’Agronomie et de Technologie Alimentaire de Maurice", registrationNumber: "MQA-2019-0412-RODRIGUES-EXTENSION", contactEmail: "admissions.international@ecole-superieure-agronomie.example.test",
  email: "maria-fernanda.albuquerque-santos-villareal@students.example-university.test", adminEmail: "platform-administration.mauritius@testamur-platform.example.test",
  position: "Deputy Registrar, Examinations and International Student Records", templateName: "Graduation ceremony 2026, Faculty of Engineering",
};
/** The same answer with longTexts in it. Only fields that already hold text change. */
function lengthen(value: unknown, parent = ""): unknown {
  if (Array.isArray(value)) return value.map((item) => lengthen(item, parent));
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (typeof item !== "string") return [key, lengthen(item, key)];
    if (key === "name" && (/^institutions?$/.test(parent) || "registrationNumber" in value)) return [key, longTexts.institutionName];
    return [key, longTexts[key] ?? item];
  }));
}

export async function installMockApi(page: Page, state: MockState) {
  await page.route((url) => url.pathname.startsWith("/api/"), async (route: Route) => {
    const request = route.request();
    const cors = {
      "access-control-allow-origin": request.headers().origin ?? "*",
      "access-control-allow-headers": "Authorization, Content-Type",
      "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      "access-control-expose-headers": "Retry-After",
    };
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    const query = url.searchParams;
    const body: Json = request.postData() ? JSON.parse(request.postData()!) : {};
    state.calls.push({ method, path, search: url.search, body });
    const reply = (json: unknown, status = 200, headers: Record<string, string> = {}) => route.fulfill({ status, json: state.longTexts ? lengthen(json) : json, headers: { ...cors, ...headers } });
    const paged = (key: string, list: Json[], extra: Json = {}) => {
      const pageNumber = Number(query.get("page") ?? 1);
      const limit = Number(query.get("limit") ?? 20);
      return reply({ [key]: list.slice((pageNumber - 1) * limit, pageNumber * limit), ...extra, pagination: { ...page1(list.length, limit), page: pageNumber } });
    };
    let match: RegExpMatchArray | null;

    if (state.hang.some((prefix) => path.startsWith(prefix))) return undefined;
    if (state.fail.some((prefix) => path.startsWith(prefix))) return reply({ error: "Database unreachable or operation failed" }, 503);

    // ----- Sign in and registration -----
    if (path === "/api/auth/login") {
      if (state.loginRateLimited) return reply({ error: "Too many attempts. Please wait.", retryAfterSeconds: 720 }, 429);
      const role = (Object.keys(USERS) as Role[]).find((key) => USERS[key].email === body.email);
      if (!role || body.password !== "correct password") return reply({ error: "Invalid credentials" }, 401);
      return reply({ token: "mock-token", user: { ...USERS[role], mustChangePassword: role === "student" && state.studentMustChangePassword } });
    }
    if (path.startsWith("/api/auth/register/")) return reply({ message: "Registered" }, 201);
    if (path === "/api/auth/change-password") return reply({ message: "Password changed successfully" });

    // ----- Public verification -----
    if ((match = path.match(/^\/api\/verify\/([^/]+)$/))) {
      const uid = decodeURIComponent(match[1]);
      if (uid === UIDS.error) return reply({ error: "Certificate verification is temporarily unavailable" }, 503);
      if (uid === UIDS.rateLimited) return reply({ error: "Too many verification requests. Please wait a few minutes and try again.", retryAfterSeconds: state.rateLimitSeconds }, 429, { "Retry-After": String(state.rateLimitSeconds) });
      const result = verificationResult(uid);
      return result ? reply(result) : reply({ result: "not_found", message: "No certificate" }, 404);
    }

    // ----- Notifications -----
    const mine = () => (new URL(page.url()).pathname.startsWith("/student") ? state.studentNotifications : state.notifications);
    if (path === "/api/notifications/unread-count") return reply({ unreadCount: mine().filter((item) => !item.isRead).length });
    if (path === "/api/notifications/read-all") { mine().forEach((item) => { item.isRead = true; }); return reply({ updated: 1 }); }
    if (path === "/api/notifications") {
      const list = query.get("unread") === "true" ? mine().filter((item) => !item.isRead) : mine();
      return paged("notifications", list, { unreadCount: mine().filter((item) => !item.isRead).length });
    }
    if ((match = path.match(/^\/api\/notifications\/([^/]+)\/read$/))) return reply({ id: match[1], isRead: true });

    // ----- Student -----
    if (path === "/api/students/me") return reply({ fullName: "Aisha Ramdin", studentNumber: "EU-2023-0188", programName: "Computer Science", enrollmentYear: 2023, email: USERS.student.email, institutionName: "Example University", notifyOnVerification: true });
    if (path === "/api/students/me/certificates") return paged("certificates", state.studentCertificates);
    if ((match = path.match(/^\/api\/students\/me\/certificates\/([^/]+)$/))) {
      const found = state.studentCertificates.find((item) => item.id === match![1]);
      return found ? reply(found) : reply({ error: "Certificate not found" }, 404);
    }
    if (method === "POST" && (match = path.match(/^\/api\/students\/me\/certificates\/([^/]+)\/correction-requests$/))) {
      const source = state.studentCertificates.find((item) => item.id === match![1])!;
      const created = correction(20, "Aisha Ramdin", "EU-2023-0188", "2026-12-02T10:00:00.000Z", { requestDetails: body.requestDetails, certificate: { id: source.id, certificateUid: source.certificateUid, certificateType: source.certificateType, programName: source.programName, status: source.status } });
      state.studentCorrections = [created, ...state.studentCorrections];
      return reply(created, 201);
    }
    if (path === "/api/students/me/correction-requests") return reply({ correctionRequests: state.studentCorrections });
    if (path === "/api/students/me/verifications") return paged("verifications", state.studentVerifications ?? verifications);

    // ----- Institution -----
    if (path === "/api/institutions/me/profile") return reply(state.profile);
    if (path === "/api/institutions/me/issuer-status") return reply(state.issuerStatus);
    if (path === "/api/institutions/wallet") {
      state.issuerStatus = { hasWallet: true, isIssuer: false, walletAddress: body.walletAddress, isVerified: true };
      return reply({ id: "inst-1", name: "Example University", walletAddress: body.walletAddress, isVerified: true });
    }
    if (path === "/api/institutions/me/templates") {
      const starters = templateOptions.starters as Json[];
      return reply({
        templates: [
          { id: "t-1", name: "Degree, 2026", isDefault: true, isArchived: false, design: starters[0].design, updatedAt: "2026-11-02T09:00:00.000Z" },
          { id: "t-2", name: "Short courses", isDefault: false, isArchived: false, design: starters[1].design, updatedAt: "2026-10-12T09:00:00.000Z" },
        ],
      });
    }
    if ((match = path.match(/^\/api\/institutions\/me\/templates\/([^/]+)$/))) return reply({ id: match[1], name: "Degree, 2026", isDefault: true, isArchived: false, design: (templateOptions.starters as Json[])[0].design, updatedAt: "2026-11-02T09:00:00.000Z" });
    if (path === "/api/templates/options") return reply(templateOptions);
    if (path === "/api/institutions/me/signatories") return reply({ signatories: [{ id: "00000000-0000-4000-8000-000000000001", name: "Dr Anjali Beeharry", title: "Registrar", signatureUrl: null, displayOrder: 0 }, { id: "00000000-0000-4000-8000-000000000002", name: "Prof. Marc Desvaux", title: "Vice-Chancellor", signatureUrl: null, displayOrder: 1 }, { id: "00000000-0000-4000-8000-000000000003", name: "Dr Sunita Ramgoolam", title: "Dean of Faculty", signatureUrl: null, displayOrder: 2 }] });
    if (path === "/api/institutions/students") {
      if (method === "GET") return paged("students", state.students);
      const created = { id: `student-new-${state.students.length}`, ...body, dateOfBirth: body.dateOfBirth ?? null, user: { email: body.email } } as Json;
      state.students.unshift(created);
      return reply({ id: created.id, fullName: created.fullName, studentNumber: created.studentNumber, email: body.email, temporaryPassword: "vK7q29TmpL4xWc3Rz8HnQ5bJ_t-9dE2a" }, 201);
    }
    if ((match = path.match(/^\/api\/institutions\/students\/([^/]+)$/))) {
      const found = state.students.find((item) => item.id === match![1]);
      if (!found) return reply({ error: "Student not found" }, 404);
      if (method === "PUT") Object.assign(found, body);
      return reply(found);
    }
    if (path === "/api/institutions/certificates") {
      if (method === "GET") return paged("certificates", state.certificates);
      const holder = state.students.find((item) => item.id === body.studentId)!;
      const created = { ...state.certificates[0], ...body, id: "cert-new", certificateUid: "0c9d8e7f-1a2b-4c3d-8e4f-5a6b7c8d9e0f", certificateHash: `0x${"ab".repeat(32)}`, classification: body.classification ?? null, graduationDate: body.graduationDate ?? null, status: "ACTIVE", student: { fullName: holder.fullName, studentNumber: holder.studentNumber }, onChain: { issue: null, revoke: null } } as Json;
      state.certificates = [created, ...state.certificates];
      return reply(created, 201);
    }
    if (method === "PATCH" && (match = path.match(/^\/api\/institutions\/certificates\/([^/]+)\/revoke$/))) {
      const revoked = { ...state.certificates.find((item) => item.id === match![1])!, status: "REVOKED", revokedReason: body.revokedReason } as Json;
      state.certificates = state.certificates.map((item) => (item.id === revoked.id ? revoked : item));
      return reply(revoked);
    }
    if ((match = path.match(/^\/api\/institutions\/certificates\/([^/]+)$/))) {
      const found = state.certificates.find((item) => item.id === match![1]);
      return found ? reply(found) : reply({ error: "Certificate not found" }, 404);
    }
    if (path === "/api/institutions/correction-requests") {
      const status = query.get("status")?.toUpperCase();
      return paged("correctionRequests", state.corrections.filter((item) => !status || item.status === status), { pendingCount: state.corrections.filter((item) => item.status === "PENDING").length });
    }
    if ((match = path.match(/^\/api\/institutions\/correction-requests\/([^/]+)$/))) return reply(state.corrections.find((item) => item.id === match![1]) ?? state.corrections[0]);
    if (path === "/api/institutions/verifications") return paged("verifications", verifications.filter((item) => !query.get("result") || item.result === query.get("result")));
    if (path === "/api/institutions/reports/summary") {
      return reply({
        certificates: { total: 1284, active: 1262, revoked: 22, issueConfirmed: 1271, issuePending: 11, issueMissingOrFailed: 2 },
        verifications: { total: 4120, last30Days: 312, byResult: { VALID: 4018, REVOKED: 71, TAMPERED: 2, PENDING_CHAIN: 29 } },
      });
    }
    if (path === "/api/institutions/me/staff") return reply({ staff: state.staff });
    if (path === "/api/institutions/me/activity") {
      return paged("activity", Array.from({ length: 12 }, (_, index) => ({
        id: `act-${index}`, createdAt: new Date(Date.UTC(2026, 10, 30, 12, 59 - index)).toISOString(), action: "INSTITUTION_STUDENT_CREATED", actionLabel: index % 2 ? "Edited a student" : "Added a student",
        actor: index % 3 ? { name: "Example University", role: "owner" } : { name: "Mary Jackson", role: "staff" }, studentName: people[index % people.length][0],
      })));
    }

    // ----- Employer -----
    if (path === "/api/employers/verifications") {
      const result = query.get("result");
      return paged("verifications", (state.employerVerifications ?? verifications).filter((item) => !result || item.result === result));
    }
    if (path === "/api/employers/reports/summary") return reply(employerSummary(query.get("from")!, query.get("to")!));
    if (path === "/api/employers/verify-batch") {
      const outcomes = ["valid", "revoked", "tampered", "pending-chain", "not_found"];
      return reply({
        skipped: [],
        results: (body.certificateUids as string[]).map((id, index) => {
          const result = outcomes[index % outcomes.length];
          const summary = { certificateType: "Bachelor of Science (Honours)", programName: "Software Engineering", studentName: people[index % people.length][0], studentNumber: people[index % people.length][2], institutionName: "Example University", issueDate: "2026-07-14T00:00:00.000Z" };
          return ["valid", "revoked", "pending-chain"].includes(result) ? { certificateUid: id, result, summary } : { certificateUid: id, result };
        }),
      });
    }

    // ----- Administrator -----
    if (path === "/api/admin/overview") return reply({ institutions: { total: 14, verified: 12, awaitingVerification: 2 }, students: { total: 3812 }, certificates: { total: 5230, active: 5161, revoked: 69 }, verifications: { total: 18240 } });
    if (path === "/api/admin/institutions") {
      const verified = query.get("verified");
      const search = query.get("search")?.toLowerCase();
      return paged("institutions", state.institutions.filter((item) => (!verified || String(item.isVerified) === verified) && (!search || `${item.name} ${item.registrationNumber}`.toLowerCase().includes(search))));
    }
    if (method === "PATCH" && (match = path.match(/^\/api\/admin\/institutions\/([^/]+)\/verification$/))) {
      const found = state.institutions.find((item) => item.id === match![1])!;
      found.isVerified = body.isVerified;
      return reply(found);
    }
    if (method === "POST" && (match = path.match(/^\/api\/admin\/institutions\/([^/]+)\/(grant|revoke)-issuer$/))) {
      const found = state.institutions.find((item) => item.id === match![1])!;
      found.isIssuer = match[2] === "grant";
      return reply({ institutionId: found.id, walletAddress: found.walletAddress, transactionHash: confirmedTx.txHash, status: "CONFIRMED", blockNumber: 1 });
    }
    if (path === "/api/admin/audit-logs") return paged("auditLogs", auditLogs.filter((item) => !query.get("action") || item.action === query.get("action")));

    return reply({ error: `Not mocked: ${method} ${path}` }, 404);
  });
}

/** Signs this tab in (sessionStorage), as after a login. */
export async function signInAs(page: Page, role: Role, extra: Json = {}) {
  await page.addInitScript(({ token, user }) => {
    if (sessionStorage.getItem("__seeded")) return;
    sessionStorage.setItem("__seeded", "1");
    sessionStorage.setItem("credential-ecosystem-token", token);
    sessionStorage.setItem("credential-ecosystem-user", user);
  }, { token: "mock-token", user: JSON.stringify({ ...USERS[role], ...extra }) });
}

export interface FakeWallet {
  /** The account MetaMask gives this site. */
  account?: string;
  /** Whether this site is already connected (eth_accounts answers without a prompt). */
  connected?: boolean;
  chainId?: string;
}

/** A stand-in MetaMask: connects, reports and switches its network, and declines every signature. */
export async function installFakeWallet(page: Page, options: FakeWallet = {}) {
  await page.addInitScript(({ account, connected, chainId }) => {
    const listeners: Record<string, ((value: unknown) => void)[]> = {};
    let isConnected = connected;
    let chain = chainId;
    (window as unknown as { ethereum: unknown }).ethereum = {
      request: async ({ method, params }: { method: string; params?: { chainId: string }[] }) => {
        if (method === "eth_chainId") return chain;
        if (method === "eth_accounts") return isConnected ? [account] : [];
        if (method === "eth_requestAccounts") { isConnected = true; return [account]; }
        if (method === "wallet_switchEthereumChain") {
          chain = params![0].chainId;
          (listeners.chainChanged ?? []).forEach((listener) => listener(chain));
          return null;
        }
        throw Object.assign(new Error("User rejected the request."), { code: 4001 });
      },
      on(event: string, listener: (value: unknown) => void) { (listeners[event] ??= []).push(listener); },
      removeListener(event: string, listener: (value: unknown) => void) { listeners[event] = (listeners[event] ?? []).filter((item) => item !== listener); },
    };
  }, { account: options.account ?? WALLET, connected: options.connected ?? true, chainId: options.chainId ?? "0x13882" });
}

/** The next request for the camera is refused at once, whatever camera this computer has. Call it on an open page. */
export async function refuseCamera(page: Page) {
  await page.evaluate(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { configurable: true, value: () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")) });
  });
}
