import { renderToString } from "react-dom/server";
import App from "./App";

export { comparisons, siteUrl } from "./comparisons";
export { scenarios } from "./data/scenarios";

export function renderPage(path: string) {
  return renderToString(<App path={path} />);
}
