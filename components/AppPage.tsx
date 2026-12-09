"use client";

import dynamic from "next/dynamic";

// The canonical HerHonour app is a single client-side React app. It is
// loaded with ssr:false so it renders exactly as it does in Muse: all
// state (including the login token in localStorage) is read on the client,
// with no server-rendered landing page flashing before login state is known.
const App = dynamic(() => import("./App").then((m) => m.App), { ssr: false });

export type AppView =
  | "home"
  | "dashboard"
  | "report"
  | "vault"
  | "alerts"
  | "cases"
  | "pricing"
  | "team"
  | "admin"
  | "agency"
  | "help"
  | "auth";

export default function AppPage({ initialView }: { initialView?: AppView }) {
  return <App initialView={initialView} />;
}
