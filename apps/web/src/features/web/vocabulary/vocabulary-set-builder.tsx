import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  createVocabularySet,
  updateVocabularySet,
  setsKey,
  type SetInput,
} from "@/features/vocabulary/services/vocabulary-sets-service";

type VocabularySetData = SetInput;

interface VocabularySetBuilderProps {
  open: boolean;
  onClose: () => void;
  initialData?: VocabularySetData & { id: string };
}

export default function VocabularySetBuilder({
  open,
  onClose,
  initialData,
}: VocabularySetBuilderProps) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<VocabularySetData>({
    title: initialData?.title ?? "",
    description: initialData?.description ?? "",
    level: initialData?.level ?? "N5",
    isCommunity: initialData?.isCommunity ?? false,
  });
  const save = useMutation({
    mutationFn: (data: VocabularySetData) => initialData
      ? updateVocabularySet(initialData.id, data)
      : createVocabularySet(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: setsKey });
      onClose();
    },
  });

  const isPending = save.isPending;
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const title = formData.title.trim();
    if (title && !isPending) save.mutate({ ...formData, title, description: formData.description?.trim() });
  };

  return (
    <Dialog open={open} onClose={isPending ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>{initialData ? "Chỉnh sửa bộ từ" : "Tạo bộ từ mới"}</DialogTitle>
        <DialogContent dividers className="flex flex-col gap-4">
          {save.isError && <Alert severity="error">Không thể lưu. Vui lòng thử lại.</Alert>}
          <TextField
            autoFocus
            label="Tên bộ từ"
            fullWidth
            required
            value={formData.title}
            onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
          />
          <TextField
            label="Mô tả"
            fullWidth
            multiline
            rows={2}
            value={formData.description}
            onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
          />
          <FormControl fullWidth>
            <InputLabel>Trình độ</InputLabel>
            <Select
              value={formData.level}
              label="Trình độ"
              onChange={(e) =>
                setFormData((p) => ({ ...p, level: e.target.value as VocabularySetData["level"] }))
              }
            >
              <MenuItem value="N5">N5</MenuItem>
              <MenuItem value="N4">N4</MenuItem>
              <MenuItem value="N3">N3</MenuItem>
              <MenuItem value="N2">N2</MenuItem>
              <MenuItem value="N1">N1</MenuItem>
            </Select>
          </FormControl>
          <FormControlLabel
            control={
              <Switch
                checked={formData.isCommunity ?? false}
                onChange={(e) => setFormData((p) => ({ ...p, isCommunity: e.target.checked }))}
              />
            }
            label="Chia sẻ với cộng đồng"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isPending}>
            Hủy
          </Button>
          <Button type="submit" variant="contained" disabled={isPending || !formData.title.trim()}>
            {isPending ? "Đang lưu..." : "Lưu"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
