// 無料クイック診断：質問、採点、アドバイス文。診断ページと Apps Script の両方で使う。
// 質問や項目を変えたら、Apps Script 側の core も同じ内容に貼り替える。
var SHINDAN = (function () {
  var CATS = [
    { id: 'A', n: '強みの伝わり方', w: 15, s: '選ばれる理由が言葉になっているか' },
    { id: 'B', n: 'サイトの土台', w: 10, s: '安全性、スマホ対応、表示の速さ' },
    { id: 'C', n: '検索での見つかりやすさ', w: 15, s: 'Googleなどに内容が伝わるか' },
    { id: 'D', n: 'AI検索への備え', w: 10, s: 'ChatGPTなどが情報を読み取れるか' },
    { id: 'E', n: '問い合わせへのつながり', w: 20, s: '見た人が迷わず相談できるか' },
    { id: 'F', n: '発信とつながり', w: 15, s: '新しいお客様の入口、地図、SNS' },
    { id: 'G', n: '数字と体制', w: 15, s: '記録し、見直す仕組みがあるか' }
  ];

  // 採点しない質問（会社のこと・これからのこと）
  var PROFILE = [
    { id: 'worry', q: '集客で、いま気になっていることは？', h: '3つまで選べます。', multi: 3, o: ['新しいお客様が増えない', '紹介や常連に頼っている', '何から始めるか分からない', '担当者がいない・時間がない', 'サイトが古い・活かせていない', '広告や外注の成果が見えない', '若い世代に届いていない', '採用につなげたい'] },
    { id: 'ind', q: '業種を教えてください', // 番号は保存済みの診断結果と一覧表で使うため、並べ替えずに末尾へ足す。画面の並びは s で決める
      o: ['製造業', '建設・工務店', '小売・EC', '飲食', '宿泊・観光', '生活・個人向けサービス', '法人向けサービス', 'その他',
        '卸売・商社', '運輸・物流', '不動産', '士業・コンサルティング', '医療・歯科', '整体・治療院', '介護・福祉', '美容・理容', '教育・スクール', '自動車販売・整備', 'IT・システム開発', '食品・農林水産', '人材・派遣'],
      s: [0, 1, 10, 8, 2, 3, 19, 4, 9, 17, 12, 13, 14, 15, 16, 11, 18, 20, 6, 5, 7] },
    { id: 'size', q: '従業員は何名ですか？', h: '役員、パート・アルバイトの方も含めた人数です。', o: ['1〜4名', '5〜9名', '10〜29名', '30〜99名', '100名以上'] }
  ];
  var GOALS = [
    { id: 'bud', q: '集客に使える月の予算は？', h: '広告費も含めた、おおよその金額で構いません。', o: ['まだ決めていない', '5万円未満', '5〜15万円', '15〜30万円', '30万円以上'] },
    { id: 'when', q: 'いつ頃から取り組みたいですか？', o: ['すぐにでも', '3か月以内', '半年以内', 'まだ情報を集めている'] }
  ];

  // 採点する質問。選択肢は良い順（3,2,1,0点）
  var QUESTIONS = [
    { id: 'q2', cat: 'A', im: 3, ef: 1, n: '選ばれる理由の言葉', q: '他社ではなく自社が選ばれる理由を、サイトや資料に書いていますか？', o: ['具体例や数字と一緒に書いている', '書いている', '口頭なら説明できる', 'はっきりしていない'],
      why: '比べている人は、書かれていることだけで判断します。口頭で伝わる強みも、書いていなければ無いのと同じ扱いになります。', todo: '長く続くお客様に「なぜうちに頼んでいるか」を聞き、その言葉をほぼそのままサイトの冒頭に載せます。' },
    { id: 'q3', cat: 'F', im: 3, ef: 2, n: '新しいお客様の入口', q: '紹介以外に、新しいお客様が来る入口はいくつありますか？', h: '検索、地図、SNS、広告、展示会、ポータルサイトなど', o: ['3つ以上', '2つ', '1つ', '紹介だけ'],
      why: '入口が1つだけだと、それが止まったときに売上がそのまま下がります。紹介が強い会社ほど、早めに2つ目を育てる余裕があります。', todo: '今あるものを数えたうえで、2つ目の入口を1つだけ決めます。店舗なら地図、法人向けなら検索から始めるのが無理のない順番です。' },
    { id: 'q4', cat: 'E', im: 3, ef: 1, n: 'お客様の声・事例', q: 'お客様の声や事例を、サイトで見せていますか？', o: ['3件以上載せている', '1〜2件載せている', '社内にはあるが載せていない', 'ない'],
      why: '初めての会社に連絡する人の不安を減らすのは、自社の説明よりも「似た立場の人が頼んだ話」です。', todo: '親しいお客様1社に「頼む前の悩み」「頼んだ理由」「頼んだあと」の3つを聞き、許可を得て載せます。社名を出せなければ業種だけでも構いません。' },
    { id: 'q6', cat: 'F', im: 3, ef: 1, n: 'Googleマップの情報', q: 'Googleマップの会社・店舗情報（ビジネス プロフィール）は？', o: ['毎月、写真や投稿を更新している', '登録済みで、情報は正しい', '登録したまま見ていない', '未登録・分からない'],
      why: '社名や「地域名＋業種」で調べた人が、サイトより先に見る場所です。営業時間や電話番号の間違いは、そのまま機会損失になります。', todo: '自社名でGoogle検索し、情報の管理者になっているか確認します。未登録なら無料で登録し、外観・仕事風景・商品の写真を5枚入れます。' },
    { id: 'q7', cat: 'F', im: 2, ef: 2, n: 'SNSやブログの発信', q: 'SNSやブログ、お知らせの発信は？', o: ['毎週している', '毎月している', 'たまにしている', 'していない'],
      why: '更新が止まっていると「まだ営業しているのか」と不安を与えます。回数よりも、続いていることが信頼になります。', todo: '1つの媒体にしぼり、月2回の更新日を先に予定表へ入れます。題材は「お客様からよく聞かれること」から選びます。' },
    { id: 'q9', cat: 'G', im: 3, ef: 1, n: '来たきっかけの記録', q: '新しいお客様が「何を見て来たか」を記録していますか？', o: ['毎回記録し、集計している', '聞いているが、集計はしていない', 'だいたいの感覚で分かる', '分からない'],
      why: 'きっかけが分からないと、効いている施策をやめ、効いていない施策にお金を使い続けることになります。', todo: '問い合わせの電話とフォームに「何でお知りになりましたか」を1問足し、表計算ソフトに日付・きっかけ・結果の3列で残します。' },
    { id: 'qa', cat: 'G', im: 2, ef: 1, n: 'AIの活用', q: '仕事で、AI（ChatGPTなど）を活用していますか？', o: ['日常的に使い、社内で使い方を決めている', '一部の人が使っている', '試したことはある', '使っていない'],
      why: '人手が足りない会社ほど、文章の下書きや情報の整理をAIに任せると、集客に使える時間を作れます。', todo: 'お客様によく聞かれる質問を1つ選び、AIに回答の下書きを作らせます。事実を確かめて直してから、サイトやSNSに載せます。お客様の個人情報は入力しない決まりにします。' },
    { id: 'q10', cat: 'G', im: 2, ef: 2, n: '集客の担当と時間', q: '集客の仕事は、だれがどのくらいしていますか？', o: ['専任の担当者がいる', '兼任で、毎週時間を決めている', '手が空いたときにしている', '担当も時間も決まっていない'],
      why: '集客は急ぎの仕事に負けて後回しになりがちです。時間を決めていないと、始めても続きません。', todo: '毎週同じ曜日に1時間、集客の時間を予定に入れます。最初の4週間は「最初に直すこと」の1つ目だけに使います。' }
  ];

  var yes = function (x) { return x === null || x === undefined ? null : x ? 1 : 0; };
  // サイトの自動チェック。f は 1=良い、0.5=惜しい、0=要改善、null=判定できず
  var CHECKS = [
    { id: 'ssl', cat: 'B', p: 3, im: 3, ef: 1, n: '通信の暗号化（https）', f: function (s) { return yes(s.ssl); }, v: function (s) { return s.ssl ? 'httpsで表示されています' : 'httpsで表示できませんでした'; },
      why: '暗号化されていないと、ブラウザに「保護されていない通信」と表示され、フォームへの入力をためらわれます。', todo: 'サーバー会社の管理画面で「無料SSL」を有効にします。多くのレンタルサーバーでは追加費用がかかりません。' },
    { id: 'vp', cat: 'B', p: 3, im: 3, ef: 3, n: 'スマホ表示への対応', f: function (s) { return yes(s.vp); }, v: function (s) { return s.vp ? 'スマホ用の表示設定があります' : 'スマホ用の表示設定が見つかりません'; },
      why: 'スマホで文字が小さく表示されるサイトは、読まれる前に閉じられます。Googleもスマホ版の内容をもとに評価しています。', todo: 'スマホで自社サイトを開き、指で拡大しないと読めないページを書き出します。多ければ作り直しを検討する時期です。' },
    { id: 'spd', cat: 'B', p: 4, im: 2, ef: 2, n: 'スマホでの表示速度', f: function (s) { return s.spd === null || s.spd === undefined ? null : s.spd >= 90 ? 1 : s.spd >= 50 ? 0.5 : 0; }, v: function (s) { return s.spd === null || s.spd === undefined ? '今回は計測できませんでした' : '速度スコア ' + s.spd + '／100' + (s.lcp ? '（主な内容の表示まで約' + (s.lcp / 1000).toFixed(1) + '秒）' : ''); },
      why: '表示が遅いほど、待たずに戻る人が増えます。写真の容量が大きすぎることが、よくある原因です。', todo: 'トップページの写真を横幅1,600px程度に縮め、WebP形式で保存し直します。' },
    { id: 'og', cat: 'B', p: 1, im: 1, ef: 1, n: 'SNSで共有したときの画像', f: function (s) { return yes(s.og); }, v: function (s) { return s.og ? '設定されています' : '設定が見つかりません'; },
      why: 'LINEやSNSでサイトを送ったとき、画像がないと目に留まりにくくなります。', todo: '横1200×縦630の画像を1枚つくり、共有用の画像（OGP）として設定します。' },
    { id: 'ix', cat: 'C', p: 4, im: 3, ef: 1, n: '検索に載る設定', f: function (s) { return yes(s.ix); }, v: function (s) { return s.ix ? '検索を止める設定は見つかりません' : '検索に載せない設定になっています'; },
      why: 'この設定が残っていると、ほかの対策をしても検索結果に出ません。サイトの公開時に外し忘れることがあります。', todo: '制作会社に「noindexの設定とrobots.txtを確認してほしい」と、すぐに伝えます。' },
    { id: 'ti', cat: 'C', p: 3, im: 3, ef: 1, n: 'ページの題名', f: function (s) { var n = (s.t || '').length; return !n ? 0 : n < 10 || n > 60 ? 0.5 : 1; }, v: function (s) { return s.t ? '「' + s.t + '」（' + s.t.length + '文字）' : '題名がありません'; },
      why: '検索結果で最初に読まれる1行です。社名だけでは、社名を知らない人に見つけてもらえません。', todo: '「何の会社か＋対象や地域＋社名」の順に、30文字前後で書き直します。' },
    { id: 'ds', cat: 'C', p: 2, im: 2, ef: 1, n: '検索結果に出る説明文', f: function (s) { return !s.dl ? 0 : s.dl < 40 || s.dl > 200 ? 0.5 : 1; }, v: function (s) { return s.dl ? s.dl + '文字の説明文があります' : '説明文がありません'; },
      why: '説明文は検索結果で題名の下に表示されることがあり、クリックするかどうかの判断材料になります。', todo: '「だれの、どんな困りごとを、どう解決するか」を80〜120文字で書きます。' },
    { id: 'h1', cat: 'C', p: 2, im: 2, ef: 1, n: '大見出し', f: function (s) { return s.h1 > 0 ? 1 : 0; }, v: function (s) { return s.h1 > 0 ? '大見出しがあります' : '大見出し（h1）が見つかりません'; },
      why: '大見出しは、このページが何の話かを人と検索エンジンの両方に伝えます。画像の中の文字だけでは伝わりにくくなります。', todo: 'トップページの冒頭に、事業内容が分かる見出しを画像ではなく文字で入れます。' },
    { id: 'tx', cat: 'C', p: 3, im: 2, ef: 2, n: 'トップページの文章量', f: function (s) { return s.tx >= 800 ? 1 : s.tx >= 300 ? 0.5 : 0; }, v: function (s) { return '読み取れた文章は約' + s.tx + '文字です'; },
      why: '文章が少ないと、何ができる会社かを判断する材料が足りません。画像の中の文字は、読み取られないことがあります。', todo: 'サービスごとに「対象」「内容」「料金の目安」「流れ」を文字で書き足します。' },
    { id: 'sm', cat: 'C', p: 2, im: 1, ef: 1, n: 'サイトマップ', f: function (s) { return yes(s.sm); }, v: function (s) { return s.sm ? '見つかりました' : '見つかりませんでした'; },
      why: 'ページの一覧を検索エンジンに渡すファイルです。新しいページを早く見つけてもらう助けになります。', todo: 'サイトの管理画面や追加機能でsitemap.xmlを作り、Googleサーチコンソール（無料）に登録します。' },
    { id: 'al', cat: 'C', p: 1, im: 1, ef: 1, n: '画像の説明', f: function (s) { return !s.im ? null : s.al / s.im <= 0.2 ? 1 : s.al / s.im <= 0.6 ? 0.5 : 0; }, v: function (s) { return s.im ? '画像' + s.im + '枚のうち、説明の設定がないものが' + s.al + '枚' : '画像が見つかりません'; },
      why: '画像の説明は、画像検索や読み上げ機能で内容を伝えるために使われます。', todo: '商品や施工例の写真から順に、「何の写真か」を短く入れます。飾りの画像は空欄のままで構いません。' },
    { id: 'ai', cat: 'D', p: 3, im: 3, ef: 1, n: 'AI検索からの読み取り', f: function (s) { return yes(s.ai); }, v: function (s) { return s.ai ? '主なAI検索を止める設定は見つかりません' : 'AI検索の読み取りを止める設定があります'; },
      why: '読み取りを止めていると、AIが質問に答えるときに自社サイトの情報を使えません。', todo: '意図して止めているかを制作会社に確認します。意図していなければ、robots.txtで検索用のAIを許可します。' },
    { id: 'ld', cat: 'D', p: 3, im: 2, ef: 2, n: '会社情報の構造化データ', f: function (s) { return s.org ? 1 : s.ld ? 0.5 : 0; }, v: function (s) { return s.org ? '会社や店舗の情報が設定されています' : s.ld ? '構造化データはありますが、会社情報が見つかりません' : '見つかりませんでした'; },
      why: '社名、所在地、事業内容を機械が読み取りやすい形で書いたものです。必須ではありませんが、情報を正しく理解してもらう助けになります。', todo: '制作会社に「トップページに会社情報の構造化データ（Organization）を入れてほしい」と依頼します。' },
    { id: 'fq', cat: 'D', p: 2, im: 2, ef: 1, n: 'よくある質問', f: function (s) { return yes(s.fq); }, v: function (s) { return s.fq ? '見つかりました' : 'トップページでは見つかりませんでした'; },
      why: 'お客様は、AIにも検索にも「質問の形」で聞きます。質問と答えの組があると、内容が伝わりやすくなります。', todo: '電話でよく聞かれることを5つ書き出し、それぞれ2〜3文で答えてサイトに載せます。' },
    { id: 'co', cat: 'D', p: 2, im: 2, ef: 1, n: '会社の基本情報', f: function (s) { return yes(s.co); }, v: function (s) { return s.co ? '会社概要や所在地への案内があります' : '会社概要や所在地が見つかりませんでした'; },
      why: 'どこの、だれが運営しているかは、人にもAIにも信頼の手がかりになります。', todo: '社名、代表者、所在地、設立年、事業内容をまとめた会社概要を作り、トップページからリンクします。' },
    { id: 'ct', cat: 'E', p: 3, im: 3, ef: 1, n: '問い合わせ先への案内', f: function (s) { return yes(s.ct); }, v: function (s) { return s.ct ? '問い合わせへの案内があります' : '問い合わせへの案内が見つかりませんでした'; },
      why: '相談したいと思った瞬間に入口が見つからなければ、その人は次の会社へ移ります。', todo: 'すべてのページの右上と一番下に「相談する」「見積りを頼む」ボタンを置きます。' },
    { id: 'tel', cat: 'E', p: 1, im: 1, ef: 1, n: '押してかけられる電話番号', f: function (s) { return yes(s.tel); }, v: function (s) { return s.tel ? '設定されています' : 'トップページでは見つかりませんでした'; },
      why: 'スマホで見ている人が、番号を覚えて打ち直す手間をなくせます。電話を受けない方針なら、対応は不要です。', todo: '電話番号に、押すと発信できるリンクを付けます。受付時間も横に書きます。' },
    { id: 'pr', cat: 'E', p: 2, im: 2, ef: 1, n: '料金の目安', f: function (s) { return yes(s.pr); }, v: function (s) { return s.pr ? '料金に関する記載があります' : 'トップページでは見つかりませんでした'; },
      why: '金額の見当がつかないと、問い合わせる前に候補から外されることがあります。', todo: '正確な金額が出せなくても「○万円〜」「事例では○万円前後」と、目安と条件を書きます。' },
    { id: 'sn', cat: 'F', p: 1, im: 1, ef: 1, n: 'SNSへの案内', f: function (s) { return yes(s.sn); }, v: function (s) { return s.sn ? 'SNSへのリンクがあります' : 'トップページでは見つかりませんでした'; },
      why: 'いますぐ相談しない人と、つながり続けるための入口です。', todo: '更新しているSNSがあれば、サイトの一番下にリンクを置きます。更新していないものは載せません。' },
    { id: 'an', cat: 'G', p: 3, im: 3, ef: 1, n: 'アクセス計測', f: function (s) { return yes(s.an); }, v: function (s) { return s.an ? '計測の仕組みが見つかりました' : '計測の仕組みが見つかりませんでした'; },
      why: '何人が、どこから来て、どのページで帰ったかが分からないと、直す場所を勘で決めることになります。', todo: 'Googleアナリティクス（無料）を入れます。まず見るのは「訪問者数」と「問い合わせページを見た人数」の2つだけで十分です。' }
  ];
  // 影響の小さい項目は、できていなくても「惜しい」までにとどめる
  CHECKS.forEach(function (c) { if (c.im === 1) { var f = c.f; c.f = function (s) { var r = f(s); return r === null ? null : Math.max(r, 0.4); }; } });
  var NOSITE = { id: 'nosite', cat: 'C', im: 3, ef: 3, n: '自社サイトを持つ', r: 0, v: '自社サイトがありません',
    why: '紹介された人も、連絡する前に社名で検索します。確かめる場所がないと、そこで候補から外れることがあります。', todo: 'まずGoogleビジネス プロフィール（無料）に登録し、次に「事業内容・選ばれる理由・料金の目安・問い合わせ先」だけの1ページのサイトを用意します。' };

  // 気になっていることと、優先したい項目の対応
  var BOOST = {
    '新しいお客様が増えない': ['q2', 'q3', 'q6', 'ti', 'ct'], '紹介や常連に頼っている': ['q3', 'q6'], '何から始めるか分からない': ['q9', 'q2'],
    '担当者がいない・時間がない': ['q10', 'qa'], 'サイトが古い・活かせていない': ['vp', 'spd', 'q2', 'q4', 'ct', 'nosite'], '広告や外注の成果が見えない': ['q9', 'an'],
    '若い世代に届いていない': ['q7', 'sn', 'vp'], '採用につなげたい': ['q2', 'q7', 'vp']
  };
  var IND = {
    '製造業': ['「加工できる素材・サイズ・精度・最小ロット」を一覧で載せると、相手が依頼できるか判断しやすくなります。', '設備一覧と加工例の写真は、営業資料としてもそのまま使えます。', '展示会や既存取引先で聞かれた技術的な質問を、1問1ページの記事にすると検索の入口になります。'],
    '建設・工務店': ['施工事例は「地域・工事の種類・期間・費用の目安」をそろえて載せると、比べやすくなります。', '着工前と完成後の写真を、同じ角度で撮る決まりにします。', '見積りから着工までの流れと、追加費用が出る条件を先に書くと不安が減ります。'],
    '小売・EC': ['商品名だけでなく「用途・贈る相手・悩み」で探せるページを作ります。', '購入後のお礼と、使い切る頃の再案内を仕組みにすると、広告費をかけずに売上を伸ばせます。', '商品写真は、白背景に加えて使用場面とサイズ感が分かる1枚を用意します。'],
    '飲食': ['メニューと価格は、画像だけでなく文字でも載せます。検索やAIが読み取りやすくなります。', 'Googleマップの写真、営業時間、予約リンクを最優先で整えます。', '口コミには、良い評価にも厳しい評価にも短く返信します。見ているのは次のお客様です。'],
    '宿泊・観光': ['地図情報と基本案内を英語でも用意すると、訪日のお客様が旅行前に見つけやすくなります。', '「駅からの行き方」「荷物」「支払い方法」など、来る前の不安を先に答えます。', '予約サイト経由の方に、次回は直接予約する理由を伝えます。'],
    '生活・個人向けサービス': ['料金、所要時間、当日の流れを1ページにまとめると、初めての方の不安が減ります。', '担当者の顔ぶれや仕事の様子を見せると、頼みやすくなります。', 'リピートの間隔に合わせて、次の案内を送る時期を決めておきます。'],
    '法人向けサービス': ['「どんな会社の、どの業務が、どう変わるか」を業種別に書き分けます。', '検討中の人が社内で説明できるよう、1枚の概要資料を用意します。', '導入までの期間、必要な準備、費用の考え方を公開すると、話が早く進みます。'],
    '卸売・商社': ['取扱商品、最小の注文数、納期の目安、対応エリアを一覧にすると、新規の問い合わせが具体的になります。', '「小売店向け」「飲食店向け」のように、仕入れる側の業種別にページを分けます。', 'カタログの表紙だけでなく、よく出る商品を文字と写真でサイトに載せると、商品名の検索から見つけてもらえます。'],
    '運輸・物流': ['対応エリア、車両の種類、運べる荷物、保管の可否を一覧にすると、依頼できるかがすぐ伝わります。', '「急ぎの配送」「小口の定期便」のように、荷主の困りごと別に説明を分けます。', '採用のページに1日の流れと車両の写真を載せると、応募を考える人の不安が減ります。'],
    '不動産': ['物件の情報に加えて、エリアの暮らしやすさや相場の考え方を書くと、比較中の人の目に留まります。', '「売りたい」「貸したい」「買いたい」で入口を分け、それぞれの流れと費用を先に説明します。', '担当者の得意なエリアと相談できる内容を載せると、問い合わせのきっかけになります。'],
    '士業・コンサルティング': ['「相続」「創業」「労務」など、相談の内容ごとにページを分けると、検索した人が自分のことだと分かります。', '初回相談の時間、費用、持ち物、相談後の流れを先に書くと、連絡の迷いが減ります。', '法律や制度の改正を短く解説すると、専門性が伝わります。事例や広告の表現は、所属する会のルールを確かめてから載せます。'],
    '医療・歯科': ['患者さんの体験談は、医療広告のルールで載せられません。診療方針、設備、費用、通院回数の目安を具体的に書くことで信頼につなげます。', '診療時間、休診日、予約方法、駐車場を、サイトとGoogleマップで同じ内容にそろえます。', '「初めての方へ」のページに、受付から会計までの流れと持ち物をまとめます。'],
    '整体・治療院': ['施術の流れ、所要時間、料金、施術者の資格の有無を載せると、初めての方が安心して選べます。', '効果や体験談の書き方には、国の広告ガイドラインがあります。載せる前に確かめます。', '予約できる時間がすぐ分かるように、サイトとGoogleマップの両方に予約の入口を置きます。'],
    '介護・福祉': ['空き状況、対応できる範囲、費用の目安、見学の申し込み方法を載せると、急いで探しているご家族の助けになります。', '1日の過ごし方と食事の写真を、ご本人とご家族の許可を得て載せます。', 'ケアマネジャーなど紹介してくださる方に向けた、1枚の案内資料を用意します。'],
    '美容・理容': ['メニューごとに料金と所要時間を書き、どんな悩みの方に合うかを添えます。', '仕上がりの写真は、髪質や長さの説明を付けて、許可を得てからSNSとサイトの両方に載せます。', '次回の来店時期の目安をお帰りの際に伝え、予約の入口をLINEやSNSにも置きます。'],
    '教育・スクール': ['対象の年齢やレベル、クラスの人数、月謝、振替のルールを1ページにまとめます。', '体験の申し込みから入会までの流れを見せ、体験の当日の様子を写真で伝えます。', '新学期や試験の2〜3か月前から、その時期に多い相談を題材に発信します。'],
    '自動車販売・整備': ['車検、修理、点検の料金の目安と、代車の有無、かかる日数を先に書きます。', '「車検の時期」「タイヤの交換時期」に合わせた案内を仕組みにすると、次の来店につながります。', 'Googleマップで比べられやすい業種です。作業の様子の写真と、口コミへの返信を優先します。'],
    'IT・システム開発': ['「どんな会社の、どの業務が、どう変わるか」を、専門用語を使わずに書きます。', '開発の進め方、期間、費用の考え方、公開後の保守を先に説明すると、比べてもらいやすくなります。', '発注する側がよく迷うこと（見積りの見方、要件の決め方など）を記事にすると、検討の早い時期に見つけてもらえます。'],
    '食品・農林水産': ['作り手、産地、作り方の話は、ほかと比べにくい強みになります。写真と一緒に載せます。', '保存方法、日持ち、おいしい食べ方を書くと、ギフトや取り寄せの不安が減ります。', '個人のお客様向けと、飲食店や小売店への卸売では、ページと問い合わせ先を分けます。'],
    '人材・派遣': ['「人を探している会社」と「仕事を探している人」の入口を、最初の画面で分けます。', '得意な職種と業種、対応エリア、紹介までの日数の目安を具体的に書きます。', '採用がうまくいかない会社のよくある悩みと、その直し方を記事にすると、企業側の相談につながります。'],
    'その他': ['お客様からよく聞かれる質問を10個集めると、サイト、SNS、営業資料の題材になります。', 'まず「見つけてもらう」「比べてもらう」「連絡してもらう」のどこで止まっているかを確かめます。', '施策は一度に1つにしぼり、4週間続けてから次に進みます。']
  };
  var STAGES = [
    [80, '伸ばす段階', '土台は整っています。うまくいっている入口に、時間と予算を集める時期です。'],
    [65, 'あと一歩の段階', '基本はできています。弱い所を1〜2か所直すと、いまの集客がつながりやすくなります。'],
    [50, '土台を整える段階', 'できていることと、手つかずのことが混ざっています。直す順番を決めることが大切です。'],
    [35, 'これから育てる段階', '伸びしろが多く残っています。広告にお金を使う前に、無料でできる所から整えます。'],
    [0, '始める段階', 'これから仕組みを作る段階です。全部に手を出さず、次の3つにしぼって始めます。']
  ];
  var CM = {
    A: ['選ばれる理由が、具体的な言葉になっています。すべての施策の軸に使えます。', '選ばれる理由は書かれていますが、例や数字を足すとさらに伝わります。', '選ばれる理由を言葉にすることが、ほかの施策より先です。'],
    B: ['安心して見てもらえる土台があります。', '大きな問題はありませんが、直すと効く所が残っています。', '見る前に離れてしまう原因が、サイトの土台にあります。'],
    C: ['検索エンジンに内容が伝わる作りになっています。', '基本はありますが、検索から見つけてもらうための情報が一部足りません。', '検索した人に見つけてもらうための情報が、大きく不足しています。'],
    D: ['AIが会社の情報を読み取りやすい状態です。', '読み取りはできますが、会社の情報を補うとさらに伝わりやすくなります。', 'AIに会社のことを正しく伝える材料が、まだ足りません。'],
    E: ['相談したい人を迷わせない流れができています。', '入口はありますが、連絡前の不安を減らす情報が足りません。', '興味を持った人が、連絡の手前で離れている可能性があります。'],
    F: ['複数の入口と、つながり続ける仕組みがあります。', '発信やつながりはありますが、続ける仕組みに弱さがあります。', '新しいお客様との接点が限られています。入口を1つ増やすことから始めます。'],
    G: ['数字を見て判断する習慣があります。', '一部は把握できています。きっかけと結果をつなげて見る段階です。', '何が効いているかを確かめる材料がありません。記録を始めるのが先です。']
  };

  function label(q, i) { return q.o[i]; }
  function evaluate(ans, site) {
    var items = [];
    QUESTIONS.forEach(function (q) {
      var i = ans[q.id];
      items.push({ id: q.id, cat: q.cat, p: 3, im: q.im, ef: q.ef, n: q.n, r: i >= 0 && i <= 3 ? (3 - i) / 3 : null, v: 'ご回答：' + (label(q, i) || '未回答'), why: q.why, todo: q.todo });
    });
    // 体験談などの広告にルールがある業種では「お客様の声」をすすめず、採点からも外す
    if (/^(医療|整体)/.test(PROFILE[1].o[ans.ind] || '')) items.forEach(function (x) { if (x.id === 'q4') { x.r = null; x.v = '体験談などの広告にルールがある業種のため、採点していません'; } });
    if (site) CHECKS.forEach(function (c) {
      items.push({ id: c.id, cat: c.cat, p: c.p, im: c.im, ef: c.ef, n: c.n, r: c.f(site), v: c.v(site), why: c.why, todo: c.todo, auto: true });
    });
    var tw = 0, ts = 0;
    var cats = CATS.map(function (c) {
      var p = 0, g = 0;
      items.forEach(function (x) { if (x.cat === c.id && x.r !== null) { p += x.p; g += x.p * x.r; } });
      var s = p ? Math.round(g / p * 100) : null;
      if (s !== null) { tw += c.w; ts += c.w * s; }
      return { id: c.id, n: c.n, s: c.s, score: s, cm: s === null ? '' : CM[c.id][s >= 75 ? 0 : s >= 45 ? 1 : 2] };
    });
    var total = tw ? Math.round(ts / tw) : 0;
    var stage = STAGES.filter(function (x) { return total >= x[0]; })[0];
    var boost = {};
    (ans.worry || []).forEach(function (w) { (BOOST[PROFILE[0].o[w]] || []).forEach(function (k) { boost[k] = 1; }); });
    if (ans.nosite) items.push(NOSITE);
    var weak = items.filter(function (x) { return x.r !== null && x.r <= 0.67; }).map(function (x) {
      var must = (x.id === 'ix' || x.id === 'ssl' || x.id === 'nosite') && x.r === 0 ? 20 : 0;
      x.pr = (1 - x.r) * x.im * (boost[x.id] ? 1.6 : 1) * (x.ef === 1 ? 1.25 : x.ef === 2 ? 1 : 0.85) + must; return x;
    }).sort(function (a, b) { return b.pr - a.pr; });
    var top = [], used = {};
    weak.forEach(function (x) { if (top.length < 3 && !used[x.cat]) { top.push(x); used[x.cat] = 1; } });
    weak.forEach(function (x) { if (top.length < 3 && top.indexOf(x) < 0) top.push(x); });
    var rest = weak.filter(function (x) { return top.indexOf(x) < 0; });
    // 90日の進め方：最初の月は優先課題、次に手軽なもの、最後に時間のかかるもの
    var m2 = rest.filter(function (x) { return x.ef === 1; }).slice(0, 3), m3 = rest.filter(function (x) { return x.ef > 1; }).slice(0, 3);
    var sorted = cats.filter(function (c) { return c.score !== null; }).sort(function (a, b) { return b.score - a.score; });
    // 「原因の候補」は、最初に直すことの1つ目と同じ分野にそろえる
    var first = top[0] && cats.filter(function (c) { return c.id === top[0].cat; })[0], worst = first && first !== sorted[0] ? first : sorted[sorted.length - 1];
    return { total: total, stage: stage[1], lead: stage[2], cats: cats, items: items, top: top, plan: [top, m2, m3], best: sorted[0], worst: worst, ind: IND[PROFILE[1].o[ans.ind]] || IND['その他'], offer: offer(ans, site) };
  }
  function offer(ans, site) {
    if (ans.nosite || (site && !site.vp)) return { n: 'サイト制作 10万円〜', t: 'まず1ページのサイトから整えるのが合いそうです。複数ページの場合は30万円〜です。' };
    if (ans.bud >= 3 && ans.when <= 1) return { n: '社外マーケティング部 月15万円〜', t: '優先課題から1〜2つを選び、実行と見直しを毎月一緒に進める形が合いそうです。広告費は別途です。' };
    return { n: '集客診断 5万円〜', t: 'まずは自社でできる所から始めるのがおすすめです。アクセス数や競合まで詳しく調べて順番を決めたい場合は、有料の集客診断があります。' };
  }

  // HTMLから読み取れる事実だけを取り出す
  function parse(html, robots, sitemapOk, url, header) {
    var H = String(html || ''), body = H.replace(/<!--[\s\S]*?-->/g, ' ');
    var vis = body.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, ' ');
    var dec = function (t) { return t.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim(); };
    var text = dec(vis.replace(/<head\b[\s\S]*?<\/head>/i, ' ')), tags = function (n) { return body.match(new RegExp('<' + n + '\\b[^>]*>', 'gi')) || []; };
    var attr = function (t, a) { var m = t.match(new RegExp('\\s' + a + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i')); return m ? (m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4]) : null; };
    var meta = function (k) { var r = null; tags('meta').forEach(function (t) { var n = attr(t, 'name') || attr(t, 'property'); if (r === null && n && n.toLowerCase() === k) r = attr(t, 'content') || ''; }); return r === null ? null : dec(r); };
    var hrefs = tags('a').map(function (t) { return attr(t, 'href') || ''; }).join('\n');
    var links = (vis.match(/<(a|button)\b[\s\S]*?<\/\1\s*>/gi) || []).map(dec).join('\n');
    var imgs = tags('img').filter(function (t) { return !/^data:image\/gif/i.test(attr(t, 'src') || ''); });
    var ld = (body.match(/<script\b[^>]*application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) || []).join('\n');
    var tm = vis.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || body.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    var mr = ((meta('robots') || '') + ',' + (meta('googlebot') || '') + ',' + (header || '')).toLowerCase();
    return {
      ssl: /^https:/i.test(url), vp: /width\s*=\s*device-width/i.test(meta('viewport') || ''), spd: null, lcp: null, og: !!meta('og:image'),
      t: tm ? dec(tm[1]).slice(0, 90) : '', dl: (meta('description') || '').length, h1: tags('h1').length, tx: text.length,
      ix: !/noindex|\bnone\b/.test(mr) && allowed(robots, 'googlebot'), sm: !!sitemapOk || /^\s*sitemap\s*:/im.test(robots || ''),
      im: imgs.length, al: imgs.filter(function (t) { return !/\salt(\s|=|\/|>)/i.test(t); }).length,
      ai: ['oai-searchbot', 'perplexitybot', 'claude-searchbot'].every(function (b) { return allowed(robots, b); }),
      ld: !!ld, org: /"@type"\s*:\s*\[?\s*"[^"]*(Organization|Corporation|Business|Service|Store|Restaurant|Hotel|Shop|Contractor|Dentist|Physician)/i.test(ld),
      fq: /よくある(ご)?質問|FAQ|Q\s*&\s*A/i.test(text + ld), co: /会社概要|企業情報|会社案内|会社情報|店舗情報|運営会社|代表紹介|事業者|アクセス|所在地/.test(text),
      ct: /mailto:|contact|inquiry|toiawase|line\.me|lin\.ee/i.test(hrefs) || /問い?合わ?せ|相談|見積|予約|資料請求|申し?込/.test(links),
      tel: /(^|\n)\s*tel:/i.test(hrefs), pr: /料金|価格|費用|[0-9０-９,，]+\s*万?円|[¥￥]\s*[0-9]/.test(text),
      sn: /(instagram|facebook|twitter|x|tiktok|youtube|line)\.(com|me)\//i.test(hrefs), an: /googletagmanager\.com|google-analytics\.com|gtag\(|clarity\.ms|matomo/i.test(body)
    };
  }
  // robots.txt でトップページの読み取りが許可されているか（最も長く一致した規則を使う）
  function allowed(txt, bot) {
    var groups = [], cur = null, open = false;
    String(txt || '').split(/\r?\n/).forEach(function (l) {
      var m = l.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/); if (!m) return;
      var k = m[1].toLowerCase(), v = m[2];
      if (k === 'user-agent') { if (!open) { cur = { a: [], r: [] }; groups.push(cur); open = true; } cur.a.push(v.toLowerCase()); }
      else if (k === 'allow' || k === 'disallow') { open = false; if (cur && v) cur.r.push([k === 'allow', v]); }
      else if (k !== 'sitemap') open = false;
    });
    var g = groups.filter(function (x) { return x.a.indexOf(bot) >= 0; }); if (!g.length) g = groups.filter(function (x) { return x.a.indexOf('*') >= 0; });
    var ok = true, best = -1;
    g.forEach(function (x) { x.r.forEach(function (r) {
      if (!/^\/?\*?\$?$/.test(r[1])) return; // トップページに当てはまる規則だけ
      if (r[1].length > best || (r[1].length === best && r[0])) { best = r[1].length; ok = r[0]; }
    }); });
    return ok;
  }
  // 入力されたURLを整える。公開サイト以外（IPアドレス、社内名など）は受け付けない
  function cleanUrl(u) {
    u = String(u || '').normalize('NFKC').trim(); if (!u || /\s/.test(u) || u.length > 300) return '';
    var m = u.replace(/^(?!https?:\/\/)/i, 'https://').match(/^(https?):\/\/([^\/?#:@]+)([\/?][^#]*)?(#.*)?$/i); if (!m) return '';
    var h = m[2].toLowerCase();
    if (!/^([^\s.]+\.)+[a-z][a-z0-9-]{1,}$/i.test(h) || /\.(local|internal|localhost|test|example|invalid|lan)$/.test(h)) return '';
    return m[1].toLowerCase() + '://' + h + (m[3] || '/');
  }
  function host(u) { var m = String(u || '').match(/^https?:\/\/([^\/?#]+)/); return m ? m[1].replace(/^www\./, '') : ''; }
  function cleanAnswers(a) {
    a = a || {}; var r = { nosite: !!a.nosite };
    PROFILE.concat(QUESTIONS, GOALS).forEach(function (q) {
      if (q.multi) r[q.id] = (Array.isArray(a[q.id]) ? a[q.id] : []).filter(function (i) { return q.o[i] !== undefined; }).slice(0, q.multi);
      else r[q.id] = Number.isInteger(a[q.id]) && q.o[a[q.id]] !== undefined ? a[q.id] : -1;
    });
    return r;
  }
  return { V: 2, CATS: CATS, PROFILE: PROFILE, QUESTIONS: QUESTIONS, GOALS: GOALS, CHECKS: CHECKS, evaluate: evaluate, parse: parse, cleanUrl: cleanUrl, host: host, cleanAnswers: cleanAnswers };
})();
