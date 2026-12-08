import Link from "next/link";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Her Honour is <span>Her Dignity.</span></h1>
          <p>Every woman is a mother, a life giver. We protect her dignity. HerHonour detects deepfake and leaked videos, removes real leaked videos fast, and tracks the uploader — for actresses, creators, and every woman, in India and the whole world.</p>
          <Link className="btn btn-gold" href="/auth">Protect yourself — Sign up free</Link>
          <Link className="btn btn-ghost" href="/report" style={{ background: "transparent", color: "#fff", borderColor: "#fff" }}>Report a leak now</Link>
          <p style={{ marginTop: 18, fontSize: 14, color: "#e8cfae" }}>Free basic protection for all women. No video is ever stored or shared by us.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid grid-3">
            <div className="card stat"><b>93%</b><span>of deepfake victims worldwide are women</span></div>
            <div className="card stat"><b>24×7</b><span>monitoring on Star plan — Google, Instagram, X, Telegram, Reddit</span></div>
            <div className="card stat"><b>Fast</b><span>takedown under IT Act &amp; DMCA, plus Google de-indexing</span></div>
          </div>

          <h2>How HerHonour works</h2>
          <ol className="steps">
            <li><strong>Sign up privately.</strong> Phone OTP + PIN. Your original photo or video is never uploaded — only its SHA-256 hash is stored.</li>
            <li><strong>We watch the public web.</strong> Google, Instagram, X, Telegram public channels, Reddit and adult sites are scanned for your registered content.</li>
            <li><strong>You confirm.</strong> When we find a match, you tap “Yes, this is me” or “No”. No action is taken on a wrong match.</li>
            <li><strong>We remove it fast.</strong> Takedown notices under the IT Act and DMCA, Google de-indexing, and a hash block so re-uploads are caught automatically.</li>
            <li><strong>We track the uploader.</strong> Public details (username, profile, upload time) immediately. Private IP, phone and email only through a police legal request — we prepare the cybercrime complaint draft for you.</li>
          </ol>

          <h2>Who it is for</h2>
          <div className="grid grid-3">
            <div className="card"><h3>Actresses &amp; creators</h3><p>Most targeted, most at risk. Daily and 24×7 scans, unlimited takedown, manager access and legal help on the Star plan.</p></div>
            <div className="card"><h3>Agencies</h3><p>Protect 10 or 25 artists from one dashboard, with team login and a monthly safety report.</p></div>
            <div className="card"><h3>Every woman</h3><p>Free Suraksha Basic: 1 profile, hash registration, monthly scan, report help and a cybercrime complaint draft. Free forever.</p></div>
          </div>

          <h2>Pricing</h2>
          <div className="grid grid-3">
            <div className="card"><h3>Suraksha Basic</h3><p className="price">Rs 0</p><p className="muted">Free forever</p><p>1 profile, hash for 1 photo/video, monthly scan, report help, complaint draft.</p><Link className="btn btn-small" href="/pricing">See plans</Link></div>
            <div className="card"><h3>Creator</h3><p className="price">Rs 299<span className="muted">/mo</span></p><p className="muted">Rs 2,999/year</p><p>5 photos/videos, daily scan, instant alert, auto takedown up to 10 links/month.</p><Link className="btn btn-small" href="/pricing">See plans</Link></div>
            <div className="card"><h3>Star</h3><p className="price">Rs 999<span className="muted">/mo</span></p><p className="muted">Rs 9,999/year</p><p>20 photos/videos, 24×7 scan, unlimited takedown, priority support, legal help.</p><Link className="btn btn-small" href="/pricing">See plans</Link></div>
          </div>
          <p>Agency: Rs 4,999/month for 10 artists. Emergency takedown: Rs 1,999 per link. <Link href="/pricing">Full pricing and billing →</Link></p>

          <div className="notice"><strong>Honest limit:</strong> no platform can stop the very first leak, or scan private WhatsApp and Telegram groups. What we can do is detect public spread fast and get it removed fast — and stop re-uploads with the hash registry.</div>
          <p><Link className="btn" href="/auth">Create your free account</Link> <Link className="btn btn-ghost" href="/help">Need help? Talk to us</Link></p>
        </div>
      </section>
    </>
  );
}
