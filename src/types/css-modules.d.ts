/**
 * Type declarations for CSS Modules (*.module.css).
 * Vite handles CSS modules natively; this tells TypeScript about their shape.
 */
declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}
