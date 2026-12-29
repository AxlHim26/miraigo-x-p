import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Alert from "@mui/material/Alert";

export default function CrudDialog({ title, onClose, onSubmit, loading, error, deleting, children }: {
  title: string;
  onClose: () => void;
  onSubmit: (data: FormData) => void;
  loading: boolean;
  error: Error | null;
  deleting?: boolean;
  children: React.ReactNode;
}) {
  return <Dialog open onClose={loading ? undefined : onClose} fullWidth maxWidth="sm"
    sx={{ "& .MuiDialog-paper": { m: { xs: 1.5, sm: 4 }, width: { xs: "calc(100% - 24px)", sm: "100%" }, maxHeight: { xs: "calc(100% - 24px)", sm: "calc(100% - 64px)" } } }}>
    <form onSubmit={event => {
      event.preventDefault();
      if (!loading) onSubmit(new FormData(event.currentTarget));
    }}>
      <DialogTitle sx={{ px: { xs: 2.5, sm: 3 } }}>{title}</DialogTitle>
      <DialogContent sx={{ px: { xs: 2.5, sm: 3 } }}>
        <div className="flex flex-col gap-5 pt-3">
          {error && <Alert severity="error">{error.message}</Alert>}
          {children}
        </div>
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2.5, sm: 3 }, pb: { xs: 2.5, sm: 3 } }}>
        <Button onClick={onClose} disabled={loading} color="inherit">Hủy</Button>
        <Button type="submit" variant="contained" disabled={loading} color={deleting ? "error" : "primary"}>
          {loading ? "Đang xử lý…" : deleting ? "Xác nhận xóa" : "Lưu thay đổi"}
        </Button>
      </DialogActions>
    </form>
  </Dialog>;
}

export const textField = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
