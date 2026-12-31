# Changesets 发布说明

本项目使用 [Changesets](https://changesets.dev) 管理版本号和 CHANGELOG，发布由 GitHub Actions 自动完成，`main` 分支为发布分支。

```bash
pnpm changeset               # 交互式创建 changeset，描述本次变更及其版本等级
pnpm changeset status        # 查看待发布版本
pnpm changeset pre enter rc  # 进入 rc 预发布模式
pnpm changeset pre exit      # 退出预发布模式，恢复正常版本
```

- 日常开发时，每个需要进入 CHANGELOG 的改动都应附带一个 changeset 文件，文件放在 `/.changeset` 下，随 PR 一起提交
- 分支 `main` 受到保护，无法直接推送
- 推送或合并到分支 `main` 后，CI 会自动创建（或更新）名为 “发布新版本” 的 PR，合并该 PR 即完成 `npm publish`、打 Git tag 以及创建 GitHub Release
- 预发布模式下，自动 PR 会将版本号升为 `x.y.z-rc.N` 并发布到 npm 的 `rc` dist-tag；退出预发布后，自动 PR 会发布正式版
