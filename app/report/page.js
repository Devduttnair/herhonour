"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { loadDB, saveDB, uid } from "../../lib/db";

export default function ReportPage() {
  const [db, setDb] = useState(null);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("Leaked video");
  const [platform, setPlatform] = useState("Instagram");
  const [url, setUrl] = useState("");
  const [desc, setDesc] = useState("");
  const [uploader, setUploader] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [shot, setShot] = useState("");
  const [done, setDone] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { setDb(loadDB()); }, []);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!title.trim() || !url.trim()) { setErr("Title and the leaked link are required."); return; }
    let hash = "";
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(url + title + Date.now()));
      hash = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16) + "… (SHA-256)";
    } catch (e) { hash = "hash pending"; }
    const id = "HH-" + (1000 + db.cases.length + 1);
    const c = {
      id, title: title.trim(), type, platform, url: url.trim(), status: "Submitted",
      createdAt: new Date().toISOString(), description: desc.trim() || "Reported by user.",
      uploader: { username: uploader.trim() || "Unknown", profileUrl: url.trim(), followers: "Unknown", uploadTime: (date || new Date().toISOString().slice(0, 10)) + " " + (time || ""), bio: "Public profile details collected from the link." },
      evidence: { url: url.trim(), date: date || new Date().toISOString().slice(0, 10), time: time || "", screenshotNote: shot.trim() || "Screenshot note not added yet — please capture the post and profile page.", hash },
      proof: "", timeline: [{ date: new Date().toISOString(), text: "Case reported. Evidence preserved — URL, date, time and hash saved. Video NOT downloaded or shared further." }],
      legalRequest: { status: "Not filed", note: "Police legal request will be filed after victim confirmation." },
    };
    const next = { ...db, cases: [c, ...db.cases] };
    saveDB(next); setDb(next); setDone(c);
  }

  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;
  if (done) {
    return (
      <section className="section"><div className="container" style={{ maxWidth: 640 }}>
        <div className="success"><strong>Case {done.id} created.</strong> Evidence is preserved. We will send the takedown notice and track it until removal.</div>
        <p><Link className="btn" href={`/cases/${done.id}`}>Open case {done.id}</Link> <Link className="btn btn-ghost" href="/dashboard">Go to dashboard</Link></p>
        <p className="muted">Do not download or forward the video further. Sharing it again can harm the victim and weaken the case.</p>
      </div></section>
    );
  }
  return (
    <section className="section"><div className="container" style={{ maxWidth: 640 }}>
      <h1>Report a leak</h1>
      <p>For a real leaked video or a deepfake. We save only the evidence — URL, date, time, screenshot note and hash. We never download or share the video further.</p>
      {err && <div className="error">{err}</div>}
      <form onSubmit={submit}>
        <label>What happened? (title)</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Deepfake video on Instagram Reels" />
        <label>Type</label>
        <select value={type} onChange={(e) => setType(e.target.value)}><option>Leaked video</option><option>Deepfake</option><option>Morphed photo</option><option>Other non-consensual content</option></select>
        <label>Platform</label>
        <select value={platform} onChange={(e) => setPlatform(e.target.value)}><option>Instagram</option><option>X</option><option>Telegram</option><option>Reddit</option><option>Google / Search</option><option>Adult site</option><option>Other</option></select>
        <label>Link to the leaked content</label>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste the full URL" />
        <label>Uploader username / channel (if known)</label>
        <input value={uploader} onChange={(e) => setUploader(e.target.value)} placeholder="@username or channel name" />
        <label>Date you saw it</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <label>Time you saw it</label>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        <label>Screenshot note</label>
        <textarea rows={3} value={shot} onChange={(e) => setShot(e.target.value)} placeholder="What did you capture? e.g. Screenshot of the post and the uploader profile page saved." />
        <label>What happened? (details)</label>
        <textarea rows={4} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Short description — what is in the video, who is affected, anything else that helps." />
        <p style={{ marginTop: 16 }}><button className="btn" type="submit">Submit case — preserve evidence</button></p>
      </form>
      <div className="notice"><strong>Emergency?</strong> If the video is spreading right now, choose the Emergency takedown on the <Link href="/pricing">Pricing</Link> page (Rs 1,999 per link) and file a complaint at <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a>.</div>
    </div></section>
  );
}
