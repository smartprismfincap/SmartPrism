import { createNavigationContainerRef } from '@react-navigation/native';

/**
 * Global navigation ref — allows programmatic navigation outside of React
 * component tree (e.g. deep-link handler, auth event emitter).
 */
export const navigationRef = createNavigationContainerRef<ReactNavigation.RootParamList>();

export function navigate(name: string, params?: object) {
  if (navigationRef.isReady()) {
    // @ts-ignore — params shape depends on the screen
    navigationRef.navigate(name, params);
  }
}
