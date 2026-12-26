import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Terminal } from "lucide-react";

import { buttonVariants } from "./ui/button";

export default function Hero() {
  return (
    <section className="border-b">
      <div className="container grid items-center gap-9 py-12 sm:py-16 md:grid-cols-[1.2fr_1fr] lg:py-19">
        <div>
          <p className="section-kicker flex items-center gap-3">
            <span className="h-px w-8 bg-current" />Open source · Alpha
          </p>
          <h1 className="mt-7 font-serif text-[clamp(2.8rem,13vw,4.75rem)] leading-[1.04] tracking-[-0.055em] md:text-[clamp(3.1rem,6.5vw,5.45rem)]">
            You decide what<br />
            goes in <em className="text-primary">the chart.</em>
          </h1>
          <p className="mt-5 max-w-[32rem] text-lg leading-relaxed text-muted-foreground lg:text-xl lg:leading-8">
            Last EHR lets AI assistants read FHIR patient charts. You review each draft note, measurement or follow-up task before it’s saved.
          </p>
          <div className="mt-8 flex flex-wrap gap-2.5 max-[350px]:[&>a]:flex-1">
            <Link href="/demo" className={buttonVariants({ className: "h-12 gap-2 px-2 sm:px-5" })}>
              Try the demo <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="#mcp" className={buttonVariants({ variant: "outline", className: "h-12 gap-2 px-2 sm:px-5" })}>
              <Terminal className="size-4" aria-hidden="true" /> Set up MCP
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Synthetic patients only.{process.env.NEXT_PUBLIC_QUICKSTART === "true" && " No sign-up."}</p>
        </div>
        <div aria-hidden="true" className="relative isolate mx-auto w-full bg-background max-w-[19rem] sm:max-w-sm md:max-w-none">
          <Image
            alt=""
            width={960}
            height={960}
            src="/heart.webp"
            priority
            unoptimized
            className="mx-auto w-[85%] mix-blend-multiply dark:invert dark:hue-rotate-180 dark:mix-blend-screen"
          />
          <svg className="absolute inset-0 size-full text-primary" viewBox="0 0 500 425" fill="none">
            <path d="M308 270h36l45-45h103" stroke="currentColor" />
            <circle cx="308" cy="270" r="6" fill="currentColor" stroke="var(--background)" strokeWidth="2" />
          </svg>
          <span className="absolute right-[2%] bottom-[49%] font-mono text-xs tracking-tight text-primary md:text-sm">72 bpm</span>
        </div>
      </div>
    </section>
  );
}
