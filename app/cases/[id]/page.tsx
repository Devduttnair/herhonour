import AppPage from "../../../components/AppPage";

// ADAPTATION: the canonical app shows case detail inside the Takedowns
// list (expandable case card), not on a separate route. This deep link
// renders the same Takedowns view.
export default function Page() {
  return <AppPage initialView="cases" />;
}
