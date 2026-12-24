const SCREENS = {
  idle: "12:00",
  loading: "LOADING",
  play: "PLAY ►",
  error: "EJECT",
};
export type DeckState = keyof typeof SCREENS;

interface Props {
  state: DeckState;
  /** Instead of the usual text of this state. */
  screen?: string;
  owner: string;
  blank: boolean;
  year: string;
}

/** A video recorder that swallows the cassette or spits it out. */
export function Deck({ state, screen, owner, blank, year }: Props) {
  return (
    <div className="deck" data-state={state} aria-hidden="true">
      <div className="tape">
        <span className="sticker">
          <span className={blank ? "owner blank" : "owner"}>{owner}</span>
          <span className="meta">
            <span>Side A</span>
            <span>{year}</span>
          </span>
        </span>
        <span className="window">
          <span className="reel" />
          <span className="reel" />
        </span>
      </div>
      <div className="vcr">
        <div className="front">
          <div className="lcd">
            <span>{screen ?? SCREENS[state]}</span>
          </div>
          <span className="led" />
        </div>
        <div className="keys">
          {[1, 2, 3, 4, 5].map((key) => (
            <i key={key} />
          ))}
        </div>
      </div>
      <div className="plank" />
    </div>
  );
}
