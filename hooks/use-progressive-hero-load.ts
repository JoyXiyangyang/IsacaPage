"use client";

import { startTransition, useEffect, useRef, useState, type RefObject } from "react";

type HeroProgressiveLoadState = {
  sectionRef: RefObject<HTMLElement | null>;
  isVisible: boolean;
  mainReady: boolean;
};

export function useProgressiveHeroLoad(): HeroProgressiveLoadState {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [mainReady, setMainReady] = useState(false);

  useEffect(() => {
    const element = sectionRef.current;
    if (!element || typeof window === "undefined") {
      setIsVisible(true);
      return;
    }

    const rect = element.getBoundingClientRect();
    if (rect.top <= window.innerHeight && rect.bottom >= 0) {
      setIsVisible(true);
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "180px 0px" },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible || mainReady) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      startTransition(() => {
        setMainReady(true);
      });
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [isVisible, mainReady]);

  return {
    sectionRef,
    isVisible,
    mainReady,
  };
}
