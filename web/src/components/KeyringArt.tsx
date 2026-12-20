import { cx } from "../ui";

/** The printed rings use the current theme. The transparent tag is served locally. */
export function KeyringArt({ small }: { small?: boolean }) {
  return (
    <div aria-hidden="true" className={cx("keyring-art relative isolate grid place-items-center", small && "keyring-art-small")}>
      <svg viewBox="0 0 900 900" fill="none" className="pointer-events-none absolute -z-10 w-[150%] max-w-none" stroke="currentColor">
        {Array.from({ length: 23 }, (_, i) => (
          <ellipse
            key={i}
            cx="450" cy="450"
            rx={242 + i * 11}
            ry={106 + i * 9}
            transform={`rotate(${i * 1.4 - 44} 450 450)`}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <img alt="" src="/keyring.webp" width="1254" height="1254" draggable={false} className="select-none" />
    </div>
  );
}
