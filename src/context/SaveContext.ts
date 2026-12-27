import { createContext, useContext } from "react";
import type { Path, SaveFile, SaveValue } from "@/lib/save";

type SaveContextValue = {
  save: SaveFile;
  updateSave: (path: Path, value: SaveValue) => void;
};

export const SaveContext = createContext<SaveContextValue | null>(null);

export function useSave() {
  const context = useContext(SaveContext);

  if (!context) throw new Error("useSave used outside of context");

  return context;
}
