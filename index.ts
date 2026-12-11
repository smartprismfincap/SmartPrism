import 'react-native-gesture-handler';
import { LogBox } from 'react-native';
import { registerRootComponent } from 'expo';

import App from './App';

// Handled auth outcomes — the UI already shows these; suppress LogBox overlay.
LogBox.ignoreLogs([
  'ACCOUNT_DELETED',
  'ACCOUNT_DISABLED',
  'INVALID_MPIN',
]);

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
