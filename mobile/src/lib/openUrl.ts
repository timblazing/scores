import * as WebBrowser from 'expo-web-browser'
import { colors } from '@/theme'

export const openUrl = (url?: string) => url && WebBrowser.openBrowserAsync(url, { controlsColor: colors.ink })
