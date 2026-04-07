import ErrorBoundary from './components/ErrorBoundary';
import Dashboard from './components/Dashboard';

function App() {
  return (
    <ErrorBoundary fallbackTitle="Dashboard crashed">
      <Dashboard />
    </ErrorBoundary>
  );
}

export default App;
