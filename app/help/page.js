"use client";
import { useEffect, useState } from "react";
import { loadDB, saveDB, currentUser, uid } from "../../lib/db";

export default function Help() {
  const [db, setDb] = useState(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState("");
  useEffect(() => { setDb(loadDB()); }, []);
  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;
  const user = currentUser(db);

  function submit(e) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const t = { id: uid("T"), subject: subject.trim(), message: message.trim(), status: "Open", createdAt: new Date().toISOString(), userPhone: user ? user.phone : "guest" };
    const next = { ...db, tickets: [t, ...db.tickets] };
    saveDB(next); setDb(next);
    setSubject(""); setMessage(""); setDone("Ticket " + t.id + " created. Our team will reply here.");
  }

  return (
    <section className="section"><div className="container">
      <h1>Help &amp; legal support</h1>
      <p>If a video of you is spreading, do not panic and do not pay anyone who promises “uploader details”. Report it, preserve the evidence, and let us handle the takedown and the complaint.</p>
      <div className="grid grid-2">
        <div className="card">
          <h3>Emergency steps (right now)</h3>
          <ol>
            <li>Take screenshots of the post and the uploader profile.</li>
            <li>Copy the link. Note the date and time.</li>
            <li>Report it here on HerHonour — evidence is preserved at once.</li>
            <li>File a complaint at <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a> or your nearest police station.</li>
            <li>Do not download, forward or share the video further.</li>
          </ol>
        </div>
        <div className="card">
          <h3>What we can and cannot do</h3>
          <p><strong>We can:</strong> remove public posts fast, de-index Google results, block re-uploads by hash, and prepare your complaint draft.</p>
          <p><strong>We cannot:</strong> see private WhatsApp or Telegram groups, or get a uploader's real name, phone or IP directly. Only the police can get those from the platform, through a legal request.</p>
        </div>
      </div>
      <h2>Open a support ticket</h2>
      {done && <div className="success">{done}</div>}
      <form onSubmit={submit}>
        <label>Subject</label>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Need help filing a cybercrime complaint" />
        <label>Your message</label>
        <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us what happened and what you need." />
        <p style={{ marginTop: 12 }}><button className="btn" type="submit">Create ticket</button></p>
      </form>
      <h2>Your tickets</h2>
      {db.tickets.map((t) => (
        <div className="card" key={t.id}>
          <p><strong>{t.id} — {t.subject}</strong> <span className={`badge ${t.status === "Open" ? "badge-open" : "badge-answered"}`}>{t.status}</span></p>
          <p>{t.message}</p>
          <p className="muted">{new Date(t.createdAt).toLocaleString("en-IN")}</p>
        </div>
      ))}
    </div></section>
  );
}
