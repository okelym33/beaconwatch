# GitHub publishing and OSS preparation

[繁體中文](PUBLISHING.zh-TW.md)

Create a new empty public GitHub repository named `beaconwatch`. Do not pre-generate a README or license. In this project folder, replace YOUR_USERNAME and run:

```sh
git init -b main
git add .
git commit -m "Initial release of Beaconwatch"
git remote add origin https://github.com/YOUR_USERNAME/beaconwatch.git
git push -u origin main
```

If Git requests a name/email, configure your own correct identity. Credentials and identity have not been configured. Before pushing, inspect staged files and omit personal backups, `data/`, production configs and credentials. Both projects include a .gitignore but you must review what you publish. Replace README placeholders if you add clone examples, enable private vulnerability reporting, and verify all remote CI jobs before tagging a release. npm publishing is disabled with `private: true`; package-name availability has not been checked.

## Application worksheet

The [Codex for Open Source program](https://developers.openai.com/community/codex-for-oss) focuses on maintainers and useful public open-source work. Review the current official conditions before applying. New repositories and generated documentation do not establish adoption or guarantee selection.

- Repository URL and maintainer role/write access: **[fill in]**
- Actual problem solved: **local HTTP checks with bilingual status snapshots**.
- Verifiable real users, downstream usage or ecosystem value: **[fill in after actual use]**
- Existing quality evidence: local tests, bilingual documentation, CI configuration; see VALIDATION.md for what was actually run.
- Planned Codex maintenance workflow: reproduce bugs, extend regressions, review contributions and maintain translations.
- Actual issue/PR examples, project milestones and requested support: **[fill in truthfully]**

Do not fabricate stars, users, downloads, reviews or maintenance history. This is an early-stage initial implementation. Nothing has been uploaded, published or submitted automatically. Not affiliated with OpenAI.
