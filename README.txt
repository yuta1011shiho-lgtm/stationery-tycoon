# GitHub Pages 移行手順

元のデザイン・ゲームルールを維持した版です。

## 1. Apps Script（ランキングサーバー）
既存のApps Scriptプロジェクトをバックアップしてから作業してください。
同じプロジェクトを使うことで、既存のスクリプトプロパティとランキング用シートを維持できます。

- Code.gs を apps-script/Code.gs に置き換える。
- Leaderboard.gs は今回送付された原本と同一なので、そのままでOK。
- 既存の Index.html は削除不要。
- 既存の公開版は残し、別のウェブアプリデプロイを新規作成するのがおすすめです。
- デプロイ → 新しいデプロイ → ウェブアプリ
- 実行するユーザー：自分
- アクセスできるユーザー：全員（ログインなしでアクセス可能な設定）
- 権限承認を行い、末尾が /exec の URL をコピー。
- URLをシークレットウィンドウで開き、{"ok":true,"service":"stationery-leaderboard","version":1} が表示されることを確認。

## 2. GitHub Pages
github-pages/index.html をテキストエディタで開き、
PASTE_GAS_EXEC_URL_HERE を先ほどの /exec URL に置き換えて保存します。
公開リポジトリを作成し、github-pages フォルダの中身（index.html と .nojekyll）を
リポジトリのルートへアップロードします。
Settings → Pages → Deploy from a branch → main → /(root) → Save。
公開URLでゲームを開いて確認してください。

## 3. 確認事項
- GitHub Pages側に Code.gs や Leaderboard.gs を置く必要はありません。
- API未設定・通信失敗時もゲームは遊べます。未送信記録はブラウザに保持され、ランキング更新時に再送されます。
- GASとGitHub Pagesではブラウザの保存先が異なるため、既存のセーブデータは自動移行されません。
- 現行のランキングはクライアントの申告値を受け取る方式であり、公開API化しても不正スコアを完全には防げません。
- GASの公開設定や組織の制限によっては、匿名アクセスが許可されない場合があります。
- 公開後、別のブラウザからランキング取得と記録送信を確認してください。
- JavaScript構文検査済み。実際の公開URLを使った通信、画面表示、ゲーム全体の実機動作は未検証です。
