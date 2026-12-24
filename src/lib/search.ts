/** Opens search over the current page. SearchPage listens. */
export const OPEN_SEARCH = 'scores:search'

export const openSearch = () => window.dispatchEvent(new Event(OPEN_SEARCH))
