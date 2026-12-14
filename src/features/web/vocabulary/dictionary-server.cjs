async function lookupDictionary(query) {
  const word = query?.trim();
  if (!word || word.length > 80) {
    return Response.json({ error: 'Từ tra cứu không hợp lệ.' }, { status: 400 });
  }

  const url = new URL('https://jisho.org/api/v1/search/words');
  url.searchParams.set('keyword', word);

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) throw new Error('Dictionary unavailable');
    const { data } = await response.json();
    const items = (data ?? []).slice(0, 5).map((item) => {
      const japanese = item.japanese?.find((entry) => entry.word === word || entry.reading === word)
        ?? item.japanese?.[0];
      return {
        word: japanese?.word ?? japanese?.reading ?? '',
        reading: japanese?.reading ?? '',
        meaning: item.senses?.[0]?.english_definitions?.join(', ') ?? '',
      };
    });
    return Response.json({ items }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
  } catch {
    return Response.json({ error: 'Jisho hiện không khả dụng.' }, { status: 502 });
  }
}

module.exports = { lookupDictionary };
