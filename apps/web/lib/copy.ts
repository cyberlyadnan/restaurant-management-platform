/** Copies text. Browsers only offer the clipboard on https and localhost, so a panel opened by network address needs the old way. */
export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  const box = document.createElement("textarea");
  box.value = text;
  box.style.cssText = "position:fixed;opacity:0";
  // Inside an open dialog, so its focus trap does not take the selection away.
  (document.querySelector("[role=dialog]") ?? document.body).append(box);
  box.select();
  const copied = document.execCommand("copy");
  box.remove();
  if (!copied) throw new Error("Could not copy. Select the text and copy it by hand.");
}
