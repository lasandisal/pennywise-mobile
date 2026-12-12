import { registerWidgetTaskHandler } from 'react-native-android-widget'

import { widgetTaskHandler } from './widgetTaskHandler.android'

export function registerQuickAddWidget() {
  registerWidgetTaskHandler(widgetTaskHandler)
}
