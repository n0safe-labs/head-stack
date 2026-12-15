import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { SafeAreaView, type Edge } from 'react-native-safe-area-context'

import { colors } from '@/theme'

import type { ReactNode } from 'react'

interface ScreenProps {
    children: ReactNode
    edges?: readonly Edge[]
    style?: StyleProp<ViewStyle>
}

export function Screen({ children, edges = ['top'], style }: ScreenProps) {
    return (
        <SafeAreaView edges={edges} style={[styles.screen, style]}>
            {children}
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.background,
    },
})
