import RecordVoiceOverIcon from "@mui/icons-material/RecordVoiceOver";
import ForumIcon from "@mui/icons-material/Forum";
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
    title: "GẦN ĐÂY",
    items: [
      { id: "create-set", label: "Tạo bộ từ mới", icon: <LayersOutlinedIcon fontSize="small" />, variant: "dashed" },
    ],
  },
  {
    id: "vocabulary-library",
    title: "Kho từ vựng",
    items: [
      { id: "vocab-n5-core", label: "Từ vựng N5", href: "/vocabulary/sets/vocab-n5-core", variant: "plain" },
      { id: "vocab-n4-core", label: "Từ vựng N4", href: "/vocabulary/sets/vocab-n4-core", variant: "plain" },
      { id: "vocab-n3-core", label: "Từ vựng N3", href: "/vocabulary/sets/vocab-n3-core", variant: "plain" },
      { id: "vocab-n2-core", label: "Từ vựng N2", href: "/vocabulary/sets/vocab-n2-core", variant: "plain" },
      { id: "vocab-n1-core", label: "Từ vựng N1", href: "/vocabulary/sets/vocab-n1-core", variant: "plain" },
      { id: "vocab-poilerpale", label: "Poilerpale", href: "/vocabulary/sets/vocab-poilerpale", variant: "plain" },
      { id: "vocab-daily-conversation", label: "Giao tiếp hằng ngày", href: "/vocabulary/sets/vocab-daily-conversation", variant: "plain" },
      { id: "vocab-travel-transport", label: "Du lịch & di chuyển", href: "/vocabulary/sets/vocab-travel-transport", variant: "plain" },
      { id: "vocab-work-office", label: "Công việc & văn phòng", href: "/vocabulary/sets/vocab-work-office", variant: "plain" },
      { id: "vocab-food-restaurant", label: "Nhà hàng & đồ ăn", href: "/vocabulary/sets/vocab-food-restaurant", variant: "plain" },
      { id: "vocab-health-medical", label: "Y tế & sức khỏe", href: "/vocabulary/sets/vocab-health-medical", variant: "plain" },
      { id: "vocab-technology-it", label: "Công nghệ & IT", href: "/vocabulary/sets/vocab-technology-it", variant: "plain" },
      { id: "vocab-business", label: "Kinh doanh", href: "/vocabulary/sets/vocab-business", variant: "plain" },
      { id: "vocab-school-campus", label: "Trường học", href: "/vocabulary/sets/vocab-school-campus", variant: "plain" },
      { id: "vocab-emotion-personality", label: "Cảm xúc & tính cách", href: "/vocabulary/sets/vocab-emotion-personality", variant: "plain" },
      { id: "vocab-specialized", label: "Từ vựng chuyên ngành", href: "/vocabulary/sets/vocab-specialized", variant: "plain" },
      { id: "sets", label: "Bộ từ của tôi", href: "/vocabulary/sets", variant: "plain" },
      { id: "community", label: "Thư viện cộng đồng", href: "/vocabulary/community", variant: "plain" },
      { id: "topics", label: "Từ vựng theo chủ đề", href: "/vocabulary/topics", variant: "plain" },
    ],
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
      { id: "conversation", label: "Hội thoại Realtime", href: "/practice/ai-dialogue", icon: <ForumIcon fontSize="small" /> },
      { id: "ai-shadowing", label: "Shadowing AI", href: "/practice/voice/shadowing", icon: <RecordVoiceOverIcon fontSize="small" /> },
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
      {
        id: "kanji-lookup",
        label: "Tra cứu",
        href: "/kanji/lookup",
        icon: <SearchIcon fontSize="small" />,
      },
      { id: "kanji-map", label: "Kanji Map", href: "/kanji/map", icon: <MapIcon fontSize="small" /> },
      { id: "kanji-handwriting", label: "Tra chữ viết tay", href: "/kanji/handwriting", icon: <SearchIcon fontSize="small" /> },
      { id: "kanji-review", label: "Ôn tập Hán tự", href: "/kanji/review", icon: <HistoryRoundedIcon fontSize="small" /> },
    ],
  },
  {
    id: "kanji-library",
    title: "Kho hán tự",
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
