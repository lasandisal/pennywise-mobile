/**
 * Android widget headless task handler — renders QuickAddWidget when the OS
 * adds, updates, or resizes the widget on the home screen.
 */

import React from 'react'
import type { WidgetTaskHandlerProps } from 'react-native-android-widget'

import { QuickAddWidget } from './QuickAddWidget.android'

export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      if (props.widgetInfo.widgetName === 'QuickAdd') {
        props.renderWidget(<QuickAddWidget />)
      }
      break

    case 'WIDGET_DELETED':
    case 'WIDGET_CLICK':
      break
  }
}
