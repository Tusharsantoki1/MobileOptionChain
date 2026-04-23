import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BasketHandel from '../screens/BasketHandel';
import ChartScreen from '../screens/ChartScreen';
import OptionBasket from '../screens/OptionBasket';
import OptionChain from '../screens/OptionChain';
import OptionHandel from '../screens/OptionHandel';
import OptionPayOff from '../screens/OptionPayOff';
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

      <Stack.Screen 
        name="OptionBasket" 
        component={OptionBasket} 
        options={{ headerShown: true }}
      />
      <Stack.Screen 
        name="BasketHandel" 
        component={BasketHandel} 
        options={{ headerShown: true, title: 'Manage Basket' }}
      />

      <Stack.Screen 
        name="OptionPayOff" 
        component={OptionPayOff} 
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="OptionHandel" 
        component={OptionHandel} 
        options={{ 
          presentation: 'transparentModal', 
          headerShown: false,
          animation: 'fade'
        }} 
      />
    </Stack.Navigator>
  );
}