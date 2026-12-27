import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { useSave } from "@/context/SaveContext";
import { getNumber, type Path } from "@/lib/save";
import { useId, useState, type ChangeEvent, type KeyboardEvent } from "react";

type NumberFieldProps = {
  label: string;
  path: Path;
  min?: number;
  max?: number;
  maxButton?: boolean;
};

export default function NumberField({
  label,
  path,
  min = 0,
  max = (2 - 2 ** -23) * 2 ** 127,
  maxButton = true,
}: NumberFieldProps) {
  const { save, updateSave } = useSave();
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  const value = getNumber(save, path);

  const commit = () => {
    if (draft === null) return;

    setDraft(null);

    const text = draft.replaceAll(",", "").trim();
    const next = Number(text);

    if (text === "" || !Number.isFinite(next) || next === value) return;

    updateSave(path, Math.min(max, Math.max(min, Math.round(next))));
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDraft(event.target.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      commit();
    }

    if (event.key === "Escape") {
      setDraft(null);
    }
  };

  const maxValue = () => {
    updateSave(path, max);
  };

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <InputGroup>
        <InputGroupInput
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={draft ?? value ?? ""}
          disabled={value === undefined}
          onChange={handleChange}
          onBlur={commit}
          onKeyDown={handleKeyDown}
        />
        {maxButton && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              onClick={maxValue}
              disabled={value === undefined}
              aria-label={`Set ${label} to maximum`}
            >
              Max
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
    </div>
  );
}
