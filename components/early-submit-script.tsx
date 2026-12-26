const script = `addEventListener("submit", (event) => {
  const { dataset } = document.documentElement;
  if ("pronto" in dataset) return;
  event.preventDefault();
  dataset.gerar = "";
}, true);`

export function EarlySubmitScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}
