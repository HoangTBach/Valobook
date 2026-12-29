const files = {
  edit: "edit",
  trash: "trash",
  save: "save",
  upload: "upload",
  copy: "copy",
  redo: "redo",
  guide: "guide",
  sliders: "sliders",
  lock: "lock",
  mouse: "mouse",
  charge: "charge",
  bounce: "bounce",
  steps: "steps",
  attack: "lineup-atk",
  defense: "lineup-def",
  plus: "plus",
  bookmark: "lineup-bookmark",
  bookmarked: "lineup-bookmarked",
  tiles: "lineup-grid",
  rows: "lineup-list",
  direction: "lineup-route",
  marker: "lineup-pin",
  target: "target",
  history: "history",
  lineups: "lineups",
  maps: "maps",
  agents: "agents",
  users: "user",
  weapons: "weapons",
  grid: "layout-grid",
  saved: "saved",
  search: "layout-search",
  right: "layout-right",
  down: "down",
  toggle: "toggle",
  close: "close",
  status: "status",
  route: "route",
  back: "back",
  stand: "stand",
  flag: "flag",
  check: "check",
  list: "list",
  sort: "sort",
  atk: "atk",
  def: "def",
  filter: "filter",
  expand: "expand",
  reset: "resetFilter",
  eye: "eye",
  pin: "pin",
  link: "link",
} as const;
export type IconName = keyof typeof files;
const sizes: Partial<Record<IconName, number>> = {
  search: 18,
  right: 14,
  down: 16,
  close: 20,
  status: 7,
};
export default function Icon({
  name,
  size = sizes[name] ?? 19,
}: {
  name: IconName;
  size?: number;
}) {
  const mask = 'url("/icons/' + files[name] + '.svg")';
  return (
    <span
      aria-hidden="true"
      className="vb-icon"
      style={{
        width: size,
        height: size,
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    />
  );
}
