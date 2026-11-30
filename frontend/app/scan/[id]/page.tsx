import { Suspense } from "react";
import ScanLoading from "./ScanLoading";
import ScanResultInner from "./ScanResultInner";

// The result id only exists at request time, so the client component that
// reads it streams in behind Suspense instead of blocking the prerender.
export default function ScanResultPage() {
  return (
    <Suspense fallback={<ScanLoading />}>
      <ScanResultInner />
    </Suspense>
  );
}
