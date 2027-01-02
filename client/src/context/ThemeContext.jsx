import { createContext, useContext, useState } from "react";

export const ThemeCtx = createContext({ dark: false, toggle: () => {} });
export const useTheme = () => useContext(ThemeCtx);

// Run synchronously before any render to prevent flicker
function initTheme() {
  const saved = localStorage.getItem("mf-theme");
  const dark = saved ? saved === "dark" : false; // DEFAULT = LIGHT
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.classList.toggle("light", !dark);
  return dark;
}
const _initial = initTheme();

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(_initial);

  const applyTheme = (next) => {
    const root = document.documentElement;
    root.classList.toggle("dark", next);
    root.classList.toggle("light", !next);
    localStorage.setItem("mf-theme", next ? "dark" : "light");
    setDark(next);
  };

  const toggle = (event) => {
    const next = !dark;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (
      !prefersReduced &&
      typeof document !== "undefined" &&
      typeof document.startViewTransition === "function"
    ) {
      // Origin coordinates from the clicked toggle button (fallback: top-right)
      const x = event?.clientX ?? window.innerWidth - 80;
      const y = event?.clientY ?? 32;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = document.startViewTransition(() => {
        applyTheme(next);
      });

      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      });
      return;
    }

    // Fallback smooth explicit-property color transition
    const root = document.documentElement;
    root.classList.add("theme-transitioning");
    applyTheme(next);
    window.setTimeout(() => root.classList.remove("theme-transitioning"), 320);
  };

  return (
    <ThemeCtx.Provider value={{ dark, toggle }}>
      {children}
    </ThemeCtx.Provider>
  );
}
