import { journeyCommands } from "./commands/journey.js";
import { stylingCommands } from "./commands/styling.js";
import { catalogCommands } from "./commands/catalog.js";
import { reviewCommands } from "./commands/review.js";
import { roomsCommands } from "./commands/rooms.js";
import { navigationCommands } from "./commands/navigation.js";
import { studio, catalog } from "./session.js";
const commands = new Map();
for (const group of [
  journeyCommands,
  stylingCommands,
  roomsCommands,
  catalogCommands,
  reviewCommands,
  navigationCommands,
]) {
  for (const [name, handler] of Object.entries(group)) {
    if (commands.has(name)) throw Error("重复操作 " + name);
    commands.set(name, handler);
  }
}

// Route data-do events without fetching catalog or version data for unrelated clicks.
export function dispatch(action, button) {
  const [op, id] = action.split(":");
  const handle = commands.get(op);
  if (!handle) return;
  return handle({
    op,
    id,
    button,
    get product() {
      return (
        catalog().find((x) => x.id === id) ||
        [studio.draft.product, studio.draft.source].find((x) => x.id === id)
      );
    },
    get version() {
      return studio.draft.versions.find((v) => v.num === +id);
    },
  });
}
