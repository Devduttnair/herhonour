import "./globals.css";
import Nav from "../components/Nav";

export const metadata = {
  title: "HerHonour — Protect Her Dignity",
  description: "Every woman is a mother, a life giver. HerHonour detects deepfake and leaked videos, removes them fast, and tracks the uploader.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main>{children}</main>
        <footer className="footer">
          <div className="container">
            <p><strong style={{ color: "#fff" }}>HerHonour</strong> — Her Honour is Her Dignity. Every woman is a mother, a life giver.</p>
            <p>We detect deepfake and leaked videos, remove them fast, and track the uploader. Public uploader details are shown immediately; private IP, phone and email come only through a police legal request.</p>
            <p>Free basic protection for all women. For help, go to Help &amp; Support or file a complaint at <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a>.</p>
            <p className="muted">Demo note: this version stores data in your browser only. No payment gateway, SMS gateway or external database is connected yet.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
