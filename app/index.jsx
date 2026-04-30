import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import MainStack from '../src/navigation/MainStack';

const queryClient = new QueryClient();

export default function Index() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <MainStack />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}