import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type PointerEvent } from 'react';

import { recognizeKanji, type Point } from '@/features/kanji/services/kanji-tools-service';
import WebLink from '@/features/web/components/web-link';

const size = 300;

function pointFor(event: PointerEvent<SVGSVGElement>): Point {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
  const scale = (value: number, extent: number) => Math.round(Math.max(0, Math.min(size, value * size / extent)));
  return { x: scale(event.clientX - left, width), y: scale(event.clientY - top, height) };
}

export default function KanjiHandwriting() {
  const gesture = useRef<{ pointerId: number; stroke: Point[] } | null>(null);
  const [current, setCurrent] = useState<Point[]>([]);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const search = useMutation({ mutationFn: recognizeKanji });

  function begin(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || gesture.current || search.isPending || strokes.length >= 40) return;
    const stroke = [pointFor(event)];
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { pointerId: event.pointerId, stroke };
    search.reset();
    setCurrent(stroke);
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId || active.stroke.length >= 128) return;
    const next = pointFor(event);
    const last = active.stroke[active.stroke.length - 1];
    if (Math.hypot(last.x - next.x, last.y - next.y) < 3) return;
    active.stroke = [...active.stroke, next];
    setCurrent(active.stroke);
  }

  function finish(event: PointerEvent<SVGSVGElement>, save: boolean) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    gesture.current = null;
    setCurrent([]);
    if (save) setStrokes((previous) => [...previous, active.stroke]);
  }

  const editing = current.length > 0 || search.isPending;
  return (
    <Stack spacing={3} className="mx-auto w-full max-w-xl">
      <Typography variant="h4" fontWeight={700}>Tra chữ viết tay</Typography>
      <Typography color="text.secondary">Viết một chữ Hán bằng chuột, bút hoặc ngón tay, rồi chọn Nhận diện.</Typography>
      <Stack spacing={2} alignItems="center" className="app-card rounded-3xl p-4 sm:p-6">
        <svg viewBox="0 0 300 300" aria-label="Vùng viết chữ Hán" className="aspect-square w-full max-w-[300px] touch-none rounded-2xl border border-[var(--app-border)]"
          onPointerDown={begin} onPointerMove={move} onPointerUp={(event) => finish(event, true)}
          onPointerCancel={(event) => finish(event, false)} onLostPointerCapture={(event) => finish(event, false)}>
          <path d="M150 0V300 M0 150H300" stroke="var(--app-border)" strokeDasharray="5 5" />
          {[...strokes, current].filter((stroke) => stroke.length > 0).map((stroke, index) => (
            stroke.length === 1
              ? <circle key={index} cx={stroke[0].x} cy={stroke[0].y} r={3} fill="currentColor" />
              : <polyline key={index} points={stroke.map(({ x, y }) => `${x},${y}`).join(' ')} stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          ))}
        </svg>
        <Stack direction="row" justifyContent="center" flexWrap="wrap" gap={1}>
          <Button disabled={editing || !strokes.length} onClick={() => { search.reset(); setStrokes(strokes.slice(0, -1)); }}>Hoàn tác</Button>
          <Button disabled={editing || !strokes.length} onClick={() => { search.reset(); setStrokes([]); }}>Xóa nét</Button>
          <Button variant="contained" disabled={editing || !strokes.length} onClick={() => search.mutate(strokes)}>
            {search.isPending ? 'Đang nhận diện…' : 'Nhận diện'}
          </Button>
        </Stack>
      </Stack>
      {search.isError && <Alert severity="error">Dịch vụ nhận diện chưa phản hồi. Vui lòng thử lại.</Alert>}
      {search.isSuccess && <Stack spacing={1}>
        <Typography variant="h6">{search.data.length ? 'Kết quả' : 'Chưa nhận diện được chữ'}</Typography>
        <Stack direction="row" gap={1} flexWrap="wrap">
          {search.data.map((glyph) => <Button component={WebLink} href={`/kanji/character/${encodeURIComponent(glyph)}`} key={glyph} variant="outlined" lang="ja">{glyph}</Button>)}
        </Stack>
      </Stack>}
    </Stack>
  );
}
