import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    type StyleProp,
    type ViewStyle,
} from 'react-native'

import { colors, fontSize, radius, spacing } from '@/theme'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'
export type ButtonSize = 'sm' | 'md'

interface ButtonProps {
    title: string
    onPress: () => void
    variant?: ButtonVariant
    size?: ButtonSize
    loading?: boolean
    disabled?: boolean
    style?: StyleProp<ViewStyle>
    accessibilityLabel?: string
}

const VARIANT_STYLES: Record<ButtonVariant, ViewStyle> = {
    primary: { backgroundColor: colors.primary, borderColor: colors.primary },
    secondary: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
    },
    danger: { backgroundColor: colors.danger, borderColor: colors.danger },
    ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
}

const TEXT_COLORS: Record<ButtonVariant, string> = {
    primary: colors.primaryText,
    secondary: colors.text,
    danger: colors.primaryText,
    ghost: colors.primary,
}

export function Button({
    title,
    onPress,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    style,
    accessibilityLabel,
}: ButtonProps) {
    const isDisabled = disabled || loading
    const textColor = TEXT_COLORS[variant]

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? title}
            accessibilityState={{ disabled: isDisabled, busy: loading }}
            disabled={isDisabled}
            onPress={onPress}
            style={({ pressed }) => [
                styles.base,
                size === 'sm' ? styles.small : styles.medium,
                VARIANT_STYLES[variant],
                pressed && !isDisabled ? styles.pressed : null,
                isDisabled ? styles.disabled : null,
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator size="small" color={textColor} />
            ) : null}
            <Text
                style={[
                    styles.text,
                    size === 'sm' ? styles.textSmall : styles.textMedium,
                    { color: textColor },
                ]}
                numberOfLines={1}
            >
                {title}
            </Text>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    base: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        borderWidth: 1,
        borderRadius: radius.md,
        paddingHorizontal: spacing.lg,
        minHeight: 44,
    },
    medium: {
        paddingVertical: spacing.md,
    },
    small: {
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        minHeight: 40,
    },
    pressed: {
        opacity: 0.75,
    },
    disabled: {
        opacity: 0.5,
    },
    text: {
        fontWeight: '600',
    },
    textMedium: {
        fontSize: fontSize.md,
    },
    textSmall: {
        fontSize: fontSize.sm,
    },
})
