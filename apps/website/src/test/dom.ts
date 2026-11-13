/**
 * Browser-like globals for component tests (jsdom). Import first in every *.test.tsx.
 * Node ships its own FormData (which can't read <form> elements) and global-jsdom doesn't
 * replace existing globals, so the jsdom implementations are installed explicitly.
 */
import "global-jsdom/register";

const win = globalThis.window as unknown as Record<string, unknown>;
for (const key of ["FormData", "File", "Blob", "Event", "SubmitEvent"]) {
  if (win[key]) (globalThis as Record<string, unknown>)[key] = win[key];
}
