import {
    Pressable,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native'

import { colors, fontSize, radius, spacing } from '@/theme'

interface ChipProps {
    label: string
    selected?: boolean
    onPress: () => void
    color?: string
    disabled?: boolean
    style?: StyleProp<ViewStyle>
    accessibilityLabel?: string
}

export function Chip({
    label,
    selected = false,
    onPress,
    color,
    disabled = false,
    style,
    accessibilityLabel,
}: ChipProps) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={onPress}
            hitSlop={{ top: 4, bottom: 4 }}
            style={({ pressed }) => [
                styles.chip,
                selected ? styles.selected : null,
                pressed && !disabled ? styles.pressed : null,
                disabled ? styles.disabled : null,
                style,
            ]}
        >
            {color !== undefined ? (
                <View
                    style={[
                        styles.dot,
                        {
                            backgroundColor: selected
                                ? colors.primaryText
                                : color,
                        },
                    ]}
                />
            ) : null}
            <Text
                style={[styles.label, selected ? styles.labelSelected : null]}
                numberOfLines={1}
            >
                {label}
            </Text>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        minHeight: 40,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    selected: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    pressed: {
        opacity: 0.75,
    },
    disabled: {
        opacity: 0.5,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    label: {
        fontSize: fontSize.sm,
        fontWeight: '500',
        color: colors.text,
    },
    labelSelected: {
        color: colors.primaryText,
    },
})
