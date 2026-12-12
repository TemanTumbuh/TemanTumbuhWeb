"use client";

import { useEffect, useRef, useState } from "react";

/**
 * `true` setelah elemen pertama kali mendekati layar, lalu tetap `true`.
 * Dipakai untuk menunda request per item (mis. status like per post) sampai
 * item-nya hampir terlihat, supaya membuka feed tidak menembak puluhan
 * request sekaligus.
 */
export function useInViewOnce<T extends Element>(rootMargin = "300px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  return { ref, inView };
}
