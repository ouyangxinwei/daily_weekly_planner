// Texts of the seven partitions, and the English and Japanese that depend on the partition.
import { formatModuleText } from './planner-formatters.js';

// name: in messages; title: of the page and of backup files; english and japanese: the noun of one entry.
export const MODULE_TEXTS = {
  plan: {
    name: '计划', title: '慢慢计划', add: '＋ 新建计划', example: '例如：读书 20 分钟',
    note: '计划保存在此浏览器；删除的计划在回收站保留 30 天，登录后可手动备份到 Supabase', english: ['plan', 'plans'], japanese: '計画'
  },
  work: {
    name: '工作', title: '工作', add: '＋ 新建工作事项', example: '例如：确认设计内容',
    note: '工作数据保存在此浏览器；登录后可独立同步', english: ['work item', 'work items'], japanese: '仕事'
  },
  language: {
    name: '外语任务', title: '外语任务', add: '＋ 新建学习记录', example: '例如：英语阅读练习',
    note: '外语学习数据保存在此浏览器；登录后可独立同步', english: ['learning record', 'learning records'], japanese: '学習記録'
  },
  organize: {
    name: '整理', title: '慢慢整理', add: '＋ 新建整理项目', example: '例如：书名、设备名称或 APP',
    note: '整理数据保存在此浏览器；登录后可独立同步', english: ['item', 'items'], japanese: '項目'
  },
  results: {
    name: '成绩', title: '成绩', add: '＋ 新建成绩记录', example: '例如：TOEIC 860 分',
    note: '成绩数据保存在此浏览器；登录后可独立同步', english: ['result', 'results'], japanese: '成績記録'
  },
  future: {
    name: '未来', title: '未来', add: '＋ 新建未来目标', example: '例如：取得德语 B2 证书',
    note: '未来数据保存在此浏览器；登录后可独立同步', english: ['future goal', 'future goals'], japanese: '未来の目標'
  },
  memo: {
    name: '备忘', title: '备忘', add: '＋ 新建备忘', example: '例如：需要记住的事情',
    note: '备忘数据保存在此浏览器；登录后可独立同步', english: ['memo', 'memos'], japanese: 'メモ'
  }
};

// '计划' stands for the noun of the partition; [one] and [many] for its translation.
const NOUN_TEXTS = {
  '编辑计划': ['Edit [one]', '[one]を編集'],
  '新建计划': ['New [one]', '[one]を追加'],
  '保存计划': ['Save [one]', '[one]を保存'],
  '计划名称': ['Name of the [one]', '[one]の名前'],
  '计划进度': ['Progress of [many]', '[one]の進捗'],
  '快速添加计划': ['Quick-add [one]', '[one]をすばやく追加'],
  '快速添加计划…': ['Quick-add [one]…', '[one]をすばやく追加…'],
  '添加一项计划': ['Add [one]', '[one]を追加'],
  '＋ 添加计划': ['＋ Add [one]', '＋ [one]を追加'],
  '导出计划 JSON': ['Export [many] as JSON', '[one]を JSON でエクスポート'],
  '导入计划 JSON': ['Import [many] from JSON', '[one]を JSON からインポート'],
  '清空计划内容': ['Clear all [many]', '[one]をすべて消去'],
  '清空已完成计划': ['Clear completed [many]', '完了した[one]を消去'],
  '仅清理当前计划模块中的内容': ['Only clears [many] in this section', 'このモジュールの[one]だけを消去します'],
  '计划回收站': ['Trash: [many]', '[one]のゴミ箱'],
  '已归档计划': ['Archived [many]', 'アーカイブ済みの[one]'],
  '暂无归档计划。': ['No archived [many].', 'アーカイブされた[one]はありません。'],
  '删除的计划内容保留 30 天，之后自动永久清理。': ['Deleted [many] are kept for 30 days, then removed permanently.', '削除した[one]は 30 日間保持され、その後完全に削除されます。'],
  '归档不会删除计划内容；可以随时取消归档。': ['Archiving does not delete [many]; you can unarchive them at any time.', 'アーカイブしても[one]は削除されません。いつでも解除できます。'],
  '没有找到符合条件的计划': ['No matching [many] found', '条件に合う[one]が見つかりません'],
  '还没有计划': ['No [many] yet', '[one]はまだありません'],
  '关联计划：': ['Used by [many]: ', '関連する[one]：'],
  '请填写计划名称。': ['Enter a name for the [one].', '[one]の名前を入力してください。'],
  '请先输入计划名称。': ['Enter a name for the [one] first.', '先に[one]の名前を入力してください。'],
  '计划已添加': ['Added the [one]', '[one]を追加しました'],
  '计划已更新': ['Updated the [one]', '[one]を更新しました'],
  '计划已归档': ['Archived the [one]', '[one]をアーカイブしました'],
  '计划已移入回收站': ['Moved the [one] to Trash', '[one]をゴミ箱に移動しました'],
  '计划已保存，但浏览器通知权限未开启': ['Saved the [one], but notifications are not allowed in this browser', '[one]を保存しましたが、ブラウザーの通知が許可されていません'],
  '计划已保存，但此浏览器不支持通知': ['Saved the [one], but this browser does not support notifications', '[one]を保存しましたが、このブラウザーは通知に対応していません'],
  '已将 {count} 个计划移入回收站': ['Moved {count} [many] to Trash', '[one] {count} 件をゴミ箱に移動しました'],
  '已恢复 {count} 个计划': ['Restored [many]: {count}', '[one]を {count} 件復元しました'],
  '已永久删除 {count} 个计划': ['Permanently deleted [many]: {count}', '[one]を {count} 件完全に削除しました'],
  '请先选择要恢复的计划': ['Select the [many] to restore first', '復元する[one]を選択してください'],
  '请先选择要永久删除的计划': ['Select the [many] to delete permanently first', '完全に削除する[one]を選択してください'],
  '没有可恢复的计划：可能存在相同 ID': ['Nothing can be restored: the same [one] may already exist', '復元できる[one]がありません。同じ ID が存在する可能性があります'],
  '归档计划': ['Archive [one]', '[one]をアーカイブ'],
  '删除计划': ['Delete [one]', '[one]を削除'],
  '批量删除计划': ['Delete [many]', '[one]をまとめて削除'],
  '恢复回收站计划': ['Restore [many] from Trash', 'ゴミ箱から[one]を復元'],
  '删除分类并转移计划': ['Delete category and move its [many]', 'カテゴリを削除して[one]を移動'],
  '分类已删除，关联计划已转移。': ['Deleted the category and moved its [many].', 'カテゴリを削除し、関連する[one]を移動しました。'],
  '永久删除选中的 {count} 个计划？此操作无法撤销。': ['Permanently delete the selected [many] ({count})? This cannot be undone.', '選択した[one] {count} 件を完全に削除しますか？この操作は取り消せません。'],
  '永久删除回收站中的全部 {count} 个计划？此操作无法撤销。': ['Permanently delete all [many] in Trash ({count})? This cannot be undone.', 'ゴミ箱内の[one] {count} 件をすべて完全に削除しますか？この操作は取り消せません。'],
  '确定将“{tab}”标签中的全部 {count} 个计划移入回收站吗？可在 30 天内恢复。': ['Move all [many] in “{tab}” ({count}) to Trash? They can be restored within 30 days.', '「{tab}」の[one] {count} 件をすべてゴミ箱に移動しますか？30 日以内に復元できます。'],
  '确定将“{tab}”标签中已完成的 {count} 个计划移入回收站吗？可在 30 天内恢复。': ['Move the completed [many] in “{tab}” ({count}) to Trash? They can be restored within 30 days.', '「{tab}」の完了した[one] {count} 件をゴミ箱に移動しますか？30 日以内に復元できます。'],
  '登录 Supabase 后，可独立同步计划数据': ['Sign in to Supabase to sync your [many] on their own', 'Supabase にログインすると、[one]だけを同期できます'],
  '计划数据已独立上传到云端。': ['Uploaded your [many] to the cloud.', '[one]のデータをクラウドにアップロードしました。'],
  '计划数据已下载到此设备；其他模块数据保持不变。': ['Downloaded your [many] to this device; the other sections are unchanged.', '[one]のデータをこの端末にダウンロードしました。他のモジュールは変更されていません。'],
  '将导入 {count} 个计划。\n\n导入只替换本机计划数据，不影响其他模块。建议先导出当前模块备份。\n\n确定继续吗？': [
    'This file contains {count} [many].\n\nThe import replaces the [many] on this device and nothing else. Export a backup of this section first.\n\nContinue?',
    '[one] {count} 件をインポートします。\n\nこの端末の[one]だけが置き換えられます。先にこのモジュールのバックアップをエクスポートしてください。\n\n続行しますか？'
  ]
};

// Independent of the partition.
const TEXTS = {
  '外语任务': ['Language tasks', '外国語タスク'],
  '慢慢计划': ['Slowly Planner', 'ゆっくり計画'],
  '慢慢整理': ['Organize', 'ゆっくり整理'],
  '{priority} 星，{count} 个未完成任务，占 {percent}%': ['{priority} stars: {count} open, {percent}%', '星 {priority}：未完了 {count} 件、{percent}%'],
  '第 {first}–{last} 条，共 {total} 条': ['{first}–{last} of {total}', '{total} 件中 {first}–{last} 件'],
  '删除于 {time} · {days} 天后清理': ['Deleted {time} · Cleanup in {days} days', '削除日時 {time} · {days} 日後に削除'],
  '归档于 {time}': ['Archived {time}', 'アーカイブ日時 {time}'],
  '已撤销：{label}': ['Undone: {label}', '元に戻しました：{label}'],
  '添加分类': ['Add category', 'カテゴリを追加'],
  '编辑分类': ['Edit category', 'カテゴリを編集'],
  '删除分类': ['Delete category', 'カテゴリを削除'],
  '分类已添加': ['Added the category', 'カテゴリを追加しました'],
  '分类已更新': ['Updated the category', 'カテゴリを更新しました'],
  '取消归档': ['Unarchive', 'アーカイブを解除'],
  '已取消归档': ['Unarchived', 'アーカイブを解除しました'],
  '修改工作状态': ['Change work status', '仕事の状態を変更'],
  '工作状态已更新': ['Updated the work status', '仕事の状態を更新しました'],
  '其他模块的备份不能导入计划模块。': ['A backup of another section cannot be imported here.', '他のモジュールのバックアップはここにインポートできません。'],
  '请使用当前模块导出的 JSON 备份。': ['Use a JSON backup exported from this section.', 'このモジュールからエクスポートした JSON を使用してください。'],
  '＋ 新建整理项目': ['＋ New item', '＋ 項目を追加'],
  '＋ 新建备忘': ['＋ New memo', '＋ メモを追加'],
  '整理数据保存在此浏览器；登录后可独立同步': ['Items are saved in this browser; sign in to sync them on their own', '項目はこのブラウザーに保存されます。ログインすると個別に同期できます'],
  '记录成绩，也记录每一步进步。': ['Record your results, and every step forward.', '成績と一歩ずつの進歩を記録しましょう。'],
  '为想去的方向留下一份记录。': ['Keep a record of where you want to go.', '目指す方向を記録しておきましょう。'],
  '管理项目仓库、分类以及历史数据。': ['Manage repositories, categories and past data.', 'リポジトリ、カテゴリ、過去のデータを管理します。'],
  '管理账号连接，并按需备份或恢复当前模块及整体数据。': ['Manage the account connection, and back up or restore this section or all data.', 'アカウント接続の管理と、現在のモジュールまたは全データのバックアップ・復元を行います。'],
  '云端账号登录': ['Cloud account', 'クラウドアカウント'],
  '上传当前模块': ['Upload this section', 'このモジュールをアップロード'],
  '下载当前模块': ['Download this section', 'このモジュールをダウンロード'],
  '一键整体上传': ['Upload everything', 'すべてアップロード'],
  '一键整体下载': ['Download everything', 'すべてダウンロード'],
  '七模块整体云端同步': ['Cloud sync of all seven sections', '7 モジュールの一括クラウド同期'],
  '计划 · 工作 · 外语任务 · 整理 · 成绩 · 未来 · 备忘': ['Plans · Work · Language tasks · Organize · Results · Future · Memo', '計画 · 仕事 · 外国語タスク · 整理 · 成績 · 未来 · メモ'],
  '正在检查本地与云端数据时间…': ['Checking the times of the local and cloud data…', 'ローカルとクラウドのデータの時刻を確認しています…'],
  '计划数据已上传到云端，其他模块数据保持不变。': ['Uploaded your plans to the cloud; the other sections are unchanged.', '計画をクラウドにアップロードしました。他のモジュールは変更されていません。'],
  '正在读取并检查云端数据…': ['Reading and checking the cloud data…', 'クラウドのデータを読み込んで確認しています…'],
  '云端尚无当前模块备份；其他模块数据未受影响。请先上传当前模块数据。': ['The cloud has no data of this section yet. Upload it first; the other sections are unchanged.', 'クラウドにこのモジュールのデータがありません。先にアップロードしてください。他のモジュールに影響はありません。'],
  '确认期间云端当前模块数据已不可用，请重新检查。': ['The cloud data of this section is no longer available. Check again.', '確認中にこのモジュールのクラウドデータが利用できなくなりました。もう一度確認してください。'],
  '云端尚无完整的模块数据，请先上传。': ['The cloud has no complete data yet. Upload it first.', 'クラウドに完全なデータがありません。先にアップロードしてください。'],
  '正在读取并检查七个模块的时间…': ['Checking the times of all seven sections…', '7 モジュールの時刻を確認しています…'],
  '正在整体上传七个模块…': ['Uploading all seven sections…', '7 モジュールをアップロードしています…'],
  '云端未接受整体数据。': ['The cloud did not accept the data.', 'クラウドがデータを受け付けませんでした。'],
  '整体上传成功：计划、工作、外语任务、整理、成绩、未来、备忘七个模块均已提交。': ['Uploaded all seven sections.', '7 モジュールをすべてアップロードしました。'],
  '整体上传失败。': ['The upload failed.', 'アップロードに失敗しました。'],
  '正在读取并检查云端七个模块…': ['Reading and checking all seven sections in the cloud…', 'クラウドの 7 モジュールを読み込んで確認しています…'],
  '正在安全恢复七个模块…': ['Restoring all seven sections…', '7 モジュールを復元しています…'],
  '整体下载成功：七个模块已分别完整覆盖本地对应数据。': ['Downloaded all seven sections; the local data was replaced.', '7 モジュールをダウンロードし、ローカルのデータを置き換えました。'],
  '整体下载失败；本地数据未主动清空。': ['The download failed; the local data was not cleared.', 'ダウンロードに失敗しました。ローカルのデータは消去されていません。'],
  '整体同步启动失败。': ['The sync could not start.', '同期を開始できませんでした。'],
  '已收到整体上传点击，正在启动…': ['Starting the upload…', 'アップロードを開始しています…'],
  '已收到整体下载点击，正在启动…': ['Starting the download…', 'ダウンロードを開始しています…'],
  '请填写数据库用户名和密码。': ['Enter the user name and the password.', 'ユーザー名とパスワードを入力してください。'],
  '云端账号登录成功。': ['Signed in to the cloud account.', 'クラウドアカウントにログインしました。'],
  '云端登录失败。': ['The sign-in failed.', 'ログインに失敗しました。'],
  '当前模块数据异常，无法导出不完整备份。请先从有效备份恢复。': ['The data of this section is damaged, so no backup can be exported. Restore a valid backup first.', 'このモジュールのデータが破損しているためエクスポートできません。先に有効なバックアップから復元してください。'],
  '当前模块本地数据异常，已禁止上传；请先导入有效备份恢复。': ['The local data of this section is damaged and cannot be uploaded. Import a valid backup first.', 'このモジュールのローカルデータが破損しているためアップロードできません。先に有効なバックアップをインポートしてください。'],
  '当前模块的本地数据异常，已锁定写入。请先导入有效备份恢复数据。': ['The local data of this section is damaged and locked. Import a valid backup to restore it.', 'このモジュールのローカルデータが破損しているため書き込みを停止しました。有効なバックアップをインポートして復元してください。'],
  '本地数据格式无法识别。原始数据已保留；导入有效备份前，当前模块禁止修改和同步。': ['The local data is not recognised. It is kept as it is; this section is locked until a valid backup is imported.', 'ローカルデータの形式を認識できません。元のデータは保持されています。有効なバックアップをインポートするまで、このモジュールは変更・同期できません。'],
  '本地数据格式无法识别；原始数据已保留，导入有效备份前禁止修改和同步。': ['The local data is not recognised. It is kept as it is and locked until a valid backup is imported.', 'ローカルデータの形式を認識できません。元のデータは保持され、有効なバックアップをインポートするまで変更・同期できません。'],
  '无法读取浏览器本地数据。原始数据已保留；恢复前禁止修改和同步。': ['The local data cannot be read. It is kept as it is and locked until it is restored.', 'ローカルデータを読み込めません。元のデータは保持され、復元するまで変更・同期できません。'],
  '无法读取本地数据；原始数据已保留，恢复前禁止修改和同步。': ['The local data cannot be read. It is kept as it is and locked until it is restored.', 'ローカルデータを読み込めません。元のデータは保持され、復元するまで変更・同期できません。'],
  '本地整体写入失败。系统已尝试恢复写入前的数据，请检查浏览器存储空间后重试。': ['Saving failed. The previous data was put back where possible; check the storage of the browser and try again.', '保存に失敗しました。以前のデータへの復元を試みました。ブラウザーの空き容量を確認して再試行してください。'],
  '计划分类迁移未能保存；原数据保持不变，请检查存储空间后重试。': ['The plan categories could not be updated; the data is unchanged. Check the storage of the browser.', '計画のカテゴリを更新できませんでした。データは変更されていません。空き容量を確認してください。'],
  '七个模块的整体备份文件已导出': ['Exported the full backup of all seven sections', '7 モジュールの一括バックアップをエクスポートしました']
};

// Replaces {name} by values.name. Values are inserted last, so texts of the user are never changed.
export const fill = (template, values = {}) => template.replace(/\{(\w+)\}/g, (match, name) => name in values ? values[name] : match);

export function registerPlannerTexts() {
  const texts = { ...TEXTS };
  for (const [module, { english: [one, many], japanese }] of Object.entries(MODULE_TEXTS)) {
    for (const [source, [en, ja]] of Object.entries(NOUN_TEXTS)) {
      texts[formatModuleText(source, module)] = [
        en.replaceAll('[one]', one).replaceAll('[many]', many), ja.replaceAll('[one]', japanese)
      ];
    }
  }
  window.PlannerI18n.addTexts(texts);
}
