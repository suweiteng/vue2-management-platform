import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
export default defineConfig({
  plugins: [vue(), Components({ dirs: [], resolvers: [ElementPlusResolver()], dts: false })],
  base: './',
  optimizeDeps: {
    include: [
      'echarts/core',
      'echarts/charts',
      'echarts/components',
      'echarts/renderers',
      'element-plus/es',
      ...[
        'base',
        'button',
        'checkbox',
        'checkbox-group',
        'collapse',
        'collapse-item',
        'config-provider',
        'date-picker',
        'descriptions',
        'descriptions-item',
        'dialog',
        'drawer',
        'dropdown',
        'dropdown-item',
        'dropdown-menu',
        'empty',
        'form',
        'form-item',
        'input',
        'input-number',
        'option',
        'pagination',
        'popover',
        'result',
        'segmented',
        'select',
        'switch',
        'table',
        'table-column',
        'tag',
        'tooltip',
      ].map((name) => 'element-plus/es/components/' + name + '/style/css'),
    ],
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'renderer', test: /node_modules\/zrender\// }] },
      },
    },
  },
})
