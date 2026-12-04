// Tiny local clsx — one genuine capability dependency avoided per the
// heavy-ui skill's library discipline (this is 6 lines, not worth a package).
export function clsx(...args: Array<string | false | null | undefined>): string {
  return args.filter(Boolean).join(' ');
}
