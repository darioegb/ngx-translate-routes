import type { SidebarsConfig } from '@docusaurus/plugin-content-docs'

const sidebars: SidebarsConfig = {
  docs: [
    'intro',
    'installation',
    'getting-started/standalone',
    'configuration',
    {
      type: 'category',
      label: 'Guides',
      items: [
        'guides/titles',
        'guides/language-in-path',
        'guides/ssr',
        'guides/seo',
        'guides/query-params',
        'guides/custom-strategy',
        'guides/caching',
      ],
    },
    {
      type: 'category',
      label: 'Migration',
      items: ['migration/v3-to-v4', 'migration/v2-to-v3'],
    },
  ],
}

export default sidebars
