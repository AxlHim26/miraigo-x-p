import type { ReadingArticle, ReadingOption, ReadingWord, StudyLevel } from '@/features/reading/data/reading-schema';

const options = ['A', 'B', 'C', 'D'] as const;

type Question = {
  prompt: string;
  answers: [string, string, string, string];
  correct: ReadingOption;
  vi: string;
  ja: string;
};

const word = (term: string, reading: string, meaningVi: string): ReadingWord => ({ term, reading, meaningVi });

function article(id: string, level: StudyLevel, title: string, topic: string, minutes: number, passageLines: string[],
  vocabulary: ReadingWord[], questions: Question[]): ReadingArticle {
  return {
    id, title, level, topic, minutes, passageLines, vocabulary, source: 'library',
    questions: questions.map(({ prompt, answers, correct, vi, ja }, index) => ({
      id: `q-${index + 1}`, question: prompt,
      options: answers.map((text, option) => ({ id: options[option], text })),
      correctOptionId: correct, explanationVi: vi, explanationJa: ja,
    })),
  };
}

export const readingLibrary = [
  article('n5-hajimemashite', 'N5', '01. はじめまして', 'Giới thiệu bản thân', 3, [
    'はじめまして。わたしはリンです。ベトナムのハノイから来ました。',
    '今は大阪に住んでいます。日本語の学校で毎日勉強しています。',
    '趣味は写真を撮ることです。日曜日は友だちと町へ写真を撮りに行きます。',
  ], [
    word('大阪', 'おおさか', 'Osaka'), word('日本語', 'にほんご', 'Tiếng Nhật'), word('毎日', 'まいにち', 'Mỗi ngày'),
    word('趣味', 'しゅみ', 'Sở thích'), word('写真', 'しゃしん', 'Ảnh'), word('日曜日', 'にちようび', 'Chủ nhật'),
  ], [
    { prompt: 'リンさんはどこから来ましたか。', answers: ['大阪', 'ハノイ', '東京', '京都'], correct: 'B', vi: 'Lin đến từ Hà Nội, Việt Nam. Osaka là nơi Lin đang sống.', ja: 'リンさんはベトナムのハノイから来ました。' },
    { prompt: 'リンさんは今どこに住んでいますか。', answers: ['ハノイ', '京都', '大阪', '東京'], correct: 'C', vi: 'Câu 「今は大阪に住んでいます」 cho biết Lin hiện sống ở Osaka.', ja: '本文に「今は大阪に住んでいます」とあります。' },
    { prompt: 'リンさんの趣味は何ですか。', answers: ['写真を撮ること', '本を読むこと', '映画を見ること', '料理をすること'], correct: 'A', vi: 'Lin nói sở thích của mình là chụp ảnh.', ja: '趣味は写真を撮ることです。' },
    { prompt: '日曜日はだれと町へ行きますか。', answers: ['先生', '家族', '一人で', '友だち'], correct: 'D', vi: 'Chủ nhật Lin đi vào phố cùng bạn để chụp ảnh.', ja: '日曜日は友だちと町へ行きます。' },
  ]),
  article('n5-kyujitsu', 'N5', '02. 休日の過ごし方', 'Cuộc sống hằng ngày', 4, [
    'わたしは休日に家でゆっくり過ごすことが好きです。',
    '朝はよく本を読みます。ときどき、近くの公園を散歩します。',
    '天気がいい日は、友だちとカフェでコーヒーを飲みます。',
    '雨の日は出かけません。家で晩ご飯を作ります。',
  ], [
    word('休日', 'きゅうじつ', 'Ngày nghỉ'), word('過ごす', 'すごす', 'Dành thời gian, trải qua'),
    word('本', 'ほん', 'Sách'), word('公園', 'こうえん', 'Công viên'),
    word('散歩', 'さんぽ', 'Đi dạo'), word('晩ご飯', 'ばんごはん', 'Bữa tối'),
  ], [
    { prompt: '「わたし」は休日に何をすることが好きですか。', answers: ['家でゆっくり過ごす', '遠くへ旅行する', '朝早く仕事へ行く', '学校で勉強する'], correct: 'A', vi: 'Câu đầu nói người kể thích thong thả ở nhà vào ngày nghỉ.', ja: '最初の文に「家でゆっくり過ごすことが好き」とあります。' },
    { prompt: '朝はよく何をしますか。', answers: ['テレビを見る', '本を読む', '友だちに会う', 'コーヒーを買う'], correct: 'B', vi: '「朝はよく本を読みます」 nghĩa là buổi sáng thường đọc sách.', ja: '朝は「よく本を読みます」と書いてあります。' },
    { prompt: '天気がいい日は、どこでコーヒーを飲みますか。', answers: ['家', '学校', '公園', 'カフェ'], correct: 'D', vi: 'Khi trời đẹp, người kể uống cà phê cùng bạn ở quán cà phê.', ja: '友だちとカフェでコーヒーを飲みます。' },
    { prompt: '雨の日はどうしますか。', answers: ['公園を散歩する', 'カフェへ行く', '家で晩ご飯を作る', '町で本を買う'], correct: 'C', vi: 'Ngày mưa người kể không ra ngoài, ở nhà nấu bữa tối.', ja: '雨の日は出かけません。家で晩ご飯を作ります。' },
  ]),
  article('n5-kazoku', 'N5', '03. 私の家族', 'Gia đình', 4, [
    'わたしの家族は四人です。父と母と妹とわたしです。',
    '父は病院で働いています。母は家の近くの店で働いています。',
    '妹は高校の生徒です。妹は音楽が好きで、毎晩ピアノを弾きます。',
    '土曜日の夜は、みんなで晩ご飯を作って食べます。',
  ], [
    word('家族', 'かぞく', 'Gia đình'), word('妹', 'いもうと', 'Em gái'), word('病院', 'びょういん', 'Bệnh viện'),
    word('高校', 'こうこう', 'Trường cấp ba'), word('毎晩', 'まいばん', 'Mỗi tối'), word('土曜日', 'どようび', 'Thứ Bảy'),
  ], [
    { prompt: '家族は何人ですか。', answers: ['二人', '三人', '四人', '五人'], correct: 'C', vi: 'Gia đình gồm bố, mẹ, em gái và người kể, tổng cộng bốn người.', ja: '父と母と妹と「わたし」の四人です。' },
    { prompt: '父はどこで働いていますか。', answers: ['病院', '店', '学校', '駅'], correct: 'A', vi: 'Bố làm việc ở bệnh viện. Mẹ làm ở cửa hàng.', ja: '父は病院で働いています。' },
    { prompt: '妹は毎晩何をしますか。', answers: ['料理をする', '本を読む', '走る', 'ピアノを弾く'], correct: 'D', vi: 'Em gái chơi piano mỗi tối.', ja: '妹は毎晩ピアノを弾きます。' },
    { prompt: '土曜日の夜はみんなで何をしますか。', answers: ['買い物をする', '晩ご飯を作って食べる', '学校へ行く', '映画を見る'], correct: 'B', vi: 'Tối thứ Bảy cả nhà cùng nấu và ăn tối.', ja: '土曜日の夜はみんなで晩ご飯を作って食べます。' },
  ]),
  article('n5-gakko', 'N5', '04. 学校の生活', 'Trường học', 5, [
    'わたしは毎朝七時に起きます。八時にバスで学校へ行きます。',
    '授業は九時からです。午前は日本語を勉強します。',
    '昼は友だちと食堂でご飯を食べます。午後は図書館で本を読みます。',
    '金曜日は授業のあと、友だちとサッカーをします。',
  ], [
    word('毎朝', 'まいあさ', 'Mỗi sáng'), word('授業', 'じゅぎょう', 'Tiết học'), word('午前', 'ごぜん', 'Buổi sáng'),
    word('食堂', 'しょくどう', 'Nhà ăn'), word('図書館', 'としょかん', 'Thư viện'), word('金曜日', 'きんようび', 'Thứ Sáu'),
  ], [
    { prompt: 'どうやって学校へ行きますか。', answers: ['電車で', 'バスで', '自転車で', '歩いて'], correct: 'B', vi: 'Người kể đi học bằng xe buýt lúc tám giờ.', ja: '八時にバスで学校へ行きます。' },
    { prompt: '授業は何時からですか。', answers: ['七時', '八時', '九時', '十時'], correct: 'C', vi: 'Giờ học bắt đầu lúc chín giờ.', ja: '授業は九時からです。' },
    { prompt: '昼はどこでご飯を食べますか。', answers: ['教室', '家', '公園', '食堂'], correct: 'D', vi: 'Buổi trưa người kể ăn cùng bạn ở nhà ăn.', ja: '昼は友だちと食堂でご飯を食べます。' },
    { prompt: '金曜日の授業のあと、何をしますか。', answers: ['サッカーをする', '本を買う', 'バスに乗る', '昼ご飯を作る'], correct: 'A', vi: 'Sau giờ học thứ Sáu, người kể đá bóng cùng bạn.', ja: '金曜日は授業のあと、友だちとサッカーをします。' },
  ]),
  article('n5-tabemono', 'N5', '05. 好きな食べ物', 'Cuộc sống hằng ngày', 3, [
    'わたしはカレーが好きです。日曜日によく家で作ります。',
    '材料はじゃがいもとにんじんと肉です。母は肉を食べません。',
    '母のカレーには肉を入れません。野菜をたくさん入れます。',
    'できたカレーを家族といっしょに食べます。',
  ], [
    word('材料', 'ざいりょう', 'Nguyên liệu'), word('肉', 'にく', 'Thịt'), word('野菜', 'やさい', 'Rau củ'),
    word('日曜日', 'にちようび', 'Chủ nhật'), word('家族', 'かぞく', 'Gia đình'),
  ], [
    { prompt: '「わたし」は何の食べ物が好きですか。', answers: ['カレー', 'すし', 'ラーメン', 'うどん'], correct: 'A', vi: 'Người kể nói ngay đầu bài rằng mình thích cà ri.', ja: '最初の文に「カレーが好きです」とあります。' },
    { prompt: 'いつよくカレーを作りますか。', answers: ['月曜日', '金曜日', '土曜日', '日曜日'], correct: 'D', vi: 'Người kể thường nấu cà ri vào Chủ nhật.', ja: '日曜日によく家で作ります。' },
    { prompt: '母のカレーに入れないものは何ですか。', answers: ['にんじん', '肉', '野菜', 'じゃがいも'], correct: 'B', vi: 'Mẹ không ăn thịt, nên phần cà ri của mẹ không có thịt.', ja: '母は肉を食べないので、母のカレーに肉を入れません。' },
    { prompt: 'カレーはだれと食べますか。', answers: ['先生', '友だち', '家族', '一人で'], correct: 'C', vi: 'Người kể ăn cà ri đã nấu cùng gia đình.', ja: '家族といっしょに食べます。' },
  ]),
  article('n4-ryoko', 'N4', '01. 雨の日の旅行', 'Du lịch', 5, [
    '先週の土曜日、友人と奈良へ行く予定でした。公園で写真を撮るつもりでしたが、朝から雨が降っていました。',
    '友人が「駅の近くに博物館があるよ」と教えてくれました。予定を変えて、バスで博物館へ行くことにしました。',
    '博物館では昔の道具を見たり、説明を聞いたりしました。昼ごろ雨が止んだので、帰る前に公園にも寄りました。',
    '最初の予定とは違いましたが、一日を楽しく過ごせました。',
  ], [
    word('予定', 'よてい', 'Kế hoạch'), word('博物館', 'はくぶつかん', 'Bảo tàng'),
    word('道具', 'どうぐ', 'Dụng cụ'), word('説明', 'せつめい', 'Giải thích'), word('昼ごろ', 'ひるごろ', 'Khoảng giữa trưa'),
  ], [
    { prompt: '最初は公園で何をする予定でしたか。', answers: ['お弁当を食べる', '写真を撮る', '走る', '友人を待つ'], correct: 'B', vi: 'Kế hoạch ban đầu là chụp ảnh ở công viên.', ja: '公園で写真を撮るつもりでした。' },
    { prompt: 'なぜ最初の予定を変えましたか。', answers: ['友人が来なかったから', '電車が遅れたから', '公園が休みだったから', '朝から雨が降っていたから'], correct: 'D', vi: 'Họ thay đổi lịch trình vì trời mưa từ sáng.', ja: '朝から雨が降っていたため、予定を変えました。' },
    { prompt: '博物館へどうやって行きましたか。', answers: ['バスで', '電車で', '自転車で', '歩いて'], correct: 'A', vi: 'Sau khi đổi kế hoạch, họ đi bảo tàng bằng xe buýt.', ja: 'バスで博物館へ行きました。' },
    { prompt: '雨が止んだあと、何をしましたか。', answers: ['駅へ直接行った', 'すぐ家へ帰った', '帰る前に公園へ寄った', '博物館の説明を聞いた'], correct: 'C', vi: 'Trưa tạnh mưa, họ ghé công viên trước khi về.', ja: '雨が止んだので、帰る前に公園にも寄りました。' },
  ]),
  article('n3-toshokan', 'N3', '01. 図書館の新しい取り組み', 'Cuộc sống hằng ngày', 6, [
    '町の図書館では、利用者が減っていたため、先月から閉館時間を週に二日だけ遅くすることにした。',
    'これまでは仕事や学校が終わってから立ち寄りにくいという声が多かった。しかし、毎日開館時間を延ばすには人手が足りない。',
    'そこで、水曜日と金曜日だけ夜八時まで開け、まず三か月間試すことになった。',
    '初月は夕方以降の利用者が増えた一方で、昼間の利用者数には大きな変化がなかった。',
    '図書館は今後、利用者の意見も調べたうえで、この取り組みを続けるかどうか決めるという。',
  ], [
    word('利用者', 'りようしゃ', 'Người sử dụng'), word('閉館', 'へいかん', 'Đóng cửa'),
    word('人手', 'ひとで', 'Nhân lực'), word('意見', 'いけん', 'Ý kiến'), word('取り組み', 'とりくみ', 'Biện pháp, sáng kiến'),
  ], [
    { prompt: '図書館が閉館時間を見直した主な理由は何ですか。', answers: ['本の数が減ったから', '図書館が移転するから', '利用者が減っていたから', '昼の利用者が増えすぎたから'], correct: 'C', vi: 'Đầu bài nêu lý do chính là số người sử dụng thư viện giảm.', ja: '本文の冒頭に「利用者が減っていたため」とあります。' },
    { prompt: 'なぜ毎日夜八時まで開けないのですか。', answers: ['人手が足りないから', '建物が古いから', '本が足りないから', '夜は誰も来ないから'], correct: 'A', vi: 'Thư viện thiếu nhân lực để kéo dài giờ mở cửa mỗi ngày.', ja: '毎日開館時間を延ばすには人手が足りないからです。' },
    { prompt: '初月にどのような変化がありましたか。', answers: ['昼の利用者だけ増えた', '夕方の利用者が減った', '時間帯による変化はなかった', '夕方以降の利用者が増えた'], correct: 'D', vi: 'Trong tháng đầu, số người đến sau chiều tăng. Buổi trưa không có thay đổi lớn.', ja: '夕方以降の利用者が増え、昼間は大きく変わりませんでした。' },
    { prompt: '今後、図書館は何をしてから続けるか決めますか。', answers: ['新しい建物を建てる', '利用者の意見を調べる', '仕事の時間を減らす', '昼間の開館をやめる'], correct: 'B', vi: 'Thư viện sẽ khảo sát ý kiến người sử dụng trước khi quyết định tiếp tục.', ja: '利用者の意見も調べたうえで決めます。' },
  ]),
  article('n5-kaimono', 'N5', '06. 買い物', 'Cuộc sống hằng ngày', 3, [
    '昨日、友だちと駅の近くのスーパーへ行きました。',
    '私はりんごを三つとパンを一つ買いました。全部で五百円でした。',
    '友だちは牛乳と卵を買いました。それから、二人でアイスクリームを食べました。',
  ], [
    word('スーパー', 'スーパー', 'Siêu thị'), word('りんご', 'りんご', 'Quả táo'), word('全部で', 'ぜんぶで', 'Tổng cộng'), word('牛乳', 'ぎゅうにゅう', 'Sữa bò'), word('卵', 'たまご', 'Trứng'), word('円', 'えん', 'Yên'),
  ], [
    { prompt: '昨日、二人はどこへ行きましたか。', answers: ['駅の近くのスーパー', '駅の近くの図書館', '学校', '友だちの家'], correct: 'A', vi: 'Bài viết nói hôm qua hai người đến siêu thị gần ga.', ja: '「駅の近くのスーパーへ行きました」とあります。' },
    { prompt: '「私」は何を買いましたか。', answers: ['牛乳と卵', 'りんごとパン', 'アイスクリームとパン', '本とペン'], correct: 'B', vi: '「私」mua táo và bánh mì; sữa và trứng là đồ bạn mua.', ja: '私はりんごを三つとパンを一つ買いました。' },
    { prompt: '「私」が買った物は全部でいくらでしたか。', answers: ['三百円', '六百円', '五百円', '千円'], correct: 'C', vi: 'Câu 「全部で五百円でした」 cho biết tổng là 500 yên.', ja: '「全部で五百円でした」と書いてあります。' },
    { prompt: '買い物のあと、二人は何をしましたか。', answers: ['映画を見た', '公園で遊んだ', 'すぐ家へ帰った', 'アイスクリームを食べた'], correct: 'D', vi: 'Sau khi mua sắm, hai người cùng ăn kem.', ja: '「それから、二人でアイスクリームを食べました」とあります。' },
  ]),
  article('n5-tenki', 'N5', '07. 天気と服', 'Cuộc sống hằng ngày', 3, [
    '今日は朝から雨でした。とても寒かったです。',
    '私は黒いコートを着て、かさを持って会社へ行きました。',
    '昼ご飯のあとで、雨がやみました。夕方は少し暖かくなりました。',
  ], [
    word('雨', 'あめ', 'Mưa'), word('寒い', 'さむい', 'Lạnh'), word('着る', 'きる', 'Mặc'), word('かさ', 'かさ', 'Cái ô'), word('やむ', 'やむ', 'Tạnh, ngừng'), word('暖かい', 'あたたかい', 'Ấm'),
  ], [
    { prompt: '今日の朝の天気はどうでしたか。', answers: ['晴れて暖かかった', '雨で寒かった', '雪が降った', 'くもりで暑かった'], correct: 'B', vi: 'Bài viết nói sáng nay mưa và rất lạnh.', ja: '「朝から雨でした。とても寒かったです」とあります。' },
    { prompt: '「私」は会社へ行くとき、何を持って行きましたか。', answers: ['帽子', 'カメラ', 'かさ', 'お弁当'], correct: 'C', vi: 'Người viết mặc áo khoác đen và mang ô đi làm.', ja: 'コートを着て、かさを持って行きました。' },
    { prompt: '雨はいつやみましたか。', answers: ['朝ご飯の前', '夕方のあと', '夜', '昼ご飯のあと'], correct: 'D', vi: 'Mưa tạnh sau bữa trưa.', ja: '「昼ご飯のあとで、雨がやみました」とあります。' },
    { prompt: '夕方はどうなりましたか。', answers: ['少し暖かくなった', 'もっと寒くなった', '雪になった', 'また雨になった'], correct: 'A', vi: 'Buổi chiều trời ấm lên một chút.', ja: '夕方は少し暖かくなりました。' },
  ]),
  article('n4-hikkoshi', 'N4', '02. 引っ越し', 'Cuộc sống hằng ngày', 5, [
    '来月、私は今のアパートから新しいアパートへ引っ越します。',
    '新しい部屋は駅から歩いて五分で、会社にも近いので、とても便利になるはずです。',
    'ただ、家賃が今より一万円高くなります。そのため、毎週の外食を月に二回に減らすつもりです。',
    '引っ越しの日は、友だちが手伝いに来てくれることになっています。',
  ], [
    word('引っ越す', 'ひっこす', 'Chuyển nhà'), word('便利', 'べんり', 'Tiện lợi'), word('家賃', 'やちん', 'Tiền thuê nhà'), word('外食', 'がいしょく', 'Ăn ngoài'), word('減らす', 'へらす', 'Giảm bớt'), word('手伝う', 'てつだう', 'Giúp đỡ'),
  ], [
    { prompt: '新しい部屋の良いところは何ですか。', answers: ['部屋が広いこと', '家賃が安いこと', '駅や会社に近いこと', '庭があること'], correct: 'C', vi: 'Phòng mới cách ga 5 phút đi bộ và gần công ty nên rất tiện.', ja: '駅から歩いて五分で、会社にも近いと書いてあります。' },
    { prompt: '新しい部屋の家賃は今よりどうなりますか。', answers: ['一万円安くなる', '同じ', '二万円高くなる', '一万円高くなる'], correct: 'D', vi: 'Tiền thuê nhà mới cao hơn hiện tại 10.000 yên.', ja: '「家賃が今より一万円高くなります」とあります。' },
    { prompt: '「私」は家賃のために何をするつもりですか。', answers: ['外食を減らす', '会社を変える', 'アルバイトを始める', '友だちと住む'], correct: 'A', vi: 'Người viết định giảm ăn ngoài xuống 2 lần mỗi tháng.', ja: '毎週の外食を月に二回に減らすつもりです。' },
    { prompt: '引っ越しの日、だれが手伝いに来ますか。', answers: ['家族', '友だち', '会社の人', 'アパートの人'], correct: 'B', vi: 'Bạn bè sẽ đến giúp vào ngày chuyển nhà.', ja: '「友だちが手伝いに来てくれることになっています」とあります。' },
  ]),
  article('n4-baito', 'N4', '03. アルバイト', 'Trường học', 5, [
    '大学生のミンさんは、先月からコンビニでアルバイトを始めました。',
    '週に三回、夕方の五時から九時まで働いています。最初はレジの使い方が分からなくて、よく間違えました。',
    'でも、店長が親切に教えてくれたので、今はだいぶ慣れました。',
    '来月からは、お客さんに日本語で商品を説明する仕事もする予定です。',
  ], [
    word('大学生', 'だいがくせい', 'Sinh viên đại học'), word('働く', 'はたらく', 'Làm việc'), word('間違える', 'まちがえる', 'Nhầm, sai'), word('慣れる', 'なれる', 'Quen'), word('店長', 'てんちょう', 'Cửa hàng trưởng'), word('説明', 'せつめい', 'Giải thích'),
  ], [
    { prompt: 'ミンさんはいつからアルバイトを始めましたか。', answers: ['先週', '今月', '来月', '先月'], correct: 'D', vi: 'Minh bắt đầu làm thêm từ tháng trước.', ja: '「先月からコンビニでアルバイトを始めました」とあります。' },
    { prompt: 'ミンさんは週に何回働いていますか。', answers: ['三回', '二回', '四回', '五回'], correct: 'A', vi: 'Minh làm mỗi tuần ba buổi.', ja: '「週に三回」と書いてあります。' },
    { prompt: '最初、ミンさんがよく間違えたのは何ですか。', answers: ['お客さんの名前', 'レジの使い方', '店の場所', '日本語の挨拶'], correct: 'B', vi: 'Ban đầu Minh không biết dùng máy tính tiền nên hay nhầm.', ja: '最初はレジの使い方が分からなくて、よく間違えました。' },
    { prompt: '来月から、ミンさんはどんな仕事もする予定ですか。', answers: ['店長の仕事', '夜中に働く仕事', 'お客さんに日本語で商品を説明する仕事', 'レジだけの仕事'], correct: 'C', vi: 'Từ tháng sau Minh sẽ còn giải thích sản phẩm cho khách bằng tiếng Nhật.', ja: 'お客さんに日本語で商品を説明する仕事もする予定です。' },
  ]),
  article('n4-ryori', 'N4', '04. 料理教室', 'Cuộc sống hằng ngày', 5, [
    '先週の日曜日、駅前の料理教室で寿司の作り方を習いました。',
    '先生は、ご飯は熱いうちに酢を混ぜるのがコツだと言いました。私は初めて作ったので、形がうまくできませんでした。',
    'しかし、先生にほめられて、うれしくなりました。作った寿司は家に持って帰って、家族と食べました。',
    '家族は「おいしい」と言ってくれました。また参加したいです。',
  ], [
    word('習う', 'ならう', 'Học (từ ai đó)'), word('酢', 'す', 'Giấm'), word('混ぜる', 'まぜる', 'Trộn'), word('コツ', 'コツ', 'Mẹo, bí quyết'), word('形', 'かたち', 'Hình dạng'), word('ほめる', 'ほめる', 'Khen'), word('参加', 'さんか', 'Tham gia'),
  ], [
    { prompt: '「私」はどこで寿司の作り方を習いましたか。', answers: ['駅前の料理教室', '家', '学校', '友だちの店'], correct: 'A', vi: 'Người viết học làm sushi ở lớp nấu ăn trước ga.', ja: '「駅前の料理教室で寿司の作り方を習いました」とあります。' },
    { prompt: '先生が言ったコツは何ですか。', answers: ['魚を冷たくすること', 'ご飯が熱いうちに酢を混ぜること', '水をたくさん使うこと', 'ご飯を二回洗うこと'], correct: 'B', vi: 'Mẹo là trộn giấm khi cơm còn nóng.', ja: 'ご飯は熱いうちに酢を混ぜるのがコツだと言いました。' },
    { prompt: '「私」が作った寿司はどうでしたか。', answers: ['形が上手にできた', '全部売れた', '形があまりうまくできなかった', '先生と同じにできた'], correct: 'C', vi: 'Vì lần đầu làm nên hình dạng chưa đẹp.', ja: '初めて作ったので、形がうまくできませんでした。' },
    { prompt: '作った寿司を、「私」はどうしましたか。', answers: ['教室で友だちにあげた', '先生にあげた', '捨てた', '家に持って帰って家族と食べた'], correct: 'D', vi: 'Người viết mang về nhà và ăn cùng gia đình.', ja: '作った寿司は家に持って帰って、家族と食べました。' },
  ]),
  article('n4-ryugaku', 'N4', '05. 留学の準備', 'Trường học', 6, [
    'アンさんは、来年の四月から日本の大学に留学することになりました。',
    '留学の前に、日本語能力試験のN3に合格しなければなりません。そのため、毎朝一時間、日本語を勉強しています。',
    '最近は、ニュースを聞いたり、日本語の本を読んだりして、難しい言葉も少しずつ覚えています。',
    '日本の生活は心配ですが、早く行って、いろいろな経験をしてみたいと思っています。',
  ], [
    word('留学', 'りゅうがく', 'Du học'), word('合格', 'ごうかく', 'Đỗ, đạt'), word('能力', 'のうりょく', 'Năng lực'), word('経験', 'けいけん', 'Kinh nghiệm'), word('少しずつ', 'すこしずつ', 'Từng chút một'), word('心配', 'しんぱい', 'Lo lắng'),
  ], [
    { prompt: 'アンさんはいつから日本で留学しますか。', answers: ['今年の四月', '来年の四月', '来月', '再来年'], correct: 'B', vi: 'An sẽ du học từ tháng 4 năm sau.', ja: '「来年の四月から日本の大学に留学する」とあります。' },
    { prompt: '留学の前に、アンさんは何に合格しなければなりませんか。', answers: ['N5', 'N4', 'N3', 'N1'], correct: 'C', vi: 'Cô ấy phải đỗ N3 trước khi đi du học.', ja: '「日本語能力試験のN3に合格しなければなりません」とあります。' },
    { prompt: 'アンさんは毎朝何をしていますか。', answers: ['一時間走っている', 'ニュースを書いている', 'アルバイトをしている', '一時間日本語を勉強している'], correct: 'D', vi: 'Mỗi sáng An học tiếng Nhật một tiếng.', ja: '毎朝一時間、日本語を勉強しています。' },
    { prompt: 'アンさんは日本の生活についてどう思っていますか。', answers: ['心配だが、いろいろ経験したい', '心配はまったくない', '行きたくない', '不安なのでやめたい'], correct: 'A', vi: 'An lo lắng nhưng vẫn muốn trải nghiệm nhiều điều.', ja: '日本の生活は心配ですが、いろいろな経験をしてみたいと思っています。' },
  ]),
  article('n3-gomi', 'N3', '02. ごみを減らすために', 'Cuộc sống hằng ngày', 6, [
    'ある町では、ごみを減らすために、今年から新しいルールを始めた。',
    'これまで、プラスチックのごみは燃えるごみと一緒に出してもよかったが、これからは種類ごとに分けなければならない。',
    '町の担当者は、「最初は面倒に感じるかもしれないが、続ければ町がきれいになるだけでなく、ごみを処理する費用も減らせる」と話している。',
    '実際に、ルールを始めて二か月で、燃えるごみの量は約一割減ったという。',
  ], [
    word('減らす', 'へらす', 'Giảm bớt'), word('種類', 'しゅるい', 'Chủng loại'), word('分ける', 'わける', 'Phân chia'), word('担当者', 'たんとうしゃ', 'Người phụ trách'), word('面倒', 'めんどう', 'Phiền phức'), word('処理', 'しょり', 'Xử lý'), word('費用', 'ひよう', 'Chi phí'), word('一割', 'いちわり', '10 phần trăm'),
  ], [
    { prompt: '町が新しいルールを始めた目的は何ですか。', answers: ['観光客を増やすこと', 'ごみ袋を高くすること', 'ごみを減らすこと', '町に工場を建てること'], correct: 'C', vi: 'Mục đích là giảm lượng rác.', ja: '「ごみを減らすために、今年から新しいルールを始めた」とあります。' },
    { prompt: 'これから、プラスチックのごみはどうしなければなりませんか。', answers: ['燃えるごみと一緒に出す', '町に持って行く', '週に一回だけ出す', '種類ごとに分けて出す'], correct: 'D', vi: 'Từ nay rác nhựa phải được phân loại theo chủng loại.', ja: '「これからは種類ごとに分けなければならない」とあります。' },
    { prompt: '担当者は、ルールを続けるとどんな良いことがあると言っていますか。', answers: ['町がきれいになり、処理の費用も減る', '町の人口が増える', 'ごみ袋がもらえる', '税金がなくなる'], correct: 'A', vi: 'Người phụ trách nói thị trấn sạch hơn và chi phí xử lý cũng giảm.', ja: '「町がきれいになるだけでなく、ごみを処理する費用も減らせる」と話しています。' },
    { prompt: 'ルールを始めて二か月で、燃えるごみの量はどうなりましたか。', answers: ['約半分になった', '約一割減った', '変わらなかった', '少し増えた'], correct: 'B', vi: 'Sau hai tháng, lượng rác cháy được giảm khoảng 10%.', ja: '「燃えるごみの量は約一割減った」とあります。' },
  ]),
  article('n3-smartphone', 'N3', '03. 便利さとの付き合い方', 'Cuộc sống hằng ngày', 7, [
    'スマートフォンが普及して、私たちはいつでもどこでも情報を調べられるようになった。',
    '一方で、画面を見る時間が長くなり、目や睡眠に悪い影響が出ていると指摘する専門家も多い。',
    'ある調査では、寝る前の一時間にスマートフォンを使う人は、使わない人に比べて、眠るまでに時間がかかる傾向があるという。',
    'そのため、専門家は、完全にやめるのではなく、夜は使う時間を決めるなど、自分に合った付き合い方を見つけることが大切だと述べている。',
  ], [
    word('普及', 'ふきゅう', 'Phổ cập'), word('情報', 'じょうほう', 'Thông tin'), word('影響', 'えいきょう', 'Ảnh hưởng'), word('指摘', 'してき', 'Chỉ ra'), word('調査', 'ちょうさ', 'Khảo sát'), word('傾向', 'けいこう', 'Xu hướng'), word('専門家', 'せんもんか', 'Chuyên gia'), word('述べる', 'のべる', 'Nêu, phát biểu'),
  ], [
    { prompt: 'スマートフォンが普及して、どんなことができるようになりましたか。', answers: ['電話をかけなくてもよくなった', '目が悪くならなくなった', '仕事をしなくてもよくなった', 'いつでもどこでも情報を調べられる'], correct: 'D', vi: 'Nhờ điện thoại thông minh, ta có thể tra cứu thông tin mọi lúc mọi nơi.', ja: '「いつでもどこでも情報を調べられるようになった」とあります。' },
    { prompt: '専門家が指摘している問題は何ですか。', answers: ['画面を見る時間が長くなり、目や睡眠に影響が出ること', 'スマートフォンが高いこと', '電池がすぐなくなること', '電話がつながりにくいこと'], correct: 'A', vi: 'Chuyên gia chỉ ra thời gian nhìn màn hình tăng làm ảnh hưởng đến mắt và giấc ngủ.', ja: '画面を見る時間が長くなり、目や睡眠に悪い影響が出ていると指摘しています。' },
    { prompt: '調査によると、寝る前にスマートフォンを使う人にはどんな傾向がありますか。', answers: ['すぐに眠れる', '眠るまでに時間がかかる', '朝早く起きる', '夢をよく見る'], correct: 'B', vi: 'Người dùng trước khi ngủ có xu hướng lâu ngủ hơn.', ja: '「眠るまでに時間がかかる傾向がある」とあります。' },
    { prompt: '専門家は、何が大切だと言っていますか。', answers: ['スマートフォンを完全にやめること', '夜だけ長く使うこと', '使う時間を決めるなど、自分に合った付き合い方を見つけること', '毎日使い方を変えること'], correct: 'C', vi: 'Chuyên gia cho rằng quan trọng là tìm cách dùng phù hợp, chẳng hạn quy định thời gian dùng, chứ không bỏ hẳn.', ja: '「完全にやめるのではなく、…自分に合った付き合い方を見つけることが大切」と述べています。' },
  ]),
  article('n3-kimono', 'N3', '04. 伝統文化に触れる', 'Du lịch', 7, [
    '京都のある旅館では、外国人の観光客に向けて、着物を着て街を歩く体験プランを始めた。',
    '参加者は、スタッフに着付けを手伝ってもらった後、約三時間、自由に観光できる。',
    '「写真ではよく見ていたが、実際に着てみると、歩き方や座り方にも気をつけなければならないことが分かった」と、参加したアメリカ人の女性は話す。',
    '旅館によると、予約は始めて一か月で、予想の二倍になったという。',
  ], [
    word('旅館', 'りょかん', 'Nhà trọ kiểu Nhật'), word('観光客', 'かんこうきゃく', 'Khách du lịch'), word('体験', 'たいけん', 'Trải nghiệm'), word('着付け', 'きつけ', 'Mặc kimono'), word('参加者', 'さんかしゃ', 'Người tham gia'), word('予想', 'よそう', 'Dự đoán'), word('予約', 'よやく', 'Đặt trước'),
  ], [
    { prompt: '旅館が始めたプランは何ですか。', answers: ['着物を着て街を歩く体験', '着物を作る教室', 'お茶の会', '料理教室'], correct: 'A', vi: 'Nhà trọ bắt đầu gói trải nghiệm mặc kimono đi dạo phố.', ja: '「着物を着て街を歩く体験プランを始めた」とあります。' },
    { prompt: '参加者は着付けのあと、約何時間観光できますか。', answers: ['約一時間', '約三時間', '約二時間', '約五時間'], correct: 'B', vi: 'Sau khi mặc kimono, người tham gia được tham quan tự do khoảng 3 giờ.', ja: '「約三時間、自由に観光できる」とあります。' },
    { prompt: 'アメリカ人の女性は、実際に着てみて何が分かったと言っていますか。', answers: ['着物はとても軽いこと', '着物は高いこと', '歩き方や座り方にも気をつけなければならないこと', '写真のほうがきれいなこと'], correct: 'C', vi: 'Cô nhận ra phải chú ý cả cách đi và cách ngồi.', ja: '歩き方や座り方にも気をつけなければならないことが分かったと話しています。' },
    { prompt: '予約は、始めて一か月でどうなりましたか。', answers: ['予想の半分だった', '予想どおりだった', '全部キャンセルされた', '予想の二倍になった'], correct: 'D', vi: 'Sau một tháng, lượng đặt trước gấp đôi dự kiến.', ja: '「予約は始めて一か月で、予想の二倍になった」とあります。' },
  ]),
] as const;
