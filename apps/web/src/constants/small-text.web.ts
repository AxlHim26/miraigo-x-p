/** Nothing on a desktop screen is set smaller than 12px. */
export function smallText(size: number) {
  return Math.max(size, 12);
}
