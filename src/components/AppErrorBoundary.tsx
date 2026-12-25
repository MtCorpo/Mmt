import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('MMT application render error:', error, info.componentStack);
  }

  private retry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#F5F7F6] px-6 text-[#0F1B15]">
          <section className="w-full max-w-lg rounded-2xl border border-[#D7E3DC] bg-white p-8 text-center shadow-xl">
            <h1 className="text-xl font-bold">MMT chwilowo napotkało błąd</h1>
            <p className="mt-3 text-sm leading-6 text-[#53645A]">
              Nie utraciliśmy danych zapisanych w przeglądarce. Spróbuj ponownie uruchomić widok.
            </p>
            <button
              type="button"
              onClick={this.retry}
              className="mt-6 rounded-xl bg-[#0F5A38] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0B4229]"
            >
              Uruchom ponownie aplikację
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
