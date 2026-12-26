import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  erreur: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { erreur: null };

  static getDerivedStateFromError(erreur: Error): State {
    return { erreur };
  }

  override componentDidCatch(erreur: Error, info: ErrorInfo) {
    console.error(erreur, info.componentStack);
  }

  override render() {
    const { erreur } = this.state;
    if (!erreur) return this.props.children;
    return (
      <div className="error-message" role="alert">
        La carte ne peut pas être chargée. Rechargez la page. Détail : {erreur.message}
      </div>
    );
  }
}
