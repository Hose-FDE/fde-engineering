"use client";

import { forwardRef } from "react";
import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { navigateOffline, toHashHref } from "./offline-router";

export type OfflineLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
};

const OfflineLink = forwardRef<HTMLAnchorElement, OfflineLinkProps>(function OfflineLink(
  { href, prefetch: _prefetch, replace, scroll: _scroll, onClick, target, children, ...rest },
  ref,
) {
  void _prefetch;
  void _scroll;

  const isExternal = /^(https?:|mailto:|tel:|data:)/i.test(href);
  const resolvedHref = isExternal ? href : toHashHref(href);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || isExternal) return;
    if (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      (!target || target === "_self")
    ) {
      event.preventDefault();
      navigateOffline(href, { replace });
    }
  };

  return (
    <a {...rest} ref={ref} href={resolvedHref} target={target} onClick={handleClick}>
      {children}
    </a>
  );
});

export default OfflineLink;
