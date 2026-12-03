"use client";

import { useState } from "react";

export function ShareButton({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ url, title });
        return;
      } catch {
        /* cancelled: fall back to copy */
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <div className="flex gap-2">
      <button onClick={share} className="btn-primary !py-2">
        {copied ? "Link copied" : "Share profile"}
      </button>
      <a
        className="btn-ghost !py-2"
        target="_blank"
        rel="noopener"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
      >
        LinkedIn
      </a>
    </div>
  );
}
