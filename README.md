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
- 右上角可以开关音效。单人「重开」可以回到本关开局，或返回选档。

## 存档

单人有三个存档：存档一、存档二、存档三。记录在这台设备的浏览器里，三个档互不影响。

- 标题页点「开始」进入选档。空档直接开新局。有进度的档可以继续，或重新开始（会先确认）。也可以删除，删除前会再确认一次。
- 每一关开始、过关进入商店、以及商店里每次购买，都会写入当前档。记下关卡、得分、目标、拉力和幸运、钩距、炸药。
- 关卡中途关掉页面，再进来会从这一关开始时继续。这一关中途拿到的钱，要等过关才写入。
- 游戏里点「重开」，可以「从本关重来」，或回到选档。
- 最高关卡和最高得分另外记下。新开一局或删除存档都不会清掉。
- 双人不使用这些存档。

## 双人

标题页点「双人」。

- 一个人创建房间，把链接或 4 位房间码发给另一个人。对方点开链接会自动加入，也可以手输房间码。
- 两人看同一口矿井。左边是甲，右边是乙，自己那边标着「我」。钩的颜色不一样，分数分开记。
- 一块矿只能被一个人钩走。同时钩中时，以房主先收到的那下为准。
- 矿井清空，或任意一方点「收工」，两人一起进商店。各自花钱，都点「准备好了」才进下一关。
- 没有失败。对方断开时会提示，可以重试；房主还在的话，用原来的房间码可以回来。

联网只用公共 MQTT，不需要账号、安装或令牌。房间消息会同时发给这几个入口，两边在都能连上的那一个会合：

- `wss://broker-cn.emqx.io:8084/mqtt`（上海）
- `wss://broker.emqx.io:8084/mqtt`
- `wss://broker.hivemq.com:8884/mqtt`

单人「开始」只打开这台设备上的存档，不走网络。

## 部署

静态文件是 `index.html`、`css/game.css`、`js/game.js`、`js/mqtt-ws.js` 和 `js/net.js`。可以直接放到 GitHub Pages。根目录的 `.nojekyll` 是给 GitHub Pages 用的。

没有账号，也没有自己的后台。双人匹配走上面的公共 MQTT。

## English

A static Gold Miner game. Open `index.html` in a browser. No build step and no server are required. `.nojekyll` is included so the folder can be published with GitHub Pages. Single-player games keep three save slots in the browser. Two-player mode uses public MQTT brokers, does not use those saves, and does not need an account.
