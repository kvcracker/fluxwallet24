import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/flux/PageHeader";
import { MoneyRequestForm } from "@/components/flux/MoneyRequestForm";

export const Route = createFileRoute("/_authenticated/deposit")({
  head: () => ({ meta: [{ title: "Deposit — Flux Wallet" }, { name: "description", content: "Deposit money with your Flux Wallet." }, { property: "og:title", content: "Deposit — Flux Wallet" }, { property: "og:description", content: "Deposit money." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  return (<div><PageHeader title="Deposit" /><MoneyRequestForm kind="deposit" /></div>);
}
