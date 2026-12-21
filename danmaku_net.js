let dmPeer = null, dmConn = null, dmIsHost = false, dmOnline = false;

function setDmStatus(txt) {
  const el = document.getElementById("dm-net-status");
  if (el) el.textContent = txt;
}

function makeDanmakuPeer(customId = null) {
  const opts = {
    host: atob("MC5wZWVyanMuY29t"),
    port: 443,
    secure: true,
    config: {
      iceServers: [
        { urls: atob("c3R1bjpzdHVuLmwuZ29vZ2xlLmNvbToxOTMwMg==") },
        { urls: atob("c3R1bjpzdHVuMS5sLmdvb2dsZS5jb206MTkzMDI=") }
      ]
    }
  };
  return customId ? new Peer(customId, opts) : new Peer(opts);
}

function createDanmakuRoom() {
  const roomNum = Math.floor(1000 + Math.random() * 9000).toString();
  setDmStatus("部屋作成中... ID: " + roomNum);
  cleanupDanmakuNet();
  dmIsHost = true;
  dmPeer = makeDanmakuPeer("thdm-" + roomNum);
  dmPeer.on("open", () => {
    setDmStatus("部屋ID: 【 " + roomNum + " 】 相手の参加待ち...");
  });
  dmPeer.on("connection", (c) => {
    dmConn = c;
    dmConn.on("open", () => {
      dmOnline = true;
      dmConn.send({ type: "vs_start", shotType: currentShotIdx });
      startOnlineVersus(0);
    });
    dmConn.on("data", handleDanmakuNetData);
    dmConn.on("close", () => {
      if (gameState.running) finishGame(true, "相手が切断しました（勝利！）");
    });
  });
  dmPeer.on("error", () => setDmStatus("通信エラー：もう一度押してください"));
}

function joinDanmakuRoom() {
  const code = document.getElementById("dm-join-id").value.trim();
  if (code.length !== 4) { setDmStatus("4桁の数字を入力してね"); return; }
  setDmStatus("部屋 " + code + " に接続中...");
  cleanupDanmakuNet();
  dmIsHost = false;
  dmPeer = makeDanmakuPeer();
  dmPeer.on("open", () => {
    dmConn = dmPeer.connect("thdm-" + code, { reliable: true });
    dmConn.on("open", () => {
      dmOnline = true;
      setDmStatus("接続完了！開始を待っています...");
    });
    dmConn.on("data", handleDanmakuNetData);
    dmConn.on("close", () => {
      if (gameState.running) finishGame(true, "ホストが切断しました（勝利！）");
    });
  });
  dmPeer.on("error", () => setDmStatus("部屋が見つかりません"));
}

function sendDmNet(obj) {
  if (dmOnline && dmConn && dmConn.open) dmConn.send(obj);
}

function handleDanmakuNetData(data) {
  if (data.type === "vs_start") {
    startOnlineVersus(data.shotType || 0);
  } else if (data.type === "state") {
    rivalField.px = data.px;
    rivalField.py = data.py;
    rivalField.hp = data.hp;
    rivalField.charge = data.charge;
    rivalField.score = data.score;
  } else if (data.type === "attack") {
    spawnRivalAttack(myField, data.level);
  } else if (data.type === "lose") {
    finishGame(true, "相手が被弾して決着！あなたの勝利！");
  }
}

function cleanupDanmakuNet() {
  if (dmConn) dmConn.close();
  if (dmPeer) dmPeer.destroy();
  dmConn = null; dmPeer = null; dmOnline = false;
}
