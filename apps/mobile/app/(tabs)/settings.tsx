import Constants from 'expo-constants'
import { useState } from 'react'
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native'

import { useAuth } from '@/auth/auth-provider'
import { Button } from '@/components/Button'
import { ErrorBanner } from '@/components/ErrorBanner'
import { errorMessage } from '@/components/errors'
import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { SectionCard } from '@/components/SectionCard'
import { API_URL, APP_VERSION_FALLBACK } from '@/lib/config'
import { useHealthQuery } from '@/lib/query'
import { colors, fontSize, spacing } from '@/theme'

export default function SettingsScreen() {
    const { user, signOut } = useAuth()
    const healthQuery = useHealthQuery()

    const [signingOut, setSigningOut] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const appVersion = Constants.expoConfig?.version ?? APP_VERSION_FALLBACK

    let healthStatus = 'Checking...'
    if (healthQuery.isError) {
        healthStatus = 'Offline'
    } else if (healthQuery.data !== undefined) {
        healthStatus = `Online (${healthQuery.data.service})`
    }

    const handleSignOut = async () => {
        if (signingOut) return
        setSigningOut(true)
        setError(null)
        try {
            await signOut()
        } catch (signOutError) {
            setError(errorMessage(signOutError, 'Could not sign out'))
        } finally {
            setSigningOut(false)
        }
    }

    return (
        <Screen>
            <ScreenHeader
                title="Settings"
                subtitle="Account, connection and app info."
            />
            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <SectionCard title="Account">
                    <View style={styles.stack}>
                        <View style={styles.accountBox}>
                            <Text style={styles.accountName}>
                                {user?.name ?? 'Not signed in'}
                            </Text>
                            <Text style={styles.accountEmail}>
                                {user?.email ?? ''}
                            </Text>
                        </View>
                        <ErrorBanner
                            message={error}
                            onDismiss={() => {
                                setError(null)
                            }}
                        />
                        <Button
                            title="Sign out"
                            variant="secondary"
                            onPress={() => {
                                void handleSignOut()
                            }}
                            loading={signingOut}
                            disabled={signingOut}
                        />
                    </View>
                </SectionCard>

                <SectionCard title="Connection">
                    <View style={styles.stack}>
                        <View style={styles.statusRow}>
                            <Text style={styles.statusLabel}>API URL</Text>
                            <Text style={styles.statusValue} numberOfLines={2}>
                                {API_URL}
                            </Text>
                        </View>
                        <View style={styles.statusRow}>
                            <Text style={styles.statusLabel}>Status</Text>
                            <Text
                                style={[
                                    styles.statusValue,
                                    healthQuery.isError ? styles.offline : null,
                                ]}
                            >
                                {healthStatus}
                            </Text>
                        </View>
                    </View>
                </SectionCard>

                <SectionCard title="About">
                    <View style={styles.stack}>
                        <View style={styles.statusRow}>
                            <Text style={styles.statusLabel}>App</Text>
                            <Text style={styles.statusValue}>Head Stack</Text>
                        </View>
                        <View style={styles.statusRow}>
                            <Text style={styles.statusLabel}>Version</Text>
                            <Text style={styles.statusValue}>{appVersion}</Text>
                        </View>
                        <View style={styles.statusRow}>
                            <Text style={styles.statusLabel}>Platform</Text>
                            <Text style={styles.statusValue}>
                                {Platform.OS}
                            </Text>
                        </View>
                    </View>
                </SectionCard>
            </ScrollView>
        </Screen>
    )
}

const styles = StyleSheet.create({
    content: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.xs,
        paddingBottom: spacing.xxl,
    },
    stack: {
        gap: spacing.md,
    },
    accountBox: {
        gap: 2,
    },
    accountName: {
        fontSize: fontSize.md,
        fontWeight: '700',
        color: colors.text,
    },
    accountEmail: {
        fontSize: fontSize.sm,
        color: colors.textMuted,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
    },
    statusLabel: {
        fontSize: fontSize.sm,
        fontWeight: '600',
        color: colors.text,
    },
    statusValue: {
        fontSize: fontSize.xs,
        color: colors.textMuted,
        flexShrink: 1,
        textAlign: 'right',
    },
    offline: {
        color: colors.danger,
    },
})
