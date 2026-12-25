import { useEffect, useRef, useState, type FormEvent } from "react";
import { explain } from "@/api/fetcher";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { focusWrong } from "@/utils/forms";

interface Props {
  title: string;
  text: string;
  /** On the button that keeps everything as it is. */
  keep: string;
  /** Deletes the account; the dialog tells what went wrong. */
  onErase: () => Promise<void>;
  onClose: () => void;
}

/** Asks to type a word before an account is deleted for good. */
export function EraseDialog({ title, text, keep, onErase, onClose }: Props) {
  const [word, setWord] = useState("");
  const [problem, setProblem] = useState("");
  const [erasing, setErasing] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => form.current?.querySelector("input")?.focus(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (word.trim().toUpperCase() !== "ERASE") {
      setProblem("Type the word ERASE.");
      focusWrong(event.currentTarget);
      return;
    }
    setErasing(true);
    try {
      await onErase();
    } catch (error) {
      setProblem(explain(error));
      setErasing(false);
    }
  }

  return (
    <Dialog className="erase" labelledBy="erase-title" onClose={onClose}>
      <form noValidate ref={form} onSubmit={submit}>
        <h2 id="erase-title">{title}</h2>
        <p>{text}</p>
        <Field
          label="Type ERASE to confirm"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={word}
          error={problem}
          onChange={(event) => {
            setWord(event.target.value);
            setProblem("");
          }}
        />
        <div className="actions">
          <button className="btn" disabled={erasing}>
            Delete account
          </button>
          <button className="cancel" type="button" onClick={onClose}>
            {keep}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
