import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import useDocusaurusContext from '@docusaurus/useDocusaurusContext'
import Translate from '@docusaurus/Translate'
import { useColorMode } from '@docusaurus/theme-common'
import type StackBlitzSdk from '@stackblitz/sdk'
import styles from './styles.module.css'

const REPO_URL =
  'https://github.com/darioegb/ngx-translate-routes/tree/main/projects/ngx-translate-routes-showcase'

/** Must match THEME_MESSAGE_TYPE in the showcase's theme.service.ts. */
const THEME_MESSAGE_TYPE = 'ngx-translate-routes-theme'
/** Must match HEIGHT_MESSAGE_TYPE in the showcase's embed-height.ts. */
const HEIGHT_MESSAGE_TYPE = 'ngx-translate-routes-height'

type StackBlitzFiles = Record<string, string>

interface StackBlitzTools {
  sdk: typeof StackBlitzSdk
  files: StackBlitzFiles
}

interface LiveDemoProps {
  /** Path of the demo app, relative to the site base URL. */
  path?: string
  height?: number
}

export default function LiveDemo({
  path = 'demo/',
  height = 900,
}: Readonly<LiveDemoProps>): ReactNode {
  // The demo is built once, under the site root. In a translated build `baseUrl` ends with the
  // locale (`/es/`), and the demo would then boot on a URL outside its own base href and open on
  // its not-found page, so the locale is taken off.
  const { siteConfig, i18n } = useDocusaurusContext()
  const root =
    i18n.currentLocale === i18n.defaultLocale
      ? siteConfig.baseUrl
      : siteConfig.baseUrl.replace(`${i18n.currentLocale}/`, '')
  const src = `${root}${path}`
  const { colorMode } = useColorMode()
  const frame = useRef<HTMLIFrameElement>(null)
  const [frameHeight, setFrameHeight] = useState(height)

  // The StackBlitz project is generated from the showcase on every docs build (see
  // scripts/generate-stackblitz.mjs). It is loaded ahead of the click so the window opens
  // synchronously: a popup opened after an await is blocked by most browsers.
  const [stackBlitz, setStackBlitz] = useState<StackBlitzTools | null>(null)
  useEffect(() => {
    let active = true
    Promise.all([import('@stackblitz/sdk'), import('./project.generated.json')])
      .then(([{ default: sdk }, { files }]) => {
        if (active) setStackBlitz({ sdk, files })
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  const openStackBlitz = () => {
    stackBlitz?.sdk.openProject(
      {
        title: 'ngx-translate-routes example',
        description:
          'An Angular app translating its routes and page titles with ngx-translate-routes',
        template: 'node',
        files: stackBlitz.files,
      },
      { openFile: 'src/app/translate-routes.config.ts', newWindow: true },
    )
  }

  // Keep the embedded showcase in sync with the docs color mode, without reloading it.
  const syncTheme = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: THEME_MESSAGE_TYPE, theme: colorMode },
      globalThis.location.origin,
    )
  }, [colorMode])

  useEffect(syncTheme, [syncTheme])

  // The showcase reports its content height so the iframe never shows an inner scrollbar.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (
        event.source === frame.current?.contentWindow &&
        event.origin === globalThis.location.origin &&
        event.data?.type === HEIGHT_MESSAGE_TYPE &&
        Number.isFinite(event.data.height)
      ) {
        setFrameHeight(event.data.height)
      }
    }
    globalThis.addEventListener('message', onMessage)
    return () => globalThis.removeEventListener('message', onMessage)
  }, [])

  return (
    <div className={styles.wrapper}>
      <iframe
        ref={frame}
        className={styles.frame}
        src={`${src}?embed`}
        title="ngx-translate-routes live demo"
        height={frameHeight}
        loading="lazy"
        onLoad={syncTheme}
      />
      <div className={styles.actions}>
        <a href={src} target="_blank" rel="noreferrer">
          <Translate id="liveDemo.fullscreen">Open in a new tab</Translate>
        </a>
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          <Translate id="liveDemo.source">View source on GitHub</Translate>
        </a>
        <button
          type="button"
          className={styles.linkButton}
          disabled={!stackBlitz}
          onClick={openStackBlitz}
        >
          <Translate id="liveDemo.stackblitz">Edit in StackBlitz</Translate>
        </button>
      </div>
    </div>
  )
}
