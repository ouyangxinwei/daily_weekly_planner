window.AI_TOOL_CATEGORIES = [
  { id: "all", name: "すべて", icon: "✦", description: "すべてのAIツール" },
  { id: "chat", name: "AIチャット", icon: "💬", description: "質問・相談・アイデア整理" },
  { id: "writing", name: "AIライティング", icon: "✍️", description: "文章作成・要約・編集" },
  { id: "image", name: "AI画像生成", icon: "🎨", description: "画像・イラスト・ビジュアル制作" },
  { id: "video", name: "AI動画生成", icon: "🎬", description: "動画の生成・編集" },
  { id: "slides", name: "AI資料作成", icon: "📊", description: "プレゼン・資料・ドキュメント" },
  { id: "coding", name: "AIプログラミング", icon: "⌘", description: "コーディング・開発支援" },
  { id: "search", name: "AI検索・リサーチ", icon: "⌕", description: "情報検索・調査・出典確認" },
  { id: "translate", name: "AI翻訳", icon: "文", description: "多言語翻訳・文章チェック" },
  { id: "design", name: "AIデザイン", icon: "◇", description: "デザイン・画像編集" },
  { id: "meeting", name: "AI文字起こし・議事録", icon: "▤", description: "音声文字起こし・会議要約" }
];

window.AI_TOOLS = [
  { id:"chatgpt", name:"ChatGPT", category:"chat", description:"質問への回答から文章作成、アイデア整理まで幅広く使えるAIアシスタント。", useCases:["質問・相談","文章作成","情報整理"], pricingLabel:"無料プランあり", officialUrl:"https://chatgpt.com/", keywords:["チャット","対話","OpenAI","アシスタント"] },
  { id:"claude", name:"Claude", category:"writing", description:"自然な文章の作成や長い文書の読解、情報の整理をサポートするAIアシスタント。", useCases:["文章作成","長文の要約","文書分析"], pricingLabel:"無料プランあり", officialUrl:"https://claude.ai/", keywords:["ライティング","Anthropic","要約","文書"] },
  { id:"midjourney", name:"Midjourney", category:"image", description:"テキストや画像の指示から、幅広いスタイルのビジュアルを生成できるサービス。", useCases:["イラスト制作","コンセプト画像","ビジュアル素材"], pricingLabel:"有料プラン", officialUrl:"https://www.midjourney.com/", keywords:["画像生成","イラスト","アート"] },
  { id:"runway", name:"Runway", category:"video", description:"生成AIを活用して、映像の作成や編集などのクリエイティブ作業を支援。", useCases:["動画生成","映像編集","映像表現"], pricingLabel:"無料枠・有料プランは公式サイトで確認", officialUrl:"https://runwayml.com/", keywords:["動画","映像","生成"] },
  { id:"gamma", name:"Gamma", category:"slides", description:"テーマや文章をもとに、プレゼンテーションやドキュメントをすばやく作成。", useCases:["プレゼン資料","企画書","ドキュメント"], pricingLabel:"無料プランあり", officialUrl:"https://gamma.app/", keywords:["スライド","プレゼン","資料作成"] },
  { id:"cursor", name:"Cursor", category:"coding", description:"AIとの対話やコード補完を活用し、ソフトウェア開発を効率化するコードエディター。", useCases:["コード作成","コード修正","開発支援"], pricingLabel:"無料枠・有料プランは公式サイトで確認", officialUrl:"https://cursor.com/", keywords:["プログラミング","開発","コードエディター"] },
  { id:"perplexity", name:"Perplexity", category:"search", description:"Web上の情報を検索し、参照元を確認しながら回答や調査内容をまとめられるAI検索サービス。", useCases:["Web検索","情報収集","リサーチ"], pricingLabel:"無料プランあり", officialUrl:"https://www.perplexity.ai/", keywords:["検索","調査","情報収集"] },
  { id:"deepl", name:"DeepL", category:"translate", description:"文章や文書を自然な表現で多言語に翻訳できる翻訳サービス。", useCases:["日英翻訳","多言語翻訳","文書翻訳"], pricingLabel:"無料プランあり", officialUrl:"https://www.deepl.com/translator", keywords:["翻訳","英語","多言語"] },
  { id:"canva", name:"Canva", category:"design", description:"テンプレートとAI機能を使って、資料や画像などのデザインを作成できるオンラインツール。", useCases:["バナー制作","SNS画像","デザイン編集"], pricingLabel:"無料プランあり", officialUrl:"https://www.canva.com/", keywords:["デザイン","画像編集","テンプレート"] },
  { id:"notta", name:"Notta", category:"meeting", description:"音声をテキスト化し、会議やインタビューの内容整理をサポートするサービス。", useCases:["文字起こし","会議記録","要約"], pricingLabel:"無料枠・有料プランは公式サイトで確認", officialUrl:"https://www.notta.ai/", keywords:["議事録","音声認識","文字起こし"] }
];
