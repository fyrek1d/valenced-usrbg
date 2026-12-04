import { lookupModule } from '@valenced/modules/finders'
import {
	createFilterGenerator,
	FilterScopes,
	withName,
} from '@valenced/modules/finders/filters'

/** The parts of Discord's `DisplayProfile` record USRBG needs. */
export interface DisplayProfile {
	userId?: string
	banner?: string | null
	getBannerURL?: (options: {
		canAnimate?: boolean
		size?: number
	}) => string | null
	getPreviewBanner?: (...args: unknown[]) => unknown
	hasPremiumCustomization?: () => boolean
}

export interface DisplayProfileModule {
	ctor: new (...args: never[]) => DisplayProfile
	id: number
	how: 'prototype' | 'name'
}

function prototypeOf(value: unknown): Record<string, unknown> | undefined {
	const candidate =
		value && typeof value === 'object' && 'default' in value
			? (value as { default: unknown }).default
			: value
	return candidate && typeof candidate === 'function'
		? (candidate as { prototype?: Record<string, unknown> }).prototype
		: undefined
}

export const DISPLAY_PROFILE_FILTER_KEY =
	'fyrek1d.usrbg.displayProfile(getBannerURL,getPreviewBanner).v1'

export const withDisplayProfilePrototype = createFilterGenerator<[]>(
	(_args, _id, exports) => {
		const prototype = prototypeOf(exports)
		return (
			typeof prototype?.getBannerURL === 'function' &&
			typeof prototype.getPreviewBanner === 'function'
		)
	},
	() => DISPLAY_PROFILE_FILTER_KEY,
	FilterScopes.Initialized,
)

function isDisplayProfileCtor(
	candidate: unknown,
): candidate is DisplayProfileModule['ctor'] {
	if (typeof candidate !== 'function') return false
	const prototype = (candidate as DisplayProfileModule['ctor']).prototype
	return (
		typeof prototype?.getBannerURL === 'function' &&
		typeof prototype.getPreviewBanner === 'function'
	)
}

/** Locates Discord's DisplayProfile by prototype, then by class name. */
export function findDisplayProfile(): DisplayProfileModule | null {
	const [byPrototype, prototypeId] = lookupModule(
		withDisplayProfilePrototype(),
		{ cached: false },
	)

	if (isDisplayProfileCtor(byPrototype))
		return {
			ctor: byPrototype,
			id: prototypeId!,
			how: 'prototype',
		}

	const [byName, nameId] = lookupModule(withName('DisplayProfile'), {
		cached: false,
	})

	if (isDisplayProfileCtor(byName))
		return {
			ctor: byName,
			id: nameId!,
			how: 'name',
		}

	return null
}
