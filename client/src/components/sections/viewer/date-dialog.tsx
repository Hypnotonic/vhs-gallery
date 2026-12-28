import { useState, type FormEvent } from "react";
import { explain } from "@/api/fetcher";
import type { PhotoDto, TapeDto } from "@/api/generated/model";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { useTapes } from "@/hooks/use-tapes";
import { say } from "@/stores/toast";
import { stamp } from "@/utils/format";
import { dateOf } from "@/utils/tapes";

interface Props {
  photo: PhotoDto;
  tape: TapeDto;
  onClose: () => void;
}

/** Gives one photo a date of its own; the rest keep the date of the tape. */
export function DateDialog({ photo, tape, onClose }: Props) {
  const { datePhoto } = useTapes();
  const [date, setDate] = useState(dateOf(photo, tape));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function save(next: string | null) {
    if (saving) return;
    setSaving(true);
    try {
      await datePhoto(photo.id, next);
      say("Date saved.");
      onClose();
    } catch (error) {
      setProblem(explain(error));
      setSaving(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (date) void save(date);
    else setProblem("Pick a full date.");
  }

  return (
    <Dialog
      labelledBy="date-title"
      onClose={onClose}
      // The arrows behind would change the photo
      onKeyDown={(event) => event.stopPropagation()}
    >
      <form noValidate onSubmit={submit}>
        <h2 id="date-title">Date of this photo</h2>
        <Field
          label="Date"
          type="date"
          autoFocus
          value={date}
          error={problem}
          hint={`Only this photo changes. The tape is from ${stamp(tape.date)}.`}
          onChange={(event) => {
            setDate(event.target.value);
            setProblem("");
          }}
        />
        {photo.date && (
          <button
            className="cancel"
            type="button"
            disabled={saving}
            onClick={() => void save(null)}
          >
            Use the date of the tape
          </button>
        )}
        <div className="actions">
          <button className="btn" disabled={saving}>
            Save date
          </button>
          <button className="cancel" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
