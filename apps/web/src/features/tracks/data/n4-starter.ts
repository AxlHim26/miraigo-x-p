import { unit } from '@/features/tracks/data/build';
import type { Track } from '@/features/tracks/data/types';

/** Sample N4 course written for this app; not reviewed by a native speaker. */
export const n4Starter: Track = {
  id: 'n4-co-ban',
  level: 'N4',
  title: 'Tiếng Nhật sơ trung cấp – N4',
  description: 'Hai bài về kế hoạch, ý định, lý do và lời khuyên. Mỗi bài gồm từ vựng, ngữ pháp và kiểm tra.',
  tags: ['Giao tiếp hằng ngày', 'Luyện thi'],
  units: [
    unit('u1', 'Bài 1: Kế hoạch và ý định', 'Vるつもりです・Vたいです', [
      ['予定', 'よてい', 'yotei', 'dự định, lịch trình', '明日の予定を教えてください。', 'Hãy cho tôi biết lịch trình ngày mai.', '予定'],
      ['旅行', 'りょこう', 'ryokou', 'du lịch', '夏休みに旅行します。', 'Kỳ nghỉ hè tôi đi du lịch.', '旅行'],
      ['準備', 'じゅんび', 'junbi', 'chuẩn bị', '出かける準備をします。', 'Tôi chuẩn bị để đi ra ngoài.', '準備'],
      ['計画', 'けいかく', 'keikaku', 'kế hoạch', '旅行の計画を立てます。', 'Tôi lập kế hoạch cho chuyến đi.', '計画'],
      ['引っ越す', 'ひっこす', 'hikkosu', 'chuyển nhà', '来月、新しい家に引っ越します。', 'Tháng sau tôi chuyển sang nhà mới.', '引っ越します'],
      ['留学', 'りゅうがく', 'ryuugaku', 'du học', '来年、日本へ留学するつもりです。', 'Sang năm tôi dự định sang Nhật du học.', '留学'],
      ['試合', 'しあい', 'shiai', 'trận đấu', '日曜日に試合があります。', 'Chủ nhật có trận đấu.', '試合'],
      ['約束', 'やくそく', 'yakusoku', 'lời hẹn, lời hứa', '友達と約束があります。', 'Tôi có hẹn với bạn.', '約束'],
    ], [
      ['Vるつもりです', 'Dự định làm V', '来年、日本へ行くつもりです。', 'Sang năm tôi dự định đi Nhật.', 'つもりです', ['ところです', 'ようです', 'そうです'], 'V ở thể từ điển (る).'],
      ['Vたいです', 'Muốn làm V', '日本の料理を食べたいです。', 'Tôi muốn ăn món Nhật.', 'たい', ['ない', 'ます', 'よう'], 'Bỏ ます rồi thêm たい.'],
      ['Vたことがあります', 'Đã từng làm V', '富士山に登ったことがあります。', 'Tôi đã từng leo núi Phú Sĩ.', 'ことがあります', ['ばかりです', 'つもりです', 'ところです'], 'V ở thể た.'],
      ['Vてもいいです', 'Được phép làm V', 'ここで写真を撮ってもいいですか。', 'Tôi chụp ảnh ở đây được không?', 'てもいい', ['てはいけない', 'たほうがいい', 'なくてもいい']],
    ]),
    unit('u2', 'Bài 2: Lý do, lời khuyên và so sánh', 'Vたほうがいい・ので・より', [
      ['理由', 'りゆう', 'riyuu', 'lý do', '遅れた理由を説明します。', 'Tôi giải thích lý do đến muộn.', '理由'],
      ['天気予報', 'てんきよほう', 'tenkiyohou', 'dự báo thời tiết', '天気予報によると、明日は雨です。', 'Theo dự báo thời tiết, ngày mai có mưa.', '天気予報'],
      ['遅れる', 'おくれる', 'okureru', 'bị trễ', '電車が遅れました。', 'Tàu bị trễ.', '遅れました'],
      ['慣れる', 'なれる', 'nareru', 'quen với', '日本の生活に慣れました。', 'Tôi đã quen với cuộc sống ở Nhật.', '慣れました'],
      ['忘れる', 'わすれる', 'wasureru', 'quên', '宿題を忘れました。', 'Tôi quên làm bài tập.', '忘れました'],
      ['壊れる', 'こわれる', 'kowareru', 'bị hỏng', '時計が壊れました。', 'Đồng hồ bị hỏng.', '壊れました'],
      ['払う', 'はらう', 'harau', 'trả tiền', '現金で払います。', 'Tôi trả bằng tiền mặt.', '払います'],
      ['汚い', 'きたない', 'kitanai', 'bẩn', '部屋が汚いです。', 'Căn phòng bẩn.', '汚い'],
    ], [
      ['Vたほうがいいです', 'Nên làm V', '早く寝たほうがいいです。', 'Bạn nên đi ngủ sớm.', 'たほうがいい', ['てもいい', 'なければ', 'たことが']],
      ['Vないほうがいいです', 'Không nên làm V', '夜遅くコーヒーを飲まないほうがいいです。', 'Không nên uống cà phê muộn buổi tối.', 'ないほうがいい', ['たほうがいい', 'てもいい', 'なくてもいい']],
      ['〜ので', 'Vì ... nên ...', '雨が降っているので、家にいます。', 'Vì trời đang mưa nên tôi ở nhà.', 'ので', ['のに', 'ても', 'たら'], 'Lịch sự và mềm hơn から.'],
      ['AよりBのほうが〜', 'B ... hơn A', '電車よりバスのほうが安いです。', 'Xe buýt rẻ hơn tàu điện.', 'より', ['から', 'まで', 'ほど']],
    ]),
  ],
};
