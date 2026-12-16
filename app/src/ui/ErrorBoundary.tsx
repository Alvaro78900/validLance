import { Component, type ComponentChildren } from 'preact';
import { reportError } from '../state/errors';
import { ErrorScreen } from './ErrorScreen';

interface Props {
  /** Dónde está (sale en el registro de errores). */
  readonly where: string;
  readonly children: ComponentChildren;
}

interface State {
  readonly failed: boolean;
}

/** Si algo de dentro falla, enseña la pantalla amable en vez de romper toda la app. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static override getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    reportError(error, this.props.where, { notify: false });
  }

  override render() {
    if (this.state.failed) {
      return (
        <ErrorScreen
          onRetry={() => {
            this.setState({ failed: false });
          }}
        />
      );
    }
    return this.props.children;
  }
}
