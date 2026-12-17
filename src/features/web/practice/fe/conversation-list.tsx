import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import * as React from "react";

import type { Conversation } from "./practice";
import { cn } from "@/features/web/styles/cn";

type ConversationListProps = {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
};

const ConversationList = React.memo(function ConversationList({
  conversations,
  activeId,
  onSelect,
  onRename,
  onDelete,
}: ConversationListProps) {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draftTitle, setDraftTitle] = React.useState("");

  const startEditing = React.useCallback((conversation: Conversation) => {
    setEditingId(conversation.id);
    setDraftTitle(conversation.title);
  }, []);

  const commitEditing = React.useCallback(
    (conversationId: string) => {
      const title = draftTitle.trim();
      if (title) {
        onRename(conversationId, title);
      }
      setEditingId(null);
    },
    [draftTitle, onRename],
  );

  const cancelEditing = React.useCallback(() => {
    setEditingId(null);
    setDraftTitle("");
  }, []);

  return (
    <Box className="flex h-full flex-col gap-4">
      <Box className="space-y-2">
        <Typography variant="caption" color="text.secondary" className="uppercase tracking-wide">
          Cũ hơn
        </Typography>
        <Box className="no-scrollbar flex-1 overflow-y-auto pr-1">
          <Stack spacing={1}>
            {conversations.map((conversation) => (
              <ConversationRow
                key={conversation.id}
                conversation={conversation}
                active={activeId === conversation.id}
                editing={editingId === conversation.id}
                draftTitle={draftTitle}
                onDraftTitleChange={setDraftTitle}
                onSelect={onSelect}
                onRename={commitEditing}
                onDelete={onDelete}
                onStartEditing={startEditing}
                onCancelEditing={cancelEditing}
              />
            ))}
          </Stack>
        </Box>
      </Box>
    </Box>
  );
});

type ConversationRowProps = {
  conversation: Conversation;
  active: boolean;
  editing: boolean;
  draftTitle: string;
  onDraftTitleChange: (value: string) => void;
  onSelect: (id: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
  onStartEditing: (conversation: Conversation) => void;
  onCancelEditing: () => void;
};

const ConversationRow = React.memo(function ConversationRow({
  conversation,
  active,
  editing,
  draftTitle,
  onDraftTitleChange,
  onSelect,
  onRename,
  onDelete,
  onStartEditing,
  onCancelEditing,
}: ConversationRowProps) {
  return (
    <Box
      onDoubleClick={() => onStartEditing(conversation)}
      className={cn(
        "flex items-center justify-between gap-2 rounded-xl px-2 py-2 text-sm transition",
        active
          ? "bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-[var(--app-active-bg)] dark:text-[var(--app-active-fg)]"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-[var(--app-muted)] dark:hover:bg-[var(--app-surface-2)] dark:hover:text-[var(--app-fg)]",
      )}
    >
      {editing ? (
        <div className="flex flex-1 items-center gap-2">
          <ChatBubbleOutlineIcon fontSize="small" />
          <input
            value={draftTitle}
            onChange={(event) => onDraftTitleChange(event.target.value)}
            onBlur={() => onRename(conversation.id)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                onRename(conversation.id);
              }
              if (event.key === "Escape") {
                onCancelEditing();
              }
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm text-slate-700 outline-none focus:border-blue-400 dark:border-[var(--app-border)] dark:bg-[var(--app-surface-2)] dark:text-[var(--app-fg)] dark:focus:border-[var(--app-active-border)]"
            autoFocus
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onSelect(conversation.id)}
          className="flex min-w-0 flex-1 appearance-none items-center gap-2 border-0 bg-transparent p-0 text-left text-inherit"
        >
          <ChatBubbleOutlineIcon fontSize="small" />
          <span className="truncate">{conversation.title}</span>
        </button>
      )}
      <div className="flex items-center gap-1">
        <IconButton size="small" onClick={() => onStartEditing(conversation)}>
          <EditIcon fontSize="inherit" />
        </IconButton>
        <IconButton size="small" onClick={() => onDelete(conversation.id)}>
          <DeleteIcon fontSize="inherit" />
        </IconButton>
      </div>
    </Box>
  );
});

export default ConversationList;
