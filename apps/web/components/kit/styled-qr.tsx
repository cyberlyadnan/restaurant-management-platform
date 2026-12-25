import QRCode from "qrcode";

export type QrShape = "square" | "round" | "dots";

/**
 * QR drawn as one SVG path, with the corner eyes kept solid so phones find it
 * fast. A logo needs the strongest error correction (H, 30%) to pay for what it covers.
 */
export function StyledQr({
  value,
  shape = "round",
  color = "#0c1613",
  logo,
  className,
  svgRef,
}: {
  value: string;
  shape?: QrShape;
  color?: string;
  /** One or two letters, or an image address. */
  logo?: { text: string } | { image: string } | null;
  className?: string;
  svgRef?: React.Ref<SVGSVGElement>;
}) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: logo ? "H" : "M" });
  const n = modules.size;
  const dark = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && modules.get(y, x) === 1;
  const inEye = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  // The logo covers under 5% of the area, well inside what level H can rebuild.
  const hole = logo ? Math.floor(n * 0.21) | 1 : 0;
  const from = (n - hole) / 2;
  const inHole = (x: number, y: number) => hole > 0 && x >= from && x < from + hole && y >= from && y < from + hole;

  let path = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!dark(x, y) || inEye(x, y) || inHole(x, y)) continue;
      if (shape === "square") path += `M${x} ${y}h1v1h-1z`;
      else if (shape === "dots") path += `M${x + 0.04} ${y + 0.5}a.46 .46 0 1 0 .92 0a.46 .46 0 1 0 -.92 0z`;
      else {
        // Round only the corners that face empty space, so runs join up.
        const [up, right, down, left] = [dark(x, y - 1), dark(x + 1, y), dark(x, y + 1), dark(x - 1, y)];
        const r = 0.5;
        const [tl, tr, br, bl] = [up || left ? 0 : r, up || right ? 0 : r, down || right ? 0 : r, down || left ? 0 : r];
        path += `M${x + tl} ${y}H${x + 1 - tr}${tr ? `a${r} ${r} 0 0 1 ${r} ${r}` : ""}V${y + 1 - br}${br ? `a${r} ${r} 0 0 1 -${r} ${r}` : ""}H${x + bl}${bl ? `a${r} ${r} 0 0 1 -${r} -${r}` : ""}V${y + tl}${tl ? `a${r} ${r} 0 0 1 ${r} -${r}` : ""}z`;
      }
    }
  }
  const radius = shape === "square" ? 0 : 2;
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`-2 -2 ${n + 4} ${n + 4}`} className={className} role="img" aria-label="QR code" shapeRendering={shape === "square" ? "crispEdges" : undefined}>
      <rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#fff" />
      <path d={path} fill={color} />
      {[[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={radius} fill="none" stroke={color} strokeWidth={1} />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={radius / 2} fill={color} />
        </g>
      ))}
      {logo && "image" in logo && <image href={logo.image} x={from + 0.5} y={from + 0.5} width={hole - 1} height={hole - 1} preserveAspectRatio="xMidYMid meet" />}
      {logo && "text" in logo && (
        <>
          <circle cx={n / 2} cy={n / 2} r={hole / 2 - 0.5} fill={color} />
          <text x={n / 2} y={n / 2} fill="#fff" fontSize={hole * 0.44} fontWeight={700} fontFamily="system-ui, sans-serif" textAnchor="middle" dominantBaseline="central">{logo.text}</text>
        </>
      )}
    </svg>
  );
}
