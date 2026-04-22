// navigation/BottomTabs.js
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import OrdersScreen from '../screens/OrdersScreen';
import PortfolioScreen from '../screens/PortfolioScreen';
import ProfileScreen from '../screens/ProfileScreen';
import WatchlistScreen from '../screens/WatchlistScreen';

const Tab = createMaterialTopTabNavigator();

export default function BottomTabs() {
    return (
        <Tab.Navigator
            tabBarPosition="bottom"
            screenOptions={{
                swipeEnabled: true,
                tabBarPressColor: 'transparent', // Removes ripple effect on Android
                tabBarIndicatorStyle: {
                    height: 0, // Hides the indicator line
                },
            }}
        >
            <Tab.Screen name="Watchlist" component={WatchlistScreen} />
            <Tab.Screen name="Orders" component={OrdersScreen} />
            <Tab.Screen name="Portfolio" component={PortfolioScreen} />
            <Tab.Screen name="Profile" component={ProfileScreen} />
        </Tab.Navigator>
    );
}
