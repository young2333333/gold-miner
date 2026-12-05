/* Two-phone rooms over public MQTT. No account and no token.
   Both players publish to every broker they can reach, so they meet
   on whichever one is open in common (China EMQX, global EMQX, HiveMQ). */
(function (root) {
  "use strict";

  const BROKERS = [
    "wss://broker-cn.emqx.io:8084/mqtt",
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt",
  ];
  const PREFIX = "gm-wudi-2333/v1/";
  const PEER_MS = 6500;

  function roomURL(code) {
    const u = new URL(root.location.href);
    u.hash = "";
    u.search = "";
    u.searchParams.set("room", code);
    return u.toString();
  }

  function safeCode(code) {
    return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  }

  function start(opts) {
    opts = opts || {};
    const code = safeCode(opts.code);
    const topic = PREFIX + code;
    const myId = opts.id || ("p" + Math.random().toString(36).slice(2, 8));
    const seen = new Set();
    const seenOrder = [];
    const last = new Map();
    let n = 1;
    let stopped = false;
    let status = "";
    let peerOn = false;
    let hbTimer = null;
    let watchTimer = null;
    const links = BROKERS.map((url) => openLink(url));

    function setStatus(next) {
      if (next === status) return;
      status = next;
      if (opts.onStatus) opts.onStatus(next);
    }

    function setPeer(on) {
      if (on === peerOn) return;
      peerOn = on;
      if (opts.onPeer) opts.onPeer(on);
    }

    function anyFresh(now) {
      let on = false;
      last.forEach((t) => {
        if (now - t < PEER_MS) on = true;
      });
      return on;
    }

    function refreshStatus() {
      const open = links.some((link) => link.isOpen());
      setStatus(open ? "online" : "connecting");
    }

    function remember(msg) {
      const key = msg.from + ":" + msg.n;
      if (seen.has(key)) return false;
      seen.add(key);
      seenOrder.push(key);
      if (seenOrder.length > 500) seen.delete(seenOrder.shift());
      return true;
    }

    function note(msg) {
      if (!msg.from || msg.from === myId) return;
      if (msg.t === "bye") {
        last.delete(msg.from);
        setPeer(anyFresh(Date.now()));
        return;
      }
      last.set(msg.from, Date.now());
      setPeer(true);
    }

    function handle(payload) {
      let msg;
      try { msg = JSON.parse(payload); } catch (err) { return; }
      if (!msg || msg.v !== 1 || !msg.from || msg.n == null) return;
      if (!remember(msg)) return;
      note(msg);
      if (msg.from === myId) return;
      if (opts.onMessage) opts.onMessage(msg);
    }

    function publish(text) {
      let sent = 0;
      for (let i = 0; i < links.length; i++) {
        if (links[i].publish(text)) sent += 1;
      }
      return sent;
    }

    function send(obj) {
      if (!obj || stopped) return false;
      const msg = Object.assign({}, obj, { v: 1, from: myId, n: n++ });
      return publish(JSON.stringify(msg)) > 0;
    }

    function openLink(url) {
      let client = null;
      let delay = 600;
      let linkStopped = false;
      let timer = null;

      function arm() {
        if (linkStopped || stopped) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(up, delay);
        delay = Math.min(8000, Math.round(delay * 1.7));
      }

      function up() {
        timer = null;
        if (linkStopped || stopped) return;
        client = root.MiniMQTT.connect(url, {
          topic: topic,
          timeout: 7000,
          keepalive: 25,
          onReady: () => {
            delay = 600;
            refreshStatus();
            if (opts.onLink) opts.onLink();
          },
          onMessage: (tp, payload) => handle(payload),
          onClose: () => {
            client = null;
            refreshStatus();
            arm();
          },
          onError: () => {},
        });
      }

      up();
      return {
        publish: (text) => !!(client && client.isOpen() && client.publish(topic, text)),
        isOpen: () => !!(client && client.isOpen()),
        kick: () => {
          delay = 400;
          if (client && client.reset) client.reset();
          else if (!timer) arm();
        },
        stop: () => {
          linkStopped = true;
          if (timer) clearTimeout(timer);
          if (client) client.close();
          client = null;
        },
      };
    }

    function watch() {
      const now = Date.now();
      const stale = [];
      last.forEach((t, id) => {
        if (now - t >= PEER_MS) stale.push(id);
      });
      for (let i = 0; i < stale.length; i++) last.delete(stale[i]);
      setPeer(anyFresh(now));
    }

    setStatus("connecting");
    hbTimer = setInterval(() => { if (!stopped) send({ t: "hb" }); }, 2000);
    watchTimer = setInterval(watch, 1000);

    return {
      send: send,
      kick: () => { for (let i = 0; i < links.length; i++) links[i].kick(); },
      stop: () => {
        stopped = true;
        if (hbTimer) clearInterval(hbTimer);
        if (watchTimer) clearInterval(watchTimer);
        for (let i = 0; i < links.length; i++) links[i].stop();
        status = "";
        peerOn = false;
      },
    };
  }

  root.GMNet = { start: start, roomURL: roomURL };
})(typeof globalThis !== "undefined" ? globalThis : window);
