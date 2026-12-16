import { listeningQuestions, type ListeningQuestion } from '@/features/practice/data/listening-data';

export type ListeningLevel = ListeningQuestion['level'];
export type ListeningLine = ListeningQuestion & { reading?: string };
type ListeningWord = { term: string; reading: string; meaning: string };
export type ListeningLesson = {
  id: string;
  title: string;
  level: ListeningLevel;
  topic: string;
  description: string;
  lines: readonly ListeningLine[];
  words: readonly ListeningWord[];
};

export const listeningLevels = ['N5', 'N4', 'N3'] as const;

const existingLines = new Map(listeningQuestions.map((line) => [line.id, line]));

function lineById(id: number): ListeningLine {
  const line = existingLines.get(id);
  if (!line) throw new Error(`Missing listening line ${id}`);
  return line;
}

const line = (
  level: ListeningLevel, id: number, japanese: string, reading: string, meaning: string, distractors: ListeningQuestion['distractors'],
): ListeningLine => ({ id, level, japanese, speakText: japanese, reading, meaning, distractors });
const n5 = (id: number, japanese: string, reading: string, meaning: string, distractors: ListeningQuestion['distractors']) =>
  line('N5', id, japanese, reading, meaning, distractors);
const n4 = (id: number, japanese: string, reading: string, meaning: string, distractors: ListeningQuestion['distractors']) =>
  line('N4', id, japanese, reading, meaning, distractors);
const n3 = (id: number, japanese: string, reading: string, meaning: string, distractors: ListeningQuestion['distractors']) =>
  line('N3', id, japanese, reading, meaning, distractors);

export const listeningLessons: readonly ListeningLesson[] = [
  {
    id: 'chao-hoi', title: 'Chào hỏi', level: 'N5', topic: 'Giao tiếp',
    description: 'Nghe và nhận ra những lời chào thường dùng vào các thời điểm trong ngày.',
    lines: [
      lineById(1),
      n5(13, 'こんにちは。', 'こんにちは', 'Xin chào.', ['Chúc ngủ ngon.', 'Tạm biệt.', 'Chào buổi sáng.']),
      n5(14, 'こんばんは。', 'こんばんは', 'Chào buổi tối.', ['Cảm ơn.', 'Xin lỗi.', 'Chào buổi sáng.']),
    ],
    words: [
      { term: 'おはようございます', reading: 'おはようございます', meaning: 'Chào buổi sáng' },
      { term: 'こんにちは', reading: 'こんにちは', meaning: 'Xin chào' },
      { term: 'こんばんは', reading: 'こんばんは', meaning: 'Chào buổi tối' },
    ],
  },
  {
    id: 'hoc-tieng-nhat', title: 'Học tiếng Nhật', level: 'N5', topic: 'Trường học',
    description: 'Luyện nghe lời giới thiệu về việc học, quốc tịch và một số nghề nghiệp đơn giản.',
    lines: [
      lineById(4), lineById(5),
      n5(15, '私は学生です。', 'わたしはがくせいです', 'Tôi là học sinh.', ['Tôi là giáo viên.', 'Tôi là nhân viên công ty.', 'Tôi là người Nhật.']),
      n5(16, '私は先生です。', 'わたしはせんせいです', 'Tôi là giáo viên.', ['Tôi là sinh viên.', 'Tôi là bác sĩ.', 'Tôi là nhân viên công ty.']),
    ],
    words: [
      { term: '日本語', reading: 'にほんご', meaning: 'Tiếng Nhật' },
      { term: '学生', reading: 'がくせい', meaning: 'Học sinh, sinh viên' },
      { term: '先生', reading: 'せんせい', meaning: 'Giáo viên' },
    ],
  },
  {
    id: 'gioi-thieu', title: 'Giới thiệu bản thân', level: 'N5', topic: 'Giao tiếp',
    description: 'Nghe một đoạn tự giới thiệu về tên, quê quán, nghề nghiệp và sở thích.',
    lines: [
      n5(17, '初めまして。', 'はじめまして', 'Rất vui được gặp bạn.', ['Chúc ngủ ngon.', 'Bạn khỏe không?', 'Tạm biệt.']),
      n5(18, '私は田中です。', 'わたしはたなかです', 'Tôi là Tanaka.', ['Tôi là Yamada.', 'Tôi là giáo viên.', 'Tôi đến từ Nhật Bản.']),
      n5(19, '日本の出身です。', 'にほんのしゅっしんです', 'Tôi đến từ Nhật Bản.', ['Tôi đang ở Nhật Bản.', 'Tôi đến từ Việt Nam.', 'Tôi học tiếng Nhật.']),
      n5(20, '会社員です。', 'かいしゃいんです', 'Tôi là nhân viên công ty.', ['Tôi là học sinh.', 'Tôi là giáo viên.', 'Tôi là bác sĩ.']),
      n5(21, '趣味は映画を見ることです。', 'しゅみはえいがをみることです', 'Sở thích của tôi là xem phim.', ['Tôi thích nghe nhạc.', 'Tôi thích đọc sách.', 'Tôi thích đi du lịch.']),
    ],
    words: [
      { term: '出身', reading: 'しゅっしん', meaning: 'Quê quán, xuất thân' },
      { term: '会社員', reading: 'かいしゃいん', meaning: 'Nhân viên công ty' },
      { term: '趣味', reading: 'しゅみ', meaning: 'Sở thích' },
      { term: '映画', reading: 'えいが', meaning: 'Phim' },
    ],
  },
  {
    id: 'mua-sam', title: 'Mua sắm và hỏi đường', level: 'N5', topic: 'Đời sống',
    description: 'Luyện nghe những câu hỏi về giá tiền và vị trí khi ra ngoài.',
    lines: [
      lineById(2), lineById(3),
      n5(22, 'カードで払えますか。', 'カードではらえますか', 'Tôi có thể trả bằng thẻ không?', ['Cửa hàng mở đến mấy giờ?', 'Cái này giá bao nhiêu?', 'Tôi có thể thử cái này không?']),
    ],
    words: [
      { term: 'いくら', reading: 'いくら', meaning: 'Bao nhiêu tiền' },
      { term: 'トイレ', reading: 'トイレ', meaning: 'Nhà vệ sinh' },
      { term: '払う', reading: 'はらう', meaning: 'Trả tiền' },
    ],
  },
  {
    id: 'hoi-ga', title: 'Hỏi đường đến ga', level: 'N4', topic: 'Đời sống',
    description: 'Nhận ra cách hỏi đường và cách nhờ người đối diện nói chậm hơn.',
    lines: [lineById(6), lineById(7)],
    words: [
      { term: '駅', reading: 'えき', meaning: 'Nhà ga' },
      { term: 'ゆっくり', reading: 'ゆっくり', meaning: 'Chậm rãi' },
      { term: 'どうやって', reading: 'どうやって', meaning: 'Bằng cách nào' },
    ],
  },
  {
    id: 'doi-thoai-n4', title: 'Câu chuyện thường ngày', level: 'N4', topic: 'Trường học',
    description: 'Nghe các câu kể về bài tập và những điều nghe được về ngày mai.',
    lines: [lineById(8), lineById(9)],
    words: [
      { term: '宿題', reading: 'しゅくだい', meaning: 'Bài tập về nhà' },
      { term: '忘れる', reading: 'わすれる', meaning: 'Quên' },
      { term: '天気', reading: 'てんき', meaning: 'Thời tiết' },
    ],
  },
  {
    id: 'doi-thoai-n3', title: 'Cuộc sống ở Tokyo', level: 'N3', topic: 'Giao tiếp',
    description: 'Nghe câu dài về mục đích, dự báo thời tiết và cảm nhận khi xem phim.',
    lines: [lineById(10), lineById(11), lineById(12)],
    words: [
      { term: '天気予報', reading: 'てんきよほう', meaning: 'Dự báo thời tiết' },
      { term: '東京', reading: 'とうきょう', meaning: 'Tokyo' },
      { term: '面白い', reading: 'おもしろい', meaning: 'Thú vị' },
    ],
  },
  {
    id: 'gio-giac', title: 'Giờ giấc và ngày tháng', level: 'N5', topic: 'Đời sống',
    description: 'Nghe cách nói giờ, thứ trong tuần và ngày sinh nhật.',
    lines: [
      n5(23, '今、三時です。', 'いま、さんじです', 'Bây giờ là 3 giờ.', ['Bây giờ là 5 giờ.', 'Ba giờ nữa tôi sẽ đến.', 'Hôm qua là 3 giờ.']),
      n5(24, '七時に起きます。', 'しちじにおきます', 'Tôi thức dậy lúc 7 giờ.', ['Tôi đi ngủ lúc 7 giờ.', 'Tôi đến trường lúc 7 giờ.', 'Tôi ăn sáng lúc 7 giờ.']),
      n5(25, '今日は月曜日です。', 'きょうはげつようびです', 'Hôm nay là thứ Hai.', ['Hôm nay là thứ Ba.', 'Ngày mai là thứ Hai.', 'Hôm qua là Chủ nhật.']),
      n5(26, '誕生日は五月十日です。', 'たんじょうびはごがつとおかです', 'Sinh nhật tôi là ngày 10 tháng 5.', ['Sinh nhật tôi là ngày 5 tháng 10.', 'Sinh nhật tôi là ngày 15 tháng 5.', 'Tôi sinh ra ở Tokyo.']),
    ],
    words: [
      { term: '時', reading: 'じ', meaning: 'Giờ' },
      { term: '起きる', reading: 'おきる', meaning: 'Thức dậy' },
      { term: '月曜日', reading: 'げつようび', meaning: 'Thứ Hai' },
      { term: '誕生日', reading: 'たんじょうび', meaning: 'Sinh nhật' },
    ],
  },
  {
    id: 'nha-hang', title: 'Ở nhà hàng', level: 'N5', topic: 'Đời sống',
    description: 'Nghe những câu thường dùng khi gọi món và thanh toán.',
    lines: [
      n5(27, 'メニューをください。', 'メニューをください', 'Cho tôi xem thực đơn.', ['Cho tôi hóa đơn.', 'Cho tôi một cốc nước.', 'Tôi muốn đặt bàn.']),
      n5(28, 'ラーメンを一つお願いします。', 'ラーメンをひとつおねがいします', 'Cho tôi một tô ramen.', ['Cho tôi hai tô ramen.', 'Tôi không ăn ramen.', 'Ramen ở đây ngon lắm.']),
      n5(29, '水をもう一杯ください。', 'みずをもういっぱいください', 'Cho tôi thêm một cốc nước.', ['Cho tôi một chai nước.', 'Tôi không uống nước.', 'Nước ở đâu vậy?']),
      n5(30, 'お会計をお願いします。', 'おかいけいをおねがいします', 'Cho tôi tính tiền.', ['Cho tôi xem thực đơn.', 'Cửa hàng đóng cửa rồi.', 'Tôi quên mang ví.']),
    ],
    words: [
      { term: 'メニュー', reading: 'メニュー', meaning: 'Thực đơn' },
      { term: '一つ', reading: 'ひとつ', meaning: 'Một cái' },
      { term: '水', reading: 'みず', meaning: 'Nước' },
      { term: 'お会計', reading: 'おかいけい', meaning: 'Thanh toán, tính tiền' },
    ],
  },
  {
    id: 'di-lai', title: 'Du lịch và đi lại', level: 'N4', topic: 'Đời sống',
    description: 'Nghe cách hỏi giờ tàu, mua vé và nhờ giữ hành lý.',
    lines: [
      n4(31, '次の電車は何時に出ますか。', 'つぎのでんしゃはなんじにでますか', 'Chuyến tàu tiếp theo mấy giờ khởi hành?', ['Tàu này đi đâu?', 'Ga tiếp theo là ga nào?', 'Tàu đến lúc mấy giờ?']),
      n4(32, '新幹線のチケットを二枚買いたいんですが。', 'しんかんせんのチケットをにまいかいたいんですが', 'Tôi muốn mua hai vé Shinkansen.', ['Tôi muốn đổi vé Shinkansen.', 'Tôi muốn mua một vé tàu thường.', 'Tôi đã làm mất vé Shinkansen.']),
      n4(33, '新宿駅で乗り換えてください。', 'しんじゅくえきでのりかえてください', 'Hãy đổi tàu ở ga Shinjuku.', ['Hãy xuống tàu ở ga Shinjuku.', 'Hãy đợi tôi ở ga Shinjuku.', 'Tàu đi qua ga Shinjuku.']),
      n4(34, '荷物を預かってもらえますか。', 'にもつをあずかってもらえますか', 'Bạn có thể giữ hành lý giúp tôi không?', ['Bạn có thể mang hành lý lên tàu giúp tôi không?', 'Hành lý của tôi bị mất rồi.', 'Bạn có thể chụp ảnh giúp tôi không?']),
    ],
    words: [
      { term: '新幹線', reading: 'しんかんせん', meaning: 'Tàu cao tốc Shinkansen' },
      { term: '乗り換える', reading: 'のりかえる', meaning: 'Đổi tàu, chuyển tuyến' },
      { term: '荷物', reading: 'にもつ', meaning: 'Hành lý' },
      { term: '預かる', reading: 'あずかる', meaning: 'Giữ hộ' },
    ],
  },
  {
    id: 'suc-khoe', title: 'Sức khỏe và bệnh viện', level: 'N4', topic: 'Đời sống',
    description: 'Nghe cách nói về triệu chứng, xin nghỉ và lời dặn của bác sĩ.',
    lines: [
      n4(35, '昨日から頭が痛いんです。', 'きのうからあたまがいたいんです', 'Từ hôm qua tôi bị đau đầu.', ['Từ hôm qua tôi bị đau bụng.', 'Hôm qua tôi đã đi bệnh viện.', 'Tôi bị đau đầu từ sáng nay.']),
      n4(36, '熱があるので、今日は会社を休みます。', 'ねつがあるので、きょうはかいしゃをやすみます', 'Vì bị sốt nên hôm nay tôi nghỉ làm.', ['Vì bị sốt nên tôi đi làm muộn.', 'Hôm nay công ty nghỉ.', 'Dù bị sốt nhưng hôm nay tôi vẫn đi làm.']),
      n4(37, '薬を飲んで、ゆっくり休んでください。', 'くすりをのんで、ゆっくりやすんでください', 'Hãy uống thuốc và nghỉ ngơi thật kỹ.', ['Hãy uống thuốc rồi đi làm.', 'Hãy đến bệnh viện ngay.', 'Hãy nghỉ ngơi, không cần uống thuốc.']),
      n4(38, '予約は何時ですか。', 'よやくはなんじですか', 'Lịch hẹn lúc mấy giờ?', ['Bạn đã đặt lịch chưa?', 'Bệnh viện mở cửa lúc mấy giờ?', 'Khi nào tôi có thể về?']),
    ],
    words: [
      { term: '頭', reading: 'あたま', meaning: 'Đầu' },
      { term: '熱', reading: 'ねつ', meaning: 'Sốt, nhiệt độ' },
      { term: '薬', reading: 'くすり', meaning: 'Thuốc' },
      { term: '予約', reading: 'よやく', meaning: 'Đặt hẹn, đặt trước' },
    ],
  },
  {
    id: 'cong-viec', title: 'Chuyện công việc', level: 'N3', topic: 'Giao tiếp',
    description: 'Nghe những câu lịch sự dùng trong công việc: nhờ vả, thông báo thay đổi lịch và báo cáo doanh thu.',
    lines: [
      n3(39, '会議の資料を明日までに送っていただけませんか。', 'かいぎのしりょうをあしたまでにおくっていただけませんか', 'Anh/chị có thể gửi tài liệu cuộc họp trước ngày mai được không?', ['Tài liệu cuộc họp đã được gửi từ hôm qua.', 'Cuộc họp được dời sang ngày mai.', 'Tôi sẽ gửi tài liệu cho anh/chị sau cuộc họp.']),
      n3(40, '予定が変わったので、打ち合わせは来週に延期します。', 'よていがかわったので、うちあわせはらいしゅうにえんきします', 'Vì lịch thay đổi nên buổi trao đổi được hoãn sang tuần sau.', ['Vì lịch thay đổi nên buổi trao đổi được đưa lên sớm hơn.', 'Buổi trao đổi vẫn diễn ra tuần này như dự định.', 'Buổi trao đổi bị hủy hoàn toàn.']),
      n3(41, '先月に比べて、売り上げが少し伸びました。', 'せんげつにくらべて、うりあげがすこしのびました', 'So với tháng trước, doanh thu đã tăng một chút.', ['So với tháng trước, doanh thu đã giảm một chút.', 'Doanh thu tháng này bằng tháng trước.', 'Doanh thu tăng gấp đôi so với tháng trước.']),
    ],
    words: [
      { term: '資料', reading: 'しりょう', meaning: 'Tài liệu' },
      { term: '打ち合わせ', reading: 'うちあわせ', meaning: 'Buổi trao đổi, họp bàn' },
      { term: '延期', reading: 'えんき', meaning: 'Hoãn lại' },
      { term: '売り上げ', reading: 'うりあげ', meaning: 'Doanh thu' },
    ],
  },
];

export const allListeningLines = listeningLessons.flatMap((lesson) => lesson.lines);
export const findListeningLesson = (id: string | undefined) => listeningLessons.find((lesson) => lesson.id === id);
export const listeningTitle = (lesson: ListeningLesson) =>
  `Bài ${listeningLessons.filter((entry) => entry.level === lesson.level).indexOf(lesson) + 1}: ${lesson.title}`;
