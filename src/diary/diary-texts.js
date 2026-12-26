// UI texts the shared dictionary (platform/i18n.js) does not have: { Chinese: [English, Japanese] }.
export const TEXTS = {
  日期: ['Date', '日付'],
  标题: ['Title', 'タイトル'],
  保存日记: ['Save Entry', '保存する'],
  逗号或空格分隔: ['Separate with commas or spaces', 'カンマまたはスペースで区切る'],
  '详情最多 10000 个字符。': ['Details must be 10000 characters or fewer.', '詳細は10000文字以内です。'],
  '云端连接失败，请检查网络后重试。': ['Cannot reach the cloud. Check the network and try again.', 'クラウドに接続できません。ネットワークを確認して再試行してください。'],
  '账号验证失败，请重新登录。': ['Account verification failed. Please sign in again.', 'アカウントを確認できません。もう一度ログインしてください。'],
  '请求过于频繁，请稍后再试。': ['Too many requests. Try again later.', 'リクエストが多すぎます。しばらくしてから再試行してください。'],
  '云端拒绝了这些内容，请检查后再试。': ['The cloud rejected this content. Check it and try again.', 'クラウドで内容が受け付けられませんでした。確認して再試行してください。'],
  '这条日记已经不存在，可能在其他地方删除了。': [
    'This entry no longer exists. It may have been deleted elsewhere.',
    'この日記は存在しません。別の場所で削除された可能性があります。'
  ],
  '这条日记已经不存在，可能在其他地方删除了。输入的内容还在，需要保留请复制后新建。': [
    'This entry no longer exists. It may have been deleted elsewhere. Your input is still here: copy it into a new entry to keep it.',
    'この日記は存在しません。別の場所で削除された可能性があります。入力内容は残っています。残すにはコピーして新しく記録してください。'
  ],
  '上次保存没有收到回应，但云端已经有一条内容相同的日记。要再保存一条吗？': [
    'The last save got no answer, but the cloud already has an entry with the same content. Save another one?',
    '前回の保存に応答がありませんでしたが、同じ内容の日記がクラウドにあります。もう1件保存しますか？'
  ],
  '这条日记在别处已经修改过。要用这次修改的内容覆盖吗？': [
    'This entry was changed elsewhere. Overwrite it with your changes?',
    'この日記は別の場所で変更されています。今回の変更で上書きしますか？'
  ],
  '这条日记在别处被删除或改了日期。仍要按现在的内容保存吗？': [
    'This entry was deleted or moved to another date elsewhere. Save it as it is now?',
    'この日記は別の場所で削除されたか、日付が変更されています。現在の内容で保存しますか？'
  ]
};
