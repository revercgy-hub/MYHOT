export function pdfFixture(inputRows: string[] | string[][], pageCount = 1): Buffer {
  const pageIds = Array.from({ length: pageCount }, (_, i) => i + 3);
  const contentIds = Array.from({ length: pageCount }, (_, i) => pageCount + 3 + i);
  const fontId = contentIds[contentIds.length - 1]! + 1;
  const pageRows = Array.isArray(inputRows[0]) ? inputRows as string[][] : pageIds.map(() => inputRows as string[]);
  const objects = new Map<number, Buffer>();
  objects.set(1, Buffer.from("<< /Type /Catalog /Pages 2 0 R >>", "ascii"));
  objects.set(2, Buffer.from(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageCount} >>`, "ascii"));
  for (let i = 0; i < pageIds.length; i++) {
    const id = pageIds[i]!;
    objects.set(id, Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentIds[i]} 0 R >>`, "ascii"));
    const rows = pageRows[i] ?? [];
    const stream = ["BT", "/F1 12 Tf", "50 760 Td", ...rows.flatMap((row, rowNo) => [
      rowNo === 0 ? `(${row.replace(/[\\()]/g, "\\$&")}) Tj` : `0 -18 Td (${row.replace(/[\\()]/g, "\\$&")}) Tj`,
    ]), "ET"].join("\n");
    const streamBytes = Buffer.from(stream, "ascii");
    objects.set(contentIds[i]!, Buffer.concat([Buffer.from(`<< /Length ${streamBytes.length} >>\nstream\n`, "ascii"), streamBytes, Buffer.from("\nendstream", "ascii")]));
  }
  objects.set(fontId, Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", "ascii"));
  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n", "ascii")];
  const offsets = new Array(fontId + 1).fill(0);
  let position = chunks[0]!.length;
  for (let id = 1; id <= fontId; id++) {
    const object = objects.get(id)!;
    offsets[id] = position;
    const chunk = Buffer.concat([Buffer.from(`${id} 0 obj\n`, "ascii"), object, Buffer.from("\nendobj\n", "ascii")]);
    chunks.push(chunk);
    position += chunk.length;
  }
  const xrefOffset = position;
  const xref = [`xref\n0 ${fontId + 1}\n`, "0000000000 65535 f \n", ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)].join("");
  chunks.push(Buffer.from(`${xref}trailer\n<< /Size ${fontId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`, "ascii"));
  return Buffer.concat(chunks);
}
