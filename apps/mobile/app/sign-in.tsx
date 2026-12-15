import { Redirect } from 'expo-router'
import { useState } from 'react'
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native'

import { useAuth } from '@/auth/auth-provider'
import { Button } from '@/components/Button'
import { ErrorBanner } from '@/components/ErrorBanner'
import { errorMessage, isValidEmail } from '@/components/errors'
import { Screen } from '@/components/Screen'
import { TextField } from '@/components/TextField'
import { API_URL } from '@/lib/config'
import { colors, fontSize, radius, shadow, spacing } from '@/theme'

type AuthMode = 'sign-in' | 'sign-up'

export default function SignInScreen() {
    const auth = useAuth()
    const user = auth.user

    const [mode, setMode] = useState<AuthMode>('sign-in')
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    if (user !== null) {
        return <Redirect href="/" />
    }

    const switchMode = (nextMode: AuthMode) => {
        if (submitting || nextMode === mode) return
        setMode(nextMode)
        setError(null)
    }

    const handleSubmit = async () => {
        if (submitting) return
        const trimmedEmail = email.trim()
        const trimmedName = name.trim()

        if (mode === 'sign-up' && trimmedName.length === 0) {
            setError('Name is required.')
            return
        }
        if (!isValidEmail(trimmedEmail)) {
            setError('Enter a valid email address.')
            return
        }
        if (password.length === 0) {
            setError('Password is required.')
            return
        }
        if (mode === 'sign-up' && password.length < 8) {
            setError('Password must be at least 8 characters.')
            return
        }

        setError(null)
        setSubmitting(true)
        try {
            if (mode === 'sign-in') {
                await auth.signIn(trimmedEmail, password)
            } else {
                await auth.signUp(trimmedName, trimmedEmail, password)
            }
        } catch (submitError) {
            setError(
                errorMessage(
                    submitError,
                    mode === 'sign-in'
                        ? 'Could not sign in'
                        : 'Could not create account'
                )
            )
        } finally {
            setSubmitting(false)
        }
    }

    const isSignUp = mode === 'sign-up'

    return (
        <Screen edges={['top', 'bottom']}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.brand}>
                        <Text style={styles.appName}>Head Stack</Text>
                        <Text style={styles.tagline}>
                            A clean base for your next product.
                        </Text>
                    </View>

                    <View style={styles.modeSwitch}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected: !isSignUp }}
                            onPress={() => {
                                switchMode('sign-in')
                            }}
                            style={[
                                styles.modeOption,
                                !isSignUp ? styles.modeOptionActive : null,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.modeText,
                                    !isSignUp ? styles.modeTextActive : null,
                                ]}
                            >
                                Sign in
                            </Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSignUp }}
                            onPress={() => {
                                switchMode('sign-up')
                            }}
                            style={[
                                styles.modeOption,
                                isSignUp ? styles.modeOptionActive : null,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.modeText,
                                    isSignUp ? styles.modeTextActive : null,
                                ]}
                            >
                                Create account
                            </Text>
                        </Pressable>
                    </View>

                    <View style={styles.card}>
                        <View style={styles.form}>
                            {isSignUp ? (
                                <TextField
                                    label="Name"
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="Your name"
                                    autoCapitalize="words"
                                    autoCorrect={false}
                                    textContentType="name"
                                    returnKeyType="next"
                                    editable={!submitting}
                                />
                            ) : null}
                            <TextField
                                label="Email"
                                value={email}
                                onChangeText={setEmail}
                                placeholder="name@example.com"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                                textContentType="emailAddress"
                                returnKeyType="next"
                                editable={!submitting}
                            />
                            <TextField
                                label="Password"
                                value={password}
                                onChangeText={setPassword}
                                placeholder={
                                    isSignUp
                                        ? 'At least 8 characters'
                                        : 'Your password'
                                }
                                secureTextEntry
                                autoCapitalize="none"
                                autoCorrect={false}
                                textContentType={
                                    isSignUp ? 'newPassword' : 'password'
                                }
                                returnKeyType="done"
                                onSubmitEditing={() => {
                                    void handleSubmit()
                                }}
                                editable={!submitting}
                            />

                            <ErrorBanner
                                message={error}
                                onDismiss={() => {
                                    setError(null)
                                }}
                            />

                            <Button
                                title={isSignUp ? 'Create account' : 'Sign in'}
                                onPress={() => {
                                    void handleSubmit()
                                }}
                                loading={submitting}
                                disabled={submitting}
                            />

                            <Pressable
                                accessibilityRole="button"
                                onPress={() => {
                                    switchMode(isSignUp ? 'sign-in' : 'sign-up')
                                }}
                                disabled={submitting}
                                hitSlop={8}
                                style={({ pressed }) =>
                                    pressed ? styles.pressed : null
                                }
                            >
                                <Text style={styles.switchLink}>
                                    {isSignUp
                                        ? 'Already have an account? Sign in'
                                        : 'Need an account? Create one'}
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    <Text style={styles.apiFooter}>API: {API_URL}</Text>
                </ScrollView>
            </KeyboardAvoidingView>
        </Screen>
    )
}

const styles = StyleSheet.create({
    flex: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.xl,
        gap: spacing.lg,
    },
    brand: {
        alignItems: 'center',
        gap: spacing.xs,
    },
    appName: {
        fontSize: fontSize.xl,
        fontWeight: '800',
        color: colors.text,
        letterSpacing: -0.5,
    },
    tagline: {
        fontSize: fontSize.sm,
        color: colors.textMuted,
        textAlign: 'center',
    },
    modeSwitch: {
        flexDirection: 'row',
        backgroundColor: colors.surfaceMuted,
        borderRadius: radius.md,
        padding: 4,
        gap: 4,
    },
    modeOption: {
        flex: 1,
        minHeight: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.sm,
        paddingHorizontal: spacing.sm,
    },
    modeOptionActive: {
        backgroundColor: colors.surface,
        ...shadow.card,
    },
    modeText: {
        fontSize: fontSize.sm,
        fontWeight: '600',
        color: colors.textMuted,
    },
    modeTextActive: {
        color: colors.text,
    },
    card: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        ...shadow.card,
    },
    form: {
        gap: spacing.md,
    },
    switchLink: {
        fontSize: fontSize.sm,
        color: colors.primary,
        textAlign: 'center',
        paddingVertical: spacing.xs,
    },
    pressed: {
        opacity: 0.6,
    },
    apiFooter: {
        fontSize: fontSize.xs,
        color: colors.muted,
        textAlign: 'center',
    },
})
