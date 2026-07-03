import React, { createContext, useContext, useState } from "react";

interface PoPreviewContextValue {
  active: boolean;
  setActive: (v: boolean) => void;
}

const PoPreviewContext = createContext<PoPreviewContextValue>({
  active: false,
  setActive: () => {},
});

// Preview state lives only in React memory — resets on every page load/refresh.
// This ensures a platform owner always starts on their owner dashboard after any
// sign-in or page reload, even if they had previously switched to a school preview.
// Within the same SPA session they can still activate/deactivate previews freely.
export function PoPreviewProvider({ children }: { children: React.ReactNode }) {
  const [active, setActive] = useState(false);

  return (
    <PoPreviewContext.Provider value={{ active, setActive }}>
      {children}
    </PoPreviewContext.Provider>
  );
}

export function usePoPreview() {
  return useContext(PoPreviewContext);
}
