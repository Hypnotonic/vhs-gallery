import { useId, type ComponentProps, type ReactNode } from "react";

interface Props extends ComponentProps<"input"> {
  label: string;
  hint?: string;
  error?: string;
}

/** A line to fill in, with its label and what is wrong with it. */
export function Field({ label, hint, error, ...input }: Props) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        {...input}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-note` : undefined}
      />
      {(error || hint) && (
        <p id={`${id}-note`} className={error ? "bad" : "hint"}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

interface TextAreaProps extends ComponentProps<"textarea"> {
  label: string;
  error?: string;
}

/** The same for several lines. */
export function TextArea({ label, error, ...textarea }: TextAreaProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea
        {...textarea}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-note` : undefined}
      />
      {error && (
        <p id={`${id}-note`} className="bad">
          {error}
        </p>
      )}
    </div>
  );
}

interface ChoiceProps<T extends string> {
  legend: string;
  name: string;
  options: { value: T; text: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Pictures instead of names; the class says how they stand. */
  swatches?: { className: string; draw: (value: T) => ReactNode };
  children?: ReactNode;
}

/** One of several stickers. */
export function Choice<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  swatches,
  children,
}: ChoiceProps<T>) {
  const id = useId();
  return (
    <fieldset className="field">
      <legend>
        {legend}
        {swatches && (
          <span className="picked">
            : {options.find((option) => option.value === value)?.text}
          </span>
        )}
      </legend>
      <div className={`choice ${swatches?.className ?? ""}`}>
        {options.map((option) => (
          <label key={option.value} title={swatches ? option.text : undefined}>
            <input
              type="radio"
              name={`${name}${id}`}
              value={option.value}
              checked={option.value === value}
              aria-label={swatches ? option.text : undefined}
              onChange={() => onChange(option.value)}
            />
            {swatches ? (
              swatches.draw(option.value)
            ) : (
              <span>{option.text}</span>
            )}
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  );
}
