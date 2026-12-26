import { ChevronLast } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 whitespace-nowrap text-xl font-bold tracking-[-0.055em] text-foreground", className)}>
      <ChevronLast aria-hidden="true" strokeWidth={2.6} className="size-8 rounded-lg bg-primary p-0.5 text-primary-foreground" />
      Last EHR
    </span>
  );
}
