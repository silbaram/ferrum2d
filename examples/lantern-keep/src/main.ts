import "./styles.css";
import { startLanternKeep } from "./game/game";

// Bootstrap only: the game lives in src/game, the DOM layer in src/ui.
const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("index.html needs a #app element.");
void startLanternKeep(root);
