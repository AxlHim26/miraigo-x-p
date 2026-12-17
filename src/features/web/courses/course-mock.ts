import type { Course } from '@/features/courses/services/course-service';

/**
 * TEMPORARY preview data: shown only while the server returns no courses, so the course pages can be
 * reviewed. Delete this file and its use in use-course-tree-data.ts once real courses exist.
 */
const SECTION_TYPES = ['VOCABULARY', 'GRAMMAR', 'KANJI', 'READING', 'LISTENING'] as const;
const SECTION_TITLES: Record<(typeof SECTION_TYPES)[number], string> = {
  VOCABULARY: 'Từ vựng',
  GRAMMAR: 'Ngữ pháp',
  KANJI: 'Hán tự',
  READING: 'Đọc hiểu',
  LISTENING: 'Nghe hiểu',
};

const plan: { name: string; description: string; chapters: [string, string][] }[] = [
  {
    name: 'Tiếng Nhật N5 cho người mới bắt đầu',
    description: 'Bảng chữ cái, chào hỏi, số đếm và những mẫu câu đầu tiên để giao tiếp hằng ngày.',
    chapters: [
      ['Chào hỏi và giới thiệu', 'はじめまして・わたしは〜です'],
      ['Số đếm và thời gian', 'いくら・なんじ・〜から〜まで'],
      ['Gia đình và bạn bè', 'かぞく・ともだち・〜の〜'],
      ['Mua sắm', 'これ・それ・あれ・〜をください'],
      ['Một ngày của tôi', 'động từ ます・〜に行きます'],
    ],
  },
  {
    name: 'Tiếng Nhật N4 · Sơ cấp',
    description: 'Thể て, thể ない, so sánh, kinh nghiệm và cách nói lịch sự cho tình huống công việc.',
    chapters: [
      ['Thể て và yêu cầu', '〜てください・〜てもいいです'],
      ['Kinh nghiệm', '〜たことがあります'],
      ['So sánh', '〜より〜のほうが'],
      ['Dự định', '〜つもりです・〜予定です'],
    ],
  },
  {
    name: 'Tiếng Nhật N3 · Trung cấp',
    description: 'Đọc bài báo ngắn, nghe hội thoại tự nhiên và dùng ngữ pháp trung cấp chính xác.',
    chapters: [
      ['Bị động và sai khiến', '〜られる・〜させる'],
      ['Phỏng đoán', '〜らしい・〜ようだ・〜みたい'],
      ['Điều kiện', '〜ば・〜たら・〜なら'],
    ],
  },
];

// Public sample clips, so the lesson player has something to play.
const SAMPLE_VIDEOS = [
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4',
];

let nextId = 90_000;
const id = () => (nextId += 1);

export const MOCK_COURSES: Course[] = plan.map((course) => ({
  id: id(),
  name: course.name,
  description: course.description,
  thumbnailUrl: null,
  chapters: course.chapters.map(([title, description], chapterIndex) => ({
    id: id(),
    title: `Bài ${chapterIndex + 1}. ${title}`,
    description,
    chapterOrder: chapterIndex + 1,
    sections: SECTION_TYPES.map((type, sectionIndex) => ({
      id: id(),
      title: SECTION_TITLES[type],
      type,
      status: 'ACTIVE' as const,
      sectionOrder: sectionIndex + 1,
      lessons: Array.from({ length: 2 + ((chapterIndex + sectionIndex) % 3) }, (_, lessonIndex) => ({
        id: id(),
        title: `${SECTION_TITLES[type]} ${lessonIndex + 1}: ${title}`,
        videoUrl: SAMPLE_VIDEOS[(chapterIndex + sectionIndex + lessonIndex) % SAMPLE_VIDEOS.length]!,
        pdfUrl: null,
        lessonOrder: lessonIndex + 1,
      })),
    })),
  })),
}));
