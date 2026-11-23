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
        <div className="min-h-screen bg-[#FFF3EA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-[24px] border border-[#E3B77A] p-8 text-center shadow-luxury">
            <h2 className="font-display text-2xl font-semibold text-[#141414] mb-2">
              Something went wrong
            </h2>
            <p className="text-sm text-[#6B6B6B] mb-6">
              We encountered a temporary issue loading this view. Please refresh to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-full bg-[#B8610F] text-white text-sm font-medium hover:bg-[#8F4A08] transition-colors"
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
