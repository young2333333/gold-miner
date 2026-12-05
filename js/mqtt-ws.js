/* Minimal MQTT 3.1.1 over WebSocket. QoS 0 publish + subscribe. No dependencies. */
(function (root) {
  "use strict";

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function encodeRest(n) {
    const out = [];
    do {
      let b = n % 128;
      n = Math.floor(n / 128);
      if (n > 0) b |= 0x80;
      out.push(b);
    } while (n > 0);
    return out;
  }

  function concat(parts) {
    let n = 0;
    for (let i = 0; i < parts.length; i++) n += parts[i].length;
    const out = new Uint8Array(n);
    let o = 0;
    for (let i = 0; i < parts.length; i++) {
      out.set(parts[i], o);
      o += parts[i].length;
    }
    return out;
  }

  function u16(n) {
    return new Uint8Array([(n >> 8) & 255, n & 255]);
  }

  function strBytes(s) {
    const b = encoder.encode(s);
    return concat([u16(b.length), b]);
  }

  function packet(typeFlags, body) {
    const rest = encodeRest(body.length);
    return concat([new Uint8Array([typeFlags]), new Uint8Array(rest), body]);
  }

  function connectPacket(clientId, keepalive) {
    const flags = 0x02;
    const head = concat([
      strBytes("MQTT"),
      new Uint8Array([0x04, flags]),
      u16(keepalive),
      strBytes(clientId),
    ]);
    return packet(0x10, head);
  }

  function subscribePacket(id, topic) {
    const body = concat([u16(id), strBytes(topic), new Uint8Array([0])]);
    return packet(0x82, body);
  }

  function publishPacket(topic, payload, retain) {
    const body = encoder.encode(payload);
    const head = concat([strBytes(topic), body]);
    return packet(retain ? 0x31 : 0x30, head);
  }

  function connect(url, opts) {
    opts = opts || {};
    const keepalive = opts.keepalive || 30;
    let ws = null;
    let buf = new Uint8Array(0);
    let alive = false;
    let closed = false;
    let pingTimer = null;
    let connTimer = null;
    let packetId = 1;

    function emit(name, a, b) {
      if (typeof opts[name] === "function") opts[name](a, b);
    }

    function stopTimers() {
      if (pingTimer) clearInterval(pingTimer);
      if (connTimer) clearTimeout(connTimer);
      pingTimer = null;
      connTimer = null;
    }

    function sendRaw(bytes) {
      if (!ws || ws.readyState !== 1) return false;
      try {
        ws.send(bytes);
        return true;
      } catch (err) {
        return false;
      }
    }

    function append(chunk) {
      if (!chunk || !chunk.length) return;
      const next = new Uint8Array(buf.length + chunk.length);
      next.set(buf, 0);
      next.set(chunk, buf.length);
      buf = next;
      drain();
    }

    function readRest(i) {
      let mul = 1;
      let val = 0;
      for (let n = 0; n < 4; n++) {
        if (i >= buf.length) return null;
        const b = buf[i++];
        val += (b & 127) * mul;
        mul *= 128;
        if ((b & 128) === 0) return { val: val, next: i };
      }
      return { val: -1, next: i };
    }

    function drain() {
      for (;;) {
        if (buf.length < 2) return;
        const header = buf[0];
        const rest = readRest(1);
        if (!rest) return;
        if (rest.val < 0) {
          buf = new Uint8Array(0);
          return;
        }
        const total = rest.next + rest.val;
        if (buf.length < total) return;
        const body = buf.subarray(rest.next, total);
        buf = buf.subarray(total);
        onPacket(header >> 4, header & 0x0f, body);
      }
    }

    function readStr(body, i) {
      if (i + 2 > body.length) return null;
      const n = (body[i] << 8) | body[i + 1];
      const start = i + 2;
      const end = start + n;
      if (end > body.length) return null;
      return { s: decoder.decode(body.subarray(start, end)), next: end };
    }

    function onPacket(type, flags, body) {
      if (type === 2) {
        const code = body.length > 1 ? body[1] : 0xff;
        if (code !== 0) {
          emit("onError", "connack " + code);
          try { ws.close(); } catch (err) { /* ignore */ }
          return;
        }
        alive = true;
        if (connTimer) clearTimeout(connTimer);
        connTimer = null;
        sendRaw(subscribePacket(packetId++, opts.topic));
        stopTimers();
        pingTimer = setInterval(() => sendRaw(new Uint8Array([0xc0, 0x00])), Math.max(10, keepalive - 8) * 1000);
        emit("onReady");
        return;
      }
      if (type === 3) {
        const topic = readStr(body, 0);
        if (!topic) return;
        let i = topic.next;
        const qos = (flags >> 1) & 0x03;
        if (qos > 0) i += 2;
        const payload = decoder.decode(body.subarray(i));
        emit("onMessage", topic.s, payload);
        return;
      }
      if (type === 9 || type === 13) return;
    }

    function open() {
      if (closed) return;
      alive = false;
      buf = new Uint8Array(0);
      let socket;
      try {
        socket = new WebSocket(url, ["mqtt"]);
      } catch (err) {
        emit("onError", "socket");
        emit("onClose");
        return;
      }
      ws = socket;
      socket.binaryType = "arraybuffer";
      connTimer = setTimeout(() => {
        emit("onError", "timeout");
        try { socket.close(); } catch (err) { /* ignore */ }
      }, opts.timeout || 7000);
      socket.onopen = () => {
        const id = opts.clientId || ("gm" + Math.random().toString(36).slice(2, 12));
        sendRaw(connectPacket(id, keepalive));
      };
      socket.onmessage = (ev) => {
        const data = ev.data;
        if (data instanceof ArrayBuffer) {
          append(new Uint8Array(data));
          return;
        }
        if (data && typeof data.arrayBuffer === "function") {
          data.arrayBuffer().then((ab) => append(new Uint8Array(ab))).catch(() => {});
        }
      };
      socket.onerror = () => emit("onError", "ws");
      socket.onclose = () => {
        alive = false;
        stopTimers();
        if (!closed) emit("onClose");
      };
    }

    open();

    return {
      publish(topic, payload, retain) {
        if (!alive) return false;
        return sendRaw(publishPacket(topic, payload, !!retain));
      },
      isOpen() {
        return alive;
      },
      reset() {
        try { if (ws) ws.close(); } catch (err) { /* reconnect follows */ }
      },
      close() {
        closed = true;
        alive = false;
        stopTimers();
        try {
          sendRaw(new Uint8Array([0xe0, 0x00]));
          if (ws) ws.close();
        } catch (err) { /* ignore */ }
      },
    };
  }

  root.MiniMQTT = { connect: connect };
})(typeof globalThis !== "undefined" ? globalThis : window);
