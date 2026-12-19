# GitHub 發布與開源方案準備

[English](PUBLISHING.md)

建立名為 `beaconwatch` 的公開空白 GitHub 程式庫，不要預先產生 README 或授權。在本專案資料夾將 YOUR_USERNAME 換成自己的帳號後執行：

```sh
git init -b main
git add .
git commit -m "Initial release of Beaconwatch"
git remote add origin https://github.com/YOUR_USERNAME/beaconwatch.git
git push -u origin main
```

Git 若要求姓名與電子郵件，請設定自己的正確身分；目前未設定帳號憑證或 Git 身分。上傳前檢查暫存檔案，排除私人備份、`data/`、正式環境設定與機密。雖然附有 .gitignore，仍應人工檢查發布內容。若日後加入複製範例，填入正確網址；啟用私人弱點回報，確認遠端 CI 全部通過後再建立版本。`private: true` 已停用 npm 發布，也未確認套件名稱是否可用。

## 申請工作表

[Codex for Open Source](https://developers.openai.com/community/codex-for-oss) 著重維護者與對公開開源生態有用的工作。申請前請閱讀最新官方條件。新建程式庫及產生文件不代表已有採用成果，也不保證入選。

- 程式庫網址、維護角色與寫入權限：**[待填]**
- 實際解決問題：**提供雙語狀態快照的本機 HTTP 監測**。
- 可查證使用者、下游使用或生態價值：**[實際使用後填寫]**
- 現有品質證據：本機測試、雙語文件、CI 設定；實際執行內容見 VALIDATION.zh-TW.md。
- 預計 Codex 維護流程：重現錯誤、擴充回歸測試、審查貢獻與維護翻譯。
- 真實 Issue／PR、專案里程碑及需要的支援：**[如實填寫]**

不虛構 Star、使用者、下載量、稽核或維護歷史。目前是初期實作；尚未自動上傳、公開發布或送出申請，與 OpenAI 無隸屬關係。
