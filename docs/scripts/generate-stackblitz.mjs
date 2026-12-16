// Builds the StackBlitz project that the docs open from "Open in StackBlitz".
//
// The project is derived from the showcase app on every docs build, so it never goes stale and
// there is no StackBlitz project to maintain by hand. It differs from the showcase in three ways:
//   - client-only (no SSR entry, server or prerender), because WebContainers cannot run SSR well;
//   - it depends on the published `ngx-translate-routes` package, not on the workspace sources;
//   - it is a standalone Angular workspace (own angular.json, tsconfig and package.json).
//
// Output: src/components/LiveDemo/project.generated.json (git-ignored).
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '../..')
const showcase = 'projects/ngx-translate-routes-showcase'
const output = path.resolve(
  here,
  '../src/components/LiveDemo/project.generated.json',
)

/** Files of the showcase that only exist for SSR, tests or the monorepo build. */
const EXCLUDED = [
  /\.spec\.ts$/,
  /(^|\/)tsconfig[^/]*\.json$/,
  /^server\.ts$/,
  /^src\/main\.server\.ts$/,
  /^src\/app\/app\.config\.server\.ts$/,
  /^src\/app\/rendering\.providers\.client\.ts$/,
  /\.gitkeep$/,
  /\.ico$/, // binary: it cannot travel as text
]

const tracked = execFileSync('git', ['ls-files', '-z', showcase], {
  cwd: repoRoot,
  encoding: 'utf8',
})
  .split('\0')
  .filter(Boolean)
  .map((file) => path.posix.relative(showcase, file))
  .filter((file) => !EXCLUDED.some((pattern) => pattern.test(file)))
  .sort()

if (tracked.length === 0)
  throw new Error(`No tracked files found in ${showcase}`)

const read = (file) => readFileSync(path.join(repoRoot, showcase, file), 'utf8')
const files = Object.fromEntries(tracked.map((file) => [file, read(file)]))

// The client build swaps rendering.providers.ts for the client variant (angular.json
// "client" configuration); the standalone project just ships the client variant.
files['src/app/rendering.providers.ts'] = read(
  'src/app/rendering.providers.client.ts',
)

// The showcase imports the library through its workspace path; the project uses the package.
const WORKSPACE_IMPORTS = [
  ["'projects/ngx-translate-routes/src/public-api'", "'ngx-translate-routes'"],
  [
    "'projects/ngx-translate-routes/ssr/public-api'",
    "'ngx-translate-routes/ssr'",
  ],
]
for (const [file, content] of Object.entries(files)) {
  if (!file.endsWith('.ts')) continue
  files[file] = WORKSPACE_IMPORTS.reduce(
    (text, [from, to]) => text.replaceAll(from, to),
    content,
  )
}
for (const [file, content] of Object.entries(files)) {
  if (content.includes('projects/ngx-translate-routes')) {
    throw new Error(`${file} still points at the workspace sources`)
  }
}

if (!files['src/index.html'])
  throw new Error('The showcase has no src/index.html')
files['src/index.html'] = files['src/index.html'].replace(
  /\s*<link rel="icon"[^>]*>/,
  '',
)

// Dependency versions come from the root package.json so the project cannot drift from the
// showcase. The library itself is `latest`: the docs are built from main, and the library on npm
// is what a user installs.
const root = JSON.parse(
  readFileSync(path.join(repoRoot, 'package.json'), 'utf8'),
)
const pick = (source, names) =>
  Object.fromEntries(
    names.map((name) => {
      if (!source[name])
        throw new Error(`${name} is not in the root package.json`)
      return [name, source[name]]
    }),
  )

files['package.json'] = JSON.stringify(
  {
    name: 'ngx-translate-routes-example',
    version: '0.0.0',
    private: true,
    scripts: { start: 'ng serve', build: 'ng build' },
    dependencies: {
      ...pick(root.dependencies, [
        '@angular/common',
        '@angular/compiler',
        '@angular/core',
        '@angular/forms',
        '@angular/platform-browser',
        '@angular/router',
        '@ngx-translate/core',
        '@ngx-translate/http-loader',
        'bootstrap',
        'rxjs',
        'tslib',
        'zone.js',
      ]),
      'ngx-translate-routes': 'latest',
    },
    devDependencies: pick(root.devDependencies, [
      '@angular/build',
      '@angular/cli',
      '@angular/compiler-cli',
      'typescript',
    ]),
  },
  null,
  2,
)

files['angular.json'] = JSON.stringify(
  {
    $schema: './node_modules/@angular/cli/lib/config/schema.json',
    version: 1,
    cli: { analytics: false },
    newProjectRoot: 'projects',
    projects: {
      example: {
        projectType: 'application',
        root: '',
        sourceRoot: 'src',
        prefix: 'app',
        architect: {
          build: {
            builder: '@angular/build:application',
            options: {
              outputPath: 'dist/example',
              index: 'src/index.html',
              browser: 'src/main.ts',
              polyfills: ['zone.js'],
              tsConfig: 'tsconfig.app.json',
              inlineStyleLanguage: 'scss',
              assets: ['src/assets'],
              styles: ['src/styles.scss'],
            },
            configurations: {
              production: { outputHashing: 'all' },
              development: {
                optimization: false,
                extractLicenses: false,
                sourceMap: true,
              },
            },
            defaultConfiguration: 'production',
          },
          serve: {
            builder: '@angular/build:dev-server',
            configurations: {
              production: { buildTarget: 'example:build:production' },
              development: { buildTarget: 'example:build:development' },
            },
            defaultConfiguration: 'development',
          },
        },
      },
    },
  },
  null,
  2,
)

files['tsconfig.json'] = JSON.stringify(
  {
    compileOnSave: false,
    compilerOptions: {
      strict: true,
      noImplicitOverride: true,
      noPropertyAccessFromIndexSignature: true,
      noImplicitReturns: true,
      noFallthroughCasesInSwitch: true,
      skipLibCheck: true,
      isolatedModules: true,
      esModuleInterop: true,
      experimentalDecorators: true,
      moduleResolution: 'bundler',
      importHelpers: true,
      target: 'ES2022',
      module: 'ES2022',
    },
    angularCompilerOptions: {
      strictInjectionParameters: true,
      strictInputAccessModifiers: true,
      strictTemplates: true,
    },
  },
  null,
  2,
)

files['tsconfig.app.json'] = JSON.stringify(
  {
    extends: './tsconfig.json',
    compilerOptions: { outDir: './out-tsc/app', types: [] },
    files: ['src/main.ts'],
    include: ['src/**/*.d.ts'],
  },
  null,
  2,
)

files['.stackblitzrc'] = JSON.stringify({
  installDependencies: true,
  startCommand: 'npm start',
})

mkdirSync(path.dirname(output), { recursive: true })
writeFileSync(output, `${JSON.stringify({ files })}\n`)
console.log(`StackBlitz example: ${Object.keys(files).length} files`)
