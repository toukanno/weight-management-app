# weight-management-app

体重管理アプリ（Weight tracking app）です。  
同じ Web UI を **Electron デスクトップアプリ** と **Android アプリ（Capacitor）** の両方で動かせます。

## 機能
- 日付ごとの体重記録（同じ日付は上書き）
- 7日移動平均の自動計算（記録数ではなく暦の7日間で平均）
- 開始日との差分表示
- LocalStorage 永続化

## セットアップ
```bash
npm install
```

## テスト
```bash
npm test
```
体重記録のロジック（`web/logic.js`）を Node.js 標準のテストランナーで検証します。

## Web（開発確認）
```bash
npm run dev
```

## Electron で起動
```bash
npm run electron
```

## Android で起動
1. Android Studio と Android SDK をインストール
2. 初回のみ Android プロジェクトを追加
   ```bash
   npx cap add android
   ```
3. Web アセット反映
   ```bash
   npm run android:sync
   ```
4. Android Studio を開いて実行
   ```bash
   npm run android:open
   ```

## チェック
```bash
npm run check
```
