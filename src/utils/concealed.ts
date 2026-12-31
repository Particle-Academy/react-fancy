/**
 * What a panel carries while it is closed but still mounted: no tab stops, no
 * clicks, nothing for a screen reader. Plain attributes, so the server and the
 * client render the same markup.
 */
export function concealed(closed: boolean): { inert: true | undefined; "aria-hidden": true | undefined } {
  return { inert: closed || undefined, "aria-hidden": closed || undefined };
}
