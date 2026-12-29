"use client";

import Link, { useLinkStatus } from "next/link";
import { type ComponentProps, useRef } from "react";

function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <span hidden data-navigating="" /> : null;
}

type Props = Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
};

// onNavigate vẫn cho phép Ctrl+click và mở liên kết trong tab mới.
export default function NavigationLink({ href, children, ...props }: Props) {
  const link = useRef<HTMLAnchorElement>(null);
  return (
    <Link
      {...props}
      href={href}
      ref={link}
      prefetch={false}
      onNavigate={(event) => {
        const { pathname, search, hash } = window.location;
        if (
          pathname + search + hash === href ||
          link.current?.querySelector("[data-navigating]")
        ) {
          event.preventDefault();
        }
      }}
    >
      {children}
      <Pending />
    </Link>
  );
}
