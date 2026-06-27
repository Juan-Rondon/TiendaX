import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

type State = {
  error: Error | null;
};

class ErrorBoundary extends Component<Props, State> {
  state: State = {
    error: null,
  };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error de interfaz:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="app-crash">
          <h1>Algo salió mal en la interfaz</h1>
          <p>{this.state.error.message}</p>
          <button type="button" onClick={() => window.location.reload()}>
            Recargar página
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
