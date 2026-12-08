"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function useDraftNavigation(dirty: boolean, saving: boolean) {
  const router = useRouter();
  const [destination, setDestination] = useState<string | null>(null);
  const armed = useRef(false);
  const leaving = useRef(false);

  function leave(target: string) {
    leaving.current = true;
    setDestination(null);
    if (armed.current && target === "back") {
      history.go(-2);
    } else if (armed.current) {
      window.addEventListener("popstate", () => router.replace(target), {
        once: true,
      });
      history.back();
    } else if (target === "back") {
      router.back();
    } else {
      router.replace(target);
    }
  }

  useEffect(() => {
    if (!dirty || armed.current) return;
    history.pushState(history.state, "", location.href);
    armed.current = true;
  }, [dirty]);

  useEffect(() => {
    function onUnload(event: BeforeUnloadEvent) {
      if (leaving.current || (!dirty && !saving)) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function onBack() {
      if (!armed.current || leaving.current || (!dirty && !saving)) return;
      history.pushState(history.state, "", location.href);
      if (!saving) setDestination("back");
    }
    function onLink(event: MouseEvent) {
      if (
        (!dirty && !saving) ||
        leaving.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.target === "_blank" ||
        link.hasAttribute("download")
      )
        return;
      const url = new URL(link.href);
      if (
        url.origin !== location.origin ||
        (url.pathname === location.pathname && url.search === location.search)
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      if (!saving) setDestination(url.pathname + url.search + url.hash);
    }
    document.addEventListener("click", onLink, true);
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("popstate", onBack);
    return () => {
      document.removeEventListener("click", onLink, true);
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("popstate", onBack);
    };
  }, [dirty, saving]);

  return {
    destination,
    cancel: () => setDestination(null),
    proceed: leave,
    request: (target: string) => {
      if (saving) return;
      if (dirty) setDestination(target);
      else leave(target);
    },
  };
}
