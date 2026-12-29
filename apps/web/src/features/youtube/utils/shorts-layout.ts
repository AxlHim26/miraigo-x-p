/** Sizes of one page of the Shorts feed: the video, the buttons beside it and the text under it. */

export const RAIL_WIDTH = 60;
export const INFO_HEIGHT = 196;
/** How much of the next page shows below the current one. */
export const PEEK = 22;
const GAP = 8;
const MIN_VIDEO = 200;

export function shortsLayout(width: number, height: number) {
  const page = Math.max(INFO_HEIGHT + MIN_VIDEO, Math.round(height - PEEK));
  // The video is 9:16, as large as the page allows without squeezing the buttons off the screen. It is never
  // covered: YouTube does not allow anything to be drawn over its player.
  const tallest = page - INFO_HEIGHT;
  const video = Math.floor(Math.min(width - RAIL_WIDTH - GAP * 3, tallest * 9 / 16));
  return { page, videoWidth: video, videoHeight: Math.round(video * 16 / 9) };
}
