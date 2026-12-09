"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Envuelve una sección y le añade la clase `in` al entrar al viewport.
 * Con prefers-reduced-motion el CSS fuerza visibilidad (sin animación).
 */
export default function Reveal({
  as: Tag = "section",
  className = "",
  children,
  style,
}: {
  as?: "section" | "div";
  className?: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`reveal ${className}`.trim()}
      style={style}
    >
      {children}
    </Tag>
  );
}
