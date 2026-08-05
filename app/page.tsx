"use client";

import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { createInitialNotebook, type Gourmet, type NotebookData, type NotebookTab, notebookTabs, type Wish } from "./notebook-model";

type Spot = {
  id: number;
  day: number;
  time: string;
  duration: string;
  name: string;
  area: string;
  description: string;
  tip: string;
  transport: string;
  image: string;
  lat: number;
  lng: number;
  category: string;
  mapUrl: string;
  officialUrl: string;
  travelTime?: string;
  distance?: string;
  route?: string;
  station?: string;
  walk?: string;
  transfer?: string;
  directionsUrl?: string;
  relatedLinks?: RelatedLink[];
};

type RelatedLink = {
  id: number;
  title: string;
  url: string;
  type: "記事" | "ショップ" | "予約" | "SNS";
};

type PhotoTarget =
  | { kind: "hero"; label: string }
  | { kind: "day"; dayIndex: number; label: string }
  | { kind: "spot"; spotId: number; label: string };

type SharedTripPayload = {
  spots: Spot[];
  notebook: NotebookData;
  coverPhotos: { hero: string; days: string[] };
  coverPhotoLinks: { hero: string; days: string[] };
};

type SharedTripResponse = {
  id: string;
  key?: string;
  data: SharedTripPayload;
  version: number;
  updatedAt?: string;
  error?: string;
};

const tripTitle = "ジブリも海水浴も神様も！子どもに戻る夏！";
const tripSubtitle = "一緒にワクワクしようね♪仲良く盛り上がる二人の夏休み";

const photos = {
  hero: "/hero-summer-v2.png",
  beach: "/toba-beach-v2.png",
  train: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1600&q=86",
  ghibli: "https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?auto=format&fit=crop&w=1600&q=86",
  city: "https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=1600&q=86",
  coast: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1600&q=86",
  cafe: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1600&q=86",
  onsen: "https://images.unsplash.com/photo-1545048702-79362596cdc9?auto=format&fit=crop&w=1600&q=86",
  shrine: "https://images.unsplash.com/photo-1478436127897-769e1b3f0f36?auto=format&fit=crop&w=1600&q=86",
  street: "https://images.unsplash.com/photo-1480796927426-f609979314bd?auto=format&fit=crop&w=1600&q=86",
};

const days = [
  { label: "Day 1", date: "8/16 SUN", place: "名古屋", theme: "物語の扉をひらく", weather: "☀ 34°", color: "#e97756" },
  { label: "Day 2", date: "8/17 MON", place: "鳥羽", theme: "海ではしゃいで、湯にほどける", weather: "☀ 32°", color: "#318d83" },
  { label: "Day 3", date: "8/18 TUE", place: "伊勢", theme: "神様に会いにいく朝", weather: "☁ 31°", color: "#94784f" },
];

const initialSpots: Spot[] = [
  { id: 1, day: 0, time: "07:00", duration: "1h 40m", name: "東京駅から出発！", area: "東京", description: "駅弁を選んだら、いよいよ夏休みのはじまり。新幹線の窓から変わる景色も旅の一部です。", tip: "発車20分前集合。飲み物も忘れずに。", transport: "東海道新幹線", image: photos.train, lat: 35.6812, lng: 139.7671, category: "START", mapUrl: "https://maps.google.com/?q=東京駅", officialUrl: "https://www.tokyoinfo.com/" },
  { id: 2, day: 0, time: "08:39", duration: "20m", name: "名古屋駅で身軽に", area: "名駅", description: "ホテルへ荷物を預けて、ワクワクだけを持って出発。名古屋の朝の空気を感じよう。", tip: "新幹線口からホテルまでの道を事前確認。", transport: "徒歩", image: photos.city, lat: 35.1709, lng: 136.8815, category: "ARRIVAL", mapUrl: "https://maps.google.com/?q=名古屋駅", officialUrl: "https://www.nagoyastation.com/" },
  { id: 3, day: 0, time: "10:30", duration: "5h", name: "ジブリパーク", area: "愛・地球博記念公園", description: "あの物語の中へ。建物、小道、秘密の景色を二人で見つける、今日いちばんの冒険。", tip: "歩きやすい靴と水分を。予約画面はすぐ出せるように。", transport: "地下鉄＋リニモ・約55分", image: photos.ghibli, lat: 35.1749, lng: 137.0905, category: "MAIN EVENT", mapUrl: "https://maps.google.com/?q=ジブリパーク", officialUrl: "https://ghibli-park.jp/" },
  { id: 4, day: 0, time: "18:30", duration: "1h 30m", name: "名古屋めしで乾杯", area: "名駅", description: "味噌かつ、手羽先、どて煮。今日見つけた“好き”を話しながら、名古屋の夜を味わいます。", tip: "混雑に備えて候補店を2軒用意。", transport: "電車＋徒歩", image: photos.cafe, lat: 35.169, lng: 136.884, category: "DINNER", mapUrl: "https://maps.google.com/?q=名古屋めし+名古屋駅", officialUrl: "https://www.nagoya-info.jp/gourmet/" },
  { id: 5, day: 1, time: "08:00", duration: "45m", name: "喫茶店のモーニング", area: "名駅", description: "小倉トーストとコーヒーで作戦会議。海へ向かう朝は、少しだけ早起きも楽しい。", tip: "人気店は開店直後がおすすめ。", transport: "徒歩", image: photos.cafe, lat: 35.1698, lng: 136.886, category: "BREAKFAST", mapUrl: "https://maps.google.com/?q=名古屋モーニング+名古屋駅", officialUrl: "https://www.nagoya-info.jp/gourmet/" },
  { id: 6, day: 1, time: "09:10", duration: "1h 40m", name: "近鉄特急で鳥羽へ", area: "名古屋 → 鳥羽", description: "街の景色が田園に、そして海へ。車窓を眺めながら、今日やりたいことを話そう。", tip: "進行方向左側は伊勢湾の景色が見やすい。", transport: "近鉄特急", image: photos.train, lat: 34.4867, lng: 136.842, category: "TRANSFER", mapUrl: "https://maps.google.com/?q=鳥羽駅", officialUrl: "https://www.kintetsu.co.jp/" },
  { id: 7, day: 1, time: "11:20", duration: "2h", name: "鳥羽の海で夏休み", area: "鳥羽", description: "サンダルを脱いで、きらきらの波打ち際へ。大人も子どもに戻って、青い海と夏空を全力で楽しむ時間。", tip: "日焼け止め、タオル、着替えを取り出しやすく。", transport: "バス・約15分", image: photos.beach, lat: 34.4751, lng: 136.858, category: "BEACH", mapUrl: "https://maps.google.com/?q=鳥羽+海水浴場", officialUrl: "https://www.toba.gr.jp/" },
  { id: 8, day: 1, time: "13:40", duration: "1h", name: "海鮮ランチ", area: "鳥羽駅周辺", description: "泳いだあとのごほうびは、伊勢海老や地魚。青い海の近くで食べるお昼は格別です。", tip: "遅めの昼食でも営業中か確認。", transport: "バス＋徒歩", image: photos.beach, lat: 34.4859, lng: 136.8434, category: "LUNCH", mapUrl: "https://maps.google.com/?q=鳥羽+海鮮ランチ", officialUrl: "https://www.toba.gr.jp/spot/food/" },
  { id: 9, day: 1, time: "15:00", duration: "STAY", name: "戸田家 南館", area: "鳥羽", description: "潮風を感じる温泉宿へ。夕暮れの海を眺めて、予定を詰めない贅沢な夜に。", tip: "夕食前の露天風呂がおすすめ。", transport: "送迎バス", image: photos.onsen, lat: 34.4845, lng: 136.839, category: "HOTEL", mapUrl: "https://maps.google.com/?q=戸田家+鳥羽", officialUrl: "https://www.todaya.co.jp/" },
  { id: 10, day: 2, time: "08:30", duration: "25m", name: "朝の近鉄で伊勢へ", area: "鳥羽 → 伊勢", description: "海の余韻を連れて、神様のまちへ。朝の車内は今日の願いごとを考える時間。", tip: "大きな荷物は伊勢市駅のロッカーへ。", transport: "近鉄", image: photos.train, lat: 34.491, lng: 136.709, category: "TRANSFER", mapUrl: "https://maps.google.com/?q=伊勢市駅", officialUrl: "https://www.kintetsu.co.jp/" },
  { id: 11, day: 2, time: "09:15", duration: "1h", name: "伊勢神宮 外宮", area: "豊受大神宮", description: "木漏れ日の参道を歩き、まずは外宮から。旅の最終日を静かな気持ちで始めます。", tip: "正宮では撮影できる場所を確認して。", transport: "徒歩", image: photos.shrine, lat: 34.4875, lng: 136.7038, category: "SHRINE", mapUrl: "https://maps.google.com/?q=伊勢神宮+外宮", officialUrl: "https://www.isejingu.or.jp/" },
  { id: 12, day: 2, time: "11:00", duration: "1h 30m", name: "伊勢神宮 内宮", area: "皇大神宮", description: "五十鈴川を渡り、深い緑の参道へ。二人の夏の思い出に、まっすぐ手を合わせよう。", tip: "宇治橋の前で記念写真を。", transport: "路線バス", image: photos.shrine, lat: 34.455, lng: 136.7257, category: "SHRINE", mapUrl: "https://maps.google.com/?q=伊勢神宮+内宮", officialUrl: "https://www.isejingu.or.jp/" },
  { id: 13, day: 2, time: "12:40", duration: "1h 40m", name: "おはらい町・おかげ横丁", area: "宇治今在家町", description: "伊勢うどん、赤福、かわいい工芸品。気になるものを半分こしながら、最後の寄り道。", tip: "お土産は帰り際にまとめて。", transport: "徒歩", image: photos.street, lat: 34.4601, lng: 136.7213, category: "WALK & EAT", mapUrl: "https://maps.google.com/?q=おかげ横丁", officialUrl: "https://okageyokocho.com/" },
  { id: 14, day: 2, time: "15:10", duration: "3h 20m", name: "思い出を連れて東京へ", area: "伊勢 → 東京", description: "写真を見返しながら帰路へ。“また行こうね”までが、私たちの夏休みです。", tip: "名古屋での乗り換え時間に余裕を。", transport: "近鉄特急＋新幹線", image: photos.train, lat: 35.6812, lng: 139.7671, category: "GO HOME", mapUrl: "https://maps.google.com/?q=東京駅", officialUrl: "https://global.jr-central.co.jp/ja/" },
];

const initialNotebook = createInitialNotebook(tripTitle, photos);
const initialCoverPhotos = { hero: photos.hero, days: [photos.ghibli, photos.beach, photos.shrine] };
const initialCoverPhotoLinks = { hero: "", days: ["", "", ""] };

export default function Home() {
  const [day, setDay] = useState(0);
  const [spots, setSpots] = useState<Spot[]>(initialSpots);
  const [selected, setSelected] = useState<Spot | null>(null);
  const [editing, setEditing] = useState<Spot | null>(null);
  const [mode, setMode] = useState<"both" | "plan" | "map">("both");
  const [notice, setNotice] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [notebook, setNotebook] = useState<NotebookData>(initialNotebook);
  const [notebookTab, setNotebookTab] = useState<NotebookTab>("basics");
  const [notebookLoaded, setNotebookLoaded] = useState(false);
  const [snsText, setSnsText] = useState("");
  const [coverPhotos, setCoverPhotos] = useState(initialCoverPhotos);
  const [coverPhotosLoaded, setCoverPhotosLoaded] = useState(false);
  const [photoTarget, setPhotoTarget] = useState<PhotoTarget | null>(null);
  const [photoDraft, setPhotoDraft] = useState("");
  const [photoOfficialUrl, setPhotoOfficialUrl] = useState("");
  const [photoResolving, setPhotoResolving] = useState(false);
  const [photoResolveError, setPhotoResolveError] = useState("");
  const [coverPhotoLinks, setCoverPhotoLinks] = useState(initialCoverPhotoLinks);
  const [coverPhotoLinksLoaded, setCoverPhotoLinksLoaded] = useState(false);
  const [editingLinks, setEditingLinks] = useState<RelatedLink[]>([]);
  const [routeSearching, setRouteSearching] = useState(false);
  const editFormRef = useRef<HTMLFormElement | null>(null);
  const dragId = useRef<number | null>(null);
  const sharedReadyRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [shareId, setShareId] = useState("");
  const [shareKey, setShareKey] = useState("");
  const [shareStatus, setShareStatus] = useState<"local" | "loading" | "saving" | "saved" | "error">("local");
  const [shareError, setShareError] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("odekake-biyori-summer-album-v3");
      if (saved) {
        const restored = JSON.parse(saved) as Spot[];
        setSpots(restored.map((spot) =>
          spot.day === 1 && (spot.id === 7 || spot.id === 8) && spot.image === photos.coast
            ? { ...spot, image: photos.beach }
            : spot,
        ));
      }
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem("odekake-biyori-summer-album-v3", JSON.stringify(spots));
  }, [spots, loaded]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("odekake-personal-notebook-v1");
      if (saved) setNotebook(JSON.parse(saved) as NotebookData);
    } finally {
      setNotebookLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (notebookLoaded) localStorage.setItem("odekake-personal-notebook-v1", JSON.stringify(notebook));
  }, [notebook, notebookLoaded]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("odekake-cover-photos-v1");
      if (saved) setCoverPhotos(JSON.parse(saved));
    } finally {
      setCoverPhotosLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (coverPhotosLoaded) localStorage.setItem("odekake-cover-photos-v1", JSON.stringify(coverPhotos));
  }, [coverPhotos, coverPhotosLoaded]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("odekake-cover-photo-links-v1");
      if (saved) setCoverPhotoLinks(JSON.parse(saved));
    } finally {
      setCoverPhotoLinksLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (coverPhotoLinksLoaded) localStorage.setItem("odekake-cover-photo-links-v1", JSON.stringify(coverPhotoLinks));
  }, [coverPhotoLinks, coverPhotoLinksLoaded]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("trip") || "";
    const key = params.get("key") || "";
    if (!id || !key) return;
    const timer = setTimeout(() => {
      setShareStatus("loading");
      setShareId(id);
      setShareKey(key);
      fetch(`/api/shared-trip?id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`)
      .then(async (response) => {
        const result = await response.json() as SharedTripResponse;
        if (!response.ok) throw new Error(result.error || "共有旅行を読み込めませんでした");
        const backupKey = "odekake-device-backup-v1";
        if (!localStorage.getItem(backupKey)) {
          localStorage.setItem(backupKey, JSON.stringify({
            savedAt: new Date().toISOString(),
            spots: localStorage.getItem("odekake-biyori-summer-album-v3"),
            notebook: localStorage.getItem("odekake-personal-notebook-v1"),
            coverPhotos: localStorage.getItem("odekake-cover-photos-v1"),
            coverPhotoLinks: localStorage.getItem("odekake-cover-photo-links-v1"),
          }));
        }
        setSpots(result.data.spots);
        setNotebook(result.data.notebook);
        setCoverPhotos(result.data.coverPhotos);
        setCoverPhotoLinks(result.data.coverPhotoLinks);
        setShareStatus("saved");
        setTimeout(() => { sharedReadyRef.current = true; }, 0);
      })
      .catch((error) => {
        setShareStatus("error");
        setShareError(error instanceof Error ? error.message : "共有旅行を読み込めませんでした");
      });
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!shareId || !shareKey || !sharedReadyRef.current || !loaded || !notebookLoaded || !coverPhotosLoaded || !coverPhotoLinksLoaded) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      setShareStatus("saving");
      try {
        const response = await fetch("/api/shared-trip", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: shareId, key: shareKey, data: { spots, notebook, coverPhotos, coverPhotoLinks } }),
        });
        const result = await response.json() as SharedTripResponse;
        if (!response.ok) throw new Error(result.error || "共有データを保存できませんでした");
        setShareStatus("saved");
        setShareError("");
      } catch (error) {
        setShareStatus("error");
        setShareError(error instanceof Error ? error.message : "共有データを保存できませんでした");
      }
    }, 1200);
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [shareId, shareKey, spots, notebook, coverPhotos, coverPhotoLinks, loaded, notebookLoaded, coverPhotosLoaded, coverPhotoLinksLoaded]);

  const current = useMemo(() => spots.filter((spot) => spot.day === day), [spots, day]);

  useEffect(() => {
    const cssId = "leaflet-css";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    const startMap = () => {
      // Leaflet is loaded from its official browser bundle at runtime.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const L = (window as unknown as { L?: any }).L;
      const element = document.getElementById("trip-map");
      if (!L || !element || (element as HTMLElement & { _leaflet_id?: number })._leaflet_id) return;
      const map = L.map(element, { zoomControl: true, scrollWheelZoom: false }).setView(
        current.length ? [current[0].lat, current[0].lng] : [35.1, 136.9],
        day === 0 ? 10 : 11,
      );
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
      }).addTo(map);
      const bounds: [number, number][] = [];
      current.forEach((spot, index) => {
        bounds.push([spot.lat, spot.lng]);
        const icon = L.divIcon({
          className: "custom-marker",
          html: `<span>${index + 1}</span>`,
          iconSize: [38, 38],
        });
        L.marker([spot.lat, spot.lng], { icon })
          .addTo(map)
          .bindPopup(`<b>${spot.time}　${spot.name}</b>`);
      });
      if (bounds.length > 1) {
        L.polyline(bounds, { color: days[day].color, weight: 4, opacity: 0.78, dashArray: "8 9" }).addTo(map);
        map.fitBounds(bounds, { padding: [34, 34] });
      }
      (window as unknown as { tripMap?: unknown }).tripMap = map;
    };

    const script = document.getElementById("leaflet-js") as HTMLScriptElement | null;
    if (script) setTimeout(startMap, 50);
    else {
      const nextScript = document.createElement("script");
      nextScript.id = "leaflet-js";
      nextScript.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      nextScript.onload = startMap;
      document.body.appendChild(nextScript);
    }
  }, [current, day, mode]);

  function showNotice(message: string) {
    setNotice(message);
    setTimeout(() => setNotice(""), 2200);
  }

  function sharedUrl(id = shareId, key = shareKey) {
    return `${window.location.origin}${window.location.pathname}?trip=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`;
  }

  async function startSharing() {
    if (shareId && shareKey) {
      await navigator.clipboard.writeText(sharedUrl());
      showNotice("共同編集リンクをコピーしました");
      return;
    }
    setShareStatus("saving");
    setShareError("");
    try {
      const response = await fetch("/api/shared-trip", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ data: { spots, notebook, coverPhotos, coverPhotoLinks } }),
      });
      const result = await response.json() as SharedTripResponse;
      if (!response.ok || !result.key) throw new Error(result.error || "共有を開始できませんでした");
      setShareId(result.id);
      setShareKey(result.key);
      setSpots(result.data.spots);
      setNotebook(result.data.notebook);
      setCoverPhotos(result.data.coverPhotos);
      setCoverPhotoLinks(result.data.coverPhotoLinks);
      setShareStatus("saved");
      sharedReadyRef.current = true;
      window.history.replaceState({}, "", sharedUrl(result.id, result.key));
      await navigator.clipboard.writeText(sharedUrl(result.id, result.key));
      showNotice("共有を開始し、リンクをコピーしました");
    } catch (error) {
      setShareStatus("error");
      setShareError(error instanceof Error ? error.message : "共有を開始できませんでした");
    }
  }

  async function reloadSharedTrip() {
    if (!shareId || !shareKey) return;
    setShareStatus("loading");
    try {
      const response = await fetch(`/api/shared-trip?id=${encodeURIComponent(shareId)}&key=${encodeURIComponent(shareKey)}`, { cache: "no-store" });
      const result = await response.json() as SharedTripResponse;
      if (!response.ok) throw new Error(result.error || "最新データを読み込めませんでした");
      sharedReadyRef.current = false;
      setSpots(result.data.spots);
      setNotebook(result.data.notebook);
      setCoverPhotos(result.data.coverPhotos);
      setCoverPhotoLinks(result.data.coverPhotoLinks);
      setShareStatus("saved");
      setTimeout(() => { sharedReadyRef.current = true; }, 0);
      showNotice("旅行相手の最新編集を読み込みました");
    } catch (error) {
      setShareStatus("error");
      setShareError(error instanceof Error ? error.message : "最新データを読み込めませんでした");
    }
  }

  function openPhotoEditor(target: PhotoTarget, currentPhoto: string) {
    setPhotoTarget(target);
    setPhotoDraft(currentPhoto);
    setPhotoOfficialUrl(
      target.kind === "hero"
        ? coverPhotoLinks.hero
        : target.kind === "day"
          ? coverPhotoLinks.days[target.dayIndex] || ""
          : spots.find((spot) => spot.id === target.spotId)?.officialUrl || "",
    );
    setPhotoResolveError("");
  }

  function closePhotoEditor() {
    setPhotoTarget(null);
    setPhotoDraft("");
    setPhotoOfficialUrl("");
    setPhotoResolveError("");
  }

  async function resolveOfficialPhoto() {
    const url = photoOfficialUrl.trim();
    if (!url) {
      setPhotoResolveError("公式サイトのURLを入力してください");
      return;
    }
    setPhotoResolving(true);
    setPhotoResolveError("");
    try {
      setPhotoDraft(await getOfficialImage(url));
    } catch (error) {
      setPhotoResolveError(error instanceof Error ? error.message : "画像を読み込めませんでした");
    } finally {
      setPhotoResolving(false);
    }
  }

  async function getOfficialImage(url: string) {
    const response = await fetch(`/api/site-image?url=${encodeURIComponent(url)}`);
    const result = await response.json() as { imageUrl?: string; error?: string };
    if (!response.ok || !result.imageUrl) throw new Error(result.error || "代表画像が見つかりませんでした");
    return result.imageUrl;
  }

  function loadPhotoFromDevice(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showNotice("画像ファイルを選んでください");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const source = new Image();
      source.onload = () => {
        const maxSize = 1200;
        const scale = Math.min(1, maxSize / Math.max(source.width, source.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(source.width * scale);
        canvas.height = Math.round(source.height * scale);
        canvas.getContext("2d")?.drawImage(source, 0, 0, canvas.width, canvas.height);
        setPhotoDraft(canvas.toDataURL("image/jpeg", 0.78));
      };
      source.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function saveEditedPhoto() {
    if (!photoTarget || !photoDraft.trim()) {
      showNotice("写真URLを入力するか、端末から写真を選んでください");
      return;
    }
    if (photoTarget.kind === "hero") {
      setCoverPhotos((currentPhotos) => ({ ...currentPhotos, hero: photoDraft }));
      setCoverPhotoLinks((links) => ({ ...links, hero: photoOfficialUrl.trim() }));
    } else if (photoTarget.kind === "day") {
      setCoverPhotos((currentPhotos) => ({
        ...currentPhotos,
        days: currentPhotos.days.map((photo, index) => index === photoTarget.dayIndex ? photoDraft : photo),
      }));
      setCoverPhotoLinks((links) => ({
        ...links,
        days: links.days.map((url, index) => index === photoTarget.dayIndex ? photoOfficialUrl.trim() : url),
      }));
    } else {
      setSpots((all) => all.map((spot) => spot.id === photoTarget.spotId ? { ...spot, image: photoDraft, officialUrl: photoOfficialUrl.trim() || spot.officialUrl } : spot));
      setSelected((spot) => spot?.id === photoTarget.spotId ? { ...spot, image: photoDraft, officialUrl: photoOfficialUrl.trim() || spot.officialUrl } : spot);
    }
    closePhotoEditor();
    showNotice("写真を保存しました");
  }

  function beginSpotEdit(spot: Spot) {
    setEditing(spot);
    setEditingLinks(spot.relatedLinks ?? []);
  }

  function addRelatedLink() {
    setEditingLinks((links) => [...links, { id: Date.now(), title: "", url: "", type: "記事" }]);
  }

  function sortDaySpots(list: Spot[], targetDay = day) {
    const sorted = list.filter((spot) => spot.day === targetDay).sort((a, b) => a.time.localeCompare(b.time));
    let index = 0;
    return list.map((spot) => spot.day === targetDay ? sorted[index++] : spot);
  }

  function sortCurrentDay() {
    setSpots((all) => sortDaySpots(all));
    showNotice("時刻順に並べ替えました");
  }

  function moveSpot(spotId: number, direction: -1 | 1) {
    setSpots((all) => {
      const onDay = all.filter((spot) => spot.day === day);
      const from = onDay.findIndex((spot) => spot.id === spotId);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= onDay.length) return all;
      const moved = [...onDay];
      [moved[from], moved[to]] = [moved[to], moved[from]];
      let index = 0;
      return all.map((spot) => spot.day === day ? moved[index++] : spot);
    });
  }

  async function searchTransport() {
    const form = editFormRef.current;
    if (!form || !editing) return;
    const data = new FormData(form);
    const destination = [String(data.get("name") || ""), String(data.get("area") || "")].filter(Boolean).join(" ");
    if (!destination.trim()) {
      showNotice("先にスポット名を入力してください");
      return;
    }
    const onDay = spots.filter((spot) => spot.day === day);
    const editingIndex = onDay.findIndex((spot) => spot.id === editing.id);
    const origin = editingIndex > 0 ? onDay[editingIndex - 1] : onDay[onDay.length - 1];
    if (!origin || origin.id === editing.id) {
      showNotice("先に出発地点となるスポットを登録してください");
      return;
    }
    setRouteSearching(true);
    try {
      const mode = String(data.get("routeMode") || "transit");
      const response = await fetch(`/api/route-search?originLat=${origin.lat}&originLng=${origin.lng}&origin=${encodeURIComponent(origin.name)}&destination=${encodeURIComponent(destination)}&mode=${mode}`);
      const result = await response.json() as { transport?: string; travelTime?: string; distance?: string; route?: string; station?: string; walk?: string; directionsUrl?: string; lat?: number; lng?: number; error?: string };
      if (!response.ok) throw new Error(result.error || "交通手段を検索できませんでした");
      const setValue = (name: string, value?: string | number) => {
        const field = form.elements.namedItem(name) as HTMLInputElement | null;
        if (field && value !== undefined) field.value = String(value);
      };
      setValue("transport", result.transport);
      setValue("travelTime", result.travelTime);
      setValue("distance", result.distance);
      setValue("route", result.route);
      setValue("station", result.station);
      setValue("walk", result.walk);
      setValue("directionsUrl", result.directionsUrl);
      setValue("lat", result.lat);
      setValue("lng", result.lng);
      showNotice("交通情報を自動入力しました");
    } catch (error) {
      showNotice(error instanceof Error ? error.message : "交通手段を検索できませんでした");
    } finally {
      setRouteSearching(false);
    }
  }

  function showCurrentLocation() {
    if (!navigator.geolocation) {
      showNotice("現在地を取得できない端末です");
      return;
    }
    showNotice("現在地を確認しています…");
    navigator.geolocation.getCurrentPosition(
      () => showNotice("現在地を取得しました"),
      () => showNotice("位置情報の利用を許可してください"),
    );
  }

  async function saveSpot(form: FormData) {
    const base = editing ?? current[0] ?? initialSpots[0];
    const name = String(form.get("name") || "新しいスポット");
    const officialUrl = String(form.get("officialUrl") || "#");
    let image = String(form.get("image") || photos.street);
    let officialPhotoFailed = false;
    if (officialUrl !== "#" && (!editing?.id || officialUrl !== editing.officialUrl)) {
      try {
        image = await getOfficialImage(officialUrl);
      } catch {
        officialPhotoFailed = true;
      }
    }
    const next: Spot = {
      ...base,
      id: editing?.id || Date.now(),
      day,
      name,
      time: String(form.get("time") || "10:00"),
      duration: String(form.get("duration") || "1h"),
      area: String(form.get("area") || "未設定"),
      description: String(form.get("description") || "旅のメモを追加しましょう。"),
      tip: String(form.get("tip") || "ゆとりを持って移動しましょう。"),
      transport: String(form.get("transport") || "徒歩"),
      travelTime: String(form.get("travelTime") || ""),
      distance: String(form.get("distance") || ""),
      route: String(form.get("route") || ""),
      station: String(form.get("station") || ""),
      walk: String(form.get("walk") || ""),
      transfer: String(form.get("transfer") || ""),
      directionsUrl: String(form.get("directionsUrl") || ""),
      relatedLinks: editingLinks.filter((link) => link.title.trim() && link.url.trim()),
      category: String(form.get("category") || "SPOT"),
      image,
      mapUrl: String(form.get("mapUrl") || `https://maps.google.com/?q=${encodeURIComponent(name)}`),
      officialUrl,
      lat: Number(form.get("lat")) || base.lat,
      lng: Number(form.get("lng")) || base.lng,
    };
    setSpots((all) => sortDaySpots(editing?.id ? all.map((spot) => spot.id === editing.id ? next : spot) : [...all, next]));
    setEditing(null);
    setEditingLinks([]);
    showNotice(officialPhotoFailed ? "保存しました。公式写真は取得できなかったため、写真変更から端末画像を選べます" : editing?.id ? "スポットを更新しました" : "旅程に追加しました");
  }

  function reorder(targetId: number) {
    if (!dragId.current || dragId.current === targetId) return;
    setSpots((all) => {
      const onDay = all.filter((spot) => spot.day === day);
      const from = onDay.findIndex((spot) => spot.id === dragId.current);
      const to = onDay.findIndex((spot) => spot.id === targetId);
      const moved = [...onDay];
      const [item] = moved.splice(from, 1);
      moved.splice(to, 0, item);
      let index = 0;
      return all.map((spot) => spot.day === day ? moved[index++] : spot);
    });
  }

  function addWish(form: FormData) {
    const name = String(form.get("name") || "").trim();
    if (!name) return;
    const wish: Wish = {
      id: Date.now(), name, priority: String(form.get("priority") || "気になる"),
      hours: String(form.get("hours") || ""), closed: String(form.get("closed") || ""),
      price: String(form.get("price") || ""), officialUrl: String(form.get("officialUrl") || "#"),
      mapUrl: String(form.get("mapUrl") || `https://maps.google.com/?q=${encodeURIComponent(name)}`),
      memo: String(form.get("memo") || ""),
    };
    setNotebook((data) => ({ ...data, wishes: [...data.wishes, wish] }));
    showNotice("行きたい場所に追加しました");
  }

  function addGourmet(form: FormData) {
    const name = String(form.get("name") || "").trim();
    if (!name) return;
    const item: Gourmet = {
      id: Date.now(), name, genre: String(form.get("genre") || ""), hours: String(form.get("hours") || ""),
      closed: String(form.get("closed") || ""), budget: String(form.get("budget") || ""),
      tabelogUrl: String(form.get("tabelogUrl") || "#"), mapUrl: String(form.get("mapUrl") || `https://maps.google.com/?q=${encodeURIComponent(name)}`),
      bookingUrl: String(form.get("bookingUrl") || "#"), review: String(form.get("review") || ""),
      photo: String(form.get("photo") || photos.cafe),
    };
    setNotebook((data) => ({ ...data, gourmet: [...data.gourmet, item] }));
    showNotice("グルメノートに追加しました");
  }

  function addPacking(form: FormData) {
    const text = String(form.get("item") || "").trim();
    if (!text) return;
    setNotebook((data) => ({ ...data, packing: [...data.packing, { id: Date.now(), text, checked: false }] }));
  }

  function addPhoto(form: FormData) {
    const url = String(form.get("url") || "").trim();
    if (!url) return;
    setNotebook((data) => ({ ...data, photos: [...data.photos, { id: Date.now(), url, caption: String(form.get("caption") || "旅の一枚") }] }));
    showNotice("アルバムに写真を追加しました");
  }

  function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      showNotice("写真は2MB以下を選んでください");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setNotebook((data) => ({ ...data, photos: [...data.photos, { id: Date.now(), url: String(reader.result), caption: file.name }] }));
    reader.readAsDataURL(file);
  }

  function generateSns(platform: "Instagram" | "Threads" | "Facebook" | "ブログ") {
    const title = notebook.basics.name || tripTitle;
    const highlights = spots.slice(0, 3).map((spot) => spot.name).join("、");
    const memory = notebook.memories.overall || notebook.memories.best || "忘れられない夏の思い出になりました。";
    const tags = "#ODEKAKE日和 #夏休み #ふたり旅 #旅行記";
    const templates = {
      Instagram: `☀️ ${title}\n\n${highlights}へ。${memory}\n\n写真をめくるたび、あの日の風まで思い出せそう。次はどこへ行こう？\n\n${tags}`,
      Threads: `${title}へ行ってきました！ ${highlights}をめぐる旅。${memory} 旅先で一緒に笑える時間って、やっぱり最高。`,
      Facebook: `【旅の記録】${title}\n${notebook.basics.startDate}〜${notebook.basics.endDate}、${notebook.basics.members}で${highlights}をめぐりました。\n${memory}\n写真と一緒に、旅の続きを少しずつ残していきます。`,
      ブログ: `# ${title}\n\n## 今回の旅\n${notebook.basics.startDate}から${notebook.basics.endDate}まで、${notebook.basics.transport}で楽しむ旅。目的地は${highlights}です。\n\n## 心に残ったこと\n${memory}\n\n## 旅を終えて\n評価は5段階で${notebook.memories.rating}。${notebook.memories.returnAgain} また季節を変えて訪れたい場所になりました。`,
    };
    setSnsText(templates[platform]);
  }

  return (
    <main>
      {notice && <div className="toast" role="status">{notice}</div>}

      <header className="topbar">
        <a className="brand" href="#top" aria-label="ODEKAKE日和 トップ">
          <span className="brand-mark">O</span>
          <span><strong>ODEKAKE</strong><small>日和</small></span>
        </a>
        <div className="header-actions">
          <a className="notebook-link" href="#notebook">旅ノート</a>
          <span className={`saved ${shareStatus === "error" ? "save-error" : ""}`}>
            {shareStatus === "loading" ? "● 読込中" : shareStatus === "saving" ? "● 保存中" : shareStatus === "error" ? "● 要確認" : shareId ? "● 共有保存済み" : "● 端末に保存済み"}
          </span>
          <button className="share-button" onClick={startSharing}>{shareId ? "リンクをコピー" : "ふたりで共有"}</button>
          <button className="round-button" onClick={() => window.print()} aria-label="旅のしおりを印刷">↗</button>
          <button className="avatar" aria-label="旅行メンバー">2</button>
        </div>
      </header>

      {shareId && (
        <aside className="share-strip" aria-label="共同編集の状態">
          <span><b>♥ ふたりで共同編集中</b><small>編集と写真はクラウドへ自動保存されます</small></span>
          <div><button onClick={reloadSharedTrip}>最新を読み込む</button><button onClick={startSharing}>共有リンクをコピー</button></div>
        </aside>
      )}
      {shareError && <div className="share-error" role="alert">{shareError}<button onClick={() => setShareError("")}>閉じる</button></div>}

      <section id="top" className="hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(0,71,117,.58),rgba(0,112,170,.05) 66%),url(${coverPhotos.hero})` }}>
        <button className="photo-change hero-photo-change" onClick={() => openPhotoEditor({ kind: "hero", label: "トップ写真" }, coverPhotos.hero)}>✎ 写真を変更</button>
        {coverPhotoLinks.hero && <a className="photo-official-link hero-official-link" href={coverPhotoLinks.hero} target="_blank" rel="noreferrer">↗ 公式サイト</a>}
        <div className="hero-badge">OUR SUMMER TRIP · 2026</div>
        <div className="hero-inner">
          <p className="hero-kicker">名古屋・鳥羽・伊勢　2泊3日</p>
          <h1>{tripTitle}</h1>
          <p className="hero-copy">{tripSubtitle}</p>
          <div className="trip-meta">
            <span><b>08.16</b> SUN — <b>08.18</b> TUE</span>
            <span>☀ 最高34°</span>
            <span>♥ ふたり旅</span>
          </div>
        </div>
        <div className="scroll-cue">SCROLL <span>↓</span></div>
      </section>

      <section className="memory-ribbon" aria-label="旅のハイライト写真">
        {[...coverPhotos.days, photos.street].map((photo, index) => (
          <figure key={photo}><img src={photo} alt="" /><figcaption>{["物語へ", "海ではしゃぐ", "神様の森", "おいしい寄り道"][index]}</figcaption></figure>
        ))}
      </section>

      <section className="trip-story" aria-labelledby="story-title">
        <div className="section-heading">
          <div><p className="eyebrow">TRIP AT A GLANCE</p><h2 id="story-title">この夏、3つの物語へ。</h2></div>
          <p>物語の世界で遊び、海ではしゃぎ、神様の森で心を整える。<br />二人の「好き」をつないだ夏休みです。</p>
        </div>
        <div className="story-grid">
          {days.map((info, index) => (
            <article key={info.label} className="story-card">
              <button className="story-open" onClick={() => { setDay(index); document.getElementById("plan")?.scrollIntoView(); }} aria-label={`${info.label}の旅程を見る`}>
                <img src={coverPhotos.days[index]} alt="" />
                <span className="story-number">0{index + 1}</span>
                <span className="story-overlay">
                  <small>{info.label} · {info.place}</small>
                  <strong>{info.theme}</strong>
                  <em>{info.weather}</em>
                </span>
              </button>
              <button className="photo-change day-photo-change" onClick={() => openPhotoEditor({ kind: "day", dayIndex: index, label: `${info.label}の写真` }, coverPhotos.days[index])}>✎ 写真を変更</button>
              {coverPhotoLinks.days[index] && <a className="photo-official-link day-official-link" href={coverPhotoLinks.days[index]} target="_blank" rel="noreferrer">↗ 公式サイト</a>}
            </article>
          ))}
        </div>
      </section>

      <div className="sticky-tools" id="plan">
        <nav className="day-tabs" aria-label="日程を選択">
          {days.map((info, index) => (
            <button key={info.label} className={day === index ? "active" : ""} onClick={() => setDay(index)}>
              <small>{info.label}</small><strong>{info.date}</strong><span>{info.place}</span>
            </button>
          ))}
        </nav>
        <div className="quick-actions">
          <button className={mode === "plan" ? "active" : ""} onClick={() => setMode("plan")}>☷ 日程</button>
          <button className={mode === "both" ? "active" : ""} onClick={() => setMode("both")}>◫ 一緒に見る</button>
          <button className={mode === "map" ? "active" : ""} onClick={() => setMode("map")}>⌖ 地図</button>
          <button onClick={showCurrentLocation}>◎ 現在地</button>
        </div>
      </div>

      <section className="content">
        <div className="day-heading">
          <div>
            <p className="eyebrow">{days[day].label} · {days[day].date}</p>
            <h2>{days[day].theme}</h2>
            <p>{days[day].place}をめぐる、{current.length}つの楽しみ</p>
          </div>
          <div className="weather-card"><span>{days[day].weather.split(" ")[0]}</span><strong>{days[day].weather.split(" ")[1]}</strong><small>降水 10%</small></div>
        </div>
        {mode !== "map" && <div className="timeline-tools"><span>カードをドラッグ、または矢印で並べ替え</span><button onClick={sortCurrentDay}>↕ 時刻順に自動整列</button></div>}

        <div className={`planner ${mode}`}>
          {mode !== "map" && (
            <div className="timeline day-enter" key={day}>
              {current.map((spot, index) => (
                <article
                  className={`spot-card ${selected?.id === spot.id ? "selected" : ""}`}
                  key={spot.id}
                  draggable
                  onDragStart={() => { dragId.current = spot.id; }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => reorder(spot.id)}
                >
                  <div className="timeline-time"><strong>{spot.time}</strong><span>{spot.duration}</span></div>
                  <button className="spot-main" onClick={() => setSelected(spot)} aria-label={`${spot.name}の詳細を見る`}>
                    <div className="spot-photo"><img src={spot.image} alt={spot.name} /><span>{spot.category}</span></div>
                    <div className="spot-body">
                      <p className="area">0{index + 1} · {spot.area}</p>
                      <h3>{spot.name}</h3>
                      <p>{spot.description}</p>
                      <div className="transport"><span>→</span><strong>{spot.transport}</strong></div>
                      {(spot.travelTime || spot.distance || spot.route || spot.station || spot.walk) && <div className="travel-detail">
                        {spot.travelTime && <span><small>移動</small>{spot.travelTime}</span>}
                        {spot.distance && <span><small>距離</small>{spot.distance}</span>}
                        {spot.route && <span><small>路線</small>{spot.route}</span>}
                        {spot.station && <span><small>駅</small>{spot.station}</span>}
                        {spot.walk && <span><small>徒歩</small>{spot.walk}</span>}
                      </div>}
                      {!!spot.relatedLinks?.length && <div className="related-preview">
                        <small>関連記事・ショップ情報</small>
                        <div>{spot.relatedLinks.slice(0, 3).map((link) => <span key={link.id}>{link.type} · {link.title}</span>)}</div>
                      </div>}
                    </div>
                  </button>
                  <button className="photo-change spot-photo-change" onClick={() => openPhotoEditor({ kind: "spot", spotId: spot.id, label: `${spot.name}の写真` }, spot.image)}>✎ 写真を変更</button>
                  <div className="card-actions">
                    <a href={spot.mapUrl} target="_blank" rel="noreferrer">⌖ Googleマップ</a>
                    <a href={spot.officialUrl} target="_blank" rel="noreferrer">↗ 公式サイト</a>
                    {spot.directionsUrl && <a href={spot.directionsUrl} target="_blank" rel="noreferrer">⇢ 乗換案内</a>}
                    <button className="reorder-button" onClick={() => moveSpot(spot.id, -1)} disabled={index === 0} aria-label={`${spot.name}を上へ移動`}>↑</button>
                    <button className="reorder-button" onClick={() => moveSpot(spot.id, 1)} disabled={index === current.length - 1} aria-label={`${spot.name}を下へ移動`}>↓</button>
                    <button onClick={() => beginSpotEdit(spot)}>✎ 編集</button>
                  </div>
                </article>
              ))}
              <button className="add-card" onClick={() => beginSpotEdit({ ...initialSpots[0], id: 0, day, name: "", time: "10:00", duration: "1h", area: "", description: "", tip: "", transport: "徒歩", category: "SPOT", image: photos.street, officialUrl: "#", relatedLinks: [] })}>
                <span>＋</span><strong>スポットを追加</strong><small>二人の「行きたい！」を旅程へ</small>
              </button>
            </div>
          )}

          {mode !== "plan" && (
            <aside className="map-panel">
              <div className="map-title">
                <div><small>LIVE ROUTE · {days[day].label}</small><strong>{days[day].place}の地図</strong></div>
                <button onClick={showCurrentLocation}>◎ 現在地</button>
              </div>
              <div id="trip-map" key={`${day}-${mode}-${spots.length}`} />
              <div className="map-spots">
                {current.slice(0, 4).map((spot, index) => <span key={spot.id}><b>{index + 1}</b>{spot.name}</span>)}
              </div>
            </aside>
          )}
        </div>
      </section>

      <section className="notebook-section" id="notebook">
        <div className="section-heading">
          <div><p className="eyebrow">MY TRAVEL NOTEBOOK</p><h2>旅の前も、旅の途中も、帰ったあとも。</h2></div>
          <p>準備から思い出まで、あなたの旅を育てていく専用ノート。入力内容はこの端末に自動保存されます。</p>
        </div>
        <div className="notebook-shell">
          <nav className="notebook-tabs" aria-label="旅ノートの機能">
            {notebookTabs.map((tab) => (
              <button key={tab.id} className={notebookTab === tab.id ? "active" : ""} onClick={() => setNotebookTab(tab.id)}>
                <span>{tab.icon}</span>{tab.label}
              </button>
            ))}
          </nav>

          <div className="notebook-panel panel-enter" key={notebookTab}>
            {notebookTab === "basics" && (
              <div>
                <div className="panel-title"><div><small>TRIP PROFILE</small><h3>旅行基本情報</h3></div><span className="auto-save">● 自動保存</span></div>
                <div className="notebook-grid basics-grid">
                  {([
                    ["name", "旅行名", "text"], ["startDate", "出発日", "date"], ["endDate", "帰着日", "date"],
                    ["people", "人数", "number"], ["transport", "交通手段", "text"], ["budget", "予算", "text"], ["members", "メンバー", "text"],
                  ] as const).map(([key, label, type]) => (
                    <label className={key === "name" ? "wide" : ""} key={key}>{label}
                      <input type={type} value={notebook.basics[key]} onChange={(event) => setNotebook((data) => ({ ...data, basics: { ...data.basics, [key]: event.target.value } }))} />
                    </label>
                  ))}
                </div>
                <div className="trip-summary-strip">
                  <span><small>期間</small><strong>{notebook.basics.startDate} — {notebook.basics.endDate}</strong></span>
                  <span><small>メンバー</small><strong>{notebook.basics.members} · {notebook.basics.people}人</strong></span>
                  <span><small>移動</small><strong>{notebook.basics.transport}</strong></span>
                  <span><small>予算</small><strong>{notebook.basics.budget}</strong></span>
                </div>
              </div>
            )}

            {notebookTab === "wishes" && (
              <div>
                <div className="panel-title"><div><small>WISH LIST</small><h3>いつかを「次の旅」へ</h3></div><span>{notebook.wishes.length} places</span></div>
                <div className="candidate-list">
                  {notebook.wishes.map((wish) => <article className="candidate-card" key={wish.id}>
                    <div><span className="priority">{wish.priority}</span><h4>{wish.name}</h4><p>{wish.memo || "メモはまだありません"}</p></div>
                    <dl><div><dt>営業時間</dt><dd>{wish.hours || "未入力"}</dd></div><div><dt>定休日</dt><dd>{wish.closed || "未入力"}</dd></div><div><dt>料金</dt><dd>{wish.price || "未入力"}</dd></div></dl>
                    <div className="mini-links"><a href={wish.mapUrl} target="_blank" rel="noreferrer">⌖ Map</a><a href={wish.officialUrl} target="_blank" rel="noreferrer">↗ 公式</a><button onClick={() => setNotebook((data) => ({ ...data, wishes: data.wishes.filter((item) => item.id !== wish.id) }))}>削除</button></div>
                  </article>)}
                </div>
                <form className="data-form" action={addWish}>
                  <h4>＋ 候補を追加</h4><input name="name" placeholder="場所の名前" required /><select name="priority"><option>絶対行く</option><option>できれば行く</option><option>気になる</option></select><input name="hours" placeholder="営業時間" /><input name="closed" placeholder="定休日" /><input name="price" placeholder="料金" /><input name="officialUrl" placeholder="公式サイトURL" /><input name="mapUrl" placeholder="Google Map URL" /><input className="wide" name="memo" placeholder="メモ" /><button type="submit">リストに追加</button>
                </form>
              </div>
            )}

            {notebookTab === "gourmet" && (
              <div>
                <div className="panel-title"><div><small>FOOD JOURNAL</small><h3>旅先のおいしい記憶</h3></div><span>{notebook.gourmet.length} shops</span></div>
                <div className="gourmet-grid">{notebook.gourmet.map((item) => <article className="gourmet-card" key={item.id}><img src={item.photo || photos.cafe} alt="" /><div><small>{item.genre} · {item.budget}</small><h4>{item.name}</h4><p>{item.hours} / 休 {item.closed}</p><textarea aria-label={`${item.name}の感想`} placeholder="食べた感想を残す…" value={item.review} onChange={(event) => setNotebook((data) => ({ ...data, gourmet: data.gourmet.map((food) => food.id === item.id ? { ...food, review: event.target.value } : food) }))} /><div className="mini-links"><a href={item.tabelogUrl} target="_blank" rel="noreferrer">食べログ</a><a href={item.mapUrl} target="_blank" rel="noreferrer">Map</a><a href={item.bookingUrl} target="_blank" rel="noreferrer">予約</a><button onClick={() => setNotebook((data) => ({ ...data, gourmet: data.gourmet.filter((food) => food.id !== item.id) }))}>削除</button></div></div></article>)}</div>
                <form className="data-form" action={addGourmet}><h4>＋ お店を追加</h4><input name="name" placeholder="店名" required /><input name="genre" placeholder="ジャンル" /><input name="hours" placeholder="営業時間" /><input name="closed" placeholder="定休日" /><input name="budget" placeholder="予算" /><input name="tabelogUrl" placeholder="食べログURL" /><input name="mapUrl" placeholder="Google Map URL" /><input name="bookingUrl" placeholder="予約サイトURL" /><input name="photo" placeholder="写真URL" /><button type="submit">グルメノートに追加</button></form>
              </div>
            )}

            {notebookTab === "packing" && (
              <div className="compact-panel"><div className="panel-title"><div><small>PACKING LIST</small><h3>忘れ物ゼロで、いってきます</h3></div><span>{notebook.packing.filter((item) => item.checked).length} / {notebook.packing.length}</span></div>
                <div className="progress"><span style={{ width: `${notebook.packing.length ? (notebook.packing.filter((item) => item.checked).length / notebook.packing.length) * 100 : 0}%` }} /></div>
                <div className="check-list">{notebook.packing.map((item) => <label className={item.checked ? "done" : ""} key={item.id}><input type="checkbox" checked={item.checked} onChange={() => setNotebook((data) => ({ ...data, packing: data.packing.map((entry) => entry.id === item.id ? { ...entry, checked: !entry.checked } : entry) }))} /><span>{item.text}</span><button type="button" onClick={(event) => { event.preventDefault(); setNotebook((data) => ({ ...data, packing: data.packing.filter((entry) => entry.id !== item.id) })); }}>×</button></label>)}</div>
                <form className="inline-form" action={addPacking}><input name="item" placeholder="持ち物を追加" required /><button type="submit">＋ 追加</button></form>
              </div>
            )}

            {notebookTab === "notes" && (
              <div><div className="panel-title"><div><small>TRAVEL MEMO</small><h3>いつでも書ける、旅の余白</h3></div></div><div className="note-columns">
                {([["before", "旅行前", "調べたこと、予約、楽しみにしていること"], ["during", "旅行中", "今いる場所、気づいたこと、予定変更"], ["after", "旅行後", "次回に残したいこと、お土産、費用"]] as const).map(([key, label, placeholder]) => <label key={key}><span>{label}</span><small>{placeholder}</small><textarea value={notebook.notes[key]} onChange={(event) => setNotebook((data) => ({ ...data, notes: { ...data.notes, [key]: event.target.value } }))} /></label>)}
              </div></div>
            )}

            {notebookTab === "photos" && (
              <div><div className="panel-title"><div><small>PHOTO ALBUM</small><h3>あの日の風まで、アルバムに。</h3></div><label className="upload-button">＋ 端末から選ぶ<input type="file" accept="image/*" onChange={uploadPhoto} /></label></div>
                <div className="album-grid">{notebook.photos.map((photo) => <figure key={photo.id}><img src={photo.url} alt={photo.caption} /><figcaption>{photo.caption}<button onClick={() => setNotebook((data) => ({ ...data, photos: data.photos.filter((item) => item.id !== photo.id) }))}>×</button></figcaption></figure>)}</div>
                <form className="inline-form photo-form" action={addPhoto}><input name="url" placeholder="または写真URLを貼り付け" required /><input name="caption" placeholder="ひとこと" /><button type="submit">アルバムに追加</button></form>
              </div>
            )}

            {notebookTab === "memories" && (
              <div><div className="panel-title"><div><small>TRIP MEMORIES</small><h3>笑ったことを、忘れない。</h3></div></div><div className="memory-grid">
                <label><span>今日一番楽しかったこと</span><textarea value={notebook.memories.best} onChange={(event) => setNotebook((data) => ({ ...data, memories: { ...data.memories, best: event.target.value } }))} /></label>
                <label><span>今日一番笑ったこと</span><textarea value={notebook.memories.laugh} onChange={(event) => setNotebook((data) => ({ ...data, memories: { ...data.memories, laugh: event.target.value } }))} /></label>
                <label><span>また来たい？</span><select value={notebook.memories.returnAgain} onChange={(event) => setNotebook((data) => ({ ...data, memories: { ...data.memories, returnAgain: event.target.value } }))}><option>また来たい！</option><option>季節を変えて来たい</option><option>一度で満足</option></select></label>
                <div className="rating"><span>旅の5段階評価</span><div>{[1,2,3,4,5].map((star) => <button className={star <= notebook.memories.rating ? "active" : ""} key={star} onClick={() => setNotebook((data) => ({ ...data, memories: { ...data.memories, rating: star } }))}>★</button>)}</div></div>
                <label className="wide"><span>旅行全体の感想</span><textarea value={notebook.memories.overall} onChange={(event) => setNotebook((data) => ({ ...data, memories: { ...data.memories, overall: event.target.value } }))} /></label>
              </div></div>
            )}

            {notebookTab === "sns" && (
              <div><div className="panel-title"><div><small>SHARE THE MOMENT</small><h3>思い出を、あなたらしい言葉に。</h3></div></div>
                <p className="sns-lead">旅の基本情報・行程・思い出から、投稿の下書きを自動で作ります。</p>
                <div className="sns-actions">{(["Instagram", "Threads", "Facebook", "ブログ"] as const).map((platform) => <button key={platform} onClick={() => generateSns(platform)}>{platform}用を作る</button>)}</div>
                <textarea className="sns-output" value={snsText} onChange={(event) => setSnsText(event.target.value)} placeholder="投稿先を選ぶと、文章の下書きがここに表示されます。" />
                <button className="copy-button" disabled={!snsText} onClick={() => { navigator.clipboard.writeText(snsText); showNotice("文章をコピーしました"); }}>文章をコピー</button>
              </div>
            )}
          </div>
        </div>
      </section>

      <footer>
        <div className="brand footer-brand"><span className="brand-mark">O</span><span><strong>ODEKAKE</strong><small>日和</small></span></div>
        <p>一緒にワクワクする時間を、旅の前から帰ったあとまで。</p>
        <a href="#top">ページの先頭へ ↑</a>
      </footer>

      {selected && (
        <div className="drawer-backdrop" onClick={() => setSelected(null)}>
          <aside className="drawer" onClick={(event) => event.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)} aria-label="閉じる">×</button>
            <img src={selected.image} alt={selected.name} />
            <button className="photo-change drawer-photo-change" onClick={() => openPhotoEditor({ kind: "spot", spotId: selected.id, label: `${selected.name}の写真` }, selected.image)}>✎ 写真を変更</button>
            <div className="drawer-content">
              <p className="eyebrow">{selected.category} · {selected.area}</p>
              <h2>{selected.name}</h2>
              <p>{selected.description}</p>
              <dl>
                <div><dt>TIME</dt><dd>{selected.time} · {selected.duration}</dd></div>
                <div><dt>MOVE</dt><dd>{selected.transport}</dd></div>
                <div><dt>ROUTE</dt><dd>{[selected.route, selected.station, selected.walk].filter(Boolean).join(" · ") || "旅程の編集から登録できます"}</dd></div>
                <div><dt>TRANSFER</dt><dd>{selected.transfer || "乗換メモは未登録です"}</dd></div>
                <div><dt>MEMO</dt><dd>{selected.tip}</dd></div>
              </dl>
              <div className="drawer-links"><a href={selected.mapUrl} target="_blank" rel="noreferrer">Googleマップで開く</a><a href={selected.officialUrl} target="_blank" rel="noreferrer">公式サイト ↗</a></div>
              {!!selected.relatedLinks?.length && <div className="drawer-related"><h3>関連記事・ショップ情報</h3>{selected.relatedLinks.map((link) => <a key={link.id} href={link.url} target="_blank" rel="noreferrer"><span>{link.type}</span><strong>{link.title}</strong> ↗</a>)}</div>}
            </div>
          </aside>
        </div>
      )}

      {editing && (
        <div className="modal-backdrop">
          <form className="modal" action={saveSpot} ref={editFormRef}>
            <div className="modal-head"><div><p className="eyebrow">EDIT ITINERARY</p><h2>{editing.id ? "スポットを編集" : "スポットを追加"}</h2></div><button type="button" className="close" onClick={() => { setEditing(null); setEditingLinks([]); }} aria-label="閉じる">×</button></div>
            <div className="edit-steps" aria-label="操作手順"><span className="active"><b>1</b>編集</span><span className="active"><b>2</b>追加</span><span><b>3</b>保存</span></div>
            <div className="form-grid">
              <label className="wide">スポット名<input name="name" required defaultValue={editing.name} /></label>
              <label>時刻<input name="time" type="time" defaultValue={editing.time} /></label>
              <label>滞在時間<input name="duration" defaultValue={editing.duration} /></label>
              <label>エリア<input name="area" defaultValue={editing.area} /></label>
              <label>カテゴリー<input name="category" defaultValue={editing.category} /></label>
              <label className="wide">説明<textarea name="description" defaultValue={editing.description} /></label>
              <section className="transport-search wide">
                <div><strong>交通手段を自動入力</strong><small>ひとつ前のスポットから距離・時間の目安を検索します。地点検索: OpenStreetMap</small></div>
                <select name="routeMode" defaultValue="transit" aria-label="移動方法"><option value="transit">電車・バス</option><option value="walk">徒歩</option><option value="car">車</option><option value="bicycle">自転車</option></select>
                <button type="button" onClick={searchTransport} disabled={routeSearching}>{routeSearching ? "検索中…" : "⌕ 検索して自動入力"}</button>
              </section>
              <label>移動手段<input name="transport" defaultValue={editing.transport} /></label>
              <label>移動時間<input name="travelTime" placeholder="例：40分" defaultValue={editing.travelTime} /></label>
              <label>移動距離<input name="distance" placeholder="例：18km" defaultValue={editing.distance} /></label>
              <label>利用路線<input name="route" placeholder="例：近鉄鳥羽線" defaultValue={editing.route} /></label>
              <label>駅名<input name="station" placeholder="出発駅 → 到着駅" defaultValue={editing.station} /></label>
              <label>徒歩時間<input name="walk" placeholder="例：徒歩8分" defaultValue={editing.walk} /></label>
              <label className="wide">乗換案内<input name="transfer" placeholder="ホーム・乗換・切符のメモ" defaultValue={editing.transfer} /></label>
              <label className="wide">乗換案内URL<input name="directionsUrl" placeholder="交通検索で自動入力されます" defaultValue={editing.directionsUrl} /></label>
              <label>おすすめメモ<input name="tip" defaultValue={editing.tip} /></label>
              <input name="image" type="hidden" value={editing.image} readOnly />
              <label className="wide">GoogleマップURL<input name="mapUrl" defaultValue={editing.mapUrl} /></label>
              <label className="wide">公式サイトURL<input name="officialUrl" defaultValue={editing.officialUrl} /><small className="field-help">新しいURLを保存すると、公式サイトの代表写真も自動で反映します。</small></label>
              <label>緯度<input name="lat" type="number" step="any" defaultValue={editing.lat} /></label>
              <label>経度<input name="lng" type="number" step="any" defaultValue={editing.lng} /></label>
            </div>
            <section className="related-editor">
              <div className="related-editor-head"><div><small>RELATED LINKS</small><h3>関連記事・ショップ情報</h3><p>記事、ショップ、予約、SNSを何件でも追加できます。</p></div><button type="button" onClick={addRelatedLink}>＋ リンクを追加</button></div>
              {editingLinks.length === 0 ? <div className="empty-related">まだリンクはありません。「リンクを追加」から登録できます。</div> : <div className="related-editor-list">
                {editingLinks.map((link) => <div className="related-editor-row" key={link.id}>
                  <select aria-label="リンクの種類" value={link.type} onChange={(event) => setEditingLinks((links) => links.map((item) => item.id === link.id ? { ...item, type: event.target.value as RelatedLink["type"] } : item))}><option>記事</option><option>ショップ</option><option>予約</option><option>SNS</option></select>
                  <input aria-label="リンクのタイトル" placeholder="タイトル" value={link.title} onChange={(event) => setEditingLinks((links) => links.map((item) => item.id === link.id ? { ...item, title: event.target.value } : item))} />
                  <input aria-label="リンクのURL" type="url" placeholder="https://..." value={link.url} onChange={(event) => setEditingLinks((links) => links.map((item) => item.id === link.id ? { ...item, url: event.target.value } : item))} />
                  <button type="button" aria-label="リンクを削除" onClick={() => setEditingLinks((links) => links.filter((item) => item.id !== link.id))}>×</button>
                </div>)}
              </div>}
            </section>
            <div className="modal-actions">
              {editing.id !== 0 && <button type="button" className="danger" onClick={() => { setSpots(spots.filter((spot) => spot.id !== editing.id)); setEditing(null); setEditingLinks([]); showNotice("スポットを削除しました"); }}>削除</button>}
              <button type="button" className="secondary" onClick={() => { setEditing(null); setEditingLinks([]); }}>キャンセル</button>
              <button className="save" type="submit">3 保存</button>
            </div>
          </form>
        </div>
      )}

      {photoTarget && (
        <div className="modal-backdrop">
          <section className="photo-editor-modal" aria-labelledby="photo-editor-title">
            <div className="modal-head"><div><p className="eyebrow">PHOTO EDITOR</p><h2 id="photo-editor-title">{photoTarget.label}</h2></div><button type="button" className="close" onClick={closePhotoEditor} aria-label="閉じる">×</button></div>
            <div className="edit-steps" aria-label="操作手順"><span className="active"><b>1</b>編集</span><span className="active"><b>2</b>追加</span><span><b>3</b>保存</span></div>
            <div className="photo-editor-preview"><img src={photoDraft} alt="変更後のプレビュー" /></div>
            <div className="photo-add-options">
              <label><span>公式サイトURL</span><input type="url" placeholder="https://公式サイト..." value={photoOfficialUrl} onChange={(event) => setPhotoOfficialUrl(event.target.value)} /><button type="button" className="resolve-photo-button" onClick={resolveOfficialPhoto} disabled={photoResolving}>{photoResolving ? "読み込み中…" : "公式サイトから画像を読み込む"}</button></label>
              <span className="or">または</span>
              <label className="device-photo-button">＋ 端末から選択<input type="file" accept="image/*" onChange={loadPhotoFromDevice} /></label>
            </div>
            {photoResolveError && <p className="photo-error" role="alert">{photoResolveError}</p>}
            <p className="photo-help">公式サイトの代表画像を表示し、保存後の「公式サイト」ボタンから元ページを開けます。端末の写真は表示に適したサイズへ自動調整します。</p>
            <div className="modal-actions"><button type="button" className="secondary" onClick={closePhotoEditor}>キャンセル</button><button type="button" className="save" onClick={saveEditedPhoto}>3 保存</button></div>
          </section>
        </div>
      )}

      <nav className="mobile-nav">
        <a href="#top"><span>⌂</span>トップ</a>
        <a href="#plan" className={mode !== "map" ? "active" : ""} onClick={() => setMode("plan")}><span>☷</span>日程</a>
        <a href="#plan" className={mode === "map" ? "active" : ""} onClick={() => setMode("map")}><span>⌖</span>地図</a>
        <a href="#notebook" onClick={() => setNotebookTab("packing")}><span>✓</span>持ち物</a>
        <a href="#notebook" onClick={() => setNotebookTab("memories")}><span>✎</span>記録</a>
      </nav>
    </main>
  );
}
