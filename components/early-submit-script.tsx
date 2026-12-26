const script = `{
  const guardar = (event) => {
    const { dataset } = document.documentElement;
    if ("pronto" in dataset) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dataset.gerar = "";
  };
  addEventListener("submit", guardar, true);
  addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.target.localName === "textarea") guardar(event);
  }, true);
}`

export function EarlySubmitScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}
