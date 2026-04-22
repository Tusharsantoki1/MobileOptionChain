import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ChartScreen from '../screens/ChartScreen';
import OptionChain from '../screens/OptionChain';
import BottomTabs from './BottomTabs';

const Stack = createNativeStackNavigator();

export default function MainStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="Home" 
        component={BottomTabs} 
        options={({ route }) => ({
          headerShown: true,
          headerTitle: getFocusedRouteNameFromRoute(route) ?? 'Watchlist',
        })}
      />
      
      <Stack.Screen 
        name="Chart" 
        component={ChartScreen} 
        options={{ headerShown: false }}
      />
      
      <Stack.Screen 
        name="OptionChain" 
        component={OptionChain} 
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}