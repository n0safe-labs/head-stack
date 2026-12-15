import {
    createBaseConfig,
    createTestConfig,
    type BaseConfigOptions,
} from './base'

const base = (_options: BaseConfigOptions = {}) => createBaseConfig()
const test = (_options: BaseConfigOptions = {}) => createTestConfig()
const all = (options: BaseConfigOptions = {}) => [
    ...base(options),
    ...test(options),
]

export default {
    meta: { name: '@head-stack/config-eslint/library', version: '0.1.0' },
    configs: { base, test, all },
} as const
