import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ShuffleRoundedIcon from '@mui/icons-material/ShuffleRounded';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { JapaneseSpeech } from '@/components/ui/japanese-speech';
import { flashcardWords } from '@/features/practice/data/flashcard-data';
import { getVocabularySet, getVocabularySetWords, setsKey } from '@/features/vocabulary/services/vocabulary-sets-service';
import WebLink from '@/features/web/components/web-link';

type Card = { id: string | number; japanese: string; reading: string; meaning: string; example?: string; exampleMeaning?: string };

export default function VocabularyFlashcardsRoute() {
  const { setId } = useLocalSearchParams<{ setId?: string }>();
  return setId ? <SetFlashcards key={setId} setId={setId} /> : <Flashcards title="Flashcard từ vựng" cards={flashcardWords} />;
}

function SetFlashcards({ setId }: { setId: string }) {
  const set = useQuery({
    queryKey: [...setsKey, setId],
    queryFn: ({ signal }) => getVocabularySet(setId, signal),
  });
  const words = useQuery({
    queryKey: [...setsKey, setId, 'words'],
    queryFn: ({ signal }) => getVocabularySetWords(setId, signal),
  });
  if (set.isPending || words.isPending) return <Typography>Đang tải flashcard…</Typography>;
  if (set.isError || words.isError) {
    return <Alert severity="error" action={<Button onClick={() => { void set.refetch(); void words.refetch(); }}>Thử lại</Button>}>Không tải được bộ từ.</Alert>;
  }

  return <Flashcards title={set.data.title} cards={words.data} backHref={`/vocabulary/sets/${encodeURIComponent(setId)}`} />;
}

function Flashcards({ title, cards, backHref = '/practice' }: { title: string; cards: readonly Card[]; backHref?: string }) {
  const [deck, setDeck] = useState(cards);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [missed, setMissed] = useState<Card[]>([]);
  const card = deck[index];

  function restart(next: readonly Card[]) {
    setDeck(next);
    setIndex(0);
    setRevealed(false);
    setMissed([]);
  }

  function shuffle() {
    const shuffled = [...deck];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const next = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[next]] = [shuffled[next], shuffled[index]];
    }
    restart(shuffled);
  }

  function rate(remembered: boolean) {
    if (!card) return;
    if (!remembered) setMissed([...missed, card]);
    setIndex(index + 1);
    setRevealed(false);
  }

  return (
    <Stack spacing={3} className="mx-auto w-full max-w-2xl">
      <Button component={WebLink} href={backHref} startIcon={<ArrowBackRoundedIcon />} sx={{ alignSelf: 'flex-start' }}>Quay lại</Button>
      <Typography variant="h4" fontWeight={700}>{title}</Typography>
      {!deck.length ? <Alert severity="info">Bộ từ chưa có từ vựng.</Alert> : (
        <>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Chip label={`${Math.min(index + 1, deck.length)} / ${deck.length}`} />
            <Button startIcon={<ShuffleRoundedIcon />} onClick={shuffle}>Xáo trộn</Button>
          </Stack>
          <LinearProgress variant="determinate" value={index / deck.length * 100} aria-label="Tiến độ ôn từ vựng" />
          {card ? (
            <>
              <button type="button" onClick={() => setRevealed(!revealed)} className="app-card flex min-h-60 flex-col items-center justify-center gap-3 rounded-3xl p-6 text-center">
                <Typography variant="h2" fontWeight={700} lang="ja">{card.japanese}</Typography>
                {revealed ? (
                  <>
                    <Typography color="text.secondary" lang="ja">{card.reading}</Typography>
                    <Typography variant="h6">{card.meaning}</Typography>
                    {card.example && <Typography lang="ja">{card.example}</Typography>}
                    {card.exampleMeaning && <Typography color="text.secondary">{card.exampleMeaning}</Typography>}
                  </>
                ) : <Typography color="text.secondary">Lật thẻ để xem nghĩa</Typography>}
              </button>
              <Stack direction="row" justifyContent="center"><JapaneseSpeech text={card.japanese} /></Stack>
              {revealed && <Stack direction="row" justifyContent="center" spacing={2}>
                <Button variant="outlined" onClick={() => rate(false)}>Cần ôn lại</Button>
                <Button variant="contained" onClick={() => rate(true)}>Đã nhớ</Button>
              </Stack>}
            </>
          ) : (
            <Stack spacing={2} className="app-card rounded-3xl p-6 text-center">
              <Typography variant="h5" fontWeight={700}>Đã nhớ {deck.length - missed.length} / {deck.length} từ</Typography>
              <Button variant="outlined" onClick={() => restart(cards)}>Ôn lại toàn bộ</Button>
              {missed.length > 0 && <Button variant="contained" onClick={() => restart(missed)}>Ôn lại từ chưa nhớ</Button>}
            </Stack>
          )}
        </>
      )}
    </Stack>
  );
}
