"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type PdfButtonImpl from "./pdf-button-impl";

type Props = ComponentProps<typeof PdfButtonImpl>;

// ssr: false keeps react-pdf (and the PDF code) out of the server bundle: it cannot run in the
// Cloudflare Worker and would only add size there. Until the small chunk loads (react-pdf itself is
// fetched only on click), a disabled placeholder of the same size keeps the layout steady.
const Impl = dynamic(() => import("./pdf-button-impl"), {
  ssr: false,
  loading: () => (
    <button type="button" className="btn-secondary w-full" disabled>
      PDF
    </button>
  ),
});

export function PdfButton(props: Props) {
  return <Impl {...props} />;
}
