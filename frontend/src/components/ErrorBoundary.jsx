import { Component } from 'react';

// Stops one broken page from blanking the whole app
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('UI error:', error, info); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="card text-center" style={{ margin: 40 }}>
        <h3 className="font-head font-bold" style={{ fontSize: 20 }}>Something went wrong</h3>
        <p className="text-sm text-muted mt-1">This page hit an unexpected error.</p>
        <button className="btn btn-primary mt-2" onClick={() => window.location.assign('/app')}>Back to dashboard</button>
      </div>
    );
  }
}
