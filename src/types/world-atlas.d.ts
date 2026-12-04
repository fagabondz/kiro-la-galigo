/**
 * Type declarations for world-atlas JSON imports.
 * The world-atlas package ships pre-built TopoJSON files without bundled .d.ts files.
 */
import type { Topology, Objects } from 'topojson-specification';

declare module 'world-atlas/countries-110m.json' {
  const topology: Topology<Objects<Record<string, never>>>;
  export default topology;
}
