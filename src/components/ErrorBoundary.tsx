import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('GTA ODISHA ErrorBoundary caught:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#0d0906] text-[#faf4e8] p-6 text-center">
          <div className="max-w-md border-2 border-[#f59e0b] bg-[#17110c] p-6 shadow-2xl">
            <h1 className="font-display text-2xl font-bold tracking-widest text-[#fde047]">
              GTA ODISHA RECOVERY
            </h1>
            <p className="mt-2 font-hud text-sm text-[#d6c4a5]">
              Something interrupted the session. Your local save is safe — reload to jump right back into Odisha.
            </p>
            <p className="mt-2 text-xs font-mono text-[#f87171] break-words">
              {this.state.message.slice(0, 180)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-6 py-2.5 bg-[#d97706] hover:bg-[#ea580c] text-[#140c06] font-hud font-bold text-sm tracking-widest uppercase border border-[#fde047] cursor-pointer"
            >
              RELOAD GTA ODISHA
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
