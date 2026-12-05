import { Component, type ReactNode } from 'react';
import { pageReady, trackError } from '../analytics';

/** If a page throws, show what happened and a way out, instead of a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode; onReset: () => void }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    trackError('react', error.message);
    // the error screen is all the page will show, so analytics need not wait for a 3D frame
    pageReady();
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="page">
        <h1>Something broke</h1>
        <p className="lede">The page hit an error: <code>{this.state.error.message}</code></p>
        <p className="lede">Your build is saved in this browser. Copy it from the Setup page first if you want to keep it, or start over from the first sample.</p>
        <div className="filters">
          <button type="button" onClick={() => this.setState({ error: null })}>Try again</button>
          <button
            type="button"
            onClick={() => {
              this.props.onReset();
              this.setState({ error: null });
            }}
          >
            Start over from the sample
          </button>
        </div>
      </main>
    );
  }
}
