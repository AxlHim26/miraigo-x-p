import { Link, type Href } from 'expo-router';
import { forwardRef, type ComponentProps, type MouseEvent } from 'react';

type Props = Omit<ComponentProps<'a'>, 'href'> & {
  href: string;
  /** Load the page in full, like a typed URL, instead of navigating client-side. */
  reloadDocument?: boolean;
};

const BrowserAnchor = forwardRef<HTMLAnchorElement, ComponentProps<'a'> & { onPress?: unknown }>(
  function BrowserAnchor({ onPress: _onPress, ...props }, ref) {
    return <a {...props} ref={ref} />;
  },
);

// Landing links into the learner area use reloadDocument: leaving the landing page client-side
// swaps the root navigator for the signed-in shell, and Expo Router then puts the URL back to /.
// Mirrors next/link: the caller's onClick runs first, then Expo Router navigates
// client-side. Expo's Link replaces onClick with its own handler on web, so the
// caller's handler is passed as onPress, which Link calls before navigating.
export default function WebLink({ href, onClick, reloadDocument, ...props }: Props) {
  if (reloadDocument || href.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(href)) {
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
