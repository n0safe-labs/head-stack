import { Pressable, StyleSheet, Text, View } from 'react-native'

import { colors, fontSize, spacing } from '@/theme'

import type { ReactNode } from 'react'

interface ScreenHeaderProps {
    title: string
    subtitle?: string
    onBack?: () => void
    backLabel?: string
    right?: ReactNode
}

export function ScreenHeader({
    title,
    subtitle,
    onBack,
    backLabel = 'Back',
    right,
}: ScreenHeaderProps) {
    return (
        <View style={styles.header}>
            {onBack !== undefined ? (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={backLabel}
                    onPress={onBack}
                    hitSlop={8}
                    style={({ pressed }) => [
                        styles.backButton,
                        pressed ? styles.pressed : null,
                    ]}
                >
                    <View style={styles.chevron} />
                    <Text style={styles.backText}>{backLabel}</Text>
                </Pressable>
            ) : null}
            <View style={styles.titleBlock}>
                <Text style={styles.title} numberOfLines={1}>
                    {title}
                </Text>
                {subtitle !== undefined ? (
                    <Text style={styles.subtitle} numberOfLines={1}>
                        {subtitle}
                    </Text>
                ) : null}
            </View>
            {right !== undefined ? (
                <View style={styles.right}>{right}</View>
            ) : null}
        </View>
    )
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.sm,
        minHeight: 52,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        minHeight: 44,
        paddingRight: spacing.sm,
    },
    chevron: {
        width: 10,
        height: 10,
        borderLeftWidth: 2,
        borderBottomWidth: 2,
        borderColor: colors.primary,
        transform: [{ rotate: '45deg' }],
        marginLeft: 2,
    },
    backText: {
        fontSize: fontSize.md,
        color: colors.primary,
        fontWeight: '500',
    },
    titleBlock: {
        flex: 1,
        justifyContent: 'center',
    },
    title: {
        fontSize: fontSize.lg,
        fontWeight: '700',
        color: colors.text,
    },
    subtitle: {
        fontSize: fontSize.xs,
        color: colors.textMuted,
    },
    right: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    pressed: {
        opacity: 0.6,
    },
})
