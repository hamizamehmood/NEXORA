/** Red blinking marker for a figure that comes from a live API, not a saved file. */
export default function LiveDot({ label = 'Live' }) {
  return (
    <span className="live-dot" title="This updates from a public API">
      <span className="live-dot__pulse" aria-hidden="true" />
      {label ? <span>{label}</span> : null}
    </span>
  );
}
