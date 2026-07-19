import child_process from 'child_process'
import electron from 'electron'
import esbuild from 'esbuild'
import fs from 'fs'
import path from 'path'

const isDev = !process.argv.includes('--prod')

if (process.platform === 'darwin') {
  const helperSource = path.resolve('src/gfn-vision-ocr.swift')
  const helperOutput = path.resolve('dist/gfn-vision-ocr')
  fs.mkdirSync(path.dirname(helperOutput), { recursive: true })
  child_process.execFileSync('xcrun', [
    'swiftc',
    '-O',
    helperSource,
    '-framework',
    'AppKit',
    '-framework',
    'Vision',
    '-o',
    helperOutput
  ], { stdio: 'inherit' })
}

const electronRunner = (() => {
  let handle = null
  return {
    restart () {
      console.info('Restarting Electron process.')

      if (handle) handle.kill()
      const args = ['.', ...process.argv.slice(2).filter(arg => arg !== '--prod')]
      handle = child_process.spawn(electron, args, {
        stdio: 'inherit'
      })
    }
  }
})()

const mainContext = await esbuild.context({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: !isDev,
  platform: 'node',
  external: ['electron'],
  outfile: 'dist/main.js',
  define: {
    'process.env.STATIC': (isDev) ? '"../build/icons"' : '"."',
    'process.env.VITE_DEV_SERVER_URL': (isDev) ? '"http://localhost:5176"' : 'null'
  },
  plugins: (isDev) ? [{
    name: 'electron-runner',
    setup (build) {
      build.onEnd((result) => {
        if (!result.errors.length) electronRunner.restart()
      })
    }
  }] : []
})

if (isDev) {
  await mainContext.watch()
} else {
  await mainContext.rebuild()
  mainContext.dispose()
}
