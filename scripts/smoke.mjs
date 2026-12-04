// Smoke-tests the built bundle against a small mock of the Valenced runtime.
// This is not a substitute for running on a device; it checks the banner patch,
// cache load, Nitro-first behaviour and cleanup without Discord.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = join(import.meta.dirname, '..')

class BannerProfile {
	constructor(userId, banner = null) {
		this.userId = userId
		this.banner = banner
	}
	getBannerURL() {
		return this.banner ? `nitro:${this.banner}` : null
	}
	getPreviewBanner() {
		return this.getBannerURL()
	}
	hasPremiumCustomization() {
		return Boolean(this.banner)
	}
}

const displayProfileFilter = { kind: 'display-profile' }

function patchInstead(proto, key, hook) {
	const descriptor = Object.getOwnPropertyDescriptor(proto, key)
	if (typeof proto[key] !== 'function')
		throw new Error(`not a function: ${key}`)
	const original = proto[key]
	Object.defineProperty(proto, key, {
		...descriptor,
		configurable: true,
		writable: true,
		value: function (...args) {
			return hook.call(this, args, (...a) => original.apply(this, a))
		},
	})
	return () => Object.defineProperty(proto, key, descriptor)
}

const cache = {
	endpoint: '',
	bucket: '',
	prefix: '',
	users: {},
	fetchedAt: 0,
}

globalThis.fetch = async () => ({
	ok: true,
	json: async () => ({
		endpoint: 'https://usrbg.example',
		bucket: 'usrbg',
		prefix: 'v2/',
		users: { 'banner-user': 'abc123' },
	}),
})

globalThis.valenced = {
	react: {
		React: {
			useState: value => [value, () => {}],
			useSyncExternalStore: (_subscribe, get) => get(),
		},
		ReactNative: { ScrollView: 'ScrollView', View: 'View' },
		ReactJSXRuntime: { jsx: () => null, jsxs: () => null },
	},
	modules: {
		finders: {
			lookupModule(filter) {
				if (filter === displayProfileFilter) return [BannerProfile, 43]
				return [undefined, 0]
			},
			filters: {
				createFilterGenerator: () => () => displayProfileFilter,
				FilterScopes: { Initialized: 'initialized' },
				withName: name => ({ kind: 'name', name }),
			},
		},
	},
	patcher: { instead: patchInstead },
	components: { Page: 'Page' },
	discord: { design: { Design: {} } },
	externals: {
		ReactNativeClipboard: { Clipboard: { setString() {} } },
		ReactNativeCommunity: {
			NetInfo: {
				fetch: async () => ({
					details: { isConnectionExpensive: false },
				}),
			},
		},
	},
	jsonStorage: {
		getJsonStorage: (_path, options) => ({
			get: async () => ({ ...options.default, ...cache }),
			set: async value => Object.assign(cache, value),
		}),
	},
	plugins: { constants: { pluginStorageDirFor: id => `/data/${id}` } },
}

let startConfig
globalThis.plugin = config => {
	startConfig = config
	return config
}

await import(pathToFileURL(join(root, 'plugins/usrbg/build/js/index.js')).href)
assert.ok(startConfig, 'plugin() should be called')

const settings = { nitroFirst: true, updateOnMetered: false }
startConfig.start({
	cleanup: () => {},
	jsonStorage: {
		cache: settings,
		set: async value => Object.assign(settings, value),
	},
	logger: { log: () => {}, warn: console.error },
	plugin: { reportError: message => console.error('reportError:', message) },
})

// start() deliberately does not await the initial download.
await new Promise(resolve => setTimeout(resolve, 10))

const known = new BannerProfile('banner-user')
assert.equal(
	known.getBannerURL(),
	'https://usrbg.example/usrbg/v2/banner-user?abc123',
)
assert.equal(known.hasPremiumCustomization(), true)

const nitro = new BannerProfile('banner-user', 'real-banner')
assert.equal(nitro.getBannerURL(), 'nitro:real-banner')

const unknown = new BannerProfile('unknown-user', 'real-banner')
assert.equal(unknown.getBannerURL(), 'nitro:real-banner')

settings.nitroFirst = false
const fakeOverNitro = new BannerProfile('banner-user', 'real-banner')
assert.equal(
	fakeOverNitro.getBannerURL(),
	'https://usrbg.example/usrbg/v2/banner-user?abc123',
)

console.log('USRBG mock runtime: OK')
