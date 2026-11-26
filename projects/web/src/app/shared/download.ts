/** Offers `text` as a file download named `<name>.band-charts.json`. */
export function downloadBandChartsFile(document: Document, text: string, name: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.band-charts.json`;
  link.click();
  URL.revokeObjectURL(url);
}

/** File-name-safe slug: "Sábado en el bar" → "sabado-en-el-bar". */
export function fileSlug(text: string, fallback: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || fallback
  );
}
