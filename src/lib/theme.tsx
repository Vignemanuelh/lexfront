"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "system" | "light" | "dark";

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
});

function resolveIsDark(mode: ThemeMode, matchesSystemDark: boolean): boolean {
  return mode === "dark" || (mode === "system" && matchesSystemDark);
}

function applyThemeToDom(isDark: boolean): void {
  const root = document.documentElement;
  if (isDark) {
    root.classList.add("dark");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.style.colorScheme = "light";
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("system");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [isHydrated, setIsHydrated] = useState(false);

  // 1. Lire la préférence persistée avant toute réécriture du DOM (évite tout flash Dark/Light)
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && typeof window.localStorage?.getItem === "function") {
        const saved = window.localStorage.getItem("lexbenin-theme") as ThemeMode | null;
        if (saved && ["system", "light", "dark"].includes(saved)) {
          setThemeState(saved);
        }
      }
      if (typeof document !== "undefined") {
        setResolvedTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
      }
    } catch {
      // Ignorer erreurs de stockage
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // 2. Synchroniser le DOM et écouter les changements système après hydratation
  useEffect(() => {
    if (!isHydrated) return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const isDark = resolveIsDark(theme, mediaQuery.matches);
      applyThemeToDom(isDark);
      setResolvedTheme(isDark ? "dark" : "light");
    };

    applyTheme();

    const handleChange = () => {
      if (theme === "system") {
        applyTheme();
      }
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [theme, isHydrated]);

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    try {
      if (typeof window !== "undefined" && typeof window.localStorage?.setItem === "function") {
        window.localStorage.setItem("lexbenin-theme", newTheme);
      }
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const isDark = resolveIsDark(newTheme, mediaQuery.matches);
      applyThemeToDom(isDark);
      setResolvedTheme(isDark ? "dark" : "light");
    } catch {
      // Ignorer erreurs de stockage
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
