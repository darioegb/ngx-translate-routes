import { withSsr } from './providers'

describe('withSsr', () => {
  it('should still be accepted, with no effect', () => {
    expect(withSsr()).toEqual({ kind: 'Ssr', config: {}, providers: [] })
  })
})
