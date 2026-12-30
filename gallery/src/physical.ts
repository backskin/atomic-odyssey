import type { Card } from "./model";
import quantities from "./physical.json";

const records: Record<string, { n: number; kind: string }> = quantities;
const entry = (c: Card) => records[c.cat + "/" + c.id];
export function markCopies(host: HTMLElement, c: Card, side: number) {
  const count = entry(c)?.n;
  if (!(count > 1) || c.faceLabels?.[side] === "На листе") return;
  const badge = document.createElement("span");
  badge.className = "physicalCount";
  badge.textContent = "× " + count;
  badge.title = "В коробке — " + count + " шт.";
  badge.setAttribute("aria-label", badge.title);
  host.append(badge);
}
let context = "",
  choice = "all";
export function enemyFilter(cards: Card[], key: string, redraw: () => void) {
  const panel = document.createElement("div");
  panel.className = "enemyFilter";
  panel.setAttribute("role", "group");
  panel.setAttribute("aria-label", "Враги");
  const ofKind = (kind: string) =>
    cards.filter((c) => kind === "all" || entry(c)?.kind === kind);
  if (key !== context || !ofKind(choice).length) choice = "all";
  context = key;
  for (const [kind, label] of [
    ["all", "Все"],
    ["token", "Жетоны в коробке"],
    ["sheet", "На листах сценариев"],
    ["other", "Прочие"],
  ]) {
    const rows = ofKind(kind);
    if (!rows.length) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label + " · " + rows.length;
    button.dataset.kind = kind;
    button.setAttribute("aria-pressed", String(kind === choice));
    button.onclick = () => {
      const y = panel.getBoundingClientRect().top;
      choice = kind;
      redraw();
      const next = document.querySelector<HTMLElement>(".enemyFilter");
      if (next) {
        next
          .querySelector<HTMLButtonElement>("[aria-pressed=true]")
          ?.focus({ preventScroll: true });
        const list = document.getElementById("list");
        list.scrollTop += next.getBoundingClientRect().top - y;
      }
    };
    panel.append(button);
  }
  const total = document.createElement("span");
  const tokens = ofKind("token");
  total.textContent =
    "В коробке · " +
    tokens.length +
    " видов · " +
    tokens.reduce((n, c) => n + entry(c).n, 0) +
    " шт.";
  panel.append(total);
  return { panel, rows: ofKind(choice) };
}
