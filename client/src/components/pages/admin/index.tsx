"use client";

import { notFound } from "next/navigation";
import { useState } from "react";
import { ApiError, isLoggedOut } from "@/api/fetcher";
import {
  adminRemove,
  useAdminMembers,
  useAuthSession,
} from "@/api/generated/endpoints";
import type { MemberDto, MembersDto } from "@/api/generated/model";
import { EraseDialog } from "@/components/sections/erase-dialog";
import { useOnHide } from "@/hooks/use-on-hide";
import { notify } from "@/stores/toast";
import { plural, size } from "@/utils/format";
import { MemberDialog, NO_LETTER } from "./member-dialog";

/** For administrators; for everybody else there is no such page. */
export default function Admin() {
  const session = useAuthSession();
  const { loggedIn, isAdmin } = session.data ?? {};
  const { data, error } = useAdminMembers({
    // Without a session the answer (401) leads to the login page
    query: { enabled: isAdmin || loggedIn === false, refetchOnMount: "always" },
  });
  const forbidden = error instanceof ApiError && error.status === 403;
  if ((loggedIn && !isAdmin) || forbidden) notFound();
  const failure = (!data && error) || (!session.data && session.error);
  if (failure && !isLoggedOut(failure)) throw failure;

  return (
    <main className="admin">
      <div className="glow" />
      <div className="wrap">
        <h1>Members</h1>
        {data ? <Ledger {...data} /> : <p className="count">Rewinding…</p>}
      </div>
    </main>
  );
}

/** Everybody on one sheet of paper, like in a video store. */
function Ledger({ members, free, canMail }: MembersDto) {
  const [search, setSearch] = useState("");
  const [openedId, setOpenedId] = useState<string>();
  const [erasing, setErasing] = useState(false);
  // A letter that is not sent yet waits until its card is opened again
  const [letters, setLetters] = useState<Record<string, typeof NO_LETTER>>({});
  const { refetch } = useAdminMembers();
  useOnHide(close);

  const wanted = search.trim().toLowerCase();
  const shown = members.filter(({ name, email }) =>
    `${name} ${email}`.toLowerCase().includes(wanted),
  );
  const opened = members.find(({ id }) => id === openedId);
  // What is kept on other devices takes nothing here
  const taken = members.reduce(
    (sum, member) => sum + (member.keeper === "Device" ? 0 : member.used),
    0,
  );

  function close() {
    setOpenedId(undefined);
    setErasing(false);
  }

  return (
    <>
      <p className="count">
        {plural(members.length, "member")}, {size(taken)} taken, {size(free)}{" "}
        free on the disk
      </p>
      <input
        className="search"
        type="search"
        placeholder="Name or email"
        aria-label="Search by name or email"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <div className="insert">
        <ul>
          {shown.map((member) => (
            <Row
              key={member.id}
              member={member}
              onOpen={() => setOpenedId(member.id)}
            />
          ))}
        </ul>
        {!shown.length && <p className="nobody">Nobody like that here.</p>}
      </div>

      {opened && !erasing && (
        <MemberDialog
          member={opened}
          free={free}
          canMail={canMail}
          letter={letters[opened.id] ?? NO_LETTER}
          onLetter={(letter) => setLetters({ ...letters, [opened.id]: letter })}
          onChanged={async () => void (await refetch())}
          onErase={() => setErasing(true)}
          onClose={close}
        />
      )}
      {opened && erasing && (
        <EraseDialog
          title={`Erase ${opened.name}?`}
          text={`This deletes the account ${opened.email} with ${plural(opened.tapes, "tape")} and ${plural(opened.photos, "photo")}. It can’t be undone.`}
          keep="Keep the account"
          onErase={async () => {
            await adminRemove(opened.id);
            await refetch();
            close();
            notify(`${opened.name}’s account is deleted.`);
          }}
          onClose={() => setErasing(false)}
        />
      )}
    </>
  );
}

function Row({ member, onOpen }: { member: MemberDto; onOpen: () => void }) {
  const { name, email, used, limit, blocked, isAdmin, keeper } = member;
  const part = Math.min(1, used / limit);
  return (
    <li className={blocked ? "blocked" : undefined}>
      <button type="button" onClick={onOpen}>
        <span className="who">
          <b>{name}</b>
          <span>{email}</span>
        </span>
        <span className="mark">{blocked ? "Blocked" : isAdmin && "Admin"}</span>
        <span className="space">
          <span>
            {size(used)} of {size(limit)}
            {keeper === "Device" && ", own device"}
          </span>
          <span className={part > 0.9 ? "meter full" : "meter"}>
            <i style={{ width: `${part * 100}%` }} />
          </span>
        </span>
      </button>
    </li>
  );
}
