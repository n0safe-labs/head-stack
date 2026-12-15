import { QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { AuthProvider, useAuth } from '@/auth/auth-provider'
import { queryClient } from '@/lib/query'
import { colors } from '@/theme'

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <QueryClientProvider client={queryClient}>
                <AuthProvider>
                    <RootNavigator />
                </AuthProvider>
            </QueryClientProvider>
        </SafeAreaProvider>
    )
}

function RootNavigator() {
    const { user, loading } = useAuth()
    const signedIn = user !== null

    if (loading) {
        return (
            <View style={styles.loading}>
                <StatusBar style="dark" />
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        )
    }

    return (
        <>
            <StatusBar style="dark" />
            <Stack
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors.background },
                }}
            >
                <Stack.Protected guard={!signedIn} redirectTo="/">
                    <Stack.Screen
                        name="sign-in"
                        options={{ title: 'Sign in', animation: 'fade' }}
                    />
                </Stack.Protected>
                <Stack.Protected guard={signedIn} redirectTo="/sign-in">
                    <Stack.Screen
                        name="(tabs)"
                        options={{ title: 'Head Stack' }}
                    />
                </Stack.Protected>
                <Stack.Screen
                    name="+not-found"
                    options={{ title: 'Not found' }}
                />
            </Stack>
        </>
    )
}

const styles = StyleSheet.create({
    loading: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
    },
})
