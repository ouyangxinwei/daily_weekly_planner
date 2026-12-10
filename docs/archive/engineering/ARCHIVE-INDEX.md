# Engineering 原始文档归档索引

- 归档批次：第三批 Engineering 规范文档收敛
- 执行基准：`main`，收敛前提交 `9864f9af42ffe7939d95d53ebc41bff1f4046dbb`
- 原始文件：6 份；均按 Git blob 原文归档，未改写正文。
- 日常维护入口：`docs/engineering/ai-coding-standard-audit.md`、`docs/engineering/standards-governance.md`。

| 原始文件 | 归档路径 | 原始 Git Blob SHA | 合并去向 |
|---|---|---|---|
| `ai-coding-standard-baseline-audit.md` | `ai-coding-standard-baseline-audit.md` | `ff27edcdabe52d3de7455bdf4b2e34058da7e7f0` | `ai-coding-standard-audit.md` |
| `ai-coding-standard-audit-progress.md` | `ai-coding-standard-audit-progress.md` | `39371148cdb42a01ad03529afe9cebd97549036e` | `ai-coding-standard-audit.md` |
| `core-coding-standard-sync.md` | `core-coding-standard-sync.md` | `4b7e6bce8d46a035507a7578acabd23efdcb3e9c` | `standards-governance.md` |
| `standards-feedback.md` | `standards-feedback.md` | `0e67d4d5f3a323d768a1e097750cccd00563ee34` | `standards-governance.md` |
| `standards-integration-pilot.md` | `standards-integration-pilot.md` | `d078ef03012990e0f4e4183d75973084a8b05c54` | `standards-governance.md` |
| `standards-map.md` | `standards-map.md` | `8c4f9f3392538e3be5c6caf1d3b05dd96b063749` | `standards-governance.md` |

## 归档说明

1. 上表 Blob SHA 对应收敛前 `main` 上的原始文件对象；归档目录复用相同 Blob，不重新生成或改写正文。
2. 日常目录保留两份主文档：审查报告/进度合并为一份；规范映射/同步/试点/反馈合并为一份。
3. 原始文档仍可通过 Git 历史和本归档目录查阅；本次不删除 Git commit 历史、Tag 或 Release。
4. 外部共同规范库链接在新治理文档中保留原始 URL；原文副本也完整保留。

## 原文链接勘误

以下链接是原始文档迁入归档目录后遗留的相对路径错误。为保留归档快照，原文不改写；正确目标如下（2026-12-10 记录）。

| 归档文件:行 | 原文链接 | 正确目标 |
|---|---|---|
| `standards-map.md:36` | `../project-management/pending-work.md` | [未完成事项总表](../../project-management/pending-work.md) |
