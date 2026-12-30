// The page's language. Hebrew is written here in the scripts beside its English; the pages themselves are translated at build time (scripts/en.cjs).
export const EN = document.documentElement.lang === 'en';
export const t = (he, en) => (EN ? en : he);
export const HOME = EN ? '/en/' : '/';
