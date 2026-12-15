import { ScrollView, StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/Screen'
import { ScreenHeader } from '@/components/ScreenHeader'
import { SectionCard } from '@/components/SectionCard'
import { useHealthQuery } from '@/lib/query'
import { colors, fontSize, spacing } from '@/theme'

const CAPABILITIES = [
    {
        title: 'Auth & sessions',
        body: 'Email sign-in and sign-up backed by Better Auth bearer tokens.',
    },
    {
        title: 'Typed API contracts',
        body: 'Shared oRPC contracts from @head-stack/api-contracts.',
    },
    {
        title: 'PostgreSQL + migrations',
        body: 'Drizzle schema and SQL migrations in the database package.',
    },
    {
        title: 'Web + mobile shells',
        body: 'Next.js web app and this Expo mobile app share the same API.',
    },
    {
        title: 'Managers & docs',
        body: 'Product conventions and guides live in docs/ and tooling/.',
    },
] as const

const NEXT_STEPS = [
    {
        title: 'Read the guide',
        body: 'Start with docs/guides/create-product.md.',
    },
    {
        title: 'Define the domain',
        body: 'Add schemas and contracts before screens or widgets.',
    },
    {
        title: 'Add a module',
        body: 'Create a feature-first NestJS module and wire it to the API.',
    },
] as const

export default function HomeScreen() {
    const healthQuery = useHealthQuery()

    let healthStatus = 'Checking...'
    if (healthQuery.isError) {
        healthStatus = 'Offline'
    } else if (healthQuery.data !== undefined) {
        healthStatus = `Online (${healthQuery.data.service})`
    }

    return (
        <Screen>
            <ScreenHeader
                title="Head Stack"
                subtitle="Your product starts here."
            />
            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <SectionCard
                    title="Welcome"
                    subtitle="Your product starts here."
                >
                    <Text style={styles.body}>
                        This mobile shell ships with authentication, typed API
                        access and shared theme primitives. Replace the sample
                        content with your own product.
                    </Text>
                    <View style={styles.healthRow}>
                        <Text style={styles.healthLabel}>API</Text>
                        <Text
                            style={[
                                styles.healthValue,
                                healthQuery.isError
                                    ? styles.healthOffline
                                    : null,
                            ]}
                        >
                            {healthStatus}
                        </Text>
                    </View>
                </SectionCard>

                <SectionCard title="Base capabilities">
                    <View style={styles.stack}>
                        {CAPABILITIES.map((item) => (
                            <View key={item.title} style={styles.item}>
                                <Text style={styles.itemTitle}>
                                    {item.title}
                                </Text>
                                <Text style={styles.itemBody}>{item.body}</Text>
                            </View>
                        ))}
                    </View>
                </SectionCard>

                <SectionCard title="Next steps">
                    <View style={styles.stack}>
                        {NEXT_STEPS.map((item) => (
                            <View key={item.title} style={styles.item}>
                                <Text style={styles.itemTitle}>
                                    {item.title}
                                </Text>
                                <Text style={styles.itemBody}>{item.body}</Text>
                            </View>
                        ))}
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
    body: {
        fontSize: fontSize.sm,
        color: colors.textMuted,
        lineHeight: 20,
    },
    stack: {
        gap: spacing.md,
    },
    item: {
        gap: 2,
    },
    itemTitle: {
        fontSize: fontSize.sm,
        fontWeight: '700',
        color: colors.text,
    },
    itemBody: {
        fontSize: fontSize.xs,
        color: colors.textMuted,
        lineHeight: 17,
    },
    healthRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        marginTop: spacing.md,
        paddingTop: spacing.md,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: colors.border,
    },
    healthLabel: {
        fontSize: fontSize.sm,
        fontWeight: '600',
        color: colors.text,
    },
    healthValue: {
        fontSize: fontSize.xs,
        color: colors.textMuted,
        flexShrink: 1,
        textAlign: 'right',
    },
    healthOffline: {
        color: colors.danger,
    },
})
