/**
 * ONE source of truth for where ALLY's habitat picture sits and where ALLY's feet go.
 * The picture and the 3D ALLY both use this, so she always stands on the platform's surface,
 * on any screen shape (phone upright, phone sideways, tablet, laptop, wide monitor, chat open).
 *
 * Why: before, the picture was placed by CSS and ALLY by fixed screen percentages; they only
 * agreed on a 16:9 screen, so on other screens she floated above the platform.
 */
export const HABITAT_IMG = { w: 1672, h: 941 };
/** Centre of the platform's glowing top surface, as a fraction of the picture (measured on ally-home-wide.webp). */
export const PLATFORM = { x: 0.5, y: 0.745, rx: 0.16 };
export const ALLY_HEIGHT_UNITS = 1.09; // ALLY's height in the 3D model (feet are exactly at 0)

export interface HabitatLayout {
  /** where the picture is drawn (pixels, relative to the stage) */
  rect: { x: number; y: number; w: number; h: number };
  /** where ALLY's feet touch the platform on screen, and how tall she is on screen (pixels) */
  feet: { x: number; y: number };
  allyPx: number;
}

// Chat screen geometry (must match .chat-main / sidebar widths in global.css): menu | ALLY space | chat [| right panel]
export const CHAT_WIDE = 1100; // from this width ALLY stands on the left of the chat
export function chatAllyCentre(W: number) {
  const side = 240, right = W >= 1700 ? 290 : 0;
  const chat = Math.min(900, Math.max(560, 0.52 * W));
  return (side + (W - side - right - chat) / 2) / W;
}

export function habitatLayout(W: number, H: number, chatOpen: boolean): HabitatLayout {
  const wide = W / H > 1;
  let tx = wide ? 0.72 : 0.5;      // where the platform centre goes on screen (fraction)
  let ty = wide ? 0.75 : 0.595;
  let maxFrac = wide ? 0.5 : 0.32; // ALLY's height as a share of the screen
  if (chatOpen) {                  // chat open on a big screen: ALLY stands on the left, between the menu and the chat
    tx = chatAllyCentre(W);
    ty = 0.88; maxFrac = 0.5;
  }
  const X = tx * W, Y = ty * H;
  const { w: iw, h: ih } = HABITAT_IMG;
  // smallest picture scale that (a) covers the whole screen and (b) puts the platform centre exactly at (X, Y)
  const s = Math.max(
    W / iw, H / ih,
    X / (PLATFORM.x * iw), (W - X) / ((1 - PLATFORM.x) * iw),
    Y / (PLATFORM.y * ih), (H - Y) / ((1 - PLATFORM.y) * ih),
  );
  const rect = { w: iw * s, h: ih * s, x: X - PLATFORM.x * iw * s, y: Y - PLATFORM.y * ih * s };
  // ALLY is never bigger than the platform allows, nor than her share of the screen
  const allyPx = Math.min(maxFrac * H, 0.34 * ih * s);
  return { rect, feet: { x: X, y: Y }, allyPx };
}
