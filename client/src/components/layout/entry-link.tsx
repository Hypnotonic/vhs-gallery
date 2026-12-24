"use client";

import Link from "next/link";
import { useAuthSession } from "@/api/generated/endpoints/auth/auth";

interface Props {
  href: string;
  /** What a member sees instead; it leads to the shelf. */
  member: string;
  className?: string;
  children: string;
}

/** The way in for guests, and straight to the shelf for members. */
export function EntryLink({ href, member, className, children }: Props) {
  // Always asked anew: one may have logged in since the last visit here
  const { data } = useAuthSession({ query: { staleTime: 0 } });
  return (
    <Link className={className} href={data?.loggedIn ? "/shelf" : href}>
      {data?.loggedIn ? member : children}
    </Link>
  );
}
