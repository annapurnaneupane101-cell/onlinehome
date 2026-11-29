"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";

interface PortalHandoffLinkProps {
  targetPath?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Navigates cleanly from OnlineHome to JobSewa.
 * - While hosted under `/jobs`: navigates to `/jobs...`
 * - Once `NEXT_PUBLIC_JOBSEWA_URL=https://jobsewa.org` is connected:
 *   if signed in, calls `POST /api/v1/auth/handoff/create` for seamless
 *   single-use cross-domain SSO before redirecting to `jobsewa.org/...`.
 */
export function PortalHandoffLink({
  targetPath = "/",
  className,
  children,
}: PortalHandoffLinkProps) {
  const { user } = useAuth();
  const [redirecting, setRedirecting] = useState(false);

  const rawExternal = (process.env.NEXT_PUBLIC_JOBSEWA_URL || "").trim();
  const isExternal =
    rawExternal.startsWith("http://") || rawExternal.startsWith("https://");

  const normalizedBare =
    targetPath === "/" || targetPath === "/jobs"
      ? ""
      : targetPath.replace(/^\/jobs/, "");

  if (!isExternal) {
    const localHref = `/jobs${normalizedBare}`;
    return (
      <Link href={localHref} className={className} prefetch={false}>
        {children}
      </Link>
    );
  }

  const externalOrigin = rawExternal.replace(/\/+$/, "");
  const externalCleanPath = normalizedBare || "/";
  const directUrl = `${externalOrigin}${externalCleanPath}`;

  const handleClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!user || redirecting) return;
    e.preventDefault();
    setRedirecting(true);
    try {
      const res = await fetch("/api/v1/auth/handoff/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          targetOrigin: externalOrigin,
          nextPath: externalCleanPath,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: { exchangeUrl?: string };
      } | null;
      if (res.ok && json?.ok && json.data?.exchangeUrl) {
        window.location.assign(json.data.exchangeUrl);
        return;
      }
    } catch {
      // Fall back to direct link
    } finally {
      setRedirecting(false);
    }
    window.location.assign(directUrl);
  };

  return (
    <a
      href={directUrl}
      onClick={handleClick}
      rel="noreferrer"
      className={className}
    >
      {children}
    </a>
  );
}

export default PortalHandoffLink;
