import { useEffect, useRef, useState, type FormEvent } from "react";
import { explain } from "@/api/fetcher";
import type { CreateTapeDto, TapeDto } from "@/api/generated/model";
import { Dialog } from "@/components/ui/dialog";
import { Choice, Field } from "@/components/ui/field";
import { today, yearOf } from "@/utils/format";
import { COLORS, GENRES } from "@/utils/tapes";

type Label = Pick<CreateTapeDto, "name" | "genre" | "date" | "color">;

interface Props {
  /** Nothing for a new tape. */
  tape?: TapeDto;
  /** What a new tape starts with. */
  suggested: Pick<Label, "genre" | "color">;
  onSave: (label: Label) => Promise<void>;
  onClose: () => void;
}

export function LabelDialog({ tape, suggested, onSave, onClose }: Props) {
  const [label, setLabel] = useState<Label>(() => {
    const start = tape ?? { ...suggested, name: "", date: today() };
    const { name, genre, date, color } = start;
    return { name, genre, date, color };
  });
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const form = useRef<HTMLFormElement>(null);

  const name = label.name.trim();
  const change = (part: Partial<Label>) => setLabel({ ...label, ...part });
  const focus = (field: string) =>
    form.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();

  useEffect(() => focus("name"), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (!name || !label.date) return focus(name ? "date" : "name");
    if (saving) return;
    setSaving(true);
    try {
      await onSave({ ...label, name });
    } catch (error) {
      setProblem(explain(error));
      setSaving(false);
    }
  }

  return (
    <Dialog labelledBy="label-title" onClose={onClose}>
      <div className="preview" aria-hidden="true">
        <div className="tape" style={{ "--c": label.color }}>
          <span className="sticker">
            <b>{name || "Name me"}</b>
            <span>
              <span>{label.genre}</span>
              <span>{label.date && yearOf(label.date)}</span>
            </span>
          </span>
          <span className="window">
            <span className="reel" />
            <span className="reel" />
          </span>
        </div>
        <div className="plank" />
      </div>
      <form noValidate ref={form} onSubmit={submit}>
        <h2 id="label-title">{tape ? "Edit the label" : "Label a new tape"}</h2>
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        <Field
          label="Name"
          name="name"
          className="handwritten"
          maxLength={28}
          autoComplete="off"
          value={label.name}
          error={checked && !name ? "Write a name on the label." : ""}
          onChange={(event) => change({ name: event.target.value })}
        />
        <Choice
          legend="Genre"
          name="genre"
          options={GENRES.map((value) => ({ value, text: value }))}
          value={label.genre}
          onChange={(genre) => change({ genre })}
        />
        <Field
          label="Date"
          name="date"
          type="date"
          value={label.date}
          error={checked && !label.date ? "Pick a full date." : ""}
          onChange={(event) => change({ date: event.target.value })}
        />
        <Choice
          legend="Label color"
          name="color"
          colors
          options={Object.entries(COLORS).map(([text, value]) => ({
            value,
            text,
          }))}
          value={label.color}
          onChange={(color) => change({ color })}
        />
        <div className="actions">
          <button className="btn" disabled={saving}>
            {tape ? "Save label" : "Put it on the shelf"}
          </button>
          <button className="cancel" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
