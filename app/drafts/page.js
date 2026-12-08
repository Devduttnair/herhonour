"use client";
import { useEffect, useState } from "react";
import { loadDB } from "../../lib/db";

const DRAFTS = [
  {
    id: "it-act",
    title: "IT Act takedown notice (India)",
    body: `To: Grievance Officer / Nodal Officer, [Platform Name]\nSubject: Takedown of non-consensual intimate content — IT Act 2000, Section 79 and IT Rules 2021\n\nDear Sir / Madam,\n\nI am writing to request the immediate removal of content posted without consent, under Section 79 of the Information Technology Act 2000 and Rule 3(1)(d) of the IT (Intermediary Guidelines and Digital Media Ethics Code) Rules 2021.\n\nContent link: [PASTE LINK]\nDate seen: [DATE] at [TIME]\nUploader / account: [USERNAME / PROFILE LINK]\n\nThis is a real private video / morphed or deepfake image of the victim, shared without consent. It violates the victim's privacy and dignity. Please remove the content within 24 hours, disable access, and preserve the uploader's account details for law enforcement.\n\nThe victim's identity is kept private in this notice. Contact for follow-up: [YOUR EMAIL / PHONE]\n\nThank you,\n[YOUR NAME] — via HerHonour`,
  },
  {
    id: "dmca",
    title: "DMCA takedown notice (international platforms)",
    body: `To: DMCA Agent, [Platform Name]\nSubject: DMCA Takedown Notice — Non-consensual intimate imagery\n\nI am the victim (or the victim's authorised representative) and I request the removal of the following infringing content under the Digital Millennium Copyright Act (17 U.S.C. § 512).\n\nInfringing content link: [PASTE LINK]\nOriginal work: private photo / video of the victim, never published with consent.\nUploader / account: [USERNAME / PROFILE LINK]\n\nI have a good faith belief that the use of this material is not authorised by the copyright owner, its agent, or the law. The information in this notice is accurate, and under penalty of perjury I am authorised to act on behalf of the owner of the exclusive right that is allegedly infringed.\n\nPlease remove the content, disable access, and prevent re-upload of the same file (hash match). Contact: [YOUR NAME, EMAIL, PHONE]\n\nSignature: [YOUR NAME] — via HerHonour`,
  },
  {
    id: "google",
    title: "Google de-indexing request",
    body: `To: Google Legal / Search Console — Remove non-consensual explicit imagery\n\nRequest type: Remove non-consensual explicit or intimate personal images from Google Search.\n\nPage URL(s) to remove: [PASTE LINK(S)]\nImage URL(s): [PASTE IMAGE LINK(S) IF KNOWN]\n\nThis is a real private video / photo, or a fake (deepfake / morphed) intimate image of the victim, shared without consent. It appears in Google Search results and causes continuing harm.\n\nI request removal of these URLs from Google Search under Google's policy on non-consensual explicit imagery. The victim's identity should be kept private.\n\nContact: [YOUR NAME, EMAIL] — via HerHonour`,
  },
  {
    id: "cybercrime",
    title: "Cybercrime.gov.in complaint draft",
    body: `Complaint for cybercrime.gov.in (National Cyber Crime Reporting Portal)\n\nCategory: Cyber crime against women / circulation of obscene / non-consensual content.\n\n1. What happened: A private video / photo of the victim (or a deepfake using her face) was shared without consent on [PLATFORM] on [DATE] at [TIME]. Link: [PASTE LINK]. Uploader: [USERNAME / PROFILE LINK].\n\n2. Evidence preserved: URL, date and time seen, screenshot of the post and the uploader profile, and the file hash. The video was NOT downloaded or forwarded further.\n\n3. What I request:\n   (a) Removal of the content from the platform and from search results;\n   (b) The platform to preserve the uploader's account details;\n   (c) The police to obtain the uploader's IP address, email and phone number from the platform through a legal request;\n   (d) Action against the uploader under the IT Act 2000 and IPC / BNS provisions for voyeurism, stalking and outraging modesty, as applicable.\n\n4. Victim details: [NAME, PHONE, EMAIL, ADDRESS — as required by the portal].\n\nFile this at https://cybercrime.gov.in (Report Women / Child Related Crime) or at your nearest police station / cyber cell. Keep the acknowledgement number safe. — Drafted with HerHonour`,
  },
];

export default function Drafts() {
  const [copied, setCopied] = useState("");
  const [db, setDb] = useState(null);
  useEffect(() => { setDb(loadDB()); }, []);
  function copy(id, body) {
    navigator.clipboard?.writeText(body).then(() => setCopied(id)).catch(() => setCopied(""));
  }
  return (
    <section className="section"><div className="container">
      <h1>Ready takedown drafts</h1>
      <p>Copy, fill the [bracket] details, and send. These are the exact drafts our team uses for every case.</p>
      {DRAFTS.map((d) => (
        <div className="card" key={d.id}>
          <h3>{d.title}</h3>
          <pre className="draft">{d.body}</pre>
          <p><button className="btn btn-small" onClick={() => copy(d.id, d.body)}>{copied === d.id ? "Copied ✓" : "Copy draft"}</button></p>
        </div>
      ))}
      <div className="notice"><strong>Never pay anyone for “uploader details”.</strong> Real name, phone, IP and email come only from the platform, through a police legal request. Anyone selling them is running a scam.</div>
    </div></section>
  );
}
