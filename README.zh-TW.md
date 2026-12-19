# Beaconwatch

**輕量 HTTP 檢查，清楚留下本機狀態紀錄。**

![beaconwatch 範例畫面](docs/screenshots/zh-TW.png)

[English](README.md) · [操作指南](docs/GUIDE.zh-TW.md) · [貢獻指南](CONTRIBUTING.zh-TW.md) · [安全說明](SECURITY.zh-TW.md)

Beaconwatch 監測 HTTP／HTTPS 端點，保留有限筆數的歷史樣本，產生繁體中文及英文 HTML 狀態報告。只需要 Node.js 22 以上，不需資料庫、帳號、API Key、瀏覽器自動化或執行階段依賴套件。

**v0.1.0，初期版本。** 參考 [Uptime Kuma](https://github.com/louislam/uptime-kuma) 所展現的自架監測需求，採獨立且範圍較小的實作，未複製上游程式碼，不宣稱功能相同、隸屬關係或已有使用者採用。

## 立即試用

```powershell
npm.cmd run demo
```

其他平台可使用 `npm run demo`，不需安裝套件。範例會在本機啟動暫時服務，執行四輪真實檢查，涵蓋 HTTP 200、HTTP 503 及逾時，然後停止服務。用瀏覽器開啟 `data/demo/status.zh-TW.html` 或 `data/demo/status.en.html`。這些是真實本機檢查結果，不是正式環境遙測；範例紀錄與一般輸出分開。

## 監測自己的服務

複製 `examples/monitors.example.json` 為 `monitors.json`，將網址改成你維護或有權檢查的服務：

```json
{
  "intervalSeconds": 60,
  "monitors": [
    {
      "id": "app",
      "name": "我的服務",
      "url": "http://127.0.0.1:4318/",
      "timeoutMs": 5000,
      "expectedStatus": [200, 299]
    }
  ]
}
```

```powershell
# 執行一次，自動產生中英文兩份報告
node src/cli.js --config monitors.json --once --lang zh-TW

# 持續執行直到 Ctrl+C
node src/cli.js --config monitors.json --out data --lang zh-TW

# 英文指令說明
node src/cli.js --help --lang en
```

內附設定指向 Leafnote 的本機服務，只有 Leafnote 啟動時才會成功。單次模式結束碼：**0** 全部正常、**2** 至少一項檢查失敗、**1** 設定／儲存／執行錯誤。持續模式會記錄服務異常，不會因異常直接結束。

## 功能與計算方式

- GET 檢查，最多同時四個請求；預期狀態碼範圍包含上下限，預設 200–299。
- 每次請求有總逾時，涵蓋 DNS、連線與回應標頭等待；成功表示收到符合狀態的**標頭**，不代表完整內文下載或應用功能正確。
- **不跟隨重新導向**；302 預設視為異常，除非明確接受。維持 TLS 憑證驗證。
- 每個監測保留最近 720 筆。網址或預期狀態碼變更會重設該監測紀錄；移除的監測不保留在下一份快照。
- 以暫存檔與重新命名保存歷史紀錄；一般 CLI 使用獨占目錄鎖避免同時執行。
- 產生不含腳本、跳脫文字的 HTML，包含語言連結、近期樣本條、最近延遲及成功比例。
- 報告和歷史端點不保留網址查詢參數及片段；實際請求仍使用完整設定網址。路徑、ID 及名稱仍可見。

`intervalSeconds` 是**每輪完成後**的等待秒數，不是精準排程。程式停止、電腦休眠或錯過的時間不產生樣本。百分比是**抽樣成功比例**，不是時間加權的可用率或 SLA。延遲包含失敗樣本，計算至收到標頭、逾時或連線錯誤。HTML 不自動更新，也不會自行監測。

## 限制

設定支援 1–50 個監測；ID 為 1–64 個英數、底線或連字號，名稱最多 120 字元，逾時 50–30,000 毫秒，間隔 5–86,400 秒。僅 HTTP／HTTPS；沒有網址帳密、自訂標頭、登入、重試、TCP／Ping、TLS 到期檢查、通知、帳號或託管儀表板。

設定與輸出目錄必須來自可信本機來源。工具可存取私人網路，適合本機監測，但**不是具 SSRF 防護的遠端 API**。請勿改成未驗證的公開服務或接受陌生人的設定。報告可能包含敏感主機名稱、路徑及服務名稱；去除查詢參數不等於完整機密遮蔽。

各輸出檔獨立原子替換，三個檔案並非同一筆交易。寫報告失敗時，歷史可能比報告新，修復後請重跑。當機可能留下 `.beaconwatch.lock`，確認沒有執行中的程序後才能手動移除。歷史損壞會停止處理，請保留原檔並選擇新的輸出資料夾。範例不使用 CLI 鎖，同一份專案請勿同時執行多個範例。

## 開發驗證

```powershell
npm.cmd test
npm.cmd run check
```

測試使用本機 HTTP 範例，涵蓋狀態碼、重新導向、逾時、歷史保存與報告跳脫，見[驗證紀錄](docs/VALIDATION.zh-TW.md)及[發布指南](docs/PUBLISHING.zh-TW.md)。CI 設定為 Ubuntu／Windows 搭配 Node 22／24；上傳前尚未執行遠端 CI。

採 MIT 授權，與 Uptime Kuma 或 OpenAI 無隸屬關係。不會自動發布任何資料。
