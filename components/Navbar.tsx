"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";

import { BrandMark } from "./brand-mark";
import { ModeToggle } from "./ModeToggle";
import { IconGitHub } from "./ui/icons";
import { Button, buttonVariants } from "./ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet";

const navigation = [
  ["/#safety", "How it works"],
  ["/docs", "Docs"],
  ["/benchmark", "Benchmark"],
  ["/roadmap", "Roadmap"],
];

function Links({ onClick }: { onClick?: () => void }) {
  return (
    <>
      {navigation.map(([href, label]) => (
        <Link key={href} href={href} onClick={onClick} className="py-2 hover:text-primary">
          {label}
        </Link>
      ))}
      <a href="https://github.com/cbetz/last-ehr" onClick={onClick} className="inline-flex items-center gap-2 py-2 hover:text-primary">
        <IconGitHub aria-hidden="true" />
        GitHub
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </a>
    </>
  );
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav aria-label="Primary navigation" className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-md">
      <div className="container flex h-17 items-center justify-between gap-2 sm:h-20">
        <Link href="/" aria-label="Last EHR home" className="inline-flex">
          <BrandMark />
        </Link>
        <div className="hidden items-center gap-8 text-sm font-medium lg:flex">
          <Links />
        </div>
        <div className="flex items-center gap-1 sm:gap-3">
          <ModeToggle />
          <Link href="/demo" className="hidden h-10 items-center rounded-md bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/85 sm:inline-flex">
            Try the demo
          </Link>
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setIsOpen(true)} aria-label="Open navigation menu">
              <Menu aria-hidden="true" />
            </Button>
            <SheetContent aria-describedby={undefined} className="w-[min(88vw,23rem)]">
              <SheetHeader>
                <SheetTitle className="text-left"><BrandMark /></SheetTitle>
              </SheetHeader>
              <div className="mt-8 grid gap-3 font-medium">
                <Links onClick={() => setIsOpen(false)} />
                <Link href="/demo" className={buttonVariants({ className: "mt-4" })} onClick={() => setIsOpen(false)}>
                  Try the demo
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
}
