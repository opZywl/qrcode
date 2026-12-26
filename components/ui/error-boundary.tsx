"use client"

import { Component, type ReactNode } from "react"

interface ErrorBoundaryProps {
  fallback: ReactNode | ((tentarDeNovo: () => void) => ReactNode)
  resetKey?: string
  children: ReactNode
}

interface ErrorBoundaryState {
  failed: boolean
  resetKey?: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
    return props.resetKey !== state.resetKey ? { failed: false, resetKey: props.resetKey } : null
  }

  tentarDeNovo = () => this.setState({ failed: false })

  override render() {
    const { children, fallback } = this.props
    if (!this.state.failed) {
      return children
    }
    return typeof fallback === "function" ? fallback(this.tentarDeNovo) : fallback
  }
}
