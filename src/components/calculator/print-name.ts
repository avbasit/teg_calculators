"use client";

import { useEffect } from "react";

/**
 * "SKN - CBI - Ahmed Khan - TEG-SKN-20261203-1530". The client part is left out
 * when no name was entered. Characters not allowed in file names are removed.
 */
export function quoteFileName(country: string, programme: string, clientName: string, reference: string): string {
  return [country, programme, clientName, reference]
    .map((part) => part.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" - ")
    .slice(0, 180);
}

/**
 * Browsers use the page title as the default "Save as PDF" file name, so the title
 * is swapped for `fileName` while printing (Print button or Ctrl+P) and restored after.
 */
export function usePrintFileName(fileName: string) {
  useEffect(() => {
    let previous: string | null = null;
    const before = () => {
      previous ??= document.title;
      document.title = fileName;
    };
    const after = () => {
      if (previous !== null) document.title = previous;
      previous = null;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      after();
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [fileName]);
}
