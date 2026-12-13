import { requestPinWidget } from 'react-native-android-widget'

export async function pinQuickAddWidget(): Promise<boolean> {
  return requestPinWidget({ widgetName: 'QuickAdd' })
}
