export type NotebookTab = "basics" | "wishes" | "gourmet" | "packing" | "notes" | "photos" | "memories" | "sns";
export type Wish = { id: number; name: string; priority: string; hours: string; closed: string; price: string; officialUrl: string; mapUrl: string; memo: string };
export type Gourmet = { id: number; name: string; genre: string; hours: string; closed: string; budget: string; tabelogUrl: string; mapUrl: string; bookingUrl: string; review: string; photo: string };
export type AlbumPhoto = { id: number; url: string; caption: string };

export type NotebookData = {
  basics: { name: string; startDate: string; endDate: string; people: string; transport: string; budget: string; members: string };
  wishes: Wish[];
  gourmet: Gourmet[];
  packing: { id: number; text: string; checked: boolean }[];
  notes: { before: string; during: string; after: string };
  photos: AlbumPhoto[];
  memories: { best: string; laugh: string; returnAgain: string; rating: number; overall: string };
};

type NotebookPhotos = { ghibli: string; beach: string; shrine: string; street: string };

export const notebookTabs: { id: NotebookTab; icon: string; label: string }[] = [
  { id: "basics", icon: "旅", label: "基本情報" },
  { id: "wishes", icon: "♡", label: "行きたい" },
  { id: "gourmet", icon: "♨", label: "グルメ" },
  { id: "packing", icon: "✓", label: "持ち物" },
  { id: "notes", icon: "✎", label: "メモ" },
  { id: "photos", icon: "▧", label: "写真" },
  { id: "memories", icon: "★", label: "思い出" },
  { id: "sns", icon: "#", label: "SNS" },
];

export function createInitialNotebook(title: string, photos: NotebookPhotos): NotebookData {
  return {
    basics: { name: title, startDate: "2026-08-16", endDate: "2026-08-18", people: "2", transport: "新幹線・近鉄・バス", budget: "120,000円", members: "ふたり" },
    wishes: [
      { id: 1, name: "ジブリパーク", priority: "絶対行く", hours: "10:00〜17:00", closed: "火曜日", price: "予約チケット制", officialUrl: "https://ghibli-park.jp/", mapUrl: "https://maps.google.com/?q=ジブリパーク", memo: "歩きやすい靴と水分を忘れずに" },
      { id: 2, name: "鳥羽の海", priority: "絶対行く", hours: "午前がおすすめ", closed: "—", price: "無料", officialUrl: "https://www.toba.gr.jp/", mapUrl: "https://maps.google.com/?q=鳥羽+海水浴場", memo: "青い海で夏らしい写真を撮る" },
    ],
    gourmet: [{ id: 1, name: "伊勢のおかげ横丁グルメ", genre: "食べ歩き", hours: "9:30〜17:00", closed: "店舗による", budget: "3,000円", tabelogUrl: "https://tabelog.com/", mapUrl: "https://maps.google.com/?q=おかげ横丁", bookingUrl: "https://okageyokocho.com/", review: "", photo: photos.street }],
    packing: [
      { id: 1, text: "ジブリパークのチケット", checked: true },
      { id: 2, text: "水着・タオル・サンダル", checked: false },
      { id: 3, text: "日焼け止め・帽子", checked: false },
      { id: 4, text: "モバイルバッテリー", checked: false },
    ],
    notes: { before: "行きたい場所を二人で相談する。予約時間と移動を最終確認！", during: "", after: "" },
    photos: [
      { id: 1, url: photos.ghibli, caption: "物語の世界へ" },
      { id: 2, url: photos.beach, caption: "青い海ではしゃぐ夏" },
      { id: 3, url: photos.shrine, caption: "神様の森を歩く" },
    ],
    memories: { best: "", laugh: "", returnAgain: "また来たい！", rating: 5, overall: "" },
  };
}
