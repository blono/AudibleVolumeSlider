# Audible WebPlayer Volume Slider

Audible の Web プレイヤー（`https://www.audible.co.jp/webplayer*`）上に **音量スライダー（0〜100）** を追加し、ページ内の `audio.volume` をスライド位置に応じて変更する Chrome 拡張です。

> `audio.volume` の仕様は **0.0〜1.0** なので、UI の 0〜100 を `value / 100` に変換して反映しています。

---

## 機能

- Audible Web プレイヤーの画面内に **再生バー風のスライドバー**（音量）を追加
- スライダー操作で `audio.volume` を変更
- `volumechange` を監視し、外部要因で音量が変わった場合も UI を追従

---

## 対応 URL

- `https://www.audible.co.jp/webplayer*`

---

## 使い方

- スライダーを 0〜100 の範囲で動かすと、ページ内 `audio` 要素の音量が変わります
- 表示は「音量 xx%」のラベルで確認できます