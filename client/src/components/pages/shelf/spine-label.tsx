interface Props {
  name: string;
  year: string | number;
  hasMusic: boolean;
}

/** What is written on the narrow side of a tape. */
export function SpineLabel({ name, year, hasMusic }: Props) {
  return (
    <span className="label">
      <b className={name.length > 14 ? "long" : undefined}>{name}</b>
      {hasMusic && <i className="note">♪</i>}
      <small>{year}</small>
    </span>
  );
}
