import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MainStack from '../src/navigation/MainStack';

const queryClient = new QueryClient();

export default function Index() {
  return (
    <QueryClientProvider client={queryClient}>
      <MainStack />
    </QueryClientProvider>
  );
}

//