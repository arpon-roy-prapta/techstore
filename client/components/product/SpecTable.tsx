import type { SpecRow } from "@/lib/types";

// Two-column table of the product's specifications (built by the API from its specs)
export default function SpecTable({ specs }: { specs: SpecRow[] }) {
  if (specs.length === 0) return <p className="text-sm text-zinc-500">No specifications listed.</p>;
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200">
      <table className="w-full text-sm">
        <tbody>
          {specs.map((row) => (
            <tr key={row.key} className="border-b border-zinc-100 last:border-0 odd:bg-zinc-50">
              <th scope="row" className="w-2/5 px-4 py-2.5 text-left font-medium text-zinc-600">
                {row.label}
              </th>
              <td className="px-4 py-2.5 text-zinc-900">{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
