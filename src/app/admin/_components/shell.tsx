"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Shell = { folded: boolean; toggleFold: () => void; toggleMobile: () => void };
const Ctx = createContext<Shell>({ folded: false, toggleFold() {}, toggleMobile() {} });
export const useShell = () => useContext(Ctx);

/** Root of the dashboard: remembers the collapsed menu and handles the mobile menu. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const [folded, setFolded] = useState(false);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFolded(localStorage.getItem("wpa-folded") === "1");
    } catch {}
  }, []);
  const toggleFold = () => {
    setFolded((f) => {
      try {
        localStorage.setItem("wpa-folded", f ? "0" : "1");
      } catch {}
      return !f;
    });
  };
  return (
    <Ctx.Provider value={{ folded, toggleFold, toggleMobile: () => setMobile((m) => !m) }}>
      <div className={`wpa${folded ? " folded" : ""}${mobile ? " menu-open" : ""}`}>{children}</div>
    </Ctx.Provider>
  );
}

export function MobileMenuToggle() {
  const { toggleMobile } = useShell();
  return (
    <button type="button" className="wpa-bar-toggle" onClick={toggleMobile} aria-label="Menu">
      <svg viewBox="0 0 20 20"><path d="M2 4h16v2.2H2V4zm0 4.9h16v2.2H2V8.9zm0 4.9h16V16H2v-2.2z" /></svg>
    </button>
  );
}

export function CollapseButton() {
  const { toggleFold } = useShell();
  return (
    <button type="button" className="wpa-collapse" onClick={toggleFold}>
      <svg viewBox="0 0 20 20" aria-hidden><path d="M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm1.5 4L7.5 10l4 4V6z" /></svg>
      <span>Collapse menu</span>
    </button>
  );
}
