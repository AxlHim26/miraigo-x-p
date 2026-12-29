import { lookupDictionary } from '@/features/web/vocabulary/dictionary-server.cjs';

export function GET(request: Request) {
  return lookupDictionary(new URL(request.url).searchParams.get('word'));
}
