import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppRoutes } from './routes';
import { ToastContainer } from './components/ui/ToastContainer';
import { useUiModeStore } from './store/uiMode';
import InstallControls from './components/InstallControls';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
    },
  },
});

export default function App() {
  const setOffline = useUiModeStore((s) => s.setOffline);

  useEffect(() => {
    const syncNetwork = () => setOffline(!navigator.onLine);
    syncNetwork();
    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    return () => {
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
    };
  }, [setOffline]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
        <ToastContainer />
        <InstallControls />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
