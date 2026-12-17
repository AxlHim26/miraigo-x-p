import { unit } from '@/features/tracks/data/build';
import type { Track } from '@/features/tracks/data/types';

/** Sample N3 course written for this app; not reviewed by a native speaker. */
export const n3Starter: Track = {
  id: 'n3-co-ban',
  level: 'N3',
  title: 'Tiếng Nhật trung cấp – N3',
  description: 'Hai bài về công việc, mục đích, tin tức và truyền đạt thông tin. Mỗi bài gồm từ vựng, ngữ pháp và kiểm tra.',
  tags: ['Công việc', 'Luyện thi'],
  units: [
    unit('u1', 'Bài 1: Công việc và mục đích', 'ために・ように・ことにする', [
      ['会議', 'かいぎ', 'kaigi', 'cuộc họp', '会議は三時に始まります。', 'Cuộc họp bắt đầu lúc ba giờ.', '会議'],
      ['資料', 'しりょう', 'shiryou', 'tài liệu', '会議の資料を準備します。', 'Tôi chuẩn bị tài liệu cho cuộc họp.', '資料'],
      ['締め切り', 'しめきり', 'shimekiri', 'hạn chót', 'レポートの締め切りは金曜日です。', 'Hạn nộp báo cáo là thứ Sáu.', '締め切り'],
      ['経験', 'けいけん', 'keiken', 'kinh nghiệm', '海外で働いた経験があります。', 'Tôi có kinh nghiệm làm việc ở nước ngoài.', '経験'],
      ['担当', 'たんとう', 'tantou', 'phụ trách', 'この仕事は私が担当しています。', 'Công việc này do tôi phụ trách.', '担当'],
      ['責任', 'せきにん', 'sekinin', 'trách nhiệm', '自分の言葉に責任を持ちます。', 'Tôi chịu trách nhiệm về lời nói của mình.', '責任'],
      ['契約', 'けいやく', 'keiyaku', 'hợp đồng', '新しい契約を結びました。', 'Chúng tôi đã ký hợp đồng mới.', '契約'],
      ['習慣', 'しゅうかん', 'shuukan', 'thói quen', '早く起きる習慣をつけました。', 'Tôi đã tập thói quen dậy sớm.', '習慣'],
    ], [
      ['Vるために', 'Để làm V (mục đích có chủ ý)', '日本で働くために、日本語を勉強しています。', 'Tôi học tiếng Nhật để làm việc ở Nhật.', 'ために', ['ように', 'ので', 'のに'], 'Cùng chủ ngữ ở hai vế.'],
      ['Vるように', 'Để có thể V, để không V', '忘れないように、メモをします。', 'Tôi ghi chú để không quên.', 'ように', ['ために', 'ので', 'のに'], 'Hay đi với thể khả năng hoặc thể phủ định.'],
      ['Vることにする', 'Tự quyết định làm V', '毎日運動することにしました。', 'Tôi đã quyết định tập thể dục mỗi ngày.', 'ことにしました', ['ことになりました', 'ようにしました', 'ところでした']],
      ['Vることになる', 'Được quyết định là V (do hoàn cảnh)', '来月から東京で働くことになりました。', 'Từ tháng sau tôi sẽ làm việc ở Tokyo.', 'ことになりました', ['ことにしました', 'ようになりました', 'ところでした']],
    ]),
    unit('u2', 'Bài 2: Xã hội và tin tức', 'によると・らしい・てしまう', [
      ['政治', 'せいじ', 'seiji', 'chính trị', '政治のニュースを見ます。', 'Tôi xem tin chính trị.', '政治'],
      ['経済', 'けいざい', 'keizai', 'kinh tế', '日本の経済について調べます。', 'Tôi tìm hiểu về kinh tế Nhật Bản.', '経済'],
      ['環境', 'かんきょう', 'kankyou', 'môi trường', '環境を守ることは大切です。', 'Bảo vệ môi trường là điều quan trọng.', '環境'],
      ['事故', 'じこ', 'jiko', 'tai nạn', '駅の近くで事故がありました。', 'Đã có tai nạn gần nhà ga.', '事故'],
      ['情報', 'じょうほう', 'jouhou', 'thông tin', 'インターネットで情報を集めます。', 'Tôi thu thập thông tin trên mạng.', '情報'],
      ['社会', 'しゃかい', 'shakai', 'xã hội', '社会の問題を考えます。', 'Tôi suy nghĩ về các vấn đề xã hội.', '社会'],
      ['規則', 'きそく', 'kisoku', 'quy tắc', '学校の規則を守ります。', 'Tôi tuân thủ quy tắc của trường.', '規則'],
      ['地震', 'じしん', 'jishin', 'động đất', '昨夜、大きな地震がありました。', 'Đêm qua có một trận động đất lớn.', '地震'],
    ], [
      ['〜によると〜そうです', 'Theo ... thì nghe nói ...', 'ニュースによると、明日は雪が降るそうです。', 'Theo tin tức, ngày mai nghe nói sẽ có tuyết.', 'によると', ['について', 'にとって', 'によって'], 'Dùng khi truyền đạt thông tin nghe được.'],
      ['〜らしい', 'Nghe nói, hình như', '田中さんは来月結婚するらしいです。', 'Nghe nói anh Tanaka tháng sau kết hôn.', 'らしい', ['ばかり', 'ながら', 'だらけ']],
      ['Vてしまう', 'Lỡ làm V; làm xong V', '大切な資料を忘れてしまいました。', 'Tôi lỡ quên tài liệu quan trọng.', 'てしまいました', ['ておきました', 'てみました', 'ていました']],
      ['Nばかり', 'Toàn là, chỉ toàn', '弟はゲームばかりしています。', 'Em trai tôi chỉ toàn chơi game.', 'ばかり', ['しか', 'ほど', 'ごろ']],
    ]),
  ],
};
