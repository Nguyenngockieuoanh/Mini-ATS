import { extendTheme } from '@chakra-ui/react';

const FONT_STACK =
  "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

const chakraTheme = extendTheme({
  fonts: {
    heading: FONT_STACK,
    body: FONT_STACK
  },
  colors: {
    brand: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a'
    }
  },
  styles: {
    global: {
      body: {
        bg: '#f8fafc',
        color: '#0f172a'
      }
    }
  },
  components: {
    Button: {
      baseStyle: {
        fontWeight: '500',
        borderRadius: 'lg',
        _hover: {
          textDecoration: 'none'
        }
      },
      variants: {
        outline: {
          borderWidth: '1px',
          borderStyle: 'solid'
        },
        ghost: {
          borderWidth: '0px',
          bg: 'transparent'
        },
        solid: {
          borderWidth: '0px'
        }
      }
    },
    Heading: {
      baseStyle: {
        fontWeight: '600',
        letterSpacing: '-0.02em'
      }
    },
    Input: {
      defaultProps: {
        focusBorderColor: 'brand.500'
      }
    },
    Select: {
      defaultProps: {
        focusBorderColor: 'brand.500'
      }
    },
    Textarea: {
      defaultProps: {
        focusBorderColor: 'brand.500'
      }
    }
  }
});

export default chakraTheme;
