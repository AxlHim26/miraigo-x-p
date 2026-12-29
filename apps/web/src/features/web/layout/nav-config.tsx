import RecordVoiceOverIcon from "@mui/icons-material/RecordVoiceOver";
import SubtitlesIcon from "@mui/icons-material/Subtitles";
import MicIcon from "@mui/icons-material/Mic";
import StyleIcon from "@mui/icons-material/Style";
import GraphicEqIcon from "@mui/icons-material/GraphicEq";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import PsychologyIcon from "@mui/icons-material/Psychology";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import GridViewIcon from "@mui/icons-material/GridView";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import LibraryBooksIcon from "@mui/icons-material/LibraryBooks";
import MapIcon from "@mui/icons-material/Map";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import SchoolIcon from "@mui/icons-material/School";
import SearchIcon from "@mui/icons-material/Search";

import { grammarLevels } from "@/features/grammar/data/catalog";
import type { NavSection, TopTab } from "@/features/web/layout/navigation";

export const topTabs: TopTab[] = [
  {
    id: "vocabulary",
    label: "Từ Vựng",
    href: "/vocabulary",
    icon: <LibraryBooksIcon fontSize="small" />,
  },
  {
    id: "grammar",
    label: "Ngữ Pháp",
    href: "/grammar",
    icon: <MenuBookIcon fontSize="small" />,
  },
  {
    id: "kanji-map",
    label: "Hán Tự",
    href: "/kanji-map",
    icon: <MapIcon fontSize="small" />,
  },
  {
    id: "courses",
    label: "Khoá Học",
    href: "/courses",
    icon: <SchoolIcon fontSize="small" />,
  },
  {
    id: "practice",
    label: "Luyện Tập",
    href: "/practice/chat",
    icon: <AutoAwesomeIcon fontSize="small" />,
  },
];

export const grammarSidebarSections: NavSection[] = [
  {
    id: "overview",
    items: [
      {
        id: "home",
        label: "Trang chủ",
        href: "/grammar",
        icon: <GridViewIcon fontSize="small" />,
      },
      {
        id: "search",
        label: "Tìm kiếm",
        icon: <SearchIcon fontSize="small" />,
        badge: "(Ctrl + K)",
        variant: "plain",
      },
    ],
  },
  {
    id: "courses",
    title: "Giáo trình",
    items: grammarLevels.map((level) => ({
      id: level.id,
      label: level.title,
      href: `/grammar/${level.id}`,
      variant: "plain",
    })),
  },
];

export const vocabularySidebarSections: NavSection[] = [
  {
    id: "overview",
    items: [
      { id: "home", label: "Trang chủ", href: "/vocabulary", icon: <GridViewIcon fontSize="small" /> },
      { id: "search", label: "Tìm kiếm", icon: <SearchIcon fontSize="small" />, badge: "(Ctrl + K)", variant: "plain" },
      { id: "review", label: "Cần ôn tập", href: "/vocabulary/review", icon: <PsychologyIcon fontSize="small" />, variant: "plain" },
    ],
  },
  {
    id: "recent",
    title: "Gần đây",
    items: [
      { id: "create-set", label: "Tạo bộ từ mới", icon: <LayersOutlinedIcon fontSize="small" />, variant: "dashed" },
    ],
  },
  {
    id: "vocabulary-library",
    title: "Kho từ vựng",
    items: (["n5", "n4", "n3", "n2", "n1"] as const).map((level) => ({
      id: `vocab-${level}-core`,
      label: `Từ vựng ${level.toUpperCase()}`,
      href: `/vocabulary/sets/vocab-${level}-core`,
      variant: "plain" as const,
    })),
  },
];

export const practiceSidebarSections: NavSection[] = [
  {
    id: "practice",
    title: "Khu vực luyện tập",
    items: [
      { id: "practice-reading", label: "Luyện đọc", href: "/practice/reading", icon: <MenuBookIcon fontSize="small" /> },
      { id: "practice-listening", label: "Luyện nghe", href: "/practice/listening", icon: <GraphicEqIcon fontSize="small" /> },
      { id: "flashcard", label: "Flashcard", href: "/practice/flashcard", icon: <StyleIcon fontSize="small" /> },
      { id: "jlpt", label: "Luyện thi JLPT", href: "/practice/jlpt", icon: <AutoAwesomeIcon fontSize="small" /> },
    ],
  },
  {
    id: "ai-voice",
    title: "AI Voice",
    items: [
      { id: "chat", label: "Trò chuyện AI", href: "/practice/chat", icon: <AutoAwesomeIcon fontSize="small" /> },
      { id: "pronunciation", label: "Luyện phát âm", href: "/practice/voice/pronunciation", icon: <MicIcon fontSize="small" /> },
      { id: "transcribe", label: "Gỡ băng AI", href: "/practice/voice/transcribe", icon: <SubtitlesIcon fontSize="small" /> },
      { id: "ai-shadowing", label: "Shadowing AI", href: "/practice/voice/shadowing", icon: <RecordVoiceOverIcon fontSize="small" /> },
      { id: "youtube-shadowing", label: "Shadowing YouTube", href: "/videos", icon: <SubtitlesIcon fontSize="small" /> },
    ],
  },
];

export const coursesSidebarSections: NavSection[] = [
  {
    id: "overview",
    items: [
      {
        id: "home",
        label: "Trang chủ",
        href: "/courses",
        icon: <GridViewIcon fontSize="small" />,
      },
      {
        id: "search",
        label: "Tìm kiếm",
        icon: <SearchIcon fontSize="small" />,
        badge: "Ctrl + K",
      },
      {
        id: "continue-learning",
        label: "Tiếp tục xem",
        icon: <HistoryRoundedIcon fontSize="small" />,
        variant: "plain",
      },
    ],
  },
];

export const kanjiSidebarSections: NavSection[] = [
  {
    id: "overview",
    items: [
      {
        id: "home",
        label: "Lộ trình",
        href: "/kanji-map",
        icon: <GridViewIcon fontSize="small" />,
      },
      { id: "kanji-map", label: "Kanji Map", href: "/kanji/map", icon: <MapIcon fontSize="small" /> },
      { id: "kanji-handwriting", label: "Tra chữ viết tay", href: "/kanji/handwriting", icon: <SearchIcon fontSize="small" /> },
      { id: "kanji-review", label: "Ôn tập Hán tự", href: "/kanji/review", icon: <HistoryRoundedIcon fontSize="small" /> },
    ],
  },
  {
    id: "kanji-library",
    title: "Kho Hán tự",
    items: [
      {
        id: "kanji-n5",
        label: "Hán tự N5",
        href: "/kanji/n5",
        variant: "plain",
      },
      {
        id: "kanji-n4",
        label: "Hán tự N4",
        href: "/kanji/n4",
        variant: "plain",
      },
      {
        id: "kanji-n3",
        label: "Hán tự N3",
        href: "/kanji/n3",
        variant: "plain",
      },
      {
        id: "kanji-n2",
        label: "Hán tự N2",
        href: "/kanji/n2",
        variant: "plain",
      },
      {
        id: "kanji-n1",
        label: "Hán tự N1",
        href: "/kanji/n1",
        variant: "plain",
      },
    ],
  },
];
