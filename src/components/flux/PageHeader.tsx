import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

export function PageHeader({ title, back = true }: { title: string; back?: boolean }) {
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 bg-background/80 px-4 py-4 backdrop-blur-xl">
      {back && (
        <Link to="/dashboard" aria-label="Back" className="grid size-9 place-items-center rounded-full bg-secondary"><ChevronLeft className="size-5" /></Link>
      )}
      <h1 className="text-lg font-bold">{title}</h1>
    </header>
  );
}
