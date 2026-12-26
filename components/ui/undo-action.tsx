import { ToastAction, type ToastActionElement } from "@/components/ui/toast"

export function undoAction(label: string, onUndo: () => void): ToastActionElement {
  return (
    <ToastAction altText={label} onClick={onUndo}>
      {label}
    </ToastAction>
  )
}
