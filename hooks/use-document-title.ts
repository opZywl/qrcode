import { useEffect } from "react"

const MAX_FIXES = 3

export function useDocumentTitle(title: string) {
  useEffect(() => {
    let fixes = 0
    const observer = new MutationObserver(() => {
      if (document.title === title) {
        return
      }
      if (fixes === MAX_FIXES) {
        observer.disconnect()
        return
      }
      fixes += 1
      document.title = title
    })
    document.title = title
    observer.observe(document.head, { subtree: true, childList: true, characterData: true })
    return () => observer.disconnect()
  }, [title])
}
