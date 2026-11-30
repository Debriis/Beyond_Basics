import 'three/addons/math/MeshSurfaceSampler.js'
// Three r187 exposes this method; the installed DefinitelyTyped declaration lags it.
declare module 'three/addons/math/MeshSurfaceSampler.js' {
  interface MeshSurfaceSampler { setRandomGenerator(random: () => number): this }
}
