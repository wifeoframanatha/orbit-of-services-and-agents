function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function exportCsv(name: string, headers: string[], rows: string[][]) {
  const body = [headers, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  download(`${name}.csv`, "\uFEFF" + body, "text/csv;charset=utf-8");
}

const html = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function exportExcel(name: string, headers: string[], rows: string[][]) {
  const table = `<table><thead><tr>${headers.map((h) => `<th>${html(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${html(c)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
  download(`${name}.xls`, `<html><head><meta charset="utf-8"></head><body>${table}</body></html>`, "application/vnd.ms-excel");
}
