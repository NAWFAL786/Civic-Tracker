// ErrorBoundary.jsx: Global React error boundary so crashes show a friendly message.
import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8FC] text-[#0B1B33] flex items-center justify-center px-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#DCE4F0] p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-[#0B1B33]">
              Something went wrong. Refresh the page.
            </h1>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium hover:bg-blue-800 cursor-pointer"
            >
              Refresh page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
