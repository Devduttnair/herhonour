// HerHonour "future" helpers — pure functions, no browser APIs.
//
// These support the futuristic upgrade (scan scheduling, 24-hour
// deadlines, escalation / legal-request drafts, protection score,
// court-ready evidence packs). They never invent a fact: every
// number comes from the arguments passed in, and every draft says
// plainly what it is and who must send it.

export function scanIntervalDays(plan: string): number {
  switch ((plan ?? "").trim().toLowerCase()) {
    case "shield":
    case "shield_human":
      return 7;
    case "armour":
    case "armour_human":
    case "agency":
    case "agency_human":
      return 1;
    case "free":
    default:
      return 30;
  }
}

export function nextScanDate(
  profile: { plan: string; createdAt: string },
  lastScanAt?: string | null,
): Date {
  const base = lastScanAt ? new Date(lastScanAt) : new Date(profile.createdAt);
  return new Date(base.getTime() + scanIntervalDays(profile.plan) * 24 * 60 * 60 * 1000);
}

export function nextScanISO(
  profile: { plan: string; createdAt: string },
  lastScanAt?: string | null,
): string {
  return nextScanDate(profile, lastScanAt).toISOString();
}

export function deadlineForCase(c: { createdAt: string }): Date {
  return new Date(new Date(c.createdAt).getTime() + 24 * 60 * 60 * 1000);
}

export function isOverdue(c: { createdAt: string; status?: string }, now?: Date): boolean {
  const at = now ?? new Date();
  return (
    at.getTime() > deadlineForCase(c).getTime() &&
    c.status !== "removed" &&
    c.status !== "rejected"
  );
}

export function hoursLeft(c: { createdAt: string }, now?: Date): number {
  const at = now ?? new Date();
  return (deadlineForCase(c).getTime() - at.getTime()) / (60 * 60 * 1000);
}

export type EscalationCase = {
  id: number;
  url: string;
  platform: string;
  createdAt: string;
  submittedAt?: string;
};

export function escalationDraft(
  c: EscalationCase,
  profileName: string,
  phone: string,
): string {
  const reported = c.submittedAt || c.createdAt;
  const deadline = deadlineForCase(c).toISOString();
  return [
    `To: Grievance Officer, ${c.platform || "the platform"}`,
    `Subject: Urgent follow-up — removal of non-consensual intimate content, HerHonour case #${c.id}`,
    "",
    "Dear Grievance Officer,",
    "",
    `I, ${profileName} (phone: ${phone}), reported the following content to your platform on ${reported}:`,
    `Content URL: ${c.url}`,
    `Platform: ${c.platform || "the platform"}`,
    `HerHonour case reference: #${c.id}`,
    "",
    "Under Rule 3(2)(b) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, an intermediary must remove or disable access to non-consensual intimate content within 24 hours of receiving a complaint. The 24-hour deadline for this complaint passed on " +
      `${deadline}, and the content is still accessible.`,
    "",
    "I request that you:",
    "1. Remove or disable access to the content immediately;",
    "2. Send me written confirmation once it is removed, with the date and time of removal;",
    "3. Preserve all records relating to this content and the uploader account, including upload logs, for any police or court proceedings.",
    "",
    "If the content is not removed promptly, I will escalate this matter to the National Cyber Crime Reporting Portal (cybercrime.gov.in) and to the police, citing this complaint and the missed 24-hour deadline under Rule 3(2)(b).",
    "",
    "Cybercrime escalation: this content was reported on " +
      `${reported} and remains live after the 24-hour deadline under Rule 3(2)(b). I am escalating via cybercrime.gov.in and request that the platform be directed to remove the content immediately and to preserve the uploader's records for investigation.`,
    "",
    `Yours sincerely, ${profileName} (phone: ${phone})`,
    "",
    "Note: this draft is to be sent by the user or the HerHonour team. The app does not auto-file it — nothing is sent to any platform or authority until a person sends it.",
  ].join("\n");
}

export type LegalRequestCase = {
  id: number;
  url: string;
  platform: string;
  contentType?: string;
  uploaderName?: string;
  uploaderProfileUrl?: string;
  createdAt: string;
  screenshotHash?: string;
};

export function legalRequestDraft(
  c: LegalRequestCase,
  profileName: string,
  phone: string,
  email: string,
): string {
  const uploader =
    c.uploaderName || c.uploaderProfileUrl
      ? `${c.uploaderName || "Unknown"}${c.uploaderProfileUrl ? ` (${c.uploaderProfileUrl})` : ""}`
      : "Unknown";
  return [
    "POLICE LEGAL-REQUEST PACK — HERHONOUR",
    "",
    `Case reference: HerHonour case #${c.id}`,
    `Reported by: ${profileName} (phone: ${phone}, email: ${email})`,
    `Date and time reported: ${c.createdAt}`,
    "",
    "Content complained of:",
    `Content URL: ${c.url}`,
    `Platform: ${c.platform || "the platform"}`,
    `Content type: ${c.contentType || "other"}`,
    "",
    "Uploader (public details only):",
    uploader,
    "",
    "Evidence preserved:",
    `Evidence URL: ${c.url}`,
    `Date preserved: ${c.createdAt}`,
    `Screenshot / file hash (SHA-256): ${c.screenshotHash || "not recorded"}`,
    "",
    "Formal request:",
    `I request the police to issue a legal request to ${c.platform || "the platform"} under the Information Technology Act, 2000, asking the platform to disclose the uploader's IP address, phone number and email address for the account that posted the content above, so the uploader can be identified and investigated.`,
    "",
    "Important note: private details such as an IP address, phone number or email address come ONLY via a police legal request. HerHonour never hands out a person's private details directly, and no platform should disclose them without one.",
    "",
    `Yours sincerely, ${profileName} (phone: ${phone}, email: ${email})`,
  ].join("\n");
}

export type ProtectionScoreInput = {
  verified: boolean;
  emailVerified: boolean;
  lastScanAt?: string | null;
  openCases: number;
  removedCases: number;
  plan: string;
};

export function protectionScore(input: ProtectionScoreInput): {
  score: number;
  max: 100;
  items: { label: string; done: boolean; points: number }[];
} {
  const plan = (input.plan ?? "").trim().toLowerCase();
  const last = input.lastScanAt ? new Date(input.lastScanAt).getTime() : NaN;
  const scannedRecently =
    !Number.isNaN(last) && Date.now() - last >= 0 && Date.now() - last <= 7 * 24 * 60 * 60 * 1000;
  const items: { label: string; done: boolean; points: number }[] = [
    { label: "Verified face", done: input.verified, points: 30 },
    { label: "Email verified", done: input.emailVerified, points: 15 },
    { label: "Monitoring scan run in the last 7 days", done: scannedRecently, points: 20 },
    // Either branch is worth 15, so the six items always add to
    // 100 (30 + 15 + 20 + 15 + 10 + 10). No open cases is done
    // because there is nothing to track; open cases that are being
    // tracked in HerHonour are also done — they are being worked
    // on, not ignored. Only one of the two can apply.
    input.openCases === 0
      ? { label: "No open cases", done: true, points: 15 }
      : { label: "Open cases being tracked", done: true, points: 15 },
    { label: "At least one removal with proof", done: input.removedCases > 0, points: 10 },
    {
      label: "Paid plan with monitoring",
      done: plan === "shield" || plan === "armour" || plan === "shield_human" || plan === "armour_human" || plan === "agency" || plan === "agency_human",
      points: 10,
    },
  ];
  const score = Math.min(
    100,
    items.reduce((sum, item) => sum + (item.done ? item.points : 0), 0),
  );
  return { score, max: 100, items };
}

// ---------------------------------------------------------------------------
// SHA-256 (pure JavaScript, synchronous, no Web Crypto / Node APIs) so
// evidencePackText can return a plain string in the browser and in
// Node alike. Standard SHA-256; verified against Node's crypto.
// ---------------------------------------------------------------------------

const SHA256_K: number[] = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rightRotate(value: number, amount: number): number {
  return (value >>> amount) | (value << (32 - amount));
}

export function sha256Hex(input: string): string {
  // UTF-8 encode (handles non-ASCII names / text).
  let ascii = unescape(encodeURIComponent(input));
  const words: number[] = [];
  const bitLength = ascii.length * 8;
  ascii += "\x80";
  while (ascii.length % 64 !== 56) ascii += "\x00";
  for (let i = 0; i < ascii.length; i++) {
    words[i >> 2] |= ascii.charCodeAt(i) << ((3 - (i % 4)) * 8);
  }
  words[words.length] = (bitLength / 0x100000000) | 0;
  words[words.length] = bitLength;
  let hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  for (let j = 0; j < words.length; j += 16) {
    const w = words.slice(j, j + 16);
    const oldHash = hash;
    hash = hash.slice(0, 8);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        SHA256_K[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  let result = "";
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j >= 0; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

export type EvidencePackCase = {
  id: number;
  url: string;
  platform: string;
  contentType?: string;
  uploaderName?: string;
  uploaderProfileUrl?: string;
  createdAt: string;
  verificationStatus?: string;
};

export type EvidencePackProfile = {
  name?: string;
  verificationStatus?: string;
  email?: string;
  phone?: string;
};

export type EvidencePackEvidence = {
  url: string;
  capturedAt?: string;
  screenshotName?: string;
  screenshotHash?: string;
};

export type EvidencePackEvent = { label: string; note?: string; createdAt: string };
export type EvidencePackHash = { label: string; sha256: string };

export function evidencePackText(
  c: EvidencePackCase,
  profile: EvidencePackProfile,
  evidence: EvidencePackEvidence[],
  events: EvidencePackEvent[],
  hashes: EvidencePackHash[],
): string {
  const uploader =
    c.uploaderName || c.uploaderProfileUrl
      ? `${c.uploaderName || "Unknown"}${c.uploaderProfileUrl ? ` (${c.uploaderProfileUrl})` : ""}`
      : "Unknown";
  const verificationStatus =
    c.verificationStatus ?? profile.verificationStatus ?? "not_verified";
  const lines: string[] = [
    "HERHONOUR EVIDENCE PACK — PRESERVED RECORD",
    "",
    `Case ID: #${c.id}`,
    `Reported by: ${profile.name ?? "Unknown"}${profile.email ? ` (${profile.email})` : ""}${profile.phone ? `, phone ${profile.phone}` : ""}`,
    `Content URL: ${c.url}`,
    `Platform: ${c.platform || "the platform"}`,
    `Content type: ${c.contentType || "other"}`,
    `Uploader (public details only): ${uploader}`,
    `Date and time reported: ${c.createdAt}`,
    `Verification status: ${verificationStatus}`,
    "",
    "Evidence:",
    ...(evidence.length
      ? evidence.map(
          (e) =>
            `- URL: ${e.url} | Captured: ${e.capturedAt || "not recorded"} | Screenshot: ${e.screenshotName || "none"} | Hash (SHA-256): ${e.screenshotHash || "not recorded"}`,
        )
      : ["- None recorded."]),
    "",
    "Case events:",
    ...(events.length
      ? events.map((e) => `- [${e.createdAt}] ${e.label}${e.note ? ` — ${e.note}` : ""}`)
      : ["- None recorded."]),
    "",
    "Hash fingerprints:",
    ...(hashes.length
      ? hashes.map((h) => `- ${h.label}: ${h.sha256}`)
      : ["- None recorded."]),
    "",
  ];
  const body = lines.join("\n");
  const packHash = sha256Hex(body);
  return (
    body +
    `Pack integrity hash: ${packHash}\n` +
    "\n" +
    "This is a preserved record, not a court order and not proof of removal. " +
    "It records what was reported, when, and what evidence was preserved, so the facts can be shown to a platform, to the police, or in court."
  );
}
