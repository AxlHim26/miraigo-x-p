import Alert from "@mui/material/Alert";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  createVocabularySetWord,
  updateVocabularySetWord,
  setsKey,
  type WordInput,
} from "@/features/vocabulary/services/vocabulary-sets-service";

type VocabularyWordData = WordInput;

interface VocabularyWordBuilderProps {
  open: boolean;
  onClose: () => void;
  setId: string;
  initialData?: VocabularyWordData & { id: string };
}

export default function VocabularyWordBuilder({
  open,
  onClose,
  setId,
  initialData,
}: VocabularyWordBuilderProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<VocabularyWordData>({
    japanese: initialData?.japanese ?? "",
    reading: initialData?.reading ?? "",
    meaning: initialData?.meaning ?? "",
    example: initialData?.example ?? "",
    exampleMeaning: initialData?.exampleMeaning ?? "",
  });
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [lookupError, setLookupError] = useState<string>();
  const save = useMutation({
    mutationFn: (data: VocabularyWordData) => initialData
      ? updateVocabularySetWord(setId, initialData.id, data)
      : createVocabularySetWord(setId, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: setsKey });
      onClose();
    },
  });
  const isPending = save.isPending;

  const handleAutoFill = async () => {
    if (!formData.japanese.trim()) return;

    const word = formData.japanese.trim();
    setLookupError(undefined);
    setIsAutoFilling(true);
    try {
      const res = await fetch(`/api/dictionary?word=${encodeURIComponent(word)}`);
      if (!res.ok) throw new Error("Lookup failed");
      const { items } = await res.json();
      const item = items?.find((entry: { word: string; reading: string }) => entry.word === word || entry.reading === word);
      if (!item) {
        setLookupError("Không tìm thấy từ khớp trong Jisho.");
        return;
      }
      setFormData((current) => current.japanese.trim() === word ? {
        ...current,
        reading: item.reading || current.reading,
        meaning: current.meaning || item.meaning,
      } : current);
    } catch {
      setLookupError("Không tra cứu được Jisho. Bạn vẫn có thể nhập thủ công.");
    } finally {
      setIsAutoFilling(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const japanese = formData.japanese.trim();
    const reading = formData.reading.trim();
    const meaning = formData.meaning.trim();
    if (isPending || !japanese || !reading || !meaning) return;
    save.mutate({
      japanese, reading, meaning,
      example: formData.example?.trim(),
      exampleMeaning: formData.exampleMeaning?.trim(),
    });
  };

  return (
    <Dialog open={open} onClose={isPending ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>{initialData ? "Chỉnh sửa từ vựng" : "Thêm từ vựng mới"}</DialogTitle>
        <DialogContent dividers className="flex flex-col gap-4">
          {save.isError && <Alert severity="error">Không thể lưu. Vui lòng thử lại.</Alert>}
          {lookupError && <Alert severity="info">{lookupError}</Alert>}
          <TextField
            autoFocus
            label="Từ tiếng Nhật (Kanji/Kana)"
            fullWidth
            required
            value={formData.japanese}
            onChange={(e) => setFormData((p) => ({ ...p, japanese: e.target.value }))}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <Tooltip title="Tự động điền qua Jisho">
                    <span>
                      <IconButton
                        aria-label="Tự động điền qua Jisho"
                        onClick={handleAutoFill}
                        disabled={isAutoFilling || !formData.japanese.trim()}
                        color="primary"
                      >
                        {isAutoFilling ? <CircularProgress size={24} /> : <AutoFixHighIcon />}
                      </IconButton>
                    </span>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Cách đọc (Hiragana/Katakana)"
            fullWidth
            required
            value={formData.reading}
            onChange={(e) => setFormData((p) => ({ ...p, reading: e.target.value }))}
          />
          <TextField
            label="Nghĩa"
            fullWidth
            required
            value={formData.meaning}
            onChange={(e) => setFormData((p) => ({ ...p, meaning: e.target.value }))}
          />
          <TextField
            label="Câu ví dụ (Tiếng Nhật)"
            fullWidth
            multiline
            rows={2}
            value={formData.example}
            onChange={(e) => setFormData((p) => ({ ...p, example: e.target.value }))}
          />
          <TextField
            label="Nghĩa câu ví dụ"
            fullWidth
            multiline
            rows={2}
            value={formData.exampleMeaning}
            onChange={(e) => setFormData((p) => ({ ...p, exampleMeaning: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isPending}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={
              isPending ||
              !formData.japanese.trim() ||
              !formData.reading.trim() ||
              !formData.meaning.trim()
            }
          >
            {isPending ? "Đang lưu..." : "Lưu"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
