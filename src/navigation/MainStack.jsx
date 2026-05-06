import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BasketProvider } from '../context/BasketContext';
import { KycFormProvider } from '../context/KycFormContext';
import { MarketProvider } from '../hooks/marketSocket';
import BasketHandel from '../screens/BasketHandel';
import ChartScreen from '../screens/ChartScreen';
import AadhaarDetailsScreen from '../screens/loginscreens/AadhaarDetailsScreen';
import AadhaarVerification from '../screens/loginscreens/AadhaarVerification';
import ConfirmBankDetails from '../screens/loginscreens/ConfirmBankDetails';
import ConfirmPanDetails from '../screens/loginscreens/ConfirmPanDetails';
import EsignScreen from '../screens/loginscreens/EsignScreen';
import EsignWebViewScreen from '../screens/loginscreens/EsignWebViewScreen';
import KycSuccessScreen from '../screens/loginscreens/KycSuccessScreen';
import LoginScreen from '../screens/loginscreens/LoginScreen';
import ManualBankDetails from '../screens/loginscreens/ManualBankDetails';
import ManualPanDetails from '../screens/loginscreens/ManualPanDetails';
import OtpScreen from '../screens/loginscreens/OtpScreen';
import SignatureScreen from '../screens/loginscreens/SignatureScreen';
import OptionBasket from '../screens/OptionBasket';
import OptionChain from '../screens/OptionChain';
import OptionHandel from '../screens/OptionHandel';
import OptionPayOff from '../screens/OptionPayOff';
import BottomTabs from './BottomTabs';


const Stack = createNativeStackNavigator();
const AppStack = createNativeStackNavigator();

function AppNavigator() {
  return (
    <MarketProvider>
      <BasketProvider>
        <AppStack.Navigator>
          <AppStack.Screen 
            name="Home" 
            component={BottomTabs} 
            options={({ route }) => ({
              headerShown: true,
              headerTitle: getFocusedRouteNameFromRoute(route) ?? 'Watchlist',
            })}
          />
          
          <AppStack.Screen 
            name="Chart" 
            component={ChartScreen} 
            options={{ headerShown: false }}
          />
          
          <AppStack.Screen 
            name="OptionChain" 
            component={OptionChain} 
            options={{ headerShown: false }}
          />

          <AppStack.Screen 
            name="OptionBasket" 
            component={OptionBasket} 
            options={{ headerShown: true }}
          />
          <AppStack.Screen 
            name="BasketHandel" 
            component={BasketHandel} 
            options={{ headerShown: true, title: 'Manage Basket' }}
          />

          <AppStack.Screen 
            name="OptionPayOff" 
            component={OptionPayOff} 
            options={{ headerShown: false }}
          />
          <AppStack.Screen 
            name="OptionHandel" 
            component={OptionHandel} 
            options={{ 
              presentation: 'transparentModal', 
              headerShown: false,
              animation: 'fade'
            }} 
          />
        </AppStack.Navigator>
      </BasketProvider>
    </MarketProvider>
  );
}

export default function MainStack() {
  return (
    <KycFormProvider>
    <Stack.Navigator initialRouteName="Login">
      <Stack.Screen 
        name="Login" 
        component={LoginScreen} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="EsignScreen" 
        component={EsignScreen} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="EsignWebViewScreen" 
        component={EsignWebViewScreen} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="SignatureScreen" 
        component={SignatureScreen} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="OtpVerification" 
        component={OtpScreen} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="ConfirmPanDetails" 
        component={ConfirmPanDetails} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="ManualPanDetails" 
        component={ManualPanDetails} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="ConfirmBankDetails" 
        component={ConfirmBankDetails} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="ManualBankDetails" 
        component={ManualBankDetails} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="AadhaarVerification" 
        component={AadhaarVerification} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="AadhaarDetailsScreen" 
        component={AadhaarDetailsScreen} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="KycSuccessScreen" 
        component={KycSuccessScreen} 
        options={{ headerShown: false }}
      />

      <Stack.Screen 
        name="App" 
        component={AppNavigator} 
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
    </KycFormProvider>
  );
}