import { useSyncExternalStore, type AnchorHTMLAttributes } from 'react'

/** Tiny hash router: works on any static host without server configuration. */
const read = () => window.location.hash.replace(/^#\/?/, '')
const toTop = () => window.scrollTo(0, 0)
const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  window.addEventListener('hashchange', toTop)
  return () => window.removeEventListener('hashchange', cb)
}

export function useRoute(): string[] {
  const path = useSyncExternalStore(subscribe, read)
  return path.split('/').filter(Boolean).map(decodeURIComponent)
}

export function navigate(to: string, replace = false) {
  const hash = '#/' + to.replace(/^\/+/, '')
  if (replace) window.location.replace(hash)
  else window.location.hash = hash
  window.scrollTo(0, 0)
}

export function Link({ to, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={'#/' + to.replace(/^\/+/, '')} {...rest} />
}
