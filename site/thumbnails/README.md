# 作品紹介用サムネイル

2026-12-08に、公開中のApp 4.0.74版をChromiumで日本語再生し、港・石段・水辺・点灯の4場面を撮影した。現行の顔サムネイルと台詞を表示している。撮影元、場面、配布ファイルと画像のSHA-256は`manifest.json`に記録する。

配信と鮮度検査は`@kubohiroya/turbowarp-kamishibai-work-tools`の`/thumbnail-gallery`が行う。Pages生成時に元の絵・配置・App参照の変更を検出した場合は画像を再撮影し、manifestを更新する。ハッシュだけを更新して再撮影済みとして扱わない。

画像はmanifestの内容ハッシュを含む`media/card-scenes-<hash>/`へ配信し、作品詳細ページから参照する。従来のハッシュ付き画像は`site/thumbnail-history/`から同じURLへ配信する。一覧側は同じmedia URLへ追従する。

台本を場面別ファイルへ分けたときは、撮影時の台本を`capture-inputs/`に保存し、manifestからその写しを参照する。場面と表示は分割前と同じため、画像は撮り直していない。

切戻しは一覧と詳細の参照を、配信を確認した直前の画像セットに戻す。
