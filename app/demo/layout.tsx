import type { Metadata } from "next";

import { DemoProviders } from "@/components/demo/demo-providers";
import { publicVendorWriteContext } from "@/lib/fhir/vendor-profile";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Live Demo",
  description:
    "Use a synthetic patient chart to try Last EHR. Inspect the proposed change, then approve or decline it.",
  path: "/demo",
  type: "website",
  cardTitle: "Live Demo | Last EHR",
});

export default function DemoLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <DemoProviders vendorWrite={publicVendorWriteContext()}>
      {children}
    </DemoProviders>
  );
}
