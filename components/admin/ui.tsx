import Link from "next/link";
export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={"admin-badge " + value.toLowerCase()}>
      {value.replaceAll("_", " ")}
    </span>
  );
}
export function DataTable({
  headers,
  children,
}: {
  headers: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="admin-table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Empty({ text = "No records found." }: { text?: string }) {
  return <div className="admin-empty">{text}</div>;
}
export function Pagination({
  page,
  total,
  path,
  query,
}: {
  page: number;
  total: number;
  path: string;
  query: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / 20));
  function href(n: number) {
    const p = new URLSearchParams(
      Object.entries(query).filter(
        (e): e is [string, string] => typeof e[1] === "string",
      ),
    );
    p.set("page", String(n));
    return path + "?" + p;
  }
  return (
    <div className="admin-pagination">
      <span>
        {total} records · Page {page} of {pages}
      </span>
      {page > 1 && <Link href={href(page - 1)}>← Previous</Link>}
      {page < pages && <Link href={href(page + 1)}>Next →</Link>}
    </div>
  );
}
export function DateRangeFilter({
  query,
}: {
  query: Record<string, string | undefined>;
}) {
  return (
    <form className="admin-filters">
      <select
        aria-label="Date range"
        name="range"
        defaultValue={query.range ?? "30"}
      >
        <option value="today">Today</option>
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="90">Last 3 months</option>
        <option value="year">This year</option>
        <option value="custom">Custom range</option>
      </select>
      <input
        aria-label="From"
        type="date"
        name="from"
        defaultValue={query.from}
      />
      <input
        aria-label="Until"
        type="date"
        name="until"
        defaultValue={query.until}
      />
      <button>Apply dates</button>
    </form>
  );
}
export function AnalyticsChart({
  points,
  label,
}: {
  points: { label: string; value: number }[];
  label: string;
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <div className="admin-chart" aria-label={label}>
      {points.length ? (
        points.map((p) => (
          <div key={p.label} title={`${p.label}: ${p.value}`}>
            <span style={{ height: Math.max(2, (p.value / max) * 150) }} />
            <small>{p.label}</small>
            <b>
              {new Intl.NumberFormat("en-IN", { notation: "compact" }).format(
                p.value,
              )}
            </b>
          </div>
        ))
      ) : (
        <Empty text="No sales data in this period." />
      )}
    </div>
  );
}
export function Field({
  name, placeholder,
  label,
  value,
  type = "text",
  required = false,
}: {
  name: string; placeholder?: string;
  label?: string;
  value?: string | number;
  type?: string;
  required?: boolean;
}) {
  return (
    <label>
      {label ?? name}
      <input
        name={name}
        type={type}
        placeholder={placeholder} defaultValue={value}
        required={required}
        step={type === "number" ? "0.01" : undefined}
      />
    </label>
  );
}
export function Toggle({
  name,
  label,
  checked,
}: {
  name: string;
  label: string;
  checked?: boolean;
}) {
  return (
    <label className="admin-toggle">
      <input type="checkbox" name={name} defaultChecked={checked} />
      {label}
    </label>
  );
}
