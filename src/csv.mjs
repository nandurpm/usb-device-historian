export function csvCell(value) {
  let text = String(value ?? '');
  if (/^[\s\uFEFF]*[=+\-@]/u.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g,'""') + '"';
}
export function csv(rows) {
  const columns = [
    "id",
    "name",
    "manufacturer",
    "vendor_id",
    "product_id",
    "category",
    "first_seen",
    "last_seen",
    "observation_count",
    "connected",
  ];
  return [
    columns.join(","),
    ...rows.map((row) =>
      columns.map((column) => csvCell(row[column])).join(","),
    ),
  ].join("\r\n");
}
