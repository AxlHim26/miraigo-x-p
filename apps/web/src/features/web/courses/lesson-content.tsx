"use client";

import PlayCircleRoundedIcon from "@mui/icons-material/PlayCircleRounded";
import { Asset } from "expo-asset";
import * as React from "react";

import { studyCoverImage } from "@/constants/study-artwork";

import type { CourseLesson } from "@/features/web/courses/course-tree";

const coverUrl = Asset.fromModule(studyCoverImage).uri;

const getVideoEmbedUrl = (rawUrl: string) => {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace("www.", "");

    if (host === "youtu.be") {
      const id = url.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      const watchId = url.searchParams.get("v");
      if (watchId) {
        return `https://www.youtube.com/embed/${watchId}`;
      }

      if (url.pathname.startsWith("/embed/")) {
        const id = url.pathname.replace("/embed/", "");
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    }
  } catch {
    return null;
  }

  return null;
};

const getGoogleDriveFilePreviewUrl = (rawUrl: string) => {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace("www.", "");
    if (host !== "drive.google.com" && host !== "docs.google.com") {
      return null;
    }

    const filePathMatch = url.pathname.match(/\/file\/d\/([^/]+)/);
    const fileId = filePathMatch?.[1] ?? url.searchParams.get("id");
    if (fileId) {
      return `https://drive.google.com/file/d/${fileId}/preview`;
    }
  } catch {
    return null;
  }

  return null;
};

const getGoogleDriveFolderEmbedUrl = (rawUrl: string) => {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace("www.", "");
    if (host !== "drive.google.com" && host !== "docs.google.com") {
      return null;
    }

    const folderPathMatch = url.pathname.match(/\/drive\/folders\/([^/]+)/);
    const folderId = folderPathMatch?.[1];
    if (folderId) {
      return `https://drive.google.com/embeddedfolderview?id=${folderId}#list`;
    }
  } catch {
    return null;
  }

  return null;
};

const getPdfEmbedUrl = (rawUrl: string) => {
  const value = rawUrl.trim();
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    const host = url.hostname.replace("www.", "");

    if (host === "drive.google.com" || host === "docs.google.com") {
      const filePathMatch = url.pathname.match(/\/file\/d\/([^/]+)/);
      const fileId = filePathMatch?.[1] ?? url.searchParams.get("id");
      if (fileId) {
        return `https://drive.google.com/file/d/${fileId}/preview?rm=minimal`;
      }
    }

    if (url.pathname.toLowerCase().endsWith(".pdf")) {
      return value.includes("#")
        ? `${value}&toolbar=0&navpanes=0&scrollbar=0&zoom=page-width`
        : `${value}#toolbar=0&navpanes=0&scrollbar=0&zoom=page-width`;
    }

    return `https://docs.google.com/gview?embedded=1&hl=vi&url=${encodeURIComponent(value)}`;
  } catch {
    return `https://docs.google.com/gview?embedded=1&hl=vi&url=${encodeURIComponent(value)}`;
  }
};

const getVideoPlaybackUrl = (rawValue: string) => {
  const value = rawValue.trim();
  if (!value) {
    return null;
  }

  if (/^\d+$/.test(value) || /^\/api\/v1\/videos\/\d+\/stream$/.test(value)) {
    return null;
  }

  return value;
};

type LessonVideoProps = {
  lesson: CourseLesson;
  onEnded?: () => void;
};

export const LessonVideo = React.memo(function LessonVideo({ lesson, onEnded }: LessonVideoProps) {
  const playbackUrl = React.useMemo(
    () => (lesson.videoUrl ? getVideoPlaybackUrl(lesson.videoUrl) : null),
    [lesson.videoUrl],
  );
  const embedUrl = React.useMemo(
    () => (playbackUrl ? getVideoEmbedUrl(playbackUrl) : null),
    [playbackUrl],
  );
  const driveFilePreviewUrl = React.useMemo(
    () => (playbackUrl ? getGoogleDriveFilePreviewUrl(playbackUrl) : null),
    [playbackUrl],
  );
  const driveFolderEmbedUrl = React.useMemo(
    () => (playbackUrl ? getGoogleDriveFolderEmbedUrl(playbackUrl) : null),
    [playbackUrl],
  );
  const iframeSrc = embedUrl ?? driveFilePreviewUrl ?? driveFolderEmbedUrl;
  const videoSrc = iframeSrc ? null : playbackUrl;

  return (
    <div className="overflow-hidden rounded-xl bg-black">
          {iframeSrc ? (
            <LessonEmbed key={lesson.id + ":" + iframeSrc} src={iframeSrc} title={lesson.title} />
          ) : videoSrc ? (
            <video
              key={lesson.id}
              controls
              src={videoSrc}
              onEnded={onEnded}
              poster={coverUrl}
              className="aspect-video w-full bg-black"
              disablePictureInPicture
              disableRemotePlayback
              controlsList="nodownload noplaybackrate noremoteplayback nopictureinpicture"
              playsInline
            />
          ) : (
            <div className="flex aspect-video items-center justify-center bg-[var(--app-surface-2)] text-[14px] text-slate-500">
              Bài này chưa có video
            </div>
          )}
    </div>
  );
});

function LessonEmbed({ src, title }: { src: string; title: string }) {
  const [opened, setOpened] = React.useState(false);
  const playback = new URL(src);
  if (playback.hostname === "www.youtube.com") playback.searchParams.set("autoplay", "1");
  return opened ? (
    <iframe
      title={title}
      src={playback.href}
      className="aspect-video w-full"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; web-share"
      allowFullScreen
    />
  ) : (
    <button type="button" aria-label={"Mở video " + title} onClick={() => setOpened(true)}
      className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-slate-900">
      <img src={coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <PlayCircleRoundedIcon className="relative rounded-full bg-black/55 text-white" sx={{ fontSize: 56 }} />
    </button>
  );
}

type LessonPdfProps = {
  lesson: CourseLesson;
};

export const LessonPdf = React.memo(function LessonPdf({ lesson }: LessonPdfProps) {
  const embedUrl = React.useMemo(
    () => (lesson.pdfUrl ? getPdfEmbedUrl(lesson.pdfUrl) : null),
    [lesson.pdfUrl],
  );

  if (!embedUrl) return null;
  return (
    <iframe
      key={`pdf-viewer-${lesson.id}-${embedUrl}`}
      title={`Tài liệu ${lesson.title}`}
      src={embedUrl}
      className="block h-[520px] w-full rounded-xl border border-[var(--app-border)] bg-white lg:h-[680px]"
      sandbox="allow-same-origin allow-scripts"
    />
  );
});
