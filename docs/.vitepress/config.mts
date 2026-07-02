import { defineConfig } from 'vitepress'

export default defineConfig({
    title: 'TrueLink',
    description: 'Tiny zero-config network truth detector. Catches lie-fi, classifies connection strength.',
    base: '/true-link/',
    ignoreDeadLinks: true,

    themeConfig: {
        nav: [
            { text: 'Docs', link: '/' },
            { text: 'GitHub', link: 'https://github.com/AntonVoronezh/true-link' },
            { text: 'npm', link: 'https://www.npmjs.com/package/true-link' }
        ],
        sidebar: [
            {
                text: 'Frameworks',
                items: [
                    { text: 'React', link: '/react' },
                    { text: 'Vue', link: '/vue' },
                    { text: 'Svelte', link: '/svelte' },
                    { text: 'Solid', link: '/solid' },
                    { text: 'Angular', link: '/angular' }
                ]
            },
            {
                text: 'Project',
                items: [
                    { text: 'FAQ', link: '/faq' },
                    { text: 'Common pitfalls', link: '/common-pitfalls' },
                    { text: 'Smoke test', link: '/smoke-test' },
                    { text: 'npm', link: '/npm' },
                    { text: 'Funding', link: '/funding' },
                ]
            }
        ]
    }
})
