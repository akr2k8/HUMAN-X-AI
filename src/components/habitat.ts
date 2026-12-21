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

// Chat screen geometry.
// 'side' = PC / tablet / phone held sideways: ALLY stands on the LEFT, the chat panel is on the right.
// 'top'  = phone held upright: ALLY stands at the BOTTOM-LEFT above the message bar, the chat panel is above her.
export type ChatMode = 'side' | 'top';
export function chatModeFor(W: number, H: number): ChatMode { return W >= 700 && W > H * 1.1 ? 'side' : 'top'; }
export const ZONE_MIN_PX = 300, ZONE_FRAC = 0.3;          // side: width reserved for ALLY (matches --zone in global.css)
export const BOTTOM_PX = 150;                              // top: message bar + footer height under ALLY
export const BOTTOM_FRAC = { empty: 0.4, active: 0.26 };   // top: share of the screen height ALLY may use (matches .chat-ally-top)
export function chatAllyCentre(W: number) { return Math.max(W * ZONE_FRAC, ZONE_MIN_PX) / 2 / W; }

export function habitatLayout(W: number, H: number, chatOpen: ChatMode | false | null, slim = false, night = false): HabitatLayout {
  const wide = W / H > 1;
  let tx = wide ? 0.72 : 0.5;      // where the platform centre goes on screen (fraction)
  let ty = wide ? 0.75 : night ? 0.47 : 0.595;   // at night on a phone, a little higher so her bed stays clear of the text
  let maxFrac = wide ? 0.5 : 0.32; // ALLY's height as a share of the screen
  if (chatOpen === 'side') {       // ALLY on the left of the chat panel
    tx = chatAllyCentre(W) + (night ? 0.02 : 0);   // night: a little right so the headboard of her bed is not cut off
    ty = 0.9; maxFrac = 0.5;
  } else if (chatOpen === 'top') { // phone upright: ALLY bottom-left, above the message bar
    tx = night ? 0.46 : 0.3;   // at night her bed is beside her: move her right so the bed stays on screen
    ty = (H - BOTTOM_PX - 12) / H;
    maxFrac = (slim ? BOTTOM_FRAC.active : BOTTOM_FRAC.empty) * 0.92;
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
