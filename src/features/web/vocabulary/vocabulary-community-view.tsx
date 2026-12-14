import DownloadIcon from "@mui/icons-material/Download";
import FolderSharedIcon from "@mui/icons-material/FolderShared";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@/features/web/components/web-router";

import { copyVocabularySet, listVocabularySets, setsKey } from "@/features/vocabulary/services/vocabulary-sets-service";
import WebLink from "@/features/web/components/web-link";
import EmptyState from "@/features/web/components/empty-state";

export default function VocabularyCommunityView() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [...setsKey, "list", true],
    queryFn: ({ signal }) => listVocabularySets(true, signal),
  });

  const cloneMutation = useMutation({
    mutationFn: copyVocabularySet,
    onSuccess: (newSet) => {
      queryClient.invalidateQueries({ queryKey: setsKey });
      router.push(`/vocabulary/sets/${encodeURIComponent(newSet.id)}`);
    },
  });

  if (isLoading) return <Typography>Đang tải thư viện cộng đồng...</Typography>;
  if (isError) return <EmptyState icon={<FolderSharedIcon />} title="Không tải được thư viện cộng đồng"
    action={<Button onClick={() => void refetch()}>Thử lại</Button>} />;

  return (
    <Stack spacing={4} className="mx-auto max-w-5xl pb-10">
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h4" fontWeight={700}>
          Thư viện Cộng đồng
        </Typography>
        <Button variant="outlined" onClick={() => router.push("/vocabulary")}>
          Thư viện của tôi
        </Button>
      </Stack>

      {cloneMutation.isError && <Typography color="error">Không thể sao chép bộ từ. Vui lòng thử lại.</Typography>}
      {!data || data.length === 0 ? (
        <EmptyState
          icon={<FolderSharedIcon />}
          title="Thư viện trống"
          description="Chưa có bộ từ vựng nào được chia sẻ với cộng đồng."
        />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" },
            gap: 3,
          }}
        >
          {data.map((set) => (
            <Box
              key={set.id}
              sx={{
                p: 3,
                borderRadius: 4,
                bgcolor: "var(--app-surface)",
                border: "1px solid var(--app-border)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}>
                <Typography component={WebLink} href={`/vocabulary/sets/${encodeURIComponent(set.id)}`} variant="subtitle1" fontWeight={700}>
                  {set.title}
                </Typography>
                {set.level && (
                  <Chip label={set.level} size="small" color="primary" variant="outlined" />
                )}
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flex: 1 }}>
                {set.description || "Không có mô tả"}
              </Typography>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mt: "auto" }}
              >
                <Typography variant="caption" color="text.secondary">
                  {set.wordCount} từ vựng
                </Typography>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<DownloadIcon />}
                  onClick={() => cloneMutation.mutate(set.id)}
                  disabled={cloneMutation.isPending}
                >
                  Sao chép
                </Button>
              </Stack>
            </Box>
          ))}
        </Box>
      )}
    </Stack>
  );
}
