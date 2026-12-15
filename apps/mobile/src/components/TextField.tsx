import {
    StyleSheet,
    Text,
    TextInput,
    View,
    type StyleProp,
    type TextInputProps,
    type ViewStyle,
} from 'react-native'

import { colors, fontSize, radius, spacing } from '@/theme'

interface TextFieldProps extends TextInputProps {
    label?: string
    error?: string | null
    helper?: string
    containerStyle?: StyleProp<ViewStyle>
}

export function TextField({
    label,
    error,
    helper,
    containerStyle,
    style,
    multiline,
    ...inputProps
}: TextFieldProps) {
    return (
        <View style={[styles.container, containerStyle]}>
            {label !== undefined ? (
                <Text style={styles.label}>{label}</Text>
            ) : null}
            <TextInput
                accessibilityLabel={label ?? inputProps.placeholder}
                placeholderTextColor={colors.muted}
                multiline={multiline}
                style={[
                    styles.input,
                    multiline ? styles.multiline : null,
                    error !== undefined && error !== null
                        ? styles.inputError
                        : null,
                    style,
                ]}
                {...inputProps}
            />
            {error !== undefined && error !== null ? (
                <Text style={styles.error}>{error}</Text>
            ) : null}
            {helper !== undefined ? (
                <Text style={styles.helper}>{helper}</Text>
            ) : null}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        gap: spacing.xs,
    },
    label: {
        fontSize: fontSize.sm,
        fontWeight: '600',
        color: colors.textMuted,
    },
    input: {
        minHeight: 44,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        fontSize: fontSize.md,
        color: colors.text,
    },
    multiline: {
        minHeight: 96,
        textAlignVertical: 'top',
    },
    inputError: {
        borderColor: colors.danger,
    },
    error: {
        fontSize: fontSize.xs,
        color: colors.danger,
    },
    helper: {
        fontSize: fontSize.xs,
        color: colors.textMuted,
    },
})
