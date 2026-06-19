(function () {
  const stateKey = "giveawayParticipationStates";
  const dataUrl = "site-data.json";
  const embeddedItems = Array.isArray(window.GIVEAWAYS) ? window.GIVEAWAYS : [];

  const loadJoined = () => {
    try {
      return new Set(JSON.parse(localStorage.getItem(stateKey) || "[]"));
    } catch {
      return new Set();
    }
  };

  const saveJoined = set => {
    try {
      localStorage.setItem(stateKey, JSON.stringify([...set]));
    } catch {}
  };

  const state = {
    sortBy: "value",
    joined: loadJoined(),
    giveaways: embeddedItems
  };

  const els = {
    total: document.getElementById("total-count"),
    instagram: document.getElementById("instagram-count"),
    threads: document.getElementById("threads-count"),
    pending: document.getElementById("pending-count"),
    sort: document.getElementById("sort-select"),
    instagramList: document.getElementById("instagram-list"),
    threadsList: document.getElementById("threads-list"),
    mobileFeed: document.getElementById("mobile-feed"),
    pendingList: document.getElementById("pending-list"),
    updatedAt: document.getElementById("updated-at")
  };

  const desktopTemplate = document.getElementById("card-template");
  const mobileTemplate = document.getElementById("mobile-card-template");

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());

  const money = value => value == null ? "待確認" : `NT$${value.toLocaleString("zh-TW")}`;
  const count = value => value == null ? "未顯示" : `${value.toLocaleString("zh-TW")}+`;
  const isActive = item => !/^\d{4}-\d{2}-\d{2}$/.test(item.deadline) || item.deadline >= today;
  const sortItems = (items, sortBy) => [...items].sort((a, b) => {
    const key = sortBy === "likes" ? "likes" : "value";
    return (b[key] ?? -1) - (a[key] ?? -1);
  });

  const visibleItems = () => state.giveaways.filter(isActive);

  function paintJoin(button, item) {
    const joined = state.joined.has(item.url);
    button.textContent = joined ? "已參加" : "標記已參加";
    button.classList.toggle("is-joined", joined);
    button.setAttribute("aria-pressed", joined ? "true" : "false");
  }

  function desktopCard(item) {
    const node = desktopTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".badge").textContent = item.platform;
    node.querySelector(".badge").classList.toggle("threads", item.platform === "Threads");
    node.querySelector(".deadline").textContent = `截止 ${item.deadline}`;
    node.querySelector("h3").textContent = item.title;
    node.querySelector(".summary").textContent = item.summary;
    node.querySelector(".prize").textContent = item.prize;
    node.querySelector(".value").textContent = money(item.value);
    node.querySelector(".likes").textContent = count(item.likes);
    node.querySelector(".open").href = item.url;
    const join = node.querySelector(".join");
    paintJoin(join, item);
    join.addEventListener("click", () => {
      if (state.joined.has(item.url)) state.joined.delete(item.url);
      else state.joined.add(item.url);
      saveJoined(state.joined);
      paintJoin(join, item);
      render();
    });
    return node;
  }

  function mobileCard(item) {
    const node = mobileTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".badge").textContent = item.platform;
    node.querySelector(".badge").classList.toggle("threads", item.platform === "Threads");
    node.querySelector(".deadline").textContent = item.deadline;
    node.querySelector(".title").textContent = item.title;
    node.querySelector(".summary").textContent = item.summary;
    node.querySelector(".prize").textContent = item.prize;
    node.querySelector(".meta-value").textContent = money(item.value);
    node.querySelector(".meta-likes").textContent = count(item.likes);
    node.querySelector(".open").href = item.url;
    const join = node.querySelector(".join");
    paintJoin(join, item);
    join.addEventListener("click", () => {
      if (state.joined.has(item.url)) state.joined.delete(item.url);
      else state.joined.add(item.url);
      saveJoined(state.joined);
      paintJoin(join, item);
      render();
    });
    return node;
  }

  function pendingRow(item) {
    const row = document.createElement("div");
    row.className = "pending-row";
    row.innerHTML = `
      <strong></strong>
      <small></small>
      <a target="_blank" rel="noopener noreferrer">原文連結</a>
    `;
    row.querySelector("strong").textContent = item.platform;
    row.querySelector("small").textContent = `${item.title}｜${item.prize}`;
    row.querySelector("a").href = item.url;
    return row;
  }

  function empty(text) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = text;
    return p;
  }

  function render() {
    const active = visibleItems();
    const instagram = sortItems(active.filter(item => item.platform === "Instagram"), state.sortBy);
    const threads = sortItems(active.filter(item => item.platform === "Threads"), state.sortBy);
    const pending = active.filter(item => item.value == null);
    const mobile = sortItems(active, state.sortBy);

    if (els.total) els.total.textContent = String(active.length);
    if (els.instagram) els.instagram.textContent = String(instagram.length);
    if (els.threads) els.threads.textContent = String(threads.length);
    if (els.pending) els.pending.textContent = String(pending.length);
    if (els.updatedAt) {
      els.updatedAt.textContent = new Date().toLocaleString("zh-TW", {
        timeZone: "Asia/Taipei",
        hour12: false
      });
    }

    if (els.instagramList) {
      els.instagramList.replaceChildren(...(instagram.length ? instagram.map(desktopCard) : [empty("Instagram 暫無符合條件的活動")]));
    }
    if (els.threadsList) {
      els.threadsList.replaceChildren(...(threads.length ? threads.map(desktopCard) : [empty("Threads 暫無符合條件的活動")]));
    }
    if (els.mobileFeed) {
      els.mobileFeed.replaceChildren(...(mobile.length ? mobile.map(mobileCard) : [empty("目前沒有可顯示的抽獎文")]));
    }
    if (els.pendingList) {
      els.pendingList.replaceChildren(...pending.map(pendingRow));
    }
  }

  async function loadRemoteGiveaways() {
    try {
      const res = await fetch(`${dataUrl}?v=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      return Array.isArray(data) ? data : null;
    } catch {
      return null;
    }
  }

  async function refreshGiveaways() {
    const data = await loadRemoteGiveaways();
    if (data) {
      state.giveaways = data;
      render();
    }
  }

  if (els.sort) {
    els.sort.addEventListener("change", event => {
      state.sortBy = event.target.value;
      render();
    });
  }

  render();
  refreshGiveaways();
  setInterval(refreshGiveaways, 24 * 60 * 60 * 1000);
  window.addEventListener("focus", refreshGiveaways);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
