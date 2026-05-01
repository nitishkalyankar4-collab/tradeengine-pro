'use client';

import React, { Component, ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({ errorInfo });
    console.error('🔴 ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '24px',
          margin: '24px',
          border: '3px solid #ef4444',
          borderRadius: '12px',
          backgroundColor: '#1a0000',
          color: '#fca5a5',
          fontFamily: 'monospace',
          fontSize: '14px',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}>
          <h1 style={{ color: '#ef4444', fontSize: '24px', marginBottom: '16px' }}>
            🔴 React Error Boundary — App Crashed
          </h1>
          <h2 style={{ color: '#f87171', fontSize: '16px', marginBottom: '8px' }}>
            Error Message:
          </h2>
          <p style={{ color: '#fff', backgroundColor: '#2a0000', padding: '12px', borderRadius: '6px', marginBottom: '16px' }}>
            {this.state.error?.message || 'Unknown error'}
          </p>
          <h2 style={{ color: '#f87171', fontSize: '16px', marginBottom: '8px' }}>
            Stack Trace:
          </h2>
          <p style={{ color: '#fca5a5', backgroundColor: '#2a0000', padding: '12px', borderRadius: '6px', marginBottom: '16px' }}>
            {this.state.error?.stack || 'No stack trace available'}
          </p>
          {this.state.errorInfo && (
            <>
              <h2 style={{ color: '#f87171', fontSize: '16px', marginBottom: '8px' }}>
                Component Stack:
              </h2>
              <p style={{ color: '#fca5a5', backgroundColor: '#2a0000', padding: '12px', borderRadius: '6px' }}>
                {this.state.errorInfo.componentStack}
              </p>
            </>
          )}
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null, errorInfo: null });
              window.location.reload();
            }}
            style={{
              marginTop: '16px',
              padding: '12px 24px',
              backgroundColor: '#ef4444',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px',
              fontWeight: 'bold',
            }}
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
