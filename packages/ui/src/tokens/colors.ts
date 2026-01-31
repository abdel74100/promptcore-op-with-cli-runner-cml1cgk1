/**
 * Color Design Tokens
 * Based on HSL color space for easy theming
 */

export const colors = {
  // Base colors
  white: 'hsl(0, 0%, 100%)',
  black: 'hsl(0, 0%, 0%)',
  transparent: 'transparent',
  current: 'currentColor',

  // Gray scale
  gray: {
    50: 'hsl(210, 40%, 98%)',
    100: 'hsl(210, 40%, 96%)',
    200: 'hsl(214, 32%, 91%)',
    300: 'hsl(213, 27%, 84%)',
    400: 'hsl(215, 20%, 65%)',
    500: 'hsl(215, 16%, 47%)',
    600: 'hsl(215, 19%, 35%)',
    700: 'hsl(215, 25%, 27%)',
    800: 'hsl(217, 33%, 17%)',
    900: 'hsl(222, 47%, 11%)',
    950: 'hsl(229, 84%, 5%)',
  },

  // Primary colors (Blue)
  primary: {
    50: 'hsl(210, 100%, 97%)',
    100: 'hsl(214, 95%, 93%)',
    200: 'hsl(213, 97%, 87%)',
    300: 'hsl(212, 96%, 78%)',
    400: 'hsl(213, 94%, 68%)',
    500: 'hsl(217, 91%, 60%)',
    600: 'hsl(221, 83%, 53%)',
    700: 'hsl(224, 76%, 48%)',
    800: 'hsl(226, 71%, 40%)',
    900: 'hsl(224, 64%, 33%)',
    950: 'hsl(226, 57%, 21%)',
  },

  // Secondary colors (Purple)
  secondary: {
    50: 'hsl(270, 100%, 98%)',
    100: 'hsl(269, 100%, 95%)',
    200: 'hsl(269, 100%, 92%)',
    300: 'hsl(269, 97%, 85%)',
    400: 'hsl(270, 95%, 75%)',
    500: 'hsl(271, 91%, 65%)',
    600: 'hsl(272, 81%, 56%)',
    700: 'hsl(272, 72%, 47%)',
    800: 'hsl(273, 67%, 39%)',
    900: 'hsl(274, 66%, 32%)',
    950: 'hsl(274, 87%, 21%)',
  },

  // Success colors (Green)
  success: {
    50: 'hsl(138, 76%, 97%)',
    100: 'hsl(141, 84%, 93%)',
    200: 'hsl(141, 79%, 85%)',
    300: 'hsl(142, 77%, 73%)',
    400: 'hsl(142, 69%, 58%)',
    500: 'hsl(142, 71%, 45%)',
    600: 'hsl(142, 76%, 36%)',
    700: 'hsl(142, 72%, 29%)',
    800: 'hsl(143, 64%, 24%)',
    900: 'hsl(144, 61%, 20%)',
    950: 'hsl(145, 80%, 11%)',
  },

  // Warning colors (Amber)
  warning: {
    50: 'hsl(48, 100%, 96%)',
    100: 'hsl(48, 96%, 89%)',
    200: 'hsl(48, 97%, 77%)',
    300: 'hsl(46, 97%, 65%)',
    400: 'hsl(43, 96%, 56%)',
    500: 'hsl(38, 92%, 50%)',
    600: 'hsl(32, 95%, 44%)',
    700: 'hsl(26, 90%, 37%)',
    800: 'hsl(23, 83%, 31%)',
    900: 'hsl(22, 78%, 26%)',
    950: 'hsl(21, 92%, 14%)',
  },

  // Error/Destructive colors (Red)
  error: {
    50: 'hsl(0, 86%, 97%)',
    100: 'hsl(0, 93%, 94%)',
    200: 'hsl(0, 96%, 89%)',
    300: 'hsl(0, 94%, 82%)',
    400: 'hsl(0, 91%, 71%)',
    500: 'hsl(0, 84%, 60%)',
    600: 'hsl(0, 72%, 51%)',
    700: 'hsl(0, 74%, 42%)',
    800: 'hsl(0, 70%, 35%)',
    900: 'hsl(0, 63%, 31%)',
    950: 'hsl(0, 75%, 16%)',
  },

  // Info colors (Sky Blue)
  info: {
    50: 'hsl(204, 100%, 97%)',
    100: 'hsl(204, 94%, 94%)',
    200: 'hsl(201, 94%, 86%)',
    300: 'hsl(199, 95%, 74%)',
    400: 'hsl(198, 93%, 60%)',
    500: 'hsl(199, 89%, 48%)',
    600: 'hsl(200, 98%, 39%)',
    700: 'hsl(201, 96%, 32%)',
    800: 'hsl(201, 90%, 27%)',
    900: 'hsl(202, 80%, 24%)',
    950: 'hsl(204, 80%, 16%)',
  },
} as const;

// CSS Variables for theming
export const cssVariables = {
  light: {
    '--background': '0 0% 100%',
    '--foreground': '222 47% 11%',
    '--card': '0 0% 100%',
    '--card-foreground': '222 47% 11%',
    '--popover': '0 0% 100%',
    '--popover-foreground': '222 47% 11%',
    '--primary': '217 91% 60%',
    '--primary-foreground': '0 0% 100%',
    '--secondary': '210 40% 96%',
    '--secondary-foreground': '222 47% 11%',
    '--muted': '210 40% 96%',
    '--muted-foreground': '215 16% 47%',
    '--accent': '210 40% 96%',
    '--accent-foreground': '222 47% 11%',
    '--destructive': '0 84% 60%',
    '--destructive-foreground': '0 0% 100%',
    '--border': '214 32% 91%',
    '--input': '214 32% 91%',
    '--ring': '217 91% 60%',
    '--radius': '0.5rem',
  },
  dark: {
    '--background': '222 47% 11%',
    '--foreground': '210 40% 98%',
    '--card': '217 33% 17%',
    '--card-foreground': '210 40% 98%',
    '--popover': '217 33% 17%',
    '--popover-foreground': '210 40% 98%',
    '--primary': '217 91% 60%',
    '--primary-foreground': '222 47% 11%',
    '--secondary': '215 25% 27%',
    '--secondary-foreground': '210 40% 98%',
    '--muted': '215 25% 27%',
    '--muted-foreground': '215 20% 65%',
    '--accent': '215 25% 27%',
    '--accent-foreground': '210 40% 98%',
    '--destructive': '0 62% 30%',
    '--destructive-foreground': '210 40% 98%',
    '--border': '215 25% 27%',
    '--input': '215 25% 27%',
    '--ring': '217 91% 60%',
    '--radius': '0.5rem',
  },
} as const;

export type ColorToken = typeof colors;
