import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isUsrbgData, usrbgBanner } from '../js/lib/usrbg'

const data = {
	endpoint: 'https://usrbg.example/',
	bucket: '/usrbg/',
	prefix: '/v2/',
	users: { '123': 'abcd' },
}

test('builds a banner URL with the stored cache-busting tag', () => {
	assert.equal(
		usrbgBanner(data, '123'),
		'https://usrbg.example/usrbg/v2/123?abcd',
	)
})

test('returns undefined for an unknown user', () => {
	assert.equal(usrbgBanner(data, '456'), undefined)
	assert.equal(usrbgBanner(data, undefined), undefined)
	assert.equal(usrbgBanner(undefined, '123'), undefined)
})

test('validates the endpoint shape', () => {
	assert.equal(isUsrbgData(data), true)
	assert.equal(
		isUsrbgData({ endpoint: '', bucket: '', prefix: '', users: [] }),
		false,
	)
	assert.equal(isUsrbgData({ endpoint: '', bucket: '', users: {} }), false)
	assert.equal(
		isUsrbgData({
			endpoint: 'file:///etc/passwd',
			bucket: 'usrbg',
			prefix: '',
			users: {},
		}),
		false,
	)
	assert.equal(isUsrbgData(null), false)
})
