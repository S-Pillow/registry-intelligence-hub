/**
 * Illustrative namespace geometry for the Command Center hero.
 * Not live DNS traffic, measured market flows, or application relationships.
 * Settled composition is visible without animation.
 */

export function CommandCenterNamespaceGraphic({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      className={`rih-ns-graphic ${className}`.trim()}
      viewBox="0 0 420 220"
      role="img"
      aria-label="Illustrative namespace map of connected domain labels. Decorative only — not live registry traffic."
      data-testid="cc-obs-namespace-graphic"
      data-graphic-kind="illustrative"
    >
      <title>Illustrative namespace composition</title>
      <desc>
        Connected nodes and domain-style labels representing investigation across proposed and
        existing namespaces. This graphic is illustrative and not measured activity.
      </desc>

      <circle className="ns-hub-ring" cx="188" cy="96" r="28" />
      <circle className="ns-hub-ring" cx="188" cy="96" r="42" />

      {/* Paths / edges */}
      <path className="ns-edge" d="M48 168 C110 150, 150 110, 188 96" />
      <path className="ns-edge" d="M188 96 C230 78, 268 70, 312 78" />
      <path className="ns-edge" d="M188 96 C210 130, 230 158, 268 176" />
      <path className="ns-edge" d="M312 78 C340 100, 350 128, 356 152" />
      <path className="ns-edge" d="M110 58 C140 70, 160 82, 188 96" />
      <path className="ns-edge" d="M268 176 C300 168, 330 160, 356 152" />

      {/* Nodes */}
      <circle className="ns-node" cx="48" cy="168" r="5.5" fill="#9ef0d2" />
      <circle className="ns-node" cx="110" cy="58" r="4.5" fill="#7ad8b8" />
      <circle className="ns-node" cx="188" cy="96" r="8" fill="#9ef0d2" />
      <circle className="ns-node" cx="312" cy="78" r="5" fill="#7ad8b8" />
      <circle className="ns-node" cx="268" cy="176" r="5" fill="#7ad8b8" />
      <circle className="ns-node" cx="356" cy="152" r="4.5" fill="#9ef0d2" />
      <circle className="ns-focus" cx="188" cy="96" r="4" />

      {/* Labels — illustrative only */}
      <text className="ns-label" x="22" y="192">
        .hub
      </text>
      <text className="ns-label" x="88" y="44">
        .app
      </text>
      <text className="ns-label" x="148" y="78">
        proposed
      </text>
      <text className="ns-label" x="298" y="62">
        .shop
      </text>
      <text className="ns-label" x="236" y="198">
        contention
      </text>
      <text className="ns-label" x="332" y="174">
        market
      </text>
    </svg>
  );
}
