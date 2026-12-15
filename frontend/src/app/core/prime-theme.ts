import Aura from '@primeng/themes/aura';
import { definePreset } from '@primeng/themes';

/**
 * Preset PrimeNG "Choquequirao": Aura con primaria verde azulado (marca del
 * hospedaje) y superficies verdosas suaves. El dorado se usa como acento en
 * componentes puntuales (logo, KPIs de ingresos).
 */
export const ChoquequiraoPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#effaf8',
      100: '#d7f2ec',
      200: '#b2e4d9',
      300: '#81cfc0',
      400: '#4bb3a4',
      500: '#279786',
      600: '#0f766e',
      700: '#0d655e',
      800: '#0b524c',
      900: '#093f3a',
      950: '#062e2b',
    },
    colorScheme: {
      light: {
        primary: {
          color: '{primary.600}',
          hoverColor: '{primary.700}',
          activeColor: '{primary.800}',
          contrastColor: '#ffffff',
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.700}',
          focusColor: '{primary.800}',
        },
        surface: {
          0: '#ffffff',
          50: '#f6faf9',
          100: '#eef4f2',
          200: '#e2ece8',
          300: '#cbd9d3',
          400: '#a9beb5',
          500: '#84998f',
          600: '#657a70',
          700: '#516259',
          800: '#43514a',
          900: '#38423d',
          950: '#1f2925',
        },
        text: {
          color: '{surface.950}',
          hoverColor: '{surface.900}',
          mutedColor: '{surface.500}',
          hoverMutedColor: '{surface.600}',
        },
        content: {
          background: '{surface.0}',
          hoverBackground: '{surface.50}',
          borderColor: '{surface.200}',
        },
        formField: {
          background: '{surface.0}',
          hoverBorderColor: '{surface.300}',
          focusBorderColor: '{primary.500}',
          invalidBorderColor: '#dc2626',
          borderColor: '{surface.300}',
          placeholderColor: '{surface.400}',
          floatLabelColor: '{surface.500}',
          shadow: '0 1px 2px 0 rgb(0 0 0 / 0.04)',
        },
      },
    },
  },
  components: {
    button: {
      root: { borderRadius: '10px' },
    },
    card: {
      root: { borderRadius: '16px' },
      body: { padding: '18px 20px' },
    },
    dialog: {
      root: { borderRadius: '20px' },
      header: { padding: '20px 24px 8px' },
      content: { padding: '12px 24px 24px' },
    },
    tag: {
      root: { borderRadius: '999px', fontWeight: '700' },
    },
    select: {},
    inputtext: {
      root: { borderRadius: '10px' },
    },
    table: {
      root: { borderRadius: '0' },
      headerCell: { padding: '12px 16px', fontWeight: '700' },
      bodyCell: { padding: '12px 16px' },
    },
  },
});
