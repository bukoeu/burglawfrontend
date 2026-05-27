const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, '')

export const resolveApiBase = (): string => {
  const configuredBase = import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? ''
  return trimTrailingSlash(configuredBase)
}
