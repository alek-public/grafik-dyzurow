/** Saves text as a file through a regular browser download. */
export function downloadFile(fileName: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function canShareFile(fileName: string, mime: string): boolean {
  try {
    const probe = new File([''], fileName, { type: mime });
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/** Opens the system share sheet with the file. Resolves false if the user closed it. */
export async function shareFile(fileName: string, content: string, mime: string, title: string): Promise<boolean> {
  const file = new File([content], fileName, { type: mime });
  try {
    await navigator.share({ files: [file], title });
    return true;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return false;
    throw err;
  }
}
