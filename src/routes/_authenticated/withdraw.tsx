import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/flux/PageHeader";
import { MoneyRequestForm } from "@/components/flux/MoneyRequestForm";

export const Route = createFileRoute("/_authenticated/withdraw")({
  head: () => ({ meta: [{ title: "Withdraw — Flux Wallet" }, { name: "description", content: "Withdraw money with your Flux Wallet." }, { property: "og:title", content: "Withdraw — Flux Wallet" }, { property: "og:description", content: "Withdraw money." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  return (<div><PageHeader title="Withdraw" /><MoneyRequestForm kind="withdraw" /></div>);
}
