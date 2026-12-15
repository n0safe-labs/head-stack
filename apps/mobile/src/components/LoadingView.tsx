import {
    ActivityIndicator,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native'

import { colors, fontSize, spacing } from '@/theme'

interface LoadingViewProps {
    label?: string
    style?: StyleProp<ViewStyle>
}

export function LoadingView({ label, style }: LoadingViewProps) {
    return (
        <View style={[styles.container, style]}>
            <ActivityIndicator size="large" color={colors.primary} />
            {label !== undefined ? (
                <Text style={styles.label}>{label}</Text>
            ) : null}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.xl,
        gap: spacing.md,
    },
    label: {
        fontSize: fontSize.sm,
        color: colors.textMuted,
    },
})
