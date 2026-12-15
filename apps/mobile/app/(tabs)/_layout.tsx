import { Tabs } from 'expo-router/js-tabs'
import { StyleSheet, View, type ColorValue } from 'react-native'

import { colors, fontSize } from '@/theme'

type TabIconName = 'home' | 'settings'

function TabIcon({
    name,
    color,
    size,
}: {
    name: TabIconName
    color: ColorValue
    size: number
}) {
    const dimension = Math.max(20, Math.round(size))

    if (name === 'home') {
        return (
            <View
                accessible={false}
                style={[
                    styles.iconFrame,
                    styles.homeGrid,
                    { width: dimension, height: dimension },
                ]}
            >
                {[0, 1, 2, 3].map((cell) => (
                    <View
                        key={cell}
                        style={[styles.homeCell, { borderColor: color }]}
                    />
                ))}
            </View>
        )
    }

    return (
        <View
            accessible={false}
            style={[styles.iconFrame, { width: dimension, height: dimension }]}
        >
            {[0, 1, 2].map((row) => (
                <View key={row} style={styles.sliderRow}>
                    <View
                        style={[styles.sliderLine, { backgroundColor: color }]}
                    />
                    <View
                        style={[
                            styles.sliderKnob,
                            {
                                backgroundColor: color,
                                marginLeft: row === 0 ? 2 : row === 1 ? 10 : 5,
                            },
                        ]}
                    />
                </View>
            ))}
        </View>
    )
}

export default function TabsLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.muted,
                tabBarStyle: {
                    backgroundColor: colors.surface,
                    borderTopColor: colors.border,
                },
                tabBarLabelStyle: {
                    fontSize: fontSize.xs,
                    fontWeight: '600',
                },
                sceneStyle: { backgroundColor: colors.background },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Home',
                    tabBarIcon: ({ color, size }) => (
                        <TabIcon name="home" color={color} size={size} />
                    ),
                }}
            />
            <Tabs.Screen
                name="settings"
                options={{
                    title: 'Settings',
                    tabBarIcon: ({ color, size }) => (
                        <TabIcon name="settings" color={color} size={size} />
                    ),
                }}
            />
        </Tabs>
    )
}

const styles = StyleSheet.create({
    iconFrame: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
    },
    homeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 2,
    },
    homeCell: {
        width: 7,
        height: 7,
        borderWidth: 1.5,
        borderRadius: 2,
    },
    sliderRow: {
        width: 18,
        height: 4,
        justifyContent: 'center',
    },
    sliderLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 2,
        borderRadius: 1,
    },
    sliderKnob: {
        width: 5,
        height: 5,
        borderRadius: 3,
    },
})
