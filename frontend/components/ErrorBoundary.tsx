"use client";

import React, { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Production Error Boundary — catches any unhandled render error
 * and shows a styled recovery card instead of a white screen.
 */
export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary] Caught:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-8"
             style={{ background: "var(--bg-primary, #0b1120)" }}>
          <div className="glass-card p-8 max-w-lg w-full text-center space-y-5">
            {/* Icon */}
            <div className="mx-auto w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7 text-red-400" />
            </div>

            {/* Title */}
            <h2 className="text-xl font-bold text-white tracking-tight">
              Something went wrong
            </h2>

            {/* Message */}
            <p className="text-sm text-slate-300 leading-relaxed">
              AquaFair encountered an unexpected error. This won&apos;t affect your
              data — click below to recover.
            </p>

            {/* Error detail (collapsed) */}
            {this.state.error && (
              <pre className="text-[11px] text-red-400/80 font-mono bg-slate-900/60 rounded-lg p-3 text-left overflow-x-auto max-h-24 border border-slate-700/40">
                {this.state.error.message}
              </pre>
            )}

            {/* Recovery button */}
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-bold transition-all shadow-lg shadow-cyan-500/25 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Recover &amp; Retry
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
