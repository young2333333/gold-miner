# 黄金矿工·无敌版

一款原创的静态网页小游戏。画面用 Canvas 绘制，不需要安装、构建或服务器。用手机或电脑浏览器打开就能玩。

## 打开

在线玩：[黄金矿工·无敌版](https://young2333333.github.io/gold-miner/)

也可以直接双击 `index.html`，或把整个文件夹拖进浏览器。

如果浏览器拦截了本地脚本，可以在这个目录临时开一个静态服务：

```bash
python3 -m http.server 43117
```

然后打开 <http://127.0.0.1:43117> 。

## 怎么玩

- 钩爪会左右摆动。点按矿井放出钩爪，电脑上也可以按空格。
- 钩中矿石后自动收回，送到井口才计分。
- 矿石有小金块、金块、大金块、钻石、石头、福袋和炸药。炸药会炸开附近的矿。
- 矿井清空，或点「收工」，进入商店。升级可以不买，直接进下一关。
- 没有失败。时间不够、目标没达到，都不会结束这局。
- 右上角可以开关音效，或重新开始。

## 部署

全部文件就是 `index.html`、`css/game.css` 和 `js/game.js`。可以直接放到 GitHub Pages。根目录的 `.nojekyll` 是给 GitHub Pages 用的。

没有账号、后台或统计。

## English

A static Gold Miner game. Open `index.html` in a browser. No build step and no server are required. `.nojekyll` is included so the folder can be published with GitHub Pages.
