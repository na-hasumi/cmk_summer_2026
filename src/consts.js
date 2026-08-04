/********************************************************************
* プロジェクト共通の定数
*
* サイトの中身（公開先・メタ情報・お品書きの画像）は原則ここだけを書き換える。
**********************************************************************/

// 慣性スクロール（Lenis）を使うか
// スクロール周りの不具合を切り分けるときは、まずここを false にして再現するか確認する。
// false でもスクロール系 API は同じまま動作する。
export const USE_SMOOTH_SCROLL = true;

// パス
// 公開先が「ドメイン直下」でない場合（例: https://example.com/cmk/）は BASE_DIR を '/cmk/' にする
export const BASE_HOST = 'https://example.com';
export const BASE_DIR = '/';
export const IMG_PATH = BASE_DIR + 'images/';

// イベント情報（メタ情報の組み立てに使う）
export const EVENT = {
    name: 'コミックマーケット108',   // ※開催回は要確認
    date: '1日目 2026.08.15 (土)',
    space: '西1 "へ" 07a',
    circle: 'なるなるなるけ',
    // 値札に出す金額。'¥500' / '500円' / '無料' のどれでも、数字だけ大きく組まれる
    cost: '¥500'
};

// 値札の下に入れる飾り文字（意味は無いので好きな文字列でよい）
export const PRICE_NOTE = 'MAKE THINGS BETTER';

// メタ関係
export const SITE_NAME = `${EVENT.circle}｜${EVENT.name} お品書き`;
export const SITE_DESCRIPTION = `${EVENT.name}（${EVENT.date}）${EVENT.space}「${EVENT.circle}」の頒布物お品書きです。`;
export const SEPARATOR = ' | ';
export const OGP_IMAGE = IMG_PATH + 'common/ogp.png';

// スライダーの切り替えアニメーション
// 枠は固定で、その中（窓の部分）だけが切り替わる。窓は外にはみ出す分を切るので、
// 窓の中で完結する 'flip' / 'fade' が相性が良い。
// 'flip'  … イラストを裏返すようにくるくる回転して切り替わる
// 'fade'  … ふわっと入れ替わる
// 'cards' … 束をめくるように切り替わる（窓の外へ出る分は切れる）
// 'cube'  … 立方体が回転して切り替わる（同上）
export const SLIDER_EFFECT = 'flip';

// 切り替わるときに、カードが手前に浮き上がってストンと落ちる動きを足すか
// （細かい調整値は ItemSlider.astro の LIFT）
export const SLIDER_LIFT = true;

// カードの背後に後光（光の玉＋放射状の光線）を出すか
// ※ true でも出るのは PC だけ。スマホ・タブレットでは描画が重すぎて
//   めくり自体がカクつくため、$breakpoints の 'pc' で切っている
export const SLIDER_HALO = true;

// サムネ・スクショ撮影用モード
// true にすると 矢印・ページ送りを出さず、自動スライドも止める（画面に UI が写り込まない）。
// スライドの切り替えはキーボードの左右キー、またはドラッグ／スワイプで行う。
// ※撮影が終わったら false に戻すこと
export const CAPTURE_MODE = false;

// ページの上下に KEEP OUT テープ風の帯を貼って、文字を流すか
export const SHOW_TAPE = true;

// テープと背景の斜めストライプ、両方で使う文字
export const TAPE_TEXT = 'ZENLESS ZONE ZERO';

// 頒布物の情報
// 枠（ケース）は全スライド共通の1つだけなので、本の情報もここに1つ持つ。
// スライダーで切り替わるのは、この枠の中に入るイラスト（ITEMS）だけ。
// - title / subtitle … 枠の下の帯に出る見出し（subtitle は英字で組まれる）
// - tags … 帯の下に並ぶ小さな札（判型・ページ数・色数など。数は自由）
// - url … 入れるとタグの並びの最後にリンク札（地球アイコン）が出る。空なら出ない
// - isNew … 左上に NEW バッジを出すか
// - code … 右のレールに縦書きで出る文字
export const BOOK = {
    title: 'ZZZの本+α vol.2',
    subtitle: 'ZENLESS ART COLLECTION',
    tags: ['B5', '18P', 'FULL COLOR'],
    url: '',
    isNew: true,
    code: 'BOOK 02',
};

// 枠の中で切り替わるイラスト
// - img は IMG_PATH からの相対パス
// - width / height は「画像データの実サイズ」を入れる（規約どおり表示サイズの2倍で書き出す）
// - 枠の大きさは ITEMS[0] の縦横比から決まるので、画像は全部同じ縦横比で用意する
export const ITEMS = [
    {
        img: 'items/item_01.webp',
        alt: '収録イラスト1',
        width: 1440,
        height: 2037,
    },
    {
        img: 'items/item_02.webp',
        alt: '収録イラスト2',
        width: 1440,
        height: 2037,
    },
    {
        img: 'items/item_03.webp',
        alt: '収録イラスト3',
        width: 1440,
        height: 2037,
    },
    {
        img: 'items/item_04.webp',
        alt: '収録イラスト4',
        width: 1440,
        height: 2037,
    },
    {
        img: 'items/item_05.webp',
        alt: '収録イラスト5',
        width: 1440,
        height: 2037,
    },
    {
        img: 'items/item_06.webp',
        alt: '収録イラスト6',
        width: 1440,
        height: 2037,
    },
    {
        img: 'items/item_07.webp',
        alt: '収録イラスト7',
        width: 1440,
        height: 2037,
    },
];
