import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F5F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E4E4E7] p-8 text-center">
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-[#111111] mb-2">
              Something went wrong
            </h2>
            <p className="text-base text-[#525252] mb-6 leading-relaxed">
              We encountered a temporary issue loading this view. Please refresh to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-[#111111] text-white text-sm font-medium uppercase tracking-[0.12em] hover:bg-[#2B1E16] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
