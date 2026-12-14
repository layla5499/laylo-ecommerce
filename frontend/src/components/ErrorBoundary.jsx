import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('UI error:', error, info);
  }
  render() {
    if (!this.state.error) return this.props.children;
    const chunkError = /Loading chunk|dynamically imported module/i.test(String(this.state.error?.message));
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <h1 className="font-display text-3xl font-semibold">Something went wrong</h1>
        <p className="mt-3 max-w-md text-zinc-500">{chunkError ? 'A new version of the store is available.' : 'An unexpected error occurred. Please reload the page.'}</p>
        <button className="btn-primary mt-6" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </div>
    );
  }
}
