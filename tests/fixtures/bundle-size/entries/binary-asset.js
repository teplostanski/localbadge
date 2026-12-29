// The import attribute selects esbuild's binary loader.
import bytes from '../imports/payload.bin' with { type: 'bytes' }

export default bytes
