import { useLayoutStore } from "@/features/web/layout/layout-store";
import AddIcon from "@mui/icons-material/Add";
import FolderOffIcon from "@mui/icons-material/FolderOff";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { listVocabularySets, setsKey } from "@/features/vocabulary/services/vocabulary-sets-service";
import WebLink from "@/features/web/components/web-link";
import EmptyState from "@/features/web/components/empty-state";

import VocabularySetBuilder from "./vocabulary-set-builder";

export default function VocabularyLibrary() {
  const [builderOpen, setBuilderOpen] = useState(false);
  const createSetOpen = useLayoutStore((state) => state.createSetOpen);
  const setCreateSetOpen = useLayoutStore((state) => state.setCreateSetOpen);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [...setsKey, "list", false],
    queryFn: ({ signal }) => listVocabularySets(false, signal),
  });

  // Ready-made sets everyone can study; they are read-only community sets.
  const { data: community } = useQuery({
    queryKey: [...setsKey, "list", true],
    queryFn: ({ signal }) => listVocabularySets(true, signal),
  });
  const samples = community?.filter((set) => set.id.startsWith("vocab-")) ?? [];

  const handleAddSet = () => {
    setBuilderOpen(true);
  };

  if (isLoading) {
    return (
      <Stack spacing={2}>
        <Typography variant="h6" fontWeight={600}>
          Bộ từ của bạn
        </Typography>
        <EmptyState
          icon={<FolderOffIcon />}
          title="Đang tải thư viện..."
          description="Vui lòng chờ trong giây lát."
        />
      </Stack>
    );
  }

  if (isError) {
    return (
      <Stack spacing={2}>
        <Typography variant="h6" fontWeight={600}>
          Bộ từ của bạn
        </Typography>
        <EmptyState
          icon={<FolderOffIcon />}
          title="Không thể tải thư viện"
          action={<Button onClick={() => void refetch()}>Thử lại</Button>}
        />
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h6" fontWeight={600}>
          Bộ từ của bạn
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={handleAddSet}>
          Tạo bộ từ mới
        </Button>
      </Stack>

      {!data || data.length === 0 ? (
        <EmptyState
          icon={<FolderOffIcon />}
          title="Chưa có nội dung nào"
          description="Tạo bộ từ mới để bắt đầu học."
        />
      ) : (
        <SetGrid sets={data} />
      )}

      {samples.length > 0 && (
        <>
          <Typography variant="h6" fontWeight={600}>
            Bộ từ mẫu
          </Typography>
          <SetGrid sets={samples} />
        </>
      )}

      {(builderOpen || createSetOpen) && <VocabularySetBuilder open onClose={() => { setBuilderOpen(false); setCreateSetOpen(false); }} />}
    </Stack>
  );
}

function SetGrid({ sets }: { sets: Awaited<ReturnType<typeof listVocabularySets>> }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" },
        gap: 2,
      }}
    >
      {sets.map((set) => (
        <Box
          key={set.id}
          component={WebLink}
          href={`/vocabulary/sets/${encodeURIComponent(set.id)}`}
          sx={{
            p: 3,
            borderRadius: 4,
            bgcolor: "var(--app-surface)",
            border: "1px solid var(--app-border)",
            cursor: "pointer",
            transition: "all 0.2s",
            "&:hover": {
              borderColor: "var(--app-primary)",
              boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
              transform: "translateY(-2px)",
            },
          }}
        >
          <Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}>
            <Typography variant="subtitle1" fontWeight={700} noWrap>
              {set.title}
            </Typography>
            {set.level && <Chip label={set.level} size="small" color="primary" variant="outlined" />}
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {set.wordCount} từ vựng
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
