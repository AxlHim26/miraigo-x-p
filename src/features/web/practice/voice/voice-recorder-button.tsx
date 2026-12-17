import MicIcon from "@mui/icons-material/Mic";
import StopIcon from "@mui/icons-material/Stop";
import IconButton from "@mui/material/IconButton";

interface VoiceRecorderButtonProps {
  isRecording: boolean;
  onStart: () => void;
  onStop: () => void;
  disabled?: boolean;
  size?: "small" | "medium" | "large";
}

export default function VoiceRecorderButton({
  isRecording,
  onStart,
  onStop,
  disabled = false,
  size = "large",
}: VoiceRecorderButtonProps) {
  const px = size === "large" ? 72 : size === "medium" ? 56 : 40;

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Pulse ring khi recording */}
      {isRecording && (
        <span
          className="absolute animate-ping rounded-full opacity-20"
          style={{
            width: px + 16,
            height: px + 16,
            backgroundColor: "#B23A3A",
          }}
        />
      )}

      <IconButton
        onClick={() => { if (isRecording) onStop(); else onStart(); }}
        disabled={disabled}
        aria-label={isRecording ? "Dừng thu âm" : "Bắt đầu thu âm"}
        sx={{
          width: px,
          height: px,
          background: isRecording ? "#B23A3A" : "var(--brand, var(--app-primary))",
          color: "#fff",
          boxShadow: "none",
          transition: "background-color 150ms ease",
          "&:hover": {
            background: isRecording ? "#9A3030" : "var(--brand-deep, var(--app-primary-hover))",
          },
          "&.Mui-disabled": {
            background: "var(--app-border)",
            color: "var(--app-muted)",
          },
        }}
      >
        {isRecording ? (
          <StopIcon sx={{ fontSize: px * 0.4 }} />
        ) : (
          <MicIcon sx={{ fontSize: px * 0.4 }} />
        )}
      </IconButton>
    </div>
  );
}
