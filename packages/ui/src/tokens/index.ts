/**
 * Design Tokens
 * Central design system tokens for consistent styling
 */

export * from './colors';
export * from './spacing';
export * from './typography';
export * from './shadows';
export * from './animations';

// Combined theme configuration
export const theme = {
  colors: require('./colors'),
  spacing: require('./spacing'),
  typography: require('./typography'),
  shadows: require('./shadows'),
  animations: require('./animations'),
};
