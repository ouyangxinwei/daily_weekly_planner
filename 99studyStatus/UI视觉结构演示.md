# 学习中心｜桌面端视觉与结构演示

> 本文件用于把 `99studyStatus/README.md` 中的需求说明转化为可直观看懂的页面结构。
> 这里采用 Mermaid 结构图和线框式布局表达，GitHub 页面可直接渲染图形。
>
> **定位：概念演示 / 讨论参考，不是最终 UI 稿，也不是已实现页面。**
> **当前状态（2026-12-18）：正式 UI 设计细化、页面制作与功能开发均暂缓。** 本文件仅保留为未来重新讨论时的参考，不代表已批准进入开发。
> 图中项目名称、数量、进度和知识点均为示意数据，不代表 ooooWiki 中已经存在对应内容。

## 1. 页面关系总览

```mermaid
flowchart TD
    A["学习中心首页"] --> B["选择学习项目<br/>英语 B2 → C1"]
    A --> C["其他学习项目<br/>德语 / 日语等"]
    B --> D["项目知识点目录"]
    D --> E["选择一个知识点"]
    E --> F["知识点学习页面"]
    F --> G["阅读讲解"]
    G --> H["完成练习"]
    H --> I["提交后查看答案与解析"]
    I --> J["学习者主动更新掌握状态"]
    J --> K["保存学习记录与当前位置"]
    K --> L["学习记录 / 继续上次学习"]
    L --> D
```

## 2. 页面一：学习中心首页

整体感觉：进入慢慢计划后，能够快速知道有哪些学习项目、各自进度，以及现在最适合继续什么。

```mermaid
flowchart TB
    subgraph app["慢慢计划｜学习中心"]
      direction TB
      top["顶部导航：Plan ｜ Work ｜ Foreign Language ｜ Organize ｜ 学习中心"]
      subgraph overview["学习概览"]
        direction LR
        stat1["学习项目<br/>示例：3"]
        stat2["累计掌握<br/>示例：128"]
        stat3["待复习<br/>示例：12"]
      end
      subgraph projects["我的学习项目"]
        direction LR
        en["英语 B2 → C1<br/>进度示意 42%<br/>继续学习"]
        de["德语 A2 → B1<br/>进度示意 25%<br/>继续学习"]
        ja["日语（范围待设定）<br/>进度示意 —<br/>查看项目"]
      end
      resume["继续上次学习<br/>英语 · Grammar · 示例知识点名称"]
      sync["知识库状态：ooooWiki 已连接 / 最近同步时间（示意）"]
      top --> overview
      overview --> projects
      projects --> resume
      resume --> sync
    end
```

页面重点：
- 项目卡片只显示用户建立并指定范围的学习项目。
- 进度统计来自个人学习记录，不由示例数字或 AI 推测。
- 「继续上次学习」应能回到上次的位置。
- 知识库连接和同步状态需要清楚可见。

## 3. 页面二：项目知识点目录

整体感觉：进入某个学习项目后，左侧浏览知识库已有的分类，右侧查看知识点及掌握状态。

```mermaid
flowchart LR
    subgraph page["英语 B2 → C1｜知识点目录"]
      direction LR
      subgraph side["左侧：知识库目录"]
        direction TB
        level["学习范围：B2 → C1"]
        vocab["Vocabulary"]
        grammar["Grammar（当前选择）"]
        reading["Reading"]
        listening["Listening"]
        speaking["Speaking"]
        writing["Writing"]
        level --> vocab
        level --> grammar
        level --> reading
        level --> listening
        level --> speaking
        level --> writing
      end
      subgraph main["右侧：当前分类知识点"]
        direction TB
        summary["Grammar｜分类进度（示意）"]
        p1["知识点 A｜已掌握"]
        p2["知识点 B｜学习中"]
        p3["知识点 C｜待复习"]
        p4["知识点 D｜未学习"]
        note["知识点列表严格来自 ooooWiki 当前项目范围"]
        summary --> p1
        summary --> p2
        summary --> p3
        summary --> p4
        p4 --> note
      end
    end
```

页面重点：
- 分类和知识点的层级来自 ooooWiki，不在页面中自行创造课程目录。
- 只显示用户指定的等级范围；英语 B2 → C1 不出现 C2。
- 每个知识点旁边显示个人掌握状态。
- 可按状态筛选，例如待复习、未学习。

## 4. 页面三：单个知识点学习

整体感觉：页面简洁，先理解内容，再完成练习；提交后才显示答案和解析，最后由学习者自己判断是否掌握。

```mermaid
flowchart TB
    subgraph lesson["知识点学习页面"]
      direction TB
      head["返回目录｜Grammar｜知识点名称（来自知识库）"]
      explain["知识讲解区域<br/>简短说明 / 例句 / 相关材料"]
      exercise["练习区域<br/>通常 2～3 道题"]
      before["作答前：答案与解析保持隐藏"]
      submit["提交答案"]
      after["提交后：显示答题结果、正确答案与解析"]
      status["由学习者选择状态<br/>已掌握 ｜ 继续学习 ｜ 待复习"]
      save["保存本次学习记录、练习结果和学习位置"]
      head --> explain --> exercise --> before --> submit --> after --> status --> save
    end
```

交互状态示意：

| 学习阶段 | 页面表现 |
| --- | --- |
| 尚未作答 | 显示讲解和题目；隐藏答案与解析 |
| 已提交答案 | 显示答题结果、正确答案与解析 |
| 完成学习 | 学习者主动选择「已掌握 / 继续学习 / 待复习」 |
| 离开页面 | 保存学习记录和当前位置，方便下次恢复 |

## 5. 页面四：学习记录与继续学习

整体感觉：不仅能看总进度，还能找到上次停在哪里，以及哪些内容需要复习。

```mermaid
flowchart TB
    subgraph record["学习记录｜英语 B2 → C1"]
      direction TB
      total["项目总览<br/>知识点总量 / 已掌握 / 学习中 / 待复习 / 未学习"]
      category["分类进度<br/>Vocabulary / Grammar / Reading / Listening / Speaking / Writing"]
      recent["最近学习记录<br/>日期 / 知识点 / 练习情况 / 学习者选择的状态"]
      pending["待复习列表<br/>来自个人学习记录"]
      resume["继续上次学习<br/>回到上次知识点与保存位置"]
      total --> category
      category --> recent
      recent --> pending
      pending --> resume
    end
```

## 6. 视觉与交互原则

- **清晰优先**：页面层级明确，用户始终知道自己在哪个学习项目、分类和知识点中。
- **进度可见**：整体、分类和单个知识点三个层次都能查看。
- **状态可辨**：未学习、学习中、已掌握、待复习有清楚且一致的视觉标记。
- **学习过程连贯**：目录 → 学习 → 练习 → 解析 → 掌握判断 → 保存记录。
- **中断可恢复**：重新进入后能找到上次位置和下一步。
- **内容边界明确**：页面只呈现知识库中已有且属于用户指定范围的内容；缺失内容如实提示。
- **知识与进度分离**：同步知识库不覆盖个人学习状态和历史记录。

## 7. 本演示的使用方式与边界

1. 本文件是后续讨论 UI、页面组件和交互流程的视觉参照。
2. 若未来正式制作高保真原型，应继续以本文件和 `README.md` 中已经确认的原则为基础。
3. 图中的示例进度、分类、知识点名称仅用于说明布局；正式数据必须从 ooooWiki 和个人学习记录中读取。
4. 本文件不代表已决定技术实现、数据库结构、响应式细节或最终视觉风格。
5. 当前仍处于需求记录阶段；正式 UI 设计细化、前端页面制作和功能开发均暂缓，未经用户重新确认不启动。

---

**记录日期：2026-12-18**  
**文档状态：桌面端概念结构演示（保留参考；正式 UI 设计与开发暂缓）**


## 8. JSON 数据来源与并行开发

页面和组件应通过统一的数据读取边界获取课程、分类、知识点和题目，不直接写死正式课程内容。第一阶段使用符合 ooooWiki JSON 接口草案的模拟 JSON；后续替换为用户手动导入的真实 JSON，页面尽量不因数据来源变化而重写。

慢慢计划仓库是公开的，因此只使用虚构或脱敏模拟数据，不提交真实知识库导出包、个人学习记录或私人配置。学习进度来自慢慢计划独立维护的个人学习数据，而不是知识内容 JSON。

JSON 接口主规范由 ooooWiki 私有仓库的 `97学习系统接口/` 维护。慢慢计划只维护消费侧约定和模拟数据，避免两边出现不一致的字段定义。当前阶段先评审接口草案，不代表真实导入功能已经开始开发。
