import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  details: string | null;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
  inline?: boolean;
  onGoHome?: () => void;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: ErrorBoundaryProps;
  state: ErrorBoundaryState;
  declare setState: (state: Partial<ErrorBoundaryState>) => void;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.props = props;
    this.state = {
      hasError: false,
      message: '',
      details: null
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error?.message || 'An unexpected error occurred.';
    let details: string | null = null;
    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed === 'object' && parsed.operationType) {
        message = `Database ${parsed.operationType} error on "${parsed.path || 'unknown'}": ${parsed.error}`;
        details = `Signed in as: ${parsed.authInfo?.email || 'Not signed in'} (verified: ${String(parsed.authInfo?.emailVerified ?? false)})`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message, details };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '', details: null });
    }
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '', details: null });
    if (!this.props.inline) {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      const containerClass = this.props.inline
        ? 'min-h-[380px] rounded-2xl bg-[#070e1e]/80 border border-rose-500/30 text-slate-100 flex items-center justify-center p-6'
        : 'min-h-screen bg-[#030712] text-slate-100 flex items-center justify-center p-6';
      return (
        <div className={containerClass}>
          <div className="max-w-lg w-full rounded-2xl bg-[#0b162d] border border-rose-500/30 p-7 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-base font-bold text-white">
                {this.props.inline ? 'This module ran into an issue' : 'Something went wrong'}
              </h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed break-words">{this.state.message}</p>
            {this.state.details && (
              <p className="text-[11px] font-mono text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-3">
                {this.state.details}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{this.props.inline ? 'Retry Module' : 'Reload Application'}</span>
              </button>
              {this.props.inline && this.props.onGoHome && (
                <button
                  type="button"
                  onClick={() => {
                    this.setState({ hasError: false, message: '', details: null });
                    this.props.onGoHome?.();
                  }}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Back to Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
