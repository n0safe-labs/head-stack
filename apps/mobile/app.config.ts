const config = {
    name: 'Head Stack',
    slug: 'head-stack',
    scheme: 'headstack',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    newArchEnabled: true,
    ios: {
        supportsTablet: true,
        bundleIdentifier: 'com.headstack.app',
    },
    android: {
        package: 'com.headstack.app',
    },
    plugins: ['expo-router'],
    experiments: {
        typedRoutes: false,
    },
}

export default config
