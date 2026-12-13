/**
 * Android home-screen widget helpers.
 *
 * The default file is used on iOS and web, where there is no widget to pin.
 * Metro picks the `.android.ts` implementation on Android.
 */

export async function pinQuickAddWidget(): Promise<boolean> {
  return false
}
