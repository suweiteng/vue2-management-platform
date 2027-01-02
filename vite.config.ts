import { appendFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
const licenseFile = 'THIRD_PARTY_LICENSES.txt'
export default defineConfig({
  plugins: [
    {
      name: 'include-echarts-notice',
      apply: 'build',
      async writeBundle({ dir }, bundle) {
        // Vite collects LICENSE files, but ECharts ships its attribution separately.
        if (!dir || !bundle[licenseFile]) return
        const notice = await readFile('node_modules/echarts/NOTICE', 'utf8')
        await appendFile(join(dir, licenseFile), '\n\n## Apache ECharts NOTICE\n\n' + notice + '\n')
      },
    },
    vue(),
    Components({ dirs: [], resolvers: [ElementPlusResolver()], dts: false }),
  ],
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
    license: { fileName: licenseFile },
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'renderer', test: /node_modules\/zrender\// }] },
      },
    },
  },
})
