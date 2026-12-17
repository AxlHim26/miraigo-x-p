import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import Button from '@mui/material/Button';
import CardActionArea from '@mui/material/CardActionArea';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
import Pagination from '@mui/material/Pagination';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { allKanji, kanjiLevels, type KanjiLevel } from '@/features/kanji/data/catalog';
import WebLink from '@/features/web/components/web-link';

const pageSize = 24;
const normalize = (text: string) => text.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase().replaceAll('đ', 'd');
const searchable = allKanji.map((item) => ({ ...item, text: normalize([...item.row, item.level].join(' ')) }));

export default function KanjiBrowser({ level }: { level?: KanjiLevel }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<(typeof allKanji)[number]>();
  const term = normalize(search.trim());
  const matches = searchable.filter((item) => (!level || item.level === level) && item.text.includes(term));
  const results = matches.slice((page - 1) * pageSize, page * pageSize);

  return (
    <Stack spacing={3} className="mx-auto w-full max-w-5xl">
      <Stack spacing={1}>
        <Typography variant="h4" fontWeight={700}>{level ? `Hán tự ${level}` : 'Tra cứu Hán tự'}</Typography>
        <Stack direction="row" flexWrap="wrap" gap={1}>
          <Button component={WebLink} href="/kanji/lookup" variant={level ? 'text' : 'contained'}>Tất cả</Button>
          {kanjiLevels.map((item) => (
            <Button component={WebLink} key={item} href={`/kanji/${item.toLowerCase()}`} variant={level === item ? 'contained' : 'text'}>{item}</Button>
          ))}
          <Button component={WebLink} href="/kanji/handwriting">Tra bằng chữ viết tay</Button>
        </Stack>
      </Stack>
      <TextField
        label="Tìm chữ Hán, cách đọc hoặc nghĩa"
        size="small"
        value={search}
        onChange={(event) => { setSearch(event.target.value); setPage(1); }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> } }}
      />
      <Typography color="text.secondary">{matches.length} chữ Hán</Typography>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {results.map((item) => {
          const [glyph, meaning, , , , , sinoVietnamese] = item.row;
          return (
            <CardActionArea key={`${item.level}/${glyph}`} className="app-card h-full rounded-2xl p-4" onClick={() => setSelected(item)}>
              <Typography lang="ja" variant="h4" fontWeight={700} sx={{ fontSize: 34 }}>{glyph}</Typography>
              <Typography variant="subtitle2">{sinoVietnamese || meaning}</Typography>
              {sinoVietnamese && <Typography variant="body2" color="text.secondary">{meaning}</Typography>}
            </CardActionArea>
          );
        })}
      </div>
      {results.length === 0 && <Typography>Không tìm thấy chữ Hán phù hợp.</Typography>}
      {matches.length > pageSize && (
        <Pagination count={Math.ceil(matches.length / pageSize)} page={page} onChange={(_, next) => setPage(next)} color="primary" />
      )}
      {selected && <KanjiDetails item={selected} close={() => setSelected(undefined)} />}
    </Stack>
  );
}

function KanjiDetails({ item: { level, row }, close }: { item: (typeof allKanji)[number]; close: () => void }) {
  const [glyph, meaning, on, kun, strokes, radical, sinoVietnamese] = row;
  const encoded = encodeURIComponent(glyph);

  return (
    <Dialog open onClose={close} fullWidth maxWidth="xs">
      <DialogTitle>{glyph} · {sinoVietnamese || level}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={1}>
          <Typography>{level} · {meaning}</Typography>
          {on && <Typography>Âm On <span lang="ja">{on}</span></Typography>}
          {kun && <Typography>Âm Kun <span lang="ja">{kun}</span></Typography>}
          {radical && <Typography>Bộ thủ <span lang="ja">{radical}</span></Typography>}
          <Typography>{strokes} nét</Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button component={WebLink} href={`/kanji/character/${encoded}`}>Chi tiết</Button>
        <Button component={WebLink} href={`/kanji/map?glyph=${encoded}`} variant="contained">Kanji Map</Button>
      </DialogActions>
    </Dialog>
  );
}
