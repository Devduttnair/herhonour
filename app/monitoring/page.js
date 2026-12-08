"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { loadDB, saveDB, uid } from "../../lib/db";

const SOURCES = [
  { platform: "Google", source: "Google Search", title: "New search result matching your registered photo" },
  { platform: "Instagram", source: "Instagram public posts", title: "Reel using a face matching your registered photo" },
  { platform: "X", source: "X public posts", title: "Post with an image matching your registered hash" },
  { platform: "Telegram", source: "Public Telegram channel", title: "Video with your face detected in a public channel" },
  { platform: "Reddit", source: "Reddit", title: "Post flagged by image match in a public subreddit" },
];

export default function Monitoring() {
  const [db, setDb] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanMsg, setScanMsg] = useState("");
  useEffect(() => { setDb(loadDB()); }, []);

  function confirm(id, status) {
    const next = { ...db, alerts: db.alerts.map((a) => (a.id === id ? { ...a, status } : a)) };
    if (status === "confirmed") {
      const a = db.alerts.find((x) => x.id === id);
      const caseId = "HH-" + (1000 + db.cases.length + 1);
      next.cases = [{
        id: caseId, title: a.title, type: "Deepfake", platform: a.platform,
        url: a.url, status: "Submitted", createdAt: new Date().toISOString(),
        description: "Created from a monitoring alert confirmed by the user as 'Yes, this is me'.",
        uploader: { username: "Unknown — from alert link", profileUrl: a.url, followers: "Unknown", uploadTime: a.detectedAt, bio: "Details to be collected from the link." },
        evidence: { url: a.url, date: new Date(a.detectedAt).toISOString().slice(0, 10), time: "", screenshotNote: "Alert screenshot saved.", hash: "Matched against Hash Vault." },
        proof: "", timeline: [{ date: new Date().toISOString(), text: "Alert confirmed by user. Case created automatically." }],
        legalRequest: { status: "Not filed", note: "Police legal request will be filed after victim confirmation." },
      }, ...next.cases];
    }
    saveDB(next); setDb(next);
  }

  function runScan() {
    setScanning(true); setScanMsg("");
    setTimeout(() => {
      const pick = SOURCES[Math.floor(Math.random() * SOURCES.length)];
      const a = { id: uid("A"), source: pick.source, platform: pick.platform, title: pick.title, url: "https://example.com/simulated-scan-" + Date.now(), detectedAt: new Date().toISOString(), status: "pending" };
      const next = { ...db, alerts: [a, ...db.alerts] };
      saveDB(next); setDb(next);
      setScanning(false);
      setScanMsg("Scan finished. 1 new possible match found — please confirm if it is you. (Simulated scan: no live crawling yet.)");
    }, 1200);
  }

  if (!db) return <section className="section"><div className="container"><p>Loading…</p></div></section>;
  const pending = db.alerts.filter((a) => a.status === "pending");
  return (
    <section className="section"><div className="container">
      <h1>Monitoring alerts</h1>
      <p>We scan Google, Instagram, X, Telegram public channels, Reddit and adult sites for your registered hashes. When we find a possible match, <strong>you confirm first</strong> — “Yes, this is me” or “No”. Nothing is taken down on a wrong match.</p>
      <div className="notice"><strong>Simulated scan for now:</strong> live public-web crawling is not connected yet. The scan below simulates a detection so you can test the full confirm → case flow.</div>
      {scanMsg && <div className="success">{scanMsg}</div>}
      <p><button className="btn" onClick={runScan} disabled={scanning}>{scanning ? "Scanning…" : "Run a scan now"}</button></p>
      <h2>Waiting for your confirmation ({pending.length})</h2>
      {pending.map((a) => (
        <div className="card" key={a.id}>
          <p><strong>{a.title}</strong> <span className="badge badge-pending">Pending</span></p>
          <p className="muted">{a.source} · {new Date(a.detectedAt).toLocaleString("en-IN")}</p>
          <p><a href={a.url} target="_blank" rel="noreferrer">{a.url}</a></p>
          <p>
            <button className="btn btn-small" onClick={() => confirm(a.id, "confirmed")}>Yes, this is me — create case</button>{" "}
            <button className="btn btn-ghost btn-small" onClick={() => confirm(a.id, "not-me")}>No, this is not me</button>
          </p>
        </div>
      ))}
      {pending.length === 0 && <p>No pending alerts.</p>}
      <h2>Decided alerts</h2>
      {db.alerts.filter((a) => a.status !== "pending").map((a) => (
        <div className="card" key={a.id}>
          <p><strong>{a.title}</strong> <span className={`badge ${a.status === "confirmed" ? "badge-confirmed" : "badge-notme"}`}>{a.status === "confirmed" ? "Confirmed — case created" : "Not me"}</span></p>
          <p className="muted">{a.source} · {new Date(a.detectedAt).toLocaleDateString("en-IN")}</p>
        </div>
      ))}
      <p><Link href="/cases">View takedown cases →</Link></p>
    </div></section>
  );
}
