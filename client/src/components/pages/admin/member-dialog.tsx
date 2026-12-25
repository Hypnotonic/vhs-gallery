import { useState, type FormEvent } from "react";
import { adminUpdate, adminWrite } from "@/api/generated/endpoints";
import type { LetterDto, MemberDto } from "@/api/generated/model";
import { Dialog } from "@/components/ui/dialog";
import { Field, TextArea } from "@/components/ui/field";
import { useStatus } from "@/hooks/use-status";
import { focusWrong } from "@/utils/forms";
import { GB, plural, size, stamp } from "@/utils/format";

export const NO_LETTER: LetterDto = { subject: "", text: "" };

interface Props {
  member: MemberDto;
  /** Bytes that are free on the disk. */
  free: number;
  canMail: boolean;
  letter: LetterDto;
  onLetter: (letter: LetterDto) => void;
  /** Loads the list again. */
  onChanged: () => Promise<void>;
  onErase: () => void;
  onClose: () => void;
}

/** The card of one person with everything that can be done about them. */
export function MemberDialog(props: Props) {
  const { member, canMail, onClose } = props;
  const { name, email, tapes, photos, songs, createdAt } = member;
  return (
    <Dialog className="member" labelledBy="member-title" onClose={onClose}>
      <div className="body">
        <h2 id="member-title">{name}</h2>
        <p>
          <a href={`mailto:${email}`}>{email}</a>
        </p>
        <p>
          {[
            plural(tapes, "tape"),
            plural(photos, "photo"),
            plural(songs, "song"),
          ].join(", ")}
          . Here since {stamp(createdAt.slice(0, 10))}.
        </p>
      </div>
      <Access {...props} />
      <SpaceForm {...props} />
      {canMail ? (
        <LetterForm {...props} />
      ) : (
        <div className="body">
          <h3>Write an email</h3>
          <p>
            The server can’t send emails yet. Set SMTP_URL in its settings and
            restart it.
          </p>
        </div>
      )}
    </Dialog>
  );
}

function SpaceForm({ member, free, onChanged }: Props) {
  const status = useStatus();
  const [value, setValue] = useState(String(member.limit / GB));
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const limitGb = Number(value);
    status.clear();
    if (!Number.isInteger(limitGb) || limitGb < 1 || limitGb > 100_000) {
      setProblem("Enter whole gigabytes, 1 or more.");
      return focusWrong(event.currentTarget);
    }
    setBusy(true);
    try {
      await adminUpdate(member.id, { limitGb });
      await onChanged();
      status.done("Saved.");
    } catch (error) {
      status.fail(error);
    }
    setBusy(false);
  }

  return (
    <form noValidate onSubmit={submit}>
      <h3>Space</h3>
      <Field
        label="Gigabytes in all"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        error={problem}
        hint={`${size(member.used)} taken. The disk has ${size(free)} free for everybody.`}
        onChange={(event) => {
          setValue(event.target.value);
          setProblem("");
        }}
      />
      <div className="foot">
        <button className="btn" disabled={busy}>
          Save
        </button>
        {status.node}
      </div>
    </form>
  );
}

function LetterForm({ member, letter, onLetter }: Props) {
  const status = useStatus();
  const [errors, setErrors] = useState(NO_LETTER);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = {
      subject: letter.subject.trim() ? "" : "Write a subject.",
      text: letter.text.trim() ? "" : "Write the message.",
    };
    setErrors(found);
    status.clear();
    if (found.subject || found.text) return focusWrong(event.currentTarget);
    setBusy(true);
    try {
      await adminWrite(member.id, letter);
      onLetter(NO_LETTER);
      status.done("Sent.");
    } catch (error) {
      status.fail(error);
    }
    setBusy(false);
  }
  const line = (name: keyof LetterDto) => ({
    value: letter[name],
    error: errors[name],
    disabled: busy,
    onChange: (event: { target: { value: string } }) => {
      onLetter({ ...letter, [name]: event.target.value });
      setErrors({ ...errors, [name]: "" });
    },
  });

  return (
    <form noValidate onSubmit={submit}>
      <h3>Write an email</h3>
      <Field label="Subject" maxLength={150} {...line("subject")} />
      <TextArea label="Message" rows={5} maxLength={5000} {...line("text")} />
      <div className="foot">
        <button className="btn" disabled={busy}>
          {busy ? "Sending…" : "Send"}
        </button>
        {status.node}
      </div>
    </form>
  );
}

function Access({ member, onChanged, onErase, onClose }: Props) {
  const status = useStatus();
  const [busy, setBusy] = useState(false);
  const { blocked, isAdmin } = member;

  async function toggle() {
    setBusy(true);
    try {
      await adminUpdate(member.id, { blocked: !blocked });
      await onChanged();
      status.done(blocked ? "Unblocked." : "Blocked and logged out.");
    } catch (error) {
      status.fail(error);
    }
    setBusy(false);
  }

  return (
    <div className="body">
      <h3>Access</h3>
      <p>
        {isAdmin
          ? "This is an administrator, who can’t be blocked or deleted here."
          : blocked
            ? "Blocked: can’t log in. The tapes are kept."
            : "Blocking logs the person out everywhere. The tapes are kept."}
      </p>
      <div className="foot">
        {!isAdmin && (
          <>
            <button
              className="btn"
              type="button"
              disabled={busy}
              onClick={() => void toggle()}
            >
              {blocked ? "Unblock" : "Block"}
            </button>
            <button className="cancel" type="button" onClick={onErase}>
              Delete account
            </button>
          </>
        )}
        <button className="cancel close" type="button" onClick={onClose}>
          Close
        </button>
      </div>
      {status.node}
    </div>
  );
}
