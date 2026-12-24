// Words that mean "change the last picture" rather than "make a new one".
const EDIT = /^\s*(add|change|put|remove|replace|with|without|also|now|update|move|swap|color|colour|more|less|bigger|smaller)\b/i;

/**
 * The text sent to the picture maker. If the person asks to change the last picture
 * ("add a monkey on that tree"), the last picture's description is sent with the change,
 * because the picture maker cannot see earlier pictures.
 */
export function pictureRequest(text: string, lastPicture?: string): string {
  const t = text.trim();
  if (!lastPicture || !EDIT.test(t)) return t;
  return `${lastPicture.trim().slice(0, 300)}. Change it: ${t}`;
}
