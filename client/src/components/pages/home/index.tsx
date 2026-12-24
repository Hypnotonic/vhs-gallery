import "@/styles/landing.css";
import { EntryLink } from "@/components/layout/entry-link";
import { Room } from "./room";

const BARS = "#B9B2A3 #C9A53A #3E9C97 #5C8F4E #A34F7C #B93C28 #33477F";

export default function Home() {
  return (
    <div className="landing">
      <Room />
      <div className="stripe" />
      <main>
        <section className="insert" id="how">
          <div className="wrap">
            <h2>Built like a video store, not a cloud folder.</h2>
            <div className="steps">
              <div className="step">
                <svg viewBox="0 0 60 60" aria-hidden="true">
                  <path d="M5 5v50l46-25z" fill="#2BAFAA" />
                  <path d="M11 5v50l46-25z" fill="#E4432B" />
                  <path d="M8 5v50l46-25z" fill="#1C1A17" />
                </svg>
                <h3>Upload anything</h3>
                <p>
                  Drop in photos from any drive. Only you can see them, and you
                  can save a copy or delete them any time.
                </p>
              </div>
              <div className="step">
                <svg viewBox="0 0 112 60" aria-hidden="true">
                  <g fill="none" stroke="#1C1A17" strokeWidth="4">
                    <circle cx="26" cy="30" r="22" />
                    <circle cx="86" cy="30" r="22" />
                    <path d="M26 52h60" />
                  </g>
                  <circle cx="26" cy="30" r="13" fill="#F0954D" />
                  <circle cx="86" cy="30" r="7" fill="#F0954D" />
                </svg>
                <h3>Sorted into tapes</h3>
                <p>
                  Every album becomes a labeled cassette with a cover, genre and
                  date, sitting on a shelf you actually want to browse.
                </p>
              </div>
              <div className="step">
                <svg viewBox="0 0 76 60" aria-hidden="true" fill="#E4432B">
                  <path d="M0 36h10v24H0zM16 4h10v56H16zM32 22h10v38H32zM48 12h10v48H48zM64 30h10v30H64z" />
                </svg>
                <h3>Play it back</h3>
                <p>
                  A timeline that scrubs like a tape counter, and a viewer
                  framed like the television you grew up with.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="end">
          <div className="wrap">
            <h2>Stop losing memories in a folder called “new folder (3)”.</h2>
            <EntryLink
              className="btn"
              href="/register"
              member="Open my shelf →"
            >
              Start recording →
            </EntryLink>
          </div>
        </section>
      </main>
      <div className="bars" aria-hidden="true">
        {BARS.split(" ").map((color) => (
          <i key={color} style={{ background: color }} />
        ))}
      </div>
      <footer>VHS Gallery. Tape never lies.</footer>
    </div>
  );
}
