import { Link, type Href } from 'expo-router';
import { forwardRef, type ComponentProps, type MouseEvent } from 'react';

type Props = Omit<ComponentProps<'a'>, 'href'> & { href: string };

const BrowserAnchor = forwardRef<HTMLAnchorElement, ComponentProps<'a'> & { onPress?: unknown }>(
  function BrowserAnchor({ onPress: _onPress, ...props }, ref) {
    return <a {...props} ref={ref} />;
  },
);

// Mirrors next/link: the caller's onClick runs first, then Expo Router navigates
// client-side. Expo's Link replaces onClick with its own handler on web, so the
// caller's handler is passed as onPress, which Link calls before navigating.
export default function WebLink({ href, onClick, ...props }: Props) {
  if (href.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(href)) {
    return <a href={href} onClick={onClick} {...props} />;
  }

  return (
    <Link
      href={href as Href}
      asChild
      {...(onClick ? { onPress: (event: unknown) => onClick(event as MouseEvent<HTMLAnchorElement>) } : {})}
    >
      <BrowserAnchor {...props} />
    </Link>
  );
}
