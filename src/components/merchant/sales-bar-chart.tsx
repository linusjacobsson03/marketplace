type Point = { day: string; revenue: number };

export function SalesBarChart({ data, currency = "SEK" }: { data: Point[]; currency?: string }) {
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const n = data.length || 1;
  const barW = 100 / n;
  const pad = 0.15 * barW;

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 100 42"
        className="h-36 w-full text-primary"
        preserveAspectRatio="none"
        role="img"
        aria-label="Försäljning per dag senaste 30 dagarna"
      >
        <title>Försäljning per dag</title>
        {data.map((d, i) => {
          const h = (d.revenue / max) * 34;
          const x = i * barW + pad;
          const w = barW - pad * 2;
          const y = 38 - h;
          return (
            <rect
              key={d.day}
              x={x}
              y={y}
              width={w}
              height={Math.max(h, 0.2)}
              rx={0.35}
              className="fill-current opacity-90"
            />
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>{data[0]?.day?.slice(5) ?? ""}</span>
        <span>{data[data.length - 1]?.day?.slice(5) ?? ""}</span>
        <span className="sr-only">Valuta {currency}</span>
      </div>
    </div>
  );
}
