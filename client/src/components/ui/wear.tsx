import { useId } from "react";

interface Props {
  value: number;
  disabled?: boolean;
  onChange: (wear: number) => void;
}

/** The same knob as on the television of the landing page. */
export function Wear({ value, disabled, onChange }: Props) {
  const id = useId();
  return (
    <div className="wear">
      <label htmlFor={id}>Tape wear</label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="led" />
    </div>
  );
}
