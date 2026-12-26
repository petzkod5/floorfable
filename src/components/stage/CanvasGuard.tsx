import { Component } from "react";
import type { ReactNode } from "react";

type CanvasGuardProps = { onFail: () => void; children: ReactNode };

export class CanvasGuard extends Component<CanvasGuardProps, { hasFailed: boolean }> {
  constructor(props: CanvasGuardProps) {
    super(props);
    this.state = { hasFailed: false };
  }

  static getDerivedStateFromError(): { hasFailed: boolean } {
    return { hasFailed: true };
  }

  override componentDidCatch(): void {
    this.props.onFail();
  }

  override render(): ReactNode {
    return this.state.hasFailed ? null : this.props.children;
  }
}
