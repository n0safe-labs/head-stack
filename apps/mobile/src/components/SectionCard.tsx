import {
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native'

import { colors, fontSize, radius, shadow, spacing } from '@/theme'

import type { ReactNode } from 'react'

interface SectionCardProps {
    title?: string
    subtitle?: string
    action?: ReactNode
    children: ReactNode
    style?: StyleProp<ViewStyle>
}

export function SectionCard({
    title,
    subtitle,
    action,
    children,
    style,
}: SectionCardProps) {
    return (
        <View style={[styles.card, style]}>
            {title !== undefined || action !== undefined ? (
                <View style={styles.header}>
                    <View style={styles.headerText}>
                        {title !== undefined ? (
                            <Text style={styles.title}>{title}</Text>
                        ) : null}
                        {subtitle !== undefined ? (
                            <Text style={styles.subtitle}>{subtitle}</Text>
                        ) : null}
                    </View>
                    {action}
                </View>
            ) : null}
            {children}
        </View>
    )
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        ...shadow.card,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        marginBottom: spacing.md,
    },
    headerText: {
        flex: 1,
        gap: 2,
    },
    title: {
        fontSize: fontSize.md,
        fontWeight: '700',
        color: colors.text,
    },
    subtitle: {
        fontSize: fontSize.sm,
        color: colors.textMuted,
    },
})
