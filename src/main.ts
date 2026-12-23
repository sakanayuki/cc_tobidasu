import "@material/web/button/filled-button.js";
import "@material/web/button/filled-tonal-button.js";
import "@material/web/button/outlined-button.js";
import "@material/web/button/text-button.js";
import "@material/web/iconbutton/icon-button.js";
import "@material/web/iconbutton/filled-icon-button.js";
import "@material/web/iconbutton/filled-tonal-icon-button.js";
import "@material/web/icon/icon.js";
import "@material/web/textfield/outlined-text-field.js";
import "@material/web/progress/linear-progress.js";
import "@material/web/progress/circular-progress.js";
import "./styles.css";
import { registerSW } from "virtual:pwa-register";
import { app } from "./app";
import { bookScreen } from "./screens/book";
import { confirmScreen } from "./screens/confirm";
import { paintScreen } from "./screens/paint";
import { selectScreen } from "./screens/select";
import { applyTheme } from "./theme";

applyTheme();
registerSW({ immediate: true });

app.start(document.getElementById("app")!, (route) => {
  switch (route.name) {
    case "select": return selectScreen();
    case "confirm": return confirmScreen(route.story);
    case "paint": return paintScreen(route.story);
    case "book": return bookScreen(route.story);
  }
});
