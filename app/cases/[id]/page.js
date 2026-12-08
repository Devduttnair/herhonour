"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { loadDB, saveDB, currentUser } from "../../../lib/db";

function badge(status) {
  if (status === "Removed") return "badge-removed";
  if (status === "In Review") return "badge-review";
  return "badge-submitted";
}

export default function CaseDetail() {
  const params = useParams();
  const [db, setDb] = useState(null);
  const [proof, setProof] = useState("");
  const [legalNote, setLegalNote] = useState("");
  useEffect(() => { setDb(loadDB()); }, []);
  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;
  const c = db.cases.find((x) => x.id === params.id);
  if (!c) return <section className="section"><div className="container"><h1>Case not found</h1><Link href="/cases">Back to cases</Link></div></section>;
  const user = currentUser(db);

  function update(fn) {
    const next = { ...db, cases: db.cases.map((x) => (x.id === c.id ? fn({ ...x }) : x)) };
    saveDB(next); setDb(next);
  }
  function advance() {
    const nextStatus = c.status === "Submitted" ? "In Review" : "Removed";
    update((x) => {
      x.status = nextStatus;
      x.timeline = [...x.timeline, { date: new Date().toISOString(), text: nextStatus === "In Review" ? "Takedown notice sent under IT Act and DMCA. Case moved to In Review." : "Removed. Proof saved and Google de-indexing requested." }];
      if (nextStatus === "Removed" && proof.trim()) x.proof = proof.trim();
      return x;
    });
  }
  function fileLegal() {
    update((x) => {
      x.legalRequest = { status: "Filed", note: legalNote.trim() || "Cybercrime complaint filed. Police asked to request IP, email and phone from the platform through legal process." };
      x.timeline = [...x.timeline, { date: new Date().toISOString(), text: "Police legal request filed — private uploader details requested through legal process." }];
      return x;
    });
  }

  return (
    <section className="section"><div className="container">
      <p><Link href="/cases">← All cases</Link></p>
      <h1>{c.id} — {c.title}</h1>
      <p><span className={`badge ${badge(c.status)}`}>{c.status}</span> · {c.type} · {c.platform} · Reported {new Date(c.createdAt).toLocaleString("en-IN")}</p>
      <p>{c.description}</p>
      <div className="grid grid-2">
        <div className="card">
          <h3>Evidence (preserved)</h3>
          <p><strong>Link:</strong> <a href={c.evidence.url} target="_blank" rel="noreferrer">{c.evidence.url}</a></p>
          <p><strong>Date / time seen:</strong> {c.evidence.date} {c.evidence.time}</p>
          <p><strong>Screenshot:</strong> {c.evidence.screenshotNote}</p>
          <p><strong>Hash:</strong> {c.evidence.hash}</p>
          {c.proof && <div className="success"><strong>Removal proof:</strong> {c.proof}</div>}
        </div>
        <div className="card">
          <h3>Uploader — public details</h3>
          <p><strong>Username:</strong> {c.uploader.username}</p>
          <p><strong>Profile:</strong> <a href={c.uploader.profileUrl} target="_blank" rel="noreferrer">{c.uploader.profileUrl}</a></p>
          <p><strong>Followers:</strong> {c.uploader.followers}</p>
          <p><strong>Upload time:</strong> {c.uploader.uploadTime}</p>
          <p><strong>Bio:</strong> {c.uploader.bio}</p>
          <p className="muted">Real name, phone, IP and email are private. Only the police can get them from the platform, through a legal request.</p>
        </div>
      </div>
      <div className="card">
        <h3>Timeline</h3>
        <ul className="timeline">{c.timeline.map((t, i) => (<li key={i}><small>{new Date(t.date).toLocaleString("en-IN")}</small>{t.text}</li>))}</ul>
      </div>
      <div className="grid grid-2">
        <div className="card">
          <h3>Move this case forward</h3>
          {c.status !== "Removed" ? (
            <>
              {c.status === "In Review" && (<><label>Removal proof (shown when marked Removed)</label><input value={proof} onChange={(e) => setProof(e.target.value)} placeholder="e.g. Link now shows 'content unavailable', screenshot saved" /></>)}
              <p><button className="btn" onClick={advance}>{c.status === "Submitted" ? "Send takedown → In Review" : "Mark as Removed"}</button></p>
            </>
          ) : <p><span className="badge badge-removed">Removed</span> This case is closed with proof.</p>}
          <p><Link className="btn btn-ghost btn-small" href="/drafts">Open takedown drafts →</Link></p>
        </div>
        <div className="card">
          <h3>Police legal request</h3>
          <p><strong>Status:</strong> {c.legalRequest.status}</p>
          <p>{c.legalRequest.note}</p>
          {c.legalRequest.status !== "Filed" && (
            <>
              <label>Note for the complaint (optional)</label>
              <input value={legalNote} onChange={(e) => setLegalNote(e.target.value)} placeholder="e.g. Complaint filed at cybercrime.gov.in, ref no. …" />
              <p><button className="btn btn-small" onClick={fileLegal}>Mark legal request as filed</button></p>
            </>
          )}
          <p className="muted">We never hack, pay, or buy private details. The legal route is the only correct way.</p>
        </div>
      </div>
      {!user && <div className="notice">Sign up to report your own case and track it here. <Link href="/auth">Sign up free →</Link></div>}
    </div></section>
  );
}
