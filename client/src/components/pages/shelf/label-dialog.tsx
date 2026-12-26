import { useEffect, useRef, useState, type FormEvent } from "react";
import { explain } from "@/api/fetcher";
import type { CreateTapeDto, TapeDto } from "@/api/generated/model";
import { Dialog } from "@/components/ui/dialog";
import { Choice, Field } from "@/components/ui/field";
import { SleeveArt, SpineArt } from "@/components/ui/sleeve-art";
import { today, yearOf } from "@/utils/format";
import { COLORS, GENRES, SLEEVES } from "@/utils/tapes";
import { SpineLabel } from "./spine-label";

type Label = Pick<
  CreateTapeDto,
  "name" | "genre" | "date" | "color" | "sleeve"
>;

interface Props {
  /** Nothing for a new tape. */
  tape?: TapeDto;
  /** What a new tape starts with. */
  suggested: Pick<Label, "genre" | "color" | "sleeve">;
  onSave: (label: Label) => Promise<void>;
  onClose: () => void;
}

export function LabelDialog({ tape, suggested, onSave, onClose }: Props) {
  const [label, setLabel] = useState<Label>(() => {
    const start = tape ?? { ...suggested, name: "", date: today() };
    const { name, genre, date, color, sleeve } = start;
    return { name, genre, date, color, sleeve };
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
        <div className="pair" style={{ "--c": label.color }}>
          <div className="tape">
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
          {/* The same tape the way it stands on the shelf */}
          <div
            className={label.sleeve === "Cassette" ? "spine" : "spine sleeve"}
          >
            <SpineArt sleeve={label.sleeve} />
            <SpineLabel
              name={name || "Name me"}
              year={label.date && yearOf(label.date)}
              hasMusic={!!tape?.songs.length}
            />
          </div>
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
          legend="Box"
          name="sleeve"
          options={SLEEVES.map((value) => ({ value, text: value }))}
          swatches={{
            className: "boxes",
            draw: (sleeve) => (
              <span style={{ "--c": label.color }}>
                <SleeveArt sleeve={sleeve} />
              </span>
            ),
          }}
          value={label.sleeve}
          onChange={(sleeve) => change({ sleeve })}
        />
        <Choice
          legend="Color"
          name="color"
          swatches={{
            className: "inks",
            draw: (color) => <span style={{ "--c": color }} />,
          }}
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
