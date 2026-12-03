export type SearchEngineKey = 'g' | 'ddg' | 'gh' | 'yt' | 'w'

export interface SearchEngineDef {
  key: SearchEngineKey
  bang: string
  name: string
  shortName: string
  colorClass: string
  buildUrl: (query: string) => string
}

export const SEARCH_ENGINES: SearchEngineDef[] = [
  {
    key: 'g',
    bang: '!g',
    name: 'Google',
    shortName: 'Google',
    colorClass: 'bg-[#161F1C] text-[#DCE8E2] border-[#24332D]',
    buildUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    key: 'ddg',
    bang: '!ddg',
    name: 'DuckDuckGo',
    shortName: 'DDG',
    colorClass: 'bg-orange-500/20 text-orange-300 border-orange-400/30',
    buildUrl: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
  },
  {
    key: 'gh',
    bang: '!gh',
    name: 'GitHub',
    shortName: 'GitHub',
    colorClass: 'bg-violet-500/20 text-violet-300 border-violet-400/30',
    buildUrl: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    key: 'yt',
    bang: '!yt',
    name: 'YouTube',
    shortName: 'YouTube',
    colorClass: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
    buildUrl: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
  },
  {
    key: 'w',
    bang: '!w',
    name: 'Wikipedia',
    shortName: 'Wiki',
    colorClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
    buildUrl: (q) =>
      `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`,
  },
]

const ENGINE_MAP: Record<SearchEngineKey, SearchEngineDef> = Object.fromEntries(
  SEARCH_ENGINES.map((e) => [e.key, e]),
) as Record<SearchEngineKey, SearchEngineDef>

export interface ParsedSearchQuery {
  engine: SearchEngineDef
  hasExplicitBang: boolean
  cleanQuery: string
  isDirectUrl: boolean
  targetUrl: string | null
}

function looksLikeUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed || /\s/.test(trimmed)) return null
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(trimmed)) {
    return `https://${trimmed}`
  }
  return null
}

export function useSearchBangs() {
  function parseQuery(
    rawInput: string,
    defaultEngineKey: SearchEngineKey = 'g',
  ): ParsedSearchQuery {
    const trimmed = rawInput.trim()
    const defaultEngine = ENGINE_MAP[defaultEngineKey] ?? SEARCH_ENGINES[0]!

    const bangMatch = trimmed.match(/^!(g|ddg|gh|yt|w)(?:\s+(.*))?$/i)
    if (bangMatch) {
      const key = (bangMatch[1] ?? 'g').toLowerCase() as SearchEngineKey
      const engine = ENGINE_MAP[key] ?? defaultEngine
      const cleanQuery = (bangMatch[2] ?? '').trim()
      return {
        engine,
        hasExplicitBang: true,
        cleanQuery,
        isDirectUrl: false,
        targetUrl: cleanQuery ? engine.buildUrl(cleanQuery) : null,
      }
    }

    const directUrl = looksLikeUrl(trimmed)
    if (directUrl) {
      return {
        engine: defaultEngine,
        hasExplicitBang: false,
        cleanQuery: trimmed,
        isDirectUrl: true,
        targetUrl: directUrl,
      }
    }

    return {
      engine: defaultEngine,
      hasExplicitBang: false,
      cleanQuery: trimmed,
      isDirectUrl: false,
      targetUrl: trimmed ? defaultEngine.buildUrl(trimmed) : null,
    }
  }

  return {
    engines: SEARCH_ENGINES,
    parseQuery,
  }
}
