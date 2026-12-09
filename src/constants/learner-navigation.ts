export const learnerTabs = [
  { name: '(home)', label: 'Trang chủ', route: '/', icon: { ios: 'house.fill', android: 'home', web: 'home' }, fallback: '⌂' },
  { name: '(videos)', label: 'Video', route: '/videos', icon: { ios: 'play.rectangle', android: 'smart_display', web: 'smart_display' }, fallback: '▶' },
  { name: '(courses)', label: 'Khóa học', route: '/courses', icon: { ios: 'book', android: 'menu_book', web: 'menu_book' }, fallback: '▤' },
  { name: '(practice)', label: 'Luyện tập', route: '/practice', icon: { ios: 'chart.bar.fill', android: 'equalizer', web: 'equalizer' }, fallback: '▥' },
  { name: '(vocabulary)', label: 'Từ vựng', route: '/vocabulary', icon: { ios: 'rectangle.on.rectangle', android: 'style', web: 'style' }, fallback: '▣' },
  { name: '(account)', label: 'Cá nhân', route: '/account', icon: { ios: 'person.crop.circle', android: 'person', web: 'person' }, fallback: '●' },
] as const;

export function getLearnerTabIndex(pathname: string) {
  if (/^\/videos(?:\/|$)/.test(pathname)) return 1;
  if (/^\/courses(?:\/|$)/.test(pathname)) return 2;
  if (/^\/practice(?:\/|$)/.test(pathname)) return 3;
  if (/^\/vocabulary(?:\/|$)/.test(pathname)) return 4;
  if (/^\/(?:account|settings)(?:\/|$)/.test(pathname)) return 5;
  // The home tab also holds the progress screen.
  return 0;
}

export function shouldHideLearnerTabs(pathname: string) {
  if (pathname === '/settings') return true;
  return pathname !== '/practice/speaking' && pathname !== '/practice/chat' && /^\/(?:vocabulary|grammar|courses|practice|account|videos)\/[^/]+/.test(pathname);
}

/** The practice hub, its lists and the whole JLPT flow draw their own paper screens, so the app header is left out there. */
export function isJlptAttemptPath(pathname: string) {
  return /^\/practice\/jlpt\//.test(pathname) || pathname === '/practice' || /^\/practice\/(?:catalog|saved)(?:\/|$)/.test(pathname);
}
