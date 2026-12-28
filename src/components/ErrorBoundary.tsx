import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while accessing your private storage.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed.error?.toLowerCase().includes('quota')) {
          friendly = 'Daily free storage quota reached. It resets at midnight Pacific.';
        } else if (parsed.error?.toLowerCase().includes('permission')) {
          friendly = 'Permission denied. Please sign out and sign back in to verify your account.';
        }
      } catch {
        // Keep generic message
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#55b9f3] p-6 text-[#06223b] dark:bg-[#0e2336] dark:text-[#eaf6ff]">
          <div className="neu-board w-full max-w-md rounded-[28px] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#991b1b] text-white shadow-lg">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-5 text-2xl font-bold">
              Alosh Web paused
            </h1>
            <p className="mt-2 text-sm font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
              {friendly}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-3d btn-3d-primary mt-6 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl px-6 text-sm font-bold"
            >
              Reload Alosh Web
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
