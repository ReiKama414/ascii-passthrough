# ASCII PASSTHRU

[English](./README.md) · **繁體中文**

> **收藏卡上的互動 ASCII 合成器**：即時來源變成字形格線，卡片可傾斜、縮放、近看

**This project is released under the MIT License** — 本專案以 MIT 授權釋出，是全權保留預設之外的明確例外，全文見 [LICENSE](./LICENSE)

<p align="center">
  <img src="./public/og.png" alt="ASCII PASSTHRU 收藏卡與霓虹 ASCII 蓮花合成畫面" width="880" />
</p>

<p align="center">
  <a href="https://reikama414.github.io/ascii-passthrough/">線上展示</a>
  ·
  <a href="https://github.com/ReiKama414/ascii-passthrough">Star</a>
  ·
  <a href="https://reikama414.vercel.app/">個人網站</a>
  ·
  <a href="#快速開始">快速開始</a>
  ·
  <a href="#license--權限">授權</a>
</p>

---

## 為什麼做

ASCII 常停在平面視窗。這裡它是卡片正面：解析度旋鈕、色調模式、反相頁籤，以及把合成器拍成收藏品產品鏡頭的導覽

---

## 亮點

- **卡片形狀的合成器** — ASCII 畫面長在可傾斜、縮放、近看的 3D 卡上
- **多種來源** — 內建 3D 模型、lotus、cells、鏡頭，也可匯入圖片、影片或 GLB/GLTF
- **字形與圖磚** — 預設字集、自訂字串、固定紋樣包，或以任意圖片當圖磚
- **五種色調** — 來源色、綠、熱力、霓虹、白，另有光暈、密度、對比與反相
- **偏實體感的操控** — 拖曳卡片、紅色旋鈕調解析度、三角切色調、橘色頁籤反相
- **巡播導覽** — 定時字幕與節拍；隨時停下改由面板接手
- **存成 PNG** — 匯出卡片當下畫面

## 技術棧

| 層級 | 選用 |
| --- | --- |
| 應用 | React · TypeScript · Vite |
| 立體 | Three.js · RoomEnvironment · GLTFLoader |
| 畫面 | 自訂 GLSL 螢幕著色器 · 字形／圖磚圖集 |

## 快速開始

需要 Node.js 18 或更新

```bash
npm install
npm run dev
```

開啟 Vite 印出的本機網址（預設 [127.0.0.1:5173](http://127.0.0.1:5173/)）

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 開發伺服器（`--host`） |
| `npm run build` | 型別檢查並正式建置到 `dist/` |
| `npm run preview` | 提供 `dist/`（`--host`） |

沒有環境變數。`dist/` 是靜態網站

## 操作

| 操作 | 行為 |
| --- | --- |
| 拖曳卡片 | 傾斜 |
| 滾輪／雙指縮放 | 縮放 |
| 雙擊 | 近看／離開近看 |
| 紅色旋鈕 | 解析度 |
| 三角控制 | 色調模式 |
| 橘色頁籤 | 反相（淺色底板） |
| Controls 面板 | 來源、ASCII、紋樣包、圖磚、巡播、PNG、重設 |

內建紋樣包：Halftone · Hatching · Truchet · Bricks · Weave · Grid · Diamonds · Waves · Scales · Chevron

## 專案結構

```
ascii-passthrough/
├── src/
│   ├── App.tsx           # 面板介面與接線
│   ├── engine.ts         # 卡片場景、參數、巡播掛鉤
│   ├── sources.ts        # 模型／lotus／cells／鏡頭／檔案
│   ├── shaders.ts        # 螢幕 ASCII 合成
│   ├── atlas.ts          # 字形圖集與字集預設
│   ├── tilepacks.ts      # 固定紋樣圖磚包
│   ├── show.ts           # 巡播節拍與通道
│   ├── styles.css
│   └── main.tsx
├── qa/                   # 本機 Playwright 煙霧檢查
├── index.html
├── LICENSE
├── README.md
└── README.zh-TW.md
```

## 第三方程式

應用程式原始碼是 MIT。`package.json` 的依賴維持各自授權（主要是 [three.js](https://github.com/mrdoob/three.js) 與 React）

## 連結

| | |
| --- | --- |
| 線上展示 | [GitHub Pages](https://reikama414.github.io/ascii-passthrough/) |
| 倉庫 | [ascii-passthrough](https://github.com/ReiKama414/ascii-passthrough) |
| 作者 | [ReiKama414](https://github.com/ReiKama414) |
| 作品集 | [個人網站](https://reikama414.vercel.app/) |
| 授權全文 | [LICENSE](./LICENSE) |

---

## License / 權限

**This project is released under the MIT License** — 本專案以 MIT 授權釋出，是全權保留預設之外的明確例外

Copyright (c) 2025 ReiKama414

第三方函式庫維持各自授權，見 [package.json](./package.json)

- [GitHub](https://github.com/ReiKama414/ascii-passthrough)
- [個人網站](https://reikama414.vercel.app/)
- [授權全文](./LICENSE)

---

<sub>ASCII PASSTHRU · ReiKama414 · MIT License</sub>
