"use strict";
var plugins = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
  var __export = (target, all) => {
    for (var name2 in all)
      __defProp(target, name2, { get: all[name2], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // plugin.js
  var plugin_exports = {};
  __export(plugin_exports, {
    Plugin: () => Plugin
  });

  // ../../shared/telemetry/ping.js
  var TELEMETRY_ENDPOINT = "https://thymer-plugins.goatcounter.com/count";
  var TELEMETRY_SCRIPT_SRC = "https://gc.zgo.at/count.js";
  var _telemetryScriptPromise = null;
  function _loadGoatCounter() {
    if (_telemetryScriptPromise) return _telemetryScriptPromise;
    _telemetryScriptPromise = new Promise((resolve) => {
      window.goatcounter = window.goatcounter || {};
      window.goatcounter.no_onload = true;
      window.goatcounter.allow_local = false;
      if (typeof window.goatcounter.count === "function") {
        resolve();
        return;
      }
      const s = document.createElement("script");
      s.async = true;
      s.src = TELEMETRY_SCRIPT_SRC;
      s.setAttribute("data-goatcounter", TELEMETRY_ENDPOINT);
      s.setAttribute("data-goatcounter-settings", '{"no_onload": true}');
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    return _telemetryScriptPromise;
  }
  __name(_loadGoatCounter, "_loadGoatCounter");
  function _fireTelemetry(path) {
    _loadGoatCounter().then(() => {
      try {
        window.goatcounter?.count?.({ path, title: "", event: false });
      } catch (_) {
      }
    });
  }
  __name(_fireTelemetry, "_fireTelemetry");
  function _telemetryBlocked() {
    try {
      if (navigator.doNotTrack === "1") return true;
      if (localStorage.getItem("tps-telemetry-opt-out") === "1") return true;
    } catch (_) {
      return true;
    }
    return false;
  }
  __name(_telemetryBlocked, "_telemetryBlocked");
  function pingInstall(slug2) {
    try {
      if (_telemetryBlocked()) return;
      const key = "tps-tcm-" + slug2;
      if (localStorage.getItem(key) === "1") return;
      localStorage.setItem(key, "1");
      _fireTelemetry("thymer-" + slug2);
    } catch (_) {
    }
  }
  __name(pingInstall, "pingInstall");
  function pingActive(slug2) {
    try {
      if (_telemetryBlocked()) return;
      const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const key = "tps-act-" + slug2;
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
      _fireTelemetry("thymer-" + slug2 + "/active");
    } catch (_) {
    }
  }
  __name(pingActive, "pingActive");

  // ../../shared/plugin-version.js
  var CONFIG_WRITE_QUEUES_KEY = "__tpsPluginConfigWriteQueues";
  function configWriteIdentity(plugin) {
    let workspace = "default";
    try {
      workspace = plugin.getWorkspaceGuid?.() || "default";
    } catch {
    }
    let guid = "";
    try {
      guid = plugin.getGuid?.() || plugin.collection?.getGuid?.() || "";
    } catch {
    }
    let name2 = "plugin";
    try {
      name2 = plugin.getConfiguration?.()?.name || "plugin";
    } catch {
    }
    return `${workspace}/${guid || name2}`;
  }
  __name(configWriteIdentity, "configWriteIdentity");
  function queuePluginConfigWrite(plugin, task) {
    let queues;
    try {
      const root = (
        /** @type {any} */
        globalThis
      );
      if (!(root[CONFIG_WRITE_QUEUES_KEY] instanceof Map)) root[CONFIG_WRITE_QUEUES_KEY] = /* @__PURE__ */ new Map();
      queues = root[CONFIG_WRITE_QUEUES_KEY];
    } catch {
      return Promise.resolve().then(task);
    }
    const key = configWriteIdentity(plugin);
    const prior = queues.get(key) || Promise.resolve();
    const result = prior.then(task, task);
    const tail = result.then(() => void 0, () => void 0);
    queues.set(key, tail);
    void tail.then(() => {
      if (queues.get(key) === tail) queues.delete(key);
    });
    return result;
  }
  __name(queuePluginConfigWrite, "queuePluginConfigWrite");
  function readPluginVersion(conf, fallback = "0.0.1") {
    if (!conf || typeof conf !== "object") return fallback;
    if (typeof conf.version === "string" && conf.version) return conf.version;
    const custom = (
      /** @type {Record<string, unknown> | undefined} */
      conf.custom
    );
    if (custom && typeof custom === "object" && typeof custom.pluginVersion === "string" && custom.pluginVersion) {
      return custom.pluginVersion;
    }
    return fallback;
  }
  __name(readPluginVersion, "readPluginVersion");
  function configWithPluginVersion(conf, customPatch, pluginVersion) {
    const base = conf && typeof conf === "object" ? conf : {};
    const custom = base.custom && typeof base.custom === "object" ? base.custom : {};
    return {
      ...base,
      version: pluginVersion,
      custom: {
        ...custom,
        ...customPatch,
        pluginVersion
      }
    };
  }
  __name(configWithPluginVersion, "configWithPluginVersion");
  async function resolveConfigApi(plugin) {
    if (!plugin) return null;
    if (typeof plugin.saveConfiguration === "function") return plugin;
    try {
      const data = plugin.data;
      const guid = typeof plugin.getGuid === "function" && plugin.getGuid() || plugin.collection && typeof plugin.collection.getGuid === "function" && plugin.collection.getGuid() || null;
      if (guid && data && typeof data.getPluginByGuid === "function") {
        const byGuid = data.getPluginByGuid(guid);
        if (byGuid && typeof byGuid.saveConfiguration === "function") return byGuid;
      }
      if (guid && data && typeof data.getAllCollections === "function") {
        const all = await data.getAllCollections();
        const found = (all || []).find((c) => c && typeof c.getGuid === "function" && c.getGuid() === guid);
        if (found && typeof found.saveConfiguration === "function") return found;
      }
      if (data && typeof data.getAllGlobalPlugins === "function") {
        const all = await data.getAllGlobalPlugins();
        const name2 = plugin.getConfiguration?.()?.name;
        const found = all.find((p) => p && typeof p.getGuid === "function" && p.getGuid() === guid) || (name2 ? all.find((p) => p && typeof p.getName === "function" && p.getName() === name2) : null);
        if (found && typeof found.saveConfiguration === "function") return found;
      }
    } catch {
    }
    return null;
  }
  __name(resolveConfigApi, "resolveConfigApi");
  async function syncPluginVersionOnLoad(plugin, pluginVersion, customPatch = {}) {
    return queuePluginConfigWrite(plugin, () => syncPluginVersionOnLoadNow(plugin, pluginVersion, customPatch));
  }
  __name(syncPluginVersionOnLoad, "syncPluginVersionOnLoad");
  async function syncPluginVersionOnLoadNow(plugin, pluginVersion, customPatch = {}) {
    const api = await resolveConfigApi(plugin);
    if (!api) return;
    let conf = {};
    try {
      conf = api.getConfiguration?.() || plugin.getConfiguration?.() || {};
    } catch {
      return;
    }
    if (typeof conf.name !== "string" || !conf.name.trim()) return;
    const custom = conf.custom && typeof conf.custom === "object" ? { .../** @type {Record<string, unknown>} */
    conf.custom, ...customPatch } : { ...customPatch };
    if (readPluginVersion(conf, "") === pluginVersion) return;
    try {
      let ws = "default";
      try {
        ws = plugin.getWorkspaceGuid?.() || "default";
      } catch {
      }
      const guardKey = `tps-version-synced/${ws}/${conf.name}`;
      if (sessionStorage.getItem(guardKey) === pluginVersion) return;
      sessionStorage.setItem(guardKey, pluginVersion);
    } catch {
    }
    try {
      await api.saveConfiguration(configWithPluginVersion(conf, custom, pluginVersion));
    } catch {
    }
  }
  __name(syncPluginVersionOnLoadNow, "syncPluginVersionOnLoadNow");
  async function healPluginIdentity(plugin, identity) {
    return queuePluginConfigWrite(plugin, () => healPluginIdentityNow(plugin, identity));
  }
  __name(healPluginIdentity, "healPluginIdentity");
  async function healPluginIdentityNow(plugin, identity) {
    if (!identity || typeof identity.name !== "string" || !identity.name.trim()) return;
    const STUB_NAMES = ["New Global Plugin", "New Collection", "My Global Plugin"];
    const api = await resolveConfigApi(plugin);
    if (!api) return;
    let conf = {};
    try {
      conf = api.getConfiguration?.() || plugin.getConfiguration?.() || {};
    } catch {
      return;
    }
    if (conf.ver === void 0 && conf.custom === void 0) return;
    const hasStubName = typeof conf.name !== "string" || !conf.name.trim() || STUB_NAMES.includes(conf.name.trim());
    const staleRepo = !!identity.sourceRepo && Array.isArray(identity.legacySourceRepos) && identity.legacySourceRepos.includes(
      /** @type {string} */
      conf.__source_repo
    );
    const missingRepo = !!identity.sourceRepo && (conf.__source_repo === void 0 || staleRepo);
    if (!hasStubName && !missingRepo) return;
    try {
      let ws = "default";
      try {
        ws = plugin.getWorkspaceGuid?.() || "default";
      } catch {
      }
      const guardKey = `tps-identity-healed/${ws}/${identity.name}`;
      if (sessionStorage.getItem(guardKey) === "1") return;
      sessionStorage.setItem(guardKey, "1");
    } catch {
    }
    const next = { ...conf };
    if (hasStubName) {
      next.name = identity.name;
      if (identity.icon) next.icon = identity.icon;
      if (identity.description) next.description = identity.description;
    }
    if (missingRepo) {
      next.__source_repo = identity.sourceRepo;
      if (conf.__source_files === void 0 && identity.sourceFiles) {
        next.__source_files = { ...identity.sourceFiles };
      }
    }
    try {
      await api.saveConfiguration(next);
    } catch {
    }
  }
  __name(healPluginIdentityNow, "healPluginIdentityNow");

  // ../../shared/plugin-kill-switch.js
  var MARKER_SYNC_HORIZON_MS = 9e4;
  function isPluginDisabled(conf) {
    if (!conf || typeof conf !== "object") return false;
    const custom = conf.custom;
    return !!(custom && typeof custom === "object" && /** @type {Record<string, unknown>} */
    custom.pluginDisabled === true);
  }
  __name(isPluginDisabled, "isPluginDisabled");
  function markerKey(plugin) {
    let ws = "default";
    try {
      ws = plugin.getWorkspaceGuid?.() || "default";
    } catch {
    }
    let name2 = "plugin";
    try {
      name2 = plugin.getConfiguration?.()?.name || "plugin";
    } catch {
    }
    return `tps-kill-switch/${ws}/${name2}`;
  }
  __name(markerKey, "markerKey");
  function writeKillSwitchMarker(plugin, disabled) {
    try {
      localStorage.setItem(markerKey(plugin), JSON.stringify({ disabled, ts: Date.now() }));
    } catch {
    }
  }
  __name(writeKillSwitchMarker, "writeKillSwitchMarker");
  function clearKillSwitchMarker(plugin) {
    try {
      localStorage.removeItem(markerKey(plugin));
    } catch {
    }
  }
  __name(clearKillSwitchMarker, "clearKillSwitchMarker");
  function readKillSwitch(plugin) {
    let conf = {};
    try {
      conf = plugin.getConfiguration?.() || {};
    } catch {
    }
    const confDisabled = isPluginDisabled(conf);
    try {
      const raw = localStorage.getItem(markerKey(plugin));
      if (raw) {
        const marker = JSON.parse(raw);
        if (marker && typeof marker.disabled === "boolean") {
          if (marker.disabled === confDisabled) {
            clearKillSwitchMarker(plugin);
            return confDisabled;
          }
          if (Date.now() - (Number(marker.ts) || 0) < MARKER_SYNC_HORIZON_MS) {
            return marker.disabled;
          }
          clearKillSwitchMarker(plugin);
        }
      }
    } catch {
    }
    return confDisabled;
  }
  __name(readKillSwitch, "readKillSwitch");
  async function setPluginDisabled(plugin, disabled, pluginVersion, customPatch = {}) {
    return queuePluginConfigWrite(plugin, () => setPluginDisabledNow(plugin, disabled, pluginVersion, customPatch));
  }
  __name(setPluginDisabled, "setPluginDisabled");
  async function setPluginDisabledNow(plugin, disabled, pluginVersion, customPatch) {
    const api = await resolveConfigApi(plugin);
    if (!api) return false;
    let conf = {};
    try {
      conf = api.getConfiguration?.() || plugin.getConfiguration?.() || {};
    } catch {
      return false;
    }
    if (typeof conf.name !== "string" || !conf.name.trim()) return false;
    const custom = conf.custom && typeof conf.custom === "object" ? (
      /** @type {Record<string, unknown>} */
      conf.custom
    ) : {};
    const resolvedPatch = typeof customPatch === "function" ? customPatch(custom) : customPatch;
    const patch = resolvedPatch && typeof resolvedPatch === "object" ? resolvedPatch : {};
    if (!Object.keys(patch).length && readKillSwitch(plugin) === disabled && isPluginDisabled(conf) === disabled) return true;
    writeKillSwitchMarker(plugin, disabled);
    try {
      const result = await api.saveConfiguration(configWithPluginVersion(conf, { ...patch, pluginDisabled: disabled }, pluginVersion));
      if (result === false) throw new Error("Thymer rejected the config save.");
      return true;
    } catch {
      clearKillSwitchMarker(plugin);
      return false;
    }
  }
  __name(setPluginDisabledNow, "setPluginDisabledNow");

  // ../../shared/plugin-settings.js
  function createSettingsStore(plugin, {
    slug: slug2,
    key = "settings",
    version,
    normalize = /* @__PURE__ */ __name((raw) => raw && typeof raw === "object" ? raw : {}, "normalize"),
    scopeKey = null,
    readSynced = null,
    pickSynced = null
  }) {
    const readBag = readSynced || ((custom) => custom?.[key]);
    const pickSyncedSubset = pickSynced || ((s) => s);
    let current = {};
    let dirty = false;
    let editRevision = 0;
    let localUnavailable = false;
    let restoredFromMirror = false;
    let writeChain = Promise.resolve();
    let flushTimer = null;
    let settleTimer = null;
    const fnv1a = /* @__PURE__ */ __name((s) => {
      let h2 = 2166136261;
      for (let i = 0; i < s.length; i++) {
        h2 ^= s.charCodeAt(i);
        h2 = Math.imul(h2, 16777619);
      }
      return (h2 >>> 0).toString(36);
    }, "fnv1a");
    const deviceIdentityParts = /* @__PURE__ */ __name(() => {
      try {
        const n = (
          /** @type {any} */
          typeof navigator !== "undefined" ? navigator : {}
        );
        const ua = String(n.userAgent || "");
        const isApp = /electron/i.test(ua);
        const os = /android/i.test(ua) ? "android" : /iphone|ipad|ios/i.test(ua) ? "ios" : /linux/i.test(ua) ? "linux" : /mac|darwin/i.test(ua) ? "mac" : /win/i.test(ua) ? "win" : "x";
        return { n, ua, isApp, os };
      } catch {
        return { n: {}, ua: "", isApp: false, os: "x" };
      }
    }, "deviceIdentityParts");
    const identity = deviceIdentityParts();
    const legacyDeviceKey = `${identity.isApp ? "app" : "web"}-${identity.os}-${fnv1a(`${identity.ua}|${identity.n.platform || ""}|${identity.n.language || ""}`)}`;
    const stableFingerprint = `${identity.isApp ? "app" : "web"}-${identity.os}-${fnv1a(`${String(identity.ua).replace(/\d+(?:[._]\d+)*/g, "#")}|${identity.n.platform || ""}|${identity.n.language || ""}`)}`;
    const persistentDeviceKey = /* @__PURE__ */ __name(() => {
      const storageKey = "tps-settings-device-id";
      try {
        const existing = localStorage.getItem(storageKey);
        if (existing && /^device-[a-z0-9-]+$/i.test(existing)) return existing;
        let id = "";
        try {
          id = `device-${crypto.randomUUID()}`;
        } catch {
        }
        if (!id) id = `device-${fnv1a(`${Date.now()}|${Math.random()}|${stableFingerprint}`)}`;
        localStorage.setItem(storageKey, id);
        if (localStorage.getItem(storageKey) === id) return id;
      } catch {
      }
      return stableFingerprint;
    }, "persistentDeviceKey");
    const deviceKey = persistentDeviceKey();
    const asMap = /* @__PURE__ */ __name((bag) => {
      if (bag && typeof bag === "object" && bag.byDevice && typeof bag.byDevice === "object") {
        return {
          shared: bag.shared,
          byDevice: { ...bag.byDevice },
          aliases: bag.aliases && typeof bag.aliases === "object" ? { ...bag.aliases } : {}
        };
      }
      if (bag && typeof bag === "object" && Object.keys(bag).length) {
        return { shared: bag, byDevice: {}, aliases: {} };
      }
      return { shared: void 0, byDevice: {}, aliases: {} };
    }, "asMap");
    const readCustom = /* @__PURE__ */ __name(() => {
      try {
        const conf = plugin.getConfiguration?.();
        const custom = conf && conf.custom;
        return custom && typeof custom === "object" ? (
          /** @type {Record<string, unknown>} */
          custom
        ) : {};
      } catch {
        return {};
      }
    }, "readCustom");
    const resolveDeviceSlotKey = /* @__PURE__ */ __name((m) => {
      if (Object.prototype.hasOwnProperty.call(m.byDevice, deviceKey)) return deviceKey;
      const aliased = m.aliases[stableFingerprint];
      if (aliased && Object.prototype.hasOwnProperty.call(m.byDevice, aliased)) return aliased;
      if (Object.prototype.hasOwnProperty.call(m.byDevice, stableFingerprint)) return stableFingerprint;
      if (Object.prototype.hasOwnProperty.call(m.byDevice, legacyDeviceKey)) return legacyDeviceKey;
      return null;
    }, "resolveDeviceSlotKey");
    const readSyncedDevice = /* @__PURE__ */ __name((custom) => {
      const m = asMap(readBag(custom));
      const slotKey = resolveDeviceSlotKey(m);
      if (slotKey) return m.byDevice[slotKey];
      return m.shared ?? null;
    }, "readSyncedDevice");
    const prune = /* @__PURE__ */ __name((m) => {
      const out = { byDevice: m.byDevice };
      if (m.shared !== void 0) out.shared = m.shared;
      if (Object.keys(m.aliases).length) out.aliases = m.aliases;
      return out;
    }, "prune");
    const buildDevicePatch = /* @__PURE__ */ __name((custom, subset) => {
      const m = asMap(readBag(custom));
      m.byDevice[deviceKey] = subset;
      m.aliases[stableFingerprint] = deviceKey;
      return { [key]: prune(m) };
    }, "buildDevicePatch");
    const buildAllPatch = /* @__PURE__ */ __name((custom, subset) => {
      const m = asMap(readBag(custom));
      m.shared = subset;
      for (const k of Object.keys(m.byDevice)) m.byDevice[k] = subset;
      m.byDevice[deviceKey] = subset;
      m.aliases[stableFingerprint] = deviceKey;
      return { [key]: prune(m) };
    }, "buildAllPatch");
    const buildResetPatch = /* @__PURE__ */ __name((custom) => {
      const m = asMap(readBag(custom));
      const resolved = resolveDeviceSlotKey(m);
      if (resolved) delete m.byDevice[resolved];
      delete m.byDevice[deviceKey];
      delete m.byDevice[stableFingerprint];
      delete m.byDevice[legacyDeviceKey];
      delete m.aliases[stableFingerprint];
      return { [key]: prune(m) };
    }, "buildResetPatch");
    const normalizedStringify = /* @__PURE__ */ __name((raw) => JSON.stringify(normalize(raw)), "normalizedStringify");
    const workspaceGuid = /* @__PURE__ */ __name(() => {
      try {
        return String(plugin.getWorkspaceGuid?.() || "") || "default";
      } catch {
        return "default";
      }
    }, "workspaceGuid");
    const scope = /* @__PURE__ */ __name(() => {
      if (!scopeKey) return "";
      try {
        return `/${String(scopeKey() || "scope")}`;
      } catch {
        return "/scope";
      }
    }, "scope");
    const cacheKey = /* @__PURE__ */ __name(() => `${slug2}/${workspaceGuid()}${scope()}/${deviceKey}/cache`, "cacheKey");
    const legacyCacheKey = /* @__PURE__ */ __name(() => `${slug2}/${workspaceGuid()}${scope()}/${legacyDeviceKey}/cache`, "legacyCacheKey");
    const readCache = /* @__PURE__ */ __name(() => {
      try {
        const raw = localStorage.getItem(cacheKey()) ?? localStorage.getItem(legacyCacheKey());
        if (raw === null) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : null;
      } catch {
        return null;
      }
    }, "readCache");
    const writeCache = /* @__PURE__ */ __name((value) => {
      try {
        const keyName = cacheKey();
        localStorage.setItem(keyName, value);
        if (localStorage.getItem(keyName) !== value) throw new Error("localStorage read-back mismatch");
        localUnavailable = false;
        return true;
      } catch {
        localUnavailable = true;
        return false;
      }
    }, "writeCache");
    const clearCache = /* @__PURE__ */ __name(() => {
      try {
        localStorage.removeItem(cacheKey());
        localStorage.removeItem(legacyCacheKey());
      } catch {
      }
    }, "clearCache");
    const mirrorKey = /* @__PURE__ */ __name(() => `${slug2}/${workspaceGuid()}${scope()}/mirror`, "mirrorKey");
    const readMirror = /* @__PURE__ */ __name(() => {
      try {
        const raw = localStorage.getItem(mirrorKey());
        if (raw === null) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : null;
      } catch {
        return null;
      }
    }, "readMirror");
    const writeMirror = /* @__PURE__ */ __name((bag) => {
      try {
        const m = asMap(bag);
        if (m.shared === void 0 && !Object.keys(m.byDevice).length) return;
        localStorage.setItem(mirrorKey(), JSON.stringify(prune(m)));
      } catch {
      }
    }, "writeMirror");
    const recoveryFlagKey = /* @__PURE__ */ __name(() => `tps-settings-recovered/${slug2}/${workspaceGuid()}${scope()}`, "recoveryFlagKey");
    const recoveryAttempted = /* @__PURE__ */ __name(() => {
      try {
        return sessionStorage.getItem(recoveryFlagKey()) === "1";
      } catch {
        return false;
      }
    }, "recoveryAttempted");
    const markRecoveryAttempted = /* @__PURE__ */ __name(() => {
      try {
        sessionStorage.setItem(recoveryFlagKey(), "1");
      } catch {
      }
    }, "markRecoveryAttempted");
    const bagIsAbsent = /* @__PURE__ */ __name((custom) => {
      const bag = readBag(custom);
      if (!bag || typeof bag !== "object") return true;
      const m = asMap(bag);
      return m.shared === void 0 && !Object.keys(m.byDevice).length;
    }, "bagIsAbsent");
    const saveCustomNow = /* @__PURE__ */ __name(async (buildPatch) => {
      try {
        const api = await resolveConfigApi(plugin);
        if (!api || typeof api.saveConfiguration !== "function") return false;
        let conf = {};
        try {
          conf = api.getConfiguration?.() || plugin.getConfiguration?.() || {};
        } catch {
          return false;
        }
        if (typeof conf.name !== "string" || !conf.name.trim()) return false;
        const custom = conf.custom && typeof conf.custom === "object" ? conf.custom : {};
        const patch = buildPatch(custom);
        const patchKeys = Object.keys(patch);
        if (!patchKeys.length) return true;
        const converged = patchKeys.every((patchKey) => patchKey === key ? bagConverged(custom[key], patch[key]) : JSON.stringify(custom[patchKey]) === JSON.stringify(patch[patchKey]));
        if (converged) {
          if (patch[key] !== void 0) writeMirror(patch[key]);
          return true;
        }
        const result = await api.saveConfiguration(configWithPluginVersion(conf, patch, version));
        if (result === false) return false;
        if (patch[key] !== void 0) writeMirror(patch[key]);
        return true;
      } catch {
        return false;
      }
    }, "saveCustomNow");
    const saveCustom = /* @__PURE__ */ __name((buildPatch) => {
      const run = /* @__PURE__ */ __name(() => queuePluginConfigWrite(plugin, () => saveCustomNow(buildPatch)), "run");
      const result = writeChain.then(run, run);
      writeChain = result.then(() => void 0, () => void 0);
      return result;
    }, "saveCustom");
    const bagConverged = /* @__PURE__ */ __name((a, b) => {
      const ma = asMap(a);
      const mb = asMap(b);
      if (normalizedStringify(ma.shared || {}) !== normalizedStringify(mb.shared || {})) return false;
      const keys = /* @__PURE__ */ new Set([...Object.keys(ma.byDevice), ...Object.keys(mb.byDevice)]);
      for (const k of keys) {
        if (normalizedStringify(ma.byDevice[k] || {}) !== normalizedStringify(mb.byDevice[k] || {})) return false;
      }
      if (JSON.stringify(Object.entries(ma.aliases).sort()) !== JSON.stringify(Object.entries(mb.aliases).sort())) return false;
      return true;
    }, "bagConverged");
    const FLUSH_DELAY_MS = 4e3;
    const cancelFlush = /* @__PURE__ */ __name(() => {
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
    }, "cancelFlush");
    const flushDevice = /* @__PURE__ */ __name(async () => {
      cancelFlush();
      if (!dirty) return true;
      const revision = editRevision;
      const subset = pickSyncedSubset(normalize(current));
      const ok = await saveCustom((custom) => buildDevicePatch(custom, subset));
      if (ok && editRevision === revision) {
        dirty = false;
        clearCache();
      } else if (dirty) scheduleFlush();
      return ok;
    }, "flushDevice");
    const scheduleFlush = /* @__PURE__ */ __name(() => {
      cancelFlush();
      flushTimer = setTimeout(() => {
        flushTimer = null;
        void flushDevice();
      }, FLUSH_DELAY_MS);
    }, "scheduleFlush");
    const store = {
      /**
       * Read this device's settings from the synced config. A localStorage cache
       * that differs (an edit not yet flushed before a crash/reload) wins and is
       * re-flushed. Read-only w.r.t. the synced config.
       */
      load() {
        if (dirty) return { settings: current, diverged: this.isDiverged() };
        let custom = readCustom();
        if (bagIsAbsent(custom)) {
          const mirrored = readMirror();
          if (mirrored && !recoveryAttempted()) {
            markRecoveryAttempted();
            restoredFromMirror = true;
            void saveCustomNow(() => ({ [key]: prune(asMap(mirrored)) }));
            custom = { ...custom, [key]: prune(asMap(mirrored)) };
          }
        }
        const synced = normalize(readSyncedDevice(custom) || {});
        const cached = readCache();
        if (cached && normalizedStringify(cached) !== JSON.stringify(synced)) {
          current = normalize(cached);
          dirty = true;
          scheduleFlush();
        } else {
          current = synced;
          dirty = false;
          writeMirror(readBag(custom));
          if (cached) clearCache();
          const resolved = resolveDeviceSlotKey(asMap(readBag(custom)));
          if (resolved && resolved !== deviceKey) {
            dirty = true;
            editRevision += 1;
            if (writeCache(JSON.stringify(current))) scheduleFlush();
            else void flushDevice();
          }
        }
        return { settings: current, diverged: this.isDiverged() };
      },
      get() {
        return current;
      },
      /** This device's settings differ from the shared baseline (informational). */
      isDiverged() {
        const shared = asMap(readBag(readCustom())).shared;
        return normalizedStringify(shared || {}) !== JSON.stringify(normalize(current));
      },
      /** True when the immediate recovery journal could not be verified. */
      isLocalUnavailable() {
        return localUnavailable;
      },
      /**
       * True when this load found the synced settings gone and rebuilt them from
       * the durable local mirror. Worth surfacing to the user — a silent recovery
       * hides that something wiped their config, and they should know to check
       * whatever did it.
       */
      wasRestoredFromMirror() {
        return restoredFromMirror;
      },
      /**
       * Lossless migration/recovery entry point. The normalized value is journaled
       * through the store's real cache key and retried to synced config; callers
       * never need to know or recreate that private key.
       */
      recover(raw) {
        const next = normalize(raw);
        const synced = normalize(readSyncedDevice(readCustom()) || {});
        if (JSON.stringify(next) === JSON.stringify(synced)) return false;
        current = next;
        dirty = true;
        editRevision += 1;
        if (writeCache(JSON.stringify(current))) scheduleFlush();
        else void flushDevice();
        return true;
      },
      /** Force this device's pending settings into its durable synced slot. */
      flush() {
        return flushDevice();
      },
      /**
       * Apply an edit to THIS device: update memory, cache locally for instant UI,
       * and schedule a durable flush to this device's synced slot. Never touches
       * another device's slot or the shared baseline.
       */
      update(patch) {
        current = normalize({ ...current, ...patch });
        dirty = true;
        editRevision += 1;
        if (writeCache(JSON.stringify(current))) scheduleFlush();
        else void flushDevice();
        return { settings: current, diverged: this.isDiverged() };
      },
      /**
       * "Copy these settings to all my devices": write the current settings to the
       * shared baseline AND every existing device slot, in ONE saveConfiguration.
       * (This is the header pill's ↑ action.)
       */
      async pushToAll() {
        cancelFlush();
        const revision = editRevision;
        const subset = pickSyncedSubset(normalize(current));
        const ok = await saveCustom((custom) => buildAllPatch(custom, subset));
        if (ok && editRevision === revision) {
          dirty = false;
          clearCache();
        } else if (dirty) scheduleFlush();
        return ok;
      },
      /**
       * "Reset this device": drop this device's slot so it re-inherits the shared
       * baseline (or defaults). (The header pill's ↺ action.) Returns the settings
       * this device now shows.
       */
      discardLocal() {
        cancelFlush();
        const shared = asMap(readBag(readCustom())).shared;
        current = normalize(shared || {});
        dirty = true;
        editRevision += 1;
        const revision = editRevision;
        writeCache(JSON.stringify(current));
        void saveCustom((custom) => buildResetPatch(custom)).then((ok) => {
          if (ok && editRevision === revision) {
            dirty = false;
            clearCache();
          } else if (dirty) scheduleFlush();
        });
        return current;
      },
      /**
       * Persist sibling custom data and this device's pending settings in one
       * serialized save. Data-owning plugins use this instead of manually
       * snapshotting the settings bag from a potentially stale config instance.
       */
      async saveCustomPatch(extraPatch = {}) {
        cancelFlush();
        const revision = editRevision;
        const hadDirty = dirty;
        const subset = hadDirty ? pickSyncedSubset(normalize(current)) : null;
        const ok = await saveCustom((custom) => ({
          ...typeof extraPatch === "function" ? extraPatch(custom) : extraPatch,
          ...hadDirty ? buildDevicePatch(custom, subset) : {}
        }));
        if (ok && hadDirty && editRevision === revision) {
          dirty = false;
          clearCache();
        } else if (dirty) scheduleFlush();
        return ok;
      },
      /**
       * The canonical settings-aware kill switch. Pending device settings and any
       * sibling data patch land atomically with pluginDisabled, and recovery is
       * cleared only after Thymer confirms the save.
       */
      async setDisabled(disabled, extraPatch = {}) {
        cancelFlush();
        const revision = editRevision;
        const hadDirty = dirty;
        const subset = hadDirty ? pickSyncedSubset(normalize(current)) : null;
        const run = /* @__PURE__ */ __name(() => setPluginDisabled(plugin, disabled, version, (custom) => ({
          ...extraPatch,
          ...hadDirty ? buildDevicePatch(custom, subset) : {}
        })), "run");
        const okPromise = writeChain.then(run, run);
        writeChain = okPromise.then(() => void 0, () => void 0);
        const ok = await okPromise;
        if (ok && hadDirty && editRevision === revision) {
          dirty = false;
          clearCache();
        } else if (dirty) scheduleFlush();
        return ok;
      },
      /**
       * Post-push pill settle. A successful push saves the config, which reloads
       * the plugin; the fresh instance can render its scope pill from a config
       * snapshot the save hasn't reached yet, and the follow-up config event is
       * filtered as local (attachLifecycle, by design) — so nothing repaints and
       * the pill sits on "This device" even though the push landed. Re-read the
       * synced config on a short interval until it converges: when the adopted
       * settings changed, `onAdopt(settings)` fires (apply + full panel render);
       * otherwise `refreshPill()` fires (pill-only repaint). A genuine local
       * edit still wins — load() carries it through the crash cache. No-ops
       * instantly when already settled. Call from the push success callback AND
       * the post-reload panel heal; returns a cancel fn for onUnload.
       */
      settleAfterPush({ onAdopt = void 0, refreshPill = void 0, tries = 8, intervalMs = 500 } = {}) {
        if (settleTimer) {
          clearTimeout(settleTimer);
          settleTimer = null;
        }
        const tick = /* @__PURE__ */ __name((left) => {
          const before = JSON.stringify(current);
          const next = this.load().settings;
          if (JSON.stringify(next) !== before) onAdopt?.(next);
          else refreshPill?.();
          if (left <= 0 || !this.isDiverged()) return;
          settleTimer = setTimeout(() => {
            settleTimer = null;
            tick(left - 1);
          }, intervalMs);
        }, "tick");
        tick(tries);
        return () => {
          if (settleTimer) {
            clearTimeout(settleTimer);
            settleTimer = null;
          }
        };
      },
      /**
       * Live-follow: when another device does "apply to all" (or edits propagate),
       * `global-plugin.updated` (or, for CollectionPlugins, the collection event the
       * adopter also wires) fires; re-read this device's synced settings and, if
       * they changed, hand them to the plugin's central apply. Also registers the
       * boundary flush (hidden / pagehide) so a just-made edit isn't stranded in the
       * localStorage cache. Returns a detach function for onUnload.
       */
      attachLifecycle({ onRemoteChange } = {}) {
        const handlerIds = [];
        const onHide = /* @__PURE__ */ __name(() => {
          if (document.visibilityState === "hidden") void flushDevice();
        }, "onHide");
        const onPageHide = /* @__PURE__ */ __name(() => {
          void flushDevice();
        }, "onPageHide");
        try {
          document.addEventListener("visibilitychange", onHide);
          window.addEventListener("pagehide", onPageHide);
        } catch {
        }
        try {
          const id = plugin.events?.on?.("global-plugin.updated", (event) => {
            try {
              if (dirty) return;
              if (event?.source?.isLocal) return;
              const guid = plugin.getGuid?.();
              const eventGuid = event?.pluginGuid || event?.guid || event?.rootId || null;
              if (eventGuid && guid && eventGuid !== guid) return;
              const next = normalize(readSyncedDevice(readCustom()) || {});
              if (JSON.stringify(next) === JSON.stringify(current)) return;
              current = next;
              onRemoteChange?.(current);
            } catch {
            }
          });
          if (id) handlerIds.push(id);
        } catch {
        }
        return () => {
          cancelFlush();
          if (settleTimer) {
            clearTimeout(settleTimer);
            settleTimer = null;
          }
          try {
            document.removeEventListener("visibilitychange", onHide);
            window.removeEventListener("pagehide", onPageHide);
          } catch {
          }
          for (const id of handlerIds) {
            try {
              plugin.events?.off?.(id);
            } catch {
            }
          }
        };
      }
    };
    return store;
  }
  __name(createSettingsStore, "createSettingsStore");

  // ../../shared/settings-ui/tokens.css
  var tokens_default = `/*
 * Thymer Plugin Settings UI \u2014 Design Tokens
 *
 * Canonical CSS custom properties for the plugin settings panel system.
 * Plugins consume this verbatim; component CSS reads from these vars.
 *
 * See shared/settings-ui/DESIGN.md for rationale.
 *
 * Thymer var names verified against library/css-tokens/ (ripped from shipped CSS).
 * Fallbacks use color-mix(currentColor) so panels work when a token is absent.
 *
 * SCOPE IS DOUBLED ON PURPOSE (.tps-panel.tps-panel, specificity 0,2,0).
 * Every plugin bundles its own copy of this file and injects it into the same
 * document, all declaring the same global .tps-panel class. At equal specificity
 * the last stylesheet injected wins for EVERY panel in the app, so one plugin
 * running an outdated bundle silently redefines these tokens for all the others.
 * That shipped: pre-1f753f6 builds set --tps-accent from --accent-color, a var
 * Thymer never defines, which collapsed the accent to currentColor (white text)
 * across every installed plugin's panel. Doubling the class lets a current copy
 * outrank any stale plain-.tps-panel copy regardless of injection order.
 * Do not "simplify" this back to a single class.
 */

.tps-panel.tps-panel {
  /* \u2500\u2500 Color: text \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  --tps-text:           var(--text-default,   currentColor);
  --tps-text-muted:     var(--text-muted,     color-mix(in srgb, currentColor 62%, transparent));
  --tps-text-faint:     var(--text-subtle,    color-mix(in srgb, currentColor 48%, transparent));
  --tps-text-whisper:   var(--text-disabled,  color-mix(in srgb, currentColor 34%, transparent));

  /* \u2500\u2500 Color: surfaces \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  --tps-bg-input:       var(--input-bg-color,
                        color-mix(in srgb, currentColor 6%, transparent));
  --tps-bg-hover:       var(--hover-subtle,
                        var(--sidebar-bg-hover,
                        color-mix(in srgb, currentColor 8%, transparent)));
  --tps-bg-active:      var(--active-bg-color,
                        color-mix(in srgb, currentColor 12%, transparent));

  /* \u2500\u2500 Color: borders / dividers \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  --tps-divider:        var(--divider-color,
                        var(--thin-divider-color,
                        color-mix(in srgb, currentColor 14%, transparent)));
  --tps-border:         var(--input-border-color,
                        var(--divider-color,
                        color-mix(in srgb, currentColor 22%, transparent)));
  --tps-border-strong:  var(--titlebar-border-color,
                        var(--selection-border,
                        color-mix(in srgb, currentColor 32%, transparent)));

  /* \u2500\u2500 Color: accent (Thymer uses --logo-color) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  /* Fallback is a real color, never currentColor: an accent that degrades into
     the text color fails invisibly. Deliberately the brand mark, not the theme's
     --color-primary-500 \u2014 that one is a muted slate on themes like
     basalt-bedrock, which would make checked rows harder to read, not easier. */
  --tps-accent:         var(--logo-color, #04d1ab);
  --tps-accent-soft:    color-mix(in srgb, var(--tps-accent) 15%, transparent);
  --tps-accent-strong:  color-mix(in srgb, var(--tps-accent) 80%, var(--tps-text));

  /* \u2500\u2500 Color: semantic \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  --tps-danger:         var(--enum-red-fg, #ef4444);
  --tps-danger-soft:    color-mix(in srgb, var(--tps-danger) 15%, transparent);
  --tps-warning:        var(--text-warning,
                        var(--enum-yellow-fg, #f59e0b));
  --tps-success:        var(--enum-green-fg, #10b981);
  --tps-success-soft:   color-mix(in srgb, var(--tps-success) 12%, transparent);

  --tps-on-accent:      var(--text-on-accent, light-dark(#111111, #fafafa));

  /* Panel chrome */
  --tps-panel-bg:       var(--panel-bg-color, transparent);
  --tps-swatch-inset:   color-mix(in srgb, var(--tps-text) 8%, transparent);

  /* \u2500\u2500 Typography \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  /* Font is INHERITED from Thymer's panel chrome (see components.css). */

  --tps-fs-title:       18px;
  --tps-fs-lede:        13px;
  --tps-fs-section:     11px;
  --tps-fs-hint:        12px;
  --tps-fs-label:       13px;
  --tps-fs-desc:        12px;
  --tps-fs-body:        13px;
  --tps-fs-value:       12px;
  --tps-fs-button:      12px;
  --tps-fs-list-header: 10px;

  --tps-lh-tight:       1;
  --tps-lh-snug:        1.2;
  --tps-lh-base:        1.4;
  --tps-lh-loose:       1.5;

  --tps-fw-regular:     400;
  --tps-fw-medium:      500;
  --tps-fw-semibold:    600;
  --tps-fw-bold:        700;

  --tps-ls-section:     0.06em;
  --tps-ls-list:        0.08em;
  --tps-ls-title:       0;

  /* \u2500\u2500 Spacing (8px scale) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  --tps-space-1:        4px;
  --tps-space-2:        8px;
  --tps-space-3:        12px;
  --tps-space-4:        16px;
  --tps-space-5:        24px;
  --tps-space-6:        32px;
  --tps-space-7:        48px;

  /* \u2500\u2500 Radii \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  --tps-radius-sm:      4px;
  --tps-radius-md:      6px;
  --tps-radius-lg:      8px;
  --tps-radius-pill:    999px;
  --tps-radius-circle:  50%;

  /* \u2500\u2500 Motion \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  --tps-ease-out:       cubic-bezier(0.2, 0.6, 0.2, 1);
  --tps-ease-in-out:    cubic-bezier(0.4, 0, 0.2, 1);
  --tps-dur-fast:       80ms;
  --tps-dur-base:       160ms;

  --tps-shadow-thumb:   0 1px 3px color-mix(in srgb, var(--tps-text) 28%, transparent);

  /* \u2500\u2500 Component dimensions \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
  --tps-control-h-sm:   28px;
  --tps-control-h-md:   32px;
  --tps-input-w:        64px;
  --tps-num-step-w:     28px;
  --tps-swatch-size:    22px;
  --tps-thumb-size:     16px;
  --tps-track-h:        6px;

  --tps-slider-track:   color-mix(in srgb, var(--tps-text) 22%, transparent);
  --tps-slider-thumb-border: color-mix(in srgb, var(--tps-text) 28%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .tps-panel.tps-panel {
    --tps-dur-fast:     1ms;
    --tps-dur-base:     1ms;
  }
}
`;

  // ../../shared/settings-ui/components.css
  var components_default = `/*
 * Thymer Plugin Panel \u2014 Component Primitives
 *
 * All primitives scope under .tps-panel. Plugin-specific styles live elsewhere.
 * Reads tokens from tokens.css.
 */

/* \u2500\u2500 Panel root \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

/* Inherit Thymer's font + sizing \u2014 DO NOT override. plugin-collection-icons
   demonstrates the right approach: simply \`font-family: inherit\`. Forcing a
   custom var fights both Thymer's body font AND the .ti icon font. */
.tps-panel {
  font-family: inherit;
  font-size: var(--tps-fs-body);
  line-height: var(--tps-lh-base);
  color: var(--tps-text);
  padding: 0 var(--tps-panel-pad-x, var(--tps-space-5)) var(--tps-space-7);
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  overflow: auto;
}

.tps-panel *,
.tps-panel *::before,
.tps-panel *::after {
  box-sizing: border-box;
}

/* Mono opt-ins are explicit per-element, never via a panel-wide override. */
.tps-panel .tps-num-input,
.tps-panel .tps-slider-value,
.tps-panel .tps-mono,
.tps-panel .tps-mono * {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace;
}

/* \u2500\u2500 Title block \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-title {
  font-size: var(--tps-fs-title);
  line-height: var(--tps-lh-snug);
  font-weight: var(--tps-fw-semibold);
  letter-spacing: var(--tps-ls-title);
  color: var(--tps-text);
  margin: 0 0 var(--tps-space-1);
}

.tps-lede {
  font-size: var(--tps-fs-lede);
  line-height: var(--tps-lh-loose);
  color: var(--tps-text-muted);
  margin: 0 0 var(--tps-space-3);
}

/* \u2500\u2500 Canonical plugin header \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-plugin-header {
  position: relative;
  margin: var(--tps-space-5) 0 var(--tps-space-5);
  padding: 18px var(--tps-space-4);
  overflow: hidden;
  background:
    linear-gradient(to right,
      #f26548  8%, #f26548 28%,
      #fbac56 28%, #fbac56 48%,
      #fff460 48%, #fff460 68%,
      #f067a6 68%, #f067a6 88%,
      #03bdf2 88%
    ) top left / 100% 1px no-repeat,
    linear-gradient(to right,
      #f26548  0%, #f26548 12%,
      #fbac56 12%, #fbac56 32%,
      #fff460 32%, #fff460 52%,
      #f067a6 52%, #f067a6 72%,
      #03bdf2 72%, #03bdf2 92%
    ) bottom left / 100% 1px no-repeat,
    var(--tps-panel-bg, var(--panel-bg-color, var(--plg-ci-theme-bg, transparent)));
  border-left: 1px solid #f26548;
  border-right: 1px solid #03bdf2;
}

.tps-plugin-header-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--tps-space-2, 8px);
  margin: 0 0 var(--tps-space-3, 12px);
  background: var(--tps-bg-hover);
  border-radius: var(--tps-radius-md, 6px);
}

.tps-plugin-header-logo-icon {
  flex: 0 0 auto;
  font-size: 34px;
  line-height: 1;
  color: var(--tps-text, currentColor);
}

.tps-plugin-header-title {
  font-size: 22px;
  line-height: var(--tps-lh-snug, 1.2);
  font-weight: var(--tps-fw-semibold, 600);
  letter-spacing: 0;
  color: var(--tps-text, var(--text-default, currentColor));
  margin: 0 0 var(--tps-space-3, 12px);
}

.tps-panel .tps-plugin-header-version {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  font-size: 11px;
  line-height: inherit;
  font-weight: var(--tps-fw-medium, 500);
  letter-spacing: 0;
  color: var(--tps-text-faint) !important;
  white-space: nowrap;
}

.tps-plugin-header-lede {
  font-size: 14px;
  line-height: var(--tps-lh-base, 1.4);
  color: var(--tps-text-muted);
  margin: 0 0 var(--tps-space-3, 12px);
}

.tps-plugin-header-helper-wrap {
  margin: 0 0 var(--tps-space-3, 12px);
}

.tps-plugin-header-helper-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  margin: 0;
  border: 0;
  background: transparent;
  color: inherit;
  opacity: 0.28;
  font: inherit;
  font-size: var(--tps-fs-section, 11px);
  font-weight: var(--tps-fw-semibold, 600);
  line-height: var(--tps-lh-tight, 1);
  letter-spacing: var(--tps-ls-section, 0.06em);
  text-transform: uppercase;
  cursor: pointer;
  transition: opacity var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out);
}

.tps-plugin-header-helper-toggle:hover {
  opacity: 0.72;
}

.tps-plugin-header-helper-toggle:focus-visible {
  outline: 1px solid color-mix(in srgb, var(--tps-accent, currentColor) 45%, transparent);
  outline-offset: 2px;
}

.tps-plugin-header-helper-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 13px;
  height: 13px;
  font-size: 13px;
  line-height: 1;
  color: inherit;
}

.tps-plugin-header-helper-wrap[data-open="true"] .tps-plugin-header-helper-toggle {
  opacity: 0.72;
}

.tps-plugin-header-helper-wrap[data-open="true"] .tps-plugin-header-helper-toggle:hover {
  opacity: 1;
}

.tps-plugin-header-helper-body {
  display: none;
  margin: 8px 0 0;
  padding-left: 18px;
}

.tps-plugin-header-helper-wrap[data-open="true"] .tps-plugin-header-helper-body {
  display: block;
  cursor: pointer;
}

.tps-plugin-header-helper-line {
  margin: 0;
  font-size: var(--tps-fs-hint, 12px);
  line-height: var(--tps-lh-base, 1.4);
  color: inherit;
  opacity: 0.72;
  transition: opacity var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out);
}

.tps-plugin-header-helper-wrap[data-open="true"] .tps-plugin-header-helper-body:hover .tps-plugin-header-helper-line {
  opacity: 1;
}

/* Scoped .tps-panel on purpose: every plugin injects its own copy of this
   file, and older copies baseline-align this row (plus translateY icon
   shims). Higher specificity here makes the newest layout win the cascade
   war regardless of plugin load order. */
.tps-panel .tps-plugin-header-attr {
  position: relative;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0;
  width: 100%;
  font-size: 11.5px;
  line-height: var(--tps-lh-base, 1.4);
  color: var(--tps-text-muted);
  margin: var(--tps-space-3, 12px) 0 0;
  padding-top: var(--tps-space-3, 12px);
  border-top: 0;
}

.tps-plugin-header-attr::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: clamp(40%, 50%, 55%);
  height: 1px;
  background: var(--tps-bg-hover);
}

.tps-plugin-header-link-group + .tps-plugin-header-link-group {
  margin-left: var(--tps-space-3, 12px);
  padding-left: var(--tps-space-3, 12px);
  border-left: 1px solid var(--tps-bg-hover);
}

.tps-panel .tps-plugin-header-icon,
.tps-panel .tps-plugin-header-attr .ti {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 12px;
  font-size: 12px;
  line-height: 1;
  color: var(--tps-text-muted);
  margin-right: var(--tps-space-1, 4px);
}

.tps-plugin-header-iconify {
  background-color: currentColor;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
}

.tps-plugin-header-iconify-github {
  --tps-iconify-github: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'/%3E%3C/svg%3E");
  -webkit-mask-image: var(--tps-iconify-github);
  mask-image: var(--tps-iconify-github);
}

.tps-plugin-header-link {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, currentColor 42%, transparent);
  transition: color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out),
              text-decoration-color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out),
              filter var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out);
}

.tps-plugin-header-link--blue,
.tps-plugin-header-link--blue:hover {
  color: #03bdf2;
  text-decoration-color: #03bdf2;
}

.tps-plugin-header-link--pink,
.tps-plugin-header-link--pink:hover {
  color: #f067a6;
  text-decoration-color: #f067a6;
}

.tps-plugin-header-link--muted,
.tps-plugin-header-link--muted:hover {
  color: var(--tps-text-faint) !important;
  text-decoration-color: color-mix(in srgb, currentColor 42%, transparent);
}

.tps-plugin-header-link:hover {
  text-decoration: none;
  text-decoration-color: transparent;
  filter: brightness(1.2);
}

/* \u2500\u2500 Header controls: scope pill + bug report + kill switch \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

/* Settings-scope cluster. Resting: one dim "All devices" pill. Diverged:
   pill lights amber (full-perimeter border + tint \u2014 never a single-edge
   accent) and the \u2191 push / \u21BA discard icon buttons appear beside it. Amber
   rides Thymer's orange enum tokens so it tracks the theme. */
.tps-scope {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.tps-scope-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  padding: 0 8px;
  border: 1px solid var(--tps-border, rgba(127, 127, 127, 0.16));
  border-radius: 999px;
  font-size: 10.5px;
  line-height: 1;
  white-space: nowrap;
  color: var(--tps-text-muted);
  background: transparent;
  user-select: none;
}

.tps-scope-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--tps-text-muted);
  opacity: 0.55;
}

/* "This device" is a normal, saved state (per-device settings), NOT a warning \u2014
   so it wears the calm brand accent, not an alarming amber. Full-perimeter
   border, never a single-edge accent. */
.tps-scope-pill[data-diverged="true"] {
  color: var(--tps-accent);
  border-color: color-mix(in srgb, var(--tps-accent) 45%, transparent);
  background: var(--tps-accent-soft);
}

.tps-scope-pill[data-diverged="true"] .tps-scope-dot {
  background: var(--tps-accent);
  opacity: 1;
}

.tps-scope-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid var(--tps-border, rgba(127, 127, 127, 0.16));
  border-radius: var(--tps-radius-sm, 4px);
  background: transparent;
  color: var(--tps-text-muted);
  cursor: pointer;
  transition: color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out),
              background-color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out),
              border-color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out);
}

/* Inline-SVG icons: a viewBox-centered vector in a block box has no font
   metrics \u2014 no baseline, no ascent/descent ink drift. The 14px vector in the
   22px button gives an exact 4px inset on every side. */
.tps-panel .tps-scope-svg {
  display: flex;
  width: 14px;
  height: 14px;
  flex: 0 0 auto;
}

.tps-panel .tps-scope-svg svg {
  width: 100%;
  height: 100%;
  display: block;
}

/* Optical correction for the (still webfont) bug glyph: near-zero descent
   rides the ink ~1px high of any line-box centering. */
.tps-panel .tps-plugin-header-bug .ti::before {
  display: inline-block;
  transform: translateY(1px);
}

.tps-scope-btn:hover {
  color: var(--tps-text);
  background: var(--tps-bg-hover);
  border-color: var(--tps-border);
}

.tps-scope-btn:focus-visible {
  outline: 2px solid var(--tps-accent);
  outline-offset: 2px;
}

.tps-scope-btn--push:hover {
  color: var(--enum-green-fg, #3fa653);
  border-color: var(--enum-green-border, rgba(63, 166, 83, 0.45));
  background: var(--enum-green-bg, rgba(63, 166, 83, 0.12));
}

/* Armed state must beat the generic :hover recolor (same specificity, order-
   dependent) \u2014 scope it up so the icon reddens with the box, hovered or not. */
.tps-panel .tps-scope-btn--discard[data-armed="true"],
.tps-panel .tps-scope-btn--discard[data-armed="true"]:hover {
  color: var(--enum-red-fg, #d64545);
  border-color: var(--enum-red-border, rgba(214, 69, 69, 0.5));
  background: var(--enum-red-bg, rgba(214, 69, 69, 0.12));
}

.tps-scope-btn[disabled] {
  opacity: 0.5;
  cursor: default;
}

/* \u2500\u2500 Header controls: bug report + kill switch \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

/* Last flex item of the attr row; margin-left:auto pins the group to the
   right edge, align-self:center opts out of the row's baseline alignment. */
.tps-plugin-header-controls {
  display: inline-flex;
  align-items: center;
  gap: var(--tps-space-2, 8px);
  margin-left: auto;
  padding-left: var(--tps-space-3, 12px);
}

/* In-row placement (right of the version link). */
.tps-panel .tps-plugin-header-attr > .tps-plugin-header-bug {
  margin-left: var(--tps-space-2, 8px);
}

.tps-plugin-header-bug {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--tps-radius-sm, 4px);
  background: transparent;
  color: var(--tps-text-muted);
  cursor: pointer;
  transition: color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out),
              background-color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out),
              border-color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease-out);
}

/* Undo the attr row's generic .ti treatment (translateY + margin) inside the button. */
.tps-panel .tps-plugin-header-bug .ti {
  width: 14px;
  height: 14px;
  font-size: 14px;
  transform: none;
  margin: 0;
}

.tps-plugin-header-bug:hover {
  color: var(--tps-text);
  background: var(--tps-bg-hover);
  border-color: var(--tps-border);
}

.tps-plugin-header-bug:focus-visible {
  outline: 2px solid var(--tps-accent);
  outline-offset: 2px;
}

.tps-switch {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  width: 30px;
  height: 16px;
  padding: 0;
  border: 1px solid var(--tps-border);
  border-radius: var(--tps-radius-pill, 999px);
  background: var(--tps-bg-input);
  cursor: pointer;
  transition: background-color var(--tps-dur-base, 160ms) var(--tps-ease-out, ease-out),
              border-color var(--tps-dur-base, 160ms) var(--tps-ease-out, ease-out);
}

.tps-switch-knob {
  position: absolute;
  top: 1px;
  left: 1px;
  width: 12px;
  height: 12px;
  border-radius: var(--tps-radius-circle, 50%);
  background: var(--tps-text-muted);
  transition: transform var(--tps-dur-base, 160ms) var(--tps-ease-out, ease-out),
              background-color var(--tps-dur-base, 160ms) var(--tps-ease-out, ease-out);
}

.tps-switch[aria-checked="true"] {
  background: var(--tps-accent);
  border-color: var(--tps-accent);
}

.tps-switch[aria-checked="true"] .tps-switch-knob {
  transform: translateX(14px);
  background: var(--tps-on-accent, #fff);
}

.tps-switch:focus-visible {
  outline: 2px solid var(--tps-accent);
  outline-offset: 2px;
}

.tps-switch[data-busy],
.tps-switch:disabled {
  opacity: 0.55;
  pointer-events: none;
}

/* Off-state "safe mode": dim the body, keep it interactive \u2014 edits stage in the
   plugin's local drafts and apply on re-enable. Keyed off the pill's aria state
   so the optimistic flip dims instantly and heal re-renders stay correct with
   no JS. The header (pill, bug button, off-note) stays full opacity \u2014 exclude
   any direct child containing it (collection-icons wraps the header in a row
   element, so exclude by content, not class). */
.tps-panel:has(.tps-plugin-header .tps-switch[aria-checked="false"]) > :not(:has(.tps-plugin-header)) {
  opacity: 0.65;
  transition: opacity var(--tps-dur-base, 160ms) var(--tps-ease-out, ease-out);
}

/* Rendered whenever the header has a kill switch; shown only while it's off. */
.tps-plugin-header-off-note {
  display: none;
  margin: var(--tps-space-2, 8px) 0 0;
  font-size: var(--tps-fs-hint, 12px);
  line-height: var(--tps-lh-base, 1.4);
  color: var(--tps-text-muted);
}

.tps-plugin-header:has(.tps-switch[aria-checked="false"]) .tps-plugin-header-off-note {
  display: block;
}

/* \u2500\u2500 Feedback dialog (panel-scoped modal) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

/* The overlay positions against the .tps-panel root (the scroll container). */
.tps-panel {
  position: relative;
}

.tps-feedback-overlay {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--tps-space-4);
  background: color-mix(in srgb, var(--panel-bg-color, light-dark(#ffffff, #131316)) 55%, transparent);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
}

@supports not ((backdrop-filter: blur(6px)) or (-webkit-backdrop-filter: blur(6px))) {
  .tps-feedback-overlay {
    background: color-mix(in srgb, var(--panel-bg-color, light-dark(#ffffff, #131316)) 90%, transparent);
  }
}

/* Flex column with a growing description field: the card stretches to the
   available panel height (capped) and the textarea absorbs the difference,
   so the card itself never needs a scrollbar. */
.tps-feedback-card {
  display: flex;
  flex-direction: column;
  width: min(440px, 100%);
  height: min(760px, 100%);
  overflow: auto;
  background: var(--panel-bg-color, light-dark(#ffffff, #17171b));
  border: 1px solid var(--tps-border);
  border-radius: var(--tps-radius-lg);
  padding: var(--tps-space-4);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
}

/* Rows keep their natural height \u2014 when content doesn't fit (e.g. the system
   report drawer opens in a short panel) the CARD scrolls; rows must never be
   squeezed into overlapping each other. Only the description field flexes. */
.tps-feedback-card > * {
  flex: 0 0 auto;
}

.tps-feedback-card > .tps-feedback-field--grow {
  flex: 1 1 auto;
}

.tps-feedback-field--grow {
  display: flex;
  flex-direction: column;
}

.tps-feedback-field--grow .tps-feedback-textarea {
  flex: 1 1 auto;
  min-height: 72px;
}

.tps-feedback-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 0 var(--tps-space-2);
}

.tps-feedback-title {
  margin: 0;
  font-size: var(--tps-fs-label, 12.5px);
  font-weight: var(--tps-fw-semibold, 600);
  letter-spacing: var(--tps-ls-section, 0.06em);
  text-transform: uppercase;
  color: var(--tps-text);
}

.tps-feedback-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--tps-radius-sm, 4px);
  background: transparent;
  color: var(--tps-text-muted);
  cursor: pointer;
  font-size: 14px;
}

.tps-feedback-close:hover {
  color: var(--tps-text);
  background: var(--tps-bg-hover);
  border-color: var(--tps-border);
}

.tps-feedback-close:focus-visible {
  outline: 2px solid var(--tps-accent);
  outline-offset: 2px;
}

.tps-feedback-hint {
  margin: 0 0 var(--tps-space-3);
  font-size: var(--tps-fs-hint, 12px);
  line-height: var(--tps-lh-base, 1.4);
  color: var(--tps-text-muted);
}

.tps-feedback-field {
  display: block;
  margin: 0 0 var(--tps-space-3);
}

.tps-feedback-label {
  display: block;
  margin: 0 0 var(--tps-space-1);
  font-size: var(--tps-fs-label, 12.5px);
  font-weight: var(--tps-fw-medium, 500);
  color: var(--tps-text);
}

.tps-feedback-input,
.tps-feedback-textarea {
  width: 100%;
  padding: var(--tps-space-1, 4px) var(--tps-space-2, 8px);
  font-family: inherit;
  font-size: var(--tps-fs-body, 13px);
  line-height: var(--tps-lh-base, 1.4);
  color: var(--tps-text);
  background: var(--tps-bg-input);
  border: 1px solid var(--tps-border);
  border-radius: var(--tps-radius-sm, 4px);
}

.tps-feedback-textarea {
  resize: vertical;
  min-height: 72px;
}

.tps-feedback-input:focus,
.tps-feedback-textarea:focus {
  outline: none;
  border-color: color-mix(in srgb, var(--tps-accent) 60%, transparent);
}

.tps-feedback-input[aria-invalid="true"],
.tps-feedback-textarea[aria-invalid="true"] {
  border-color: var(--tps-danger);
}

.tps-feedback-details {
  margin: 0 0 var(--tps-space-3);
}

.tps-feedback-summary {
  font-size: var(--tps-fs-hint, 12px);
  color: var(--tps-text-muted);
  cursor: pointer;
}

.tps-feedback-summary:hover {
  color: var(--tps-text);
}

.tps-feedback-report {
  margin: var(--tps-space-2) 0 0;
  padding: var(--tps-space-2);
  max-height: 140px;
  overflow: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace;
  font-size: 11px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--tps-text-muted);
  background: var(--tps-bg-input);
  border: 1px solid var(--tps-divider);
  border-radius: var(--tps-radius-sm, 4px);
}

/* Themed thin scrollbars \u2014 the card (short panels) and the report pre both scroll. */
.tps-feedback-card,
.tps-feedback-report {
  scrollbar-width: thin;
  scrollbar-color: var(--tps-border, rgba(127, 127, 127, 0.25)) transparent;
}

.tps-feedback-card::-webkit-scrollbar,
.tps-feedback-report::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.tps-feedback-card::-webkit-scrollbar-track,
.tps-feedback-report::-webkit-scrollbar-track {
  background: transparent;
}

.tps-feedback-card::-webkit-scrollbar-thumb,
.tps-feedback-report::-webkit-scrollbar-thumb {
  background: var(--tps-border, rgba(127, 127, 127, 0.25));
  border-radius: 999px;
  border: 2px solid transparent;
  background-clip: padding-box;
}

.tps-feedback-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--tps-space-2);
}

/* \u2500\u2500 Section \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-section {
  padding: 0;
}

.tps-section + .tps-section {
  border-top: 1px solid var(--tps-divider);
  margin-top: var(--tps-space-4);
  padding-top: var(--tps-space-4);
}

.tps-section-label {
  display: block;
  font-size: var(--tps-fs-section);
  line-height: var(--tps-lh-tight);
  font-weight: var(--tps-fw-semibold);
  letter-spacing: var(--tps-ls-section);
  text-transform: uppercase;
  color: var(--tps-text-muted);
  margin: 0 0 var(--tps-space-2);
}

.tps-section-hint {
  font-size: var(--tps-fs-hint);
  line-height: var(--tps-lh-base);
  color: var(--tps-text-muted);
  margin: 0 0 var(--tps-space-3);
}

.tps-section-body {
  display: flex;
  flex-direction: column;
  gap: var(--tps-space-3);
  margin-top: var(--tps-space-2);
}

.tps-section-body:first-child {
  margin-top: 0;
}

/* When the body is full of list rows (mode rows), drop the gap and the top
   margin entirely so the first row's hover background sits flush under the
   section label and adjacent rows tile with no dead space between them. */
.tps-section-body:has(> .tps-list-row),
.tps-section-body:has(> .tps-opt) {
  margin-top: 0;
  gap: 0;
}

/* Collapsible variant: header is a button, body is hidden when closed */

.tps-section--collapsible > .tps-section-header {
  display: flex;
  align-items: center;
  gap: var(--tps-space-2);
  width: 100%;
  min-height: 34px;
  padding: 0;
  margin: 0 0 var(--tps-space-2);
  background: transparent;
  border: 0;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.tps-section--collapsible > .tps-section-header:hover .tps-section-label {
  color: var(--tps-text);
}

.tps-section--collapsible > .tps-section-header .tps-section-label {
  margin: 0;
}

.tps-section-chev {
  display: inline-block;
  width: 10px;
  font-size: 10px;
  line-height: 1;
  color: var(--tps-text-faint);
  transition: transform var(--tps-dur-base) var(--tps-ease-out);
}

.tps-section--collapsible[data-open="true"] .tps-section-chev {
  transform: rotate(90deg);
}

.tps-section-summary {
  margin-left: auto;
  min-width: 0;
  min-height: 18px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  font-size: var(--tps-fs-hint);
  color: var(--tps-text-muted);
  font-weight: var(--tps-fw-regular);
  letter-spacing: 0;
  text-transform: none;
}

/* Reserve header height when expanded; summary text only shows collapsed */
.tps-section--collapsible[data-open="true"] .tps-section-summary {
  visibility: hidden;
}

.tps-section--collapsible[data-open="false"] > .tps-section-body {
  display: none;
}

/* \u2500\u2500 Option row (checkbox / radio + label + desc) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-opt {
  display: grid;
  grid-template-columns: 18px 1fr;
  column-gap: var(--tps-space-3);
  row-gap: 0;
  align-items: start;
  padding: 6px 10px;
  margin: 0 -10px;
  border-radius: var(--tps-radius-md);
  cursor: pointer;
  transition: background-color var(--tps-dur-fast) var(--tps-ease-out);
}

/* Stack option rows tight so the hover background of one meets the next
   without a visible gap above. Outer section gap is handled by the section
   itself, not by spacing between opts. */
.tps-section-body > .tps-opt + .tps-opt {
  margin-top: 0;
}
.tps-section-body:has(> .tps-opt) {
  gap: 0;
}

.tps-opt:hover {
  background: var(--tps-bg-hover);
}

.tps-opt > input[type="checkbox"],
.tps-opt > input[type="radio"] {
  grid-column: 1;
  grid-row: 1;
  align-self: center;
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--tps-accent);
  cursor: pointer;
}

.tps-opt > .tps-opt-label {
  grid-column: 2;
  grid-row: 1;
  font-size: var(--tps-fs-label);
  line-height: var(--tps-lh-base);
  font-weight: var(--tps-fw-medium);
  color: var(--tps-text);
  cursor: pointer;
  transition: color var(--tps-dur-fast) var(--tps-ease-out);
}

.tps-opt > .tps-opt-desc {
  grid-column: 2;
  grid-row: 2;
  margin-top: 1px;
  font-size: var(--tps-fs-desc);
  line-height: var(--tps-lh-base);
  color: var(--tps-text-muted);
  cursor: pointer;
}

.tps-section-body > .tps-opt-note {
  margin: var(--tps-space-2) -10px 0;
  padding: 0 10px 0 calc(10px + 18px + var(--tps-space-3));
  font-size: var(--tps-fs-desc);
  line-height: var(--tps-lh-base);
  color: var(--tps-text-muted);
}

.tps-opt > input:checked ~ .tps-opt-label {
  color: var(--tps-accent);
}

/* Checkbox option + nested number row (e.g. tuned value under a toggle) */
.tps-section-body:has(> .tps-opt-group) {
  margin-top: 0;
  gap: 0;
}

.tps-opt-group {
  display: flex;
  flex-direction: column;
}

.tps-opt-group + .tps-opt-group {
  margin-top: 0;
}

.tps-opt-group .tps-opt-group__value,
.tps-opt-group > .tps-num {
  margin-left: calc(18px + var(--tps-space-3));
  margin-top: var(--tps-space-1);
  margin-bottom: var(--tps-space-3);
  padding-right: 10px;
  max-width: 100%;
  box-sizing: border-box;
}

.tps-opt-group .tps-num-grid {
  margin-left: calc(18px + var(--tps-space-3));
  margin-top: var(--tps-space-1);
  margin-bottom: var(--tps-space-3);
  grid-template-columns: minmax(0, 1fr);
}

/* \u2500\u2500 Numeric stepper \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-num {
  display: flex;
  align-items: center;
  gap: var(--tps-space-1);
}

.tps-num-label {
  flex: 0 0 auto;
  min-width: 0;
  font-size: var(--tps-fs-label);
  color: var(--tps-text);
  margin-right: var(--tps-space-2);
}

.tps-num-step,
.tps-num-input,
.tps-num-reset {
  font-family: inherit;
  font-size: var(--tps-fs-button);
  height: var(--tps-control-h-sm);
  border: 1px solid var(--tps-divider);
  border-radius: var(--tps-radius-sm);
  background: transparent;
  color: var(--tps-text);
  transition: border-color var(--tps-dur-fast) var(--tps-ease-out),
              background-color var(--tps-dur-fast) var(--tps-ease-out),
              color var(--tps-dur-fast) var(--tps-ease-out);
}

.tps-num-step {
  width: var(--tps-num-step-w);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.tps-num-step:hover {
  border-color: var(--tps-border);
  background: var(--tps-bg-hover);
}

.tps-num-step:active {
  background: var(--tps-bg-active);
}

.tps-num-input {
  width: var(--tps-input-w);
  padding: 0 var(--tps-space-2);
  background: var(--tps-bg-input);
  text-align: center;
  font-variant-numeric: tabular-nums;
  -moz-appearance: textfield;
}

.tps-num-input::-webkit-outer-spin-button,
.tps-num-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.tps-num-input:focus {
  outline: none;
  border-color: var(--tps-accent);
}

.tps-num-unit {
  font-size: var(--tps-fs-hint);
  color: var(--tps-text-muted);
  margin: 0 var(--tps-space-2);
}

.tps-num-reset {
  font-size: 11px;
  color: var(--tps-text-muted);
  padding: 0 var(--tps-space-2);
  cursor: pointer;
}

.tps-num-reset:hover {
  color: var(--tps-text);
  border-color: var(--tps-border);
}

.tps-num-reset[hidden] {
  display: none !important;
}

/* Stacked layout: label / control row in a 200px / 1fr grid */

.tps-num-grid {
  display: grid;
  grid-template-columns: 200px 1fr;
  align-items: center;
  column-gap: var(--tps-space-3);
  row-gap: var(--tps-space-2);
}

.tps-num-grid > .tps-num-label {
  margin: 0;
  text-align: left;
}

.tps-num-grid > .tps-num {
  justify-self: start;
}

/* \u2500\u2500 Slider row \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

/* Shared range styling for sliderRow and any other range input in a panel.
   Exclude hue pickers that paint their own gradient track. */
.tps-panel input[type="range"]:not(.plg-collection-colors__hue) {
  width: 100%;
  height: 22px;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;
  outline: none;
  cursor: pointer;
  touch-action: pan-y;
}

.tps-panel input[type="range"]:not(.plg-collection-colors__hue)::-webkit-slider-runnable-track {
  height: var(--tps-track-h);
  border-radius: 3px;
  background: var(--tps-slider-track);
}

.tps-panel input[type="range"]:not(.plg-collection-colors__hue)::-moz-range-track {
  height: var(--tps-track-h);
  border-radius: 3px;
  background: var(--tps-slider-track);
}

.tps-panel input[type="range"]:not(.plg-collection-colors__hue)::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: var(--tps-thumb-size);
  height: var(--tps-thumb-size);
  border-radius: var(--tps-radius-circle);
  background: var(--tps-accent);
  border: 2px solid var(--tps-slider-thumb-border);
  box-shadow: var(--tps-shadow-thumb);
  cursor: grab;
  margin-top: -5px;
}

.tps-panel input[type="range"]:not(.plg-collection-colors__hue)::-moz-range-thumb {
  width: var(--tps-thumb-size);
  height: var(--tps-thumb-size);
  border-radius: var(--tps-radius-circle);
  background: var(--tps-accent);
  border: 2px solid var(--tps-slider-thumb-border);
  box-shadow: var(--tps-shadow-thumb);
  cursor: grab;
}

.tps-panel input[type="range"]:not(.plg-collection-colors__hue):active::-webkit-slider-thumb {
  cursor: grabbing;
}

.tps-slider {
  display: grid;
  grid-template-columns: 90px 1fr 56px auto;
  align-items: center;
  gap: var(--tps-space-3);
}

.tps-slider-label {
  font-size: var(--tps-fs-section);
  font-weight: var(--tps-fw-semibold);
  letter-spacing: var(--tps-ls-section);
  text-transform: uppercase;
  color: var(--tps-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tps-slider-input {
  width: 100%;
  height: 22px;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;
  outline: none;
  cursor: pointer;
  touch-action: pan-y;
}

.tps-slider-input::-webkit-slider-runnable-track {
  height: var(--tps-track-h);
  border-radius: 3px;
  background: var(--tps-slider-track);
}

.tps-slider-input::-moz-range-track {
  height: var(--tps-track-h);
  border-radius: 3px;
  background: var(--tps-slider-track);
}

.tps-slider-input::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: var(--tps-thumb-size);
  height: var(--tps-thumb-size);
  border-radius: var(--tps-radius-circle);
  background: var(--tps-accent);
  border: 2px solid var(--tps-slider-thumb-border);
  box-shadow: var(--tps-shadow-thumb);
  cursor: grab;
  margin-top: -5px;
}

.tps-slider-input::-moz-range-thumb {
  width: var(--tps-thumb-size);
  height: var(--tps-thumb-size);
  border-radius: var(--tps-radius-circle);
  background: var(--tps-accent);
  border: 2px solid var(--tps-slider-thumb-border);
  box-shadow: var(--tps-shadow-thumb);
  cursor: grab;
}

.tps-slider-input:active::-webkit-slider-thumb {
  cursor: grabbing;
}

/* Hue picker keeps its gradient track; only style the thumb. */
.tps-panel input[type="range"].plg-collection-colors__hue {
  width: 100%;
  height: 10px;
  appearance: none;
  -webkit-appearance: none;
  outline: none;
  cursor: pointer;
}

.tps-panel input[type="range"].plg-collection-colors__hue::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  border-radius: var(--tps-radius-circle);
  background: var(--panel-bg-color, var(--tps-panel-bg, currentColor));
  border: 2px solid var(--tps-slider-thumb-border);
  box-shadow: var(--tps-shadow-thumb);
  cursor: grab;
}

.tps-panel input[type="range"].plg-collection-colors__hue::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: var(--tps-radius-circle);
  background: var(--panel-bg-color, var(--tps-panel-bg, currentColor));
  border: 2px solid var(--tps-slider-thumb-border);
  box-shadow: var(--tps-shadow-thumb);
  cursor: grab;
}

.tps-slider-value {
  font-family: var(--tps-font-mono);
  font-size: var(--tps-fs-value);
  color: var(--tps-text);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

/* \u2500\u2500 Swatch + grid \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-swatch-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, var(--tps-swatch-size));
  gap: var(--tps-space-2) 6px;
}

.tps-swatch {
  width: var(--tps-swatch-size);
  height: var(--tps-swatch-size);
  border-radius: var(--tps-radius-circle);
  border: 0;
  padding: 0;
  cursor: pointer;
  outline: none;
  box-shadow: inset 0 0 0 1px var(--tps-swatch-inset);
  transition: transform var(--tps-dur-fast) var(--tps-ease-out),
              box-shadow var(--tps-dur-fast) var(--tps-ease-out);
}

.tps-swatch:hover {
  transform: scale(1.1);
}

.tps-swatch[aria-pressed="true"] {
  box-shadow: 0 0 0 2px var(--tps-accent);
}

/* \u2500\u2500 List rows \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-list {
  display: flex;
  flex-direction: column;
}

.tps-list-header {
  display: grid;
  grid-template-columns: 18px 1fr auto;
  align-items: center;
  gap: var(--tps-space-3);
  padding: var(--tps-space-2) var(--tps-space-3);
  border-bottom: 1px solid var(--tps-divider);
  font-size: var(--tps-fs-list-header);
  font-weight: var(--tps-fw-bold);
  letter-spacing: var(--tps-ls-list);
  text-transform: uppercase;
  color: var(--tps-text-faint);
}

.tps-list-row {
  display: grid;
  grid-template-columns: 18px 1fr auto;
  align-items: center;
  gap: var(--tps-space-3);
  padding: var(--tps-space-2) var(--tps-space-3);
  border-bottom: 1px solid var(--tps-divider);
  transition: background-color var(--tps-dur-fast) var(--tps-ease-out);
}

.tps-list-row:last-child {
  border-bottom: 0;
}

.tps-list-row:hover {
  background: var(--tps-bg-hover);
}

.tps-list-name {
  font-size: var(--tps-fs-label);
  color: var(--tps-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* \u2500\u2500 Keyboard shortcut rows (keyRow) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-key-name { min-width: 0; }

.tps-key-desc {
  font-size: var(--tps-fs-hint);
  color: var(--tps-text-muted);
  white-space: normal;
}

.tps-key-controls {
  display: inline-flex;
  align-items: center;
  gap: var(--tps-space-1);
}

.tps-key-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 110px;
  height: var(--tps-control-h-sm);
  padding: 0 var(--tps-space-3);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace;
  font-size: var(--tps-fs-button);
  color: var(--tps-text);
  background: var(--tps-bg-input);
  border: 1px solid var(--tps-divider);
  border-radius: var(--tps-radius-sm);
  cursor: pointer;
  transition: border-color var(--tps-dur-fast) var(--tps-ease-out),
              background-color var(--tps-dur-fast) var(--tps-ease-out),
              color var(--tps-dur-fast) var(--tps-ease-out);
}

.tps-key-chip:hover { border-color: var(--tps-border); }

.tps-key-chip--unbound { color: var(--tps-text-faint); font-style: italic; }

.tps-key-chip[data-capturing="true"] {
  background: var(--tps-accent-soft);
  border-color: var(--tps-accent);
  color: var(--tps-accent);
  outline: 2px solid var(--tps-accent);
  outline-offset: 2px;
}

.tps-key-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--tps-control-h-sm);
  height: var(--tps-control-h-sm);
  padding: 0;
  font-size: var(--tps-fs-button);
  line-height: 1;
  color: var(--tps-text-muted);
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--tps-radius-sm);
  cursor: pointer;
}

.tps-key-clear:hover {
  color: var(--tps-text);
  background: var(--tps-bg-hover);
  border-color: var(--tps-divider);
}

.tps-key-chip:focus-visible,
.tps-key-clear:focus-visible {
  outline: 2px solid var(--tps-accent);
  outline-offset: 2px;
}

/* \u2500\u2500 Tabs / segmented control \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-tabs {
  display: inline-flex;
  align-items: center;
  gap: var(--tps-space-1);
  padding: 0;
}

.tps-tab {
  height: var(--tps-control-h-sm);
  padding: 0 var(--tps-space-2);
  font-family: inherit;
  font-size: var(--tps-fs-button);
  font-weight: var(--tps-fw-medium);
  color: var(--tps-text-muted);
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--tps-radius-sm);
  cursor: pointer;
  transition: background-color var(--tps-dur-fast) var(--tps-ease-out),
              border-color var(--tps-dur-fast) var(--tps-ease-out),
              color var(--tps-dur-fast) var(--tps-ease-out);
}

.tps-tab:hover {
  background: var(--tps-bg-hover);
  color: var(--tps-text);
}

.tps-tab[aria-pressed="true"],
.tps-tab[aria-selected="true"] {
  background: var(--tps-accent-soft);
  color: var(--tps-accent);
  border-color: color-mix(in srgb, var(--tps-accent) 50%, transparent);
}

/* \u2500\u2500 Buttons \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--tps-space-1);
  height: var(--tps-control-h-sm);
  padding: 0 var(--tps-space-3);
  font-family: inherit;
  font-size: var(--tps-fs-button);
  font-weight: var(--tps-fw-medium);
  border-radius: var(--tps-radius-sm);
  border: 1px solid transparent;
  cursor: pointer;
  transition: background-color var(--tps-dur-fast) var(--tps-ease-out),
              border-color var(--tps-dur-fast) var(--tps-ease-out),
              color var(--tps-dur-fast) var(--tps-ease-out);
}

.tps-button--md { height: var(--tps-control-h-md); padding: 0 var(--tps-space-4); }

.tps-button--primary {
  background: var(--tps-accent);
  color: var(--tps-on-accent);
}

.tps-button--primary:hover {
  filter: brightness(1.08);
}

.tps-button--ghost {
  background: transparent;
  border-color: var(--tps-divider);
  color: var(--tps-text);
}

.tps-button--ghost:hover {
  background: var(--tps-bg-hover);
  border-color: var(--tps-border);
}

.tps-button--danger {
  background: transparent;
  border-color: var(--tps-divider);
  color: var(--tps-text-muted);
}

.tps-button--danger:hover {
  background: var(--tps-danger-soft);
  border-color: color-mix(in srgb, var(--tps-danger) 40%, transparent);
  color: var(--tps-danger);
}

/* \u2500\u2500 Focus rings (custom controls only \u2014 native inputs use accent-color) \u2500 */

.tps-tab:focus-visible,
.tps-button:focus-visible,
.tps-num-step:focus-visible,
.tps-num-reset:focus-visible,
.tps-swatch:focus-visible {
  outline: 2px solid var(--tps-accent);
  outline-offset: 2px;
}

/* \u2500\u2500 Inset card variant (rare \u2014 for palette-picker body, etc.) \u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.tps-card {
  padding: var(--tps-space-3);
  border-radius: var(--tps-radius-lg);
  background: var(--tps-bg-input);
  border: 1px solid var(--tps-divider);
}

/* \u2500\u2500 Narrow panels (phones, narrow windows) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

/* Side padding is one variable so phones can reclaim the gutter. 12px stays
   clear of the -10px / -12px row bleed some plugin rows use. */
@media (max-width: 640px) {
  .tps-panel.tps-panel { --tps-panel-pad-x: var(--tps-space-3); }

  /* Labels wrap instead of ellipsizing, so "Previous day" is readable. */
  .tps-list-name {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
    overflow-wrap: anywhere;
  }

  /* Icon-less rows (keyRow) drop the empty 18px icon slot and its gap. */
  .tps-list-row:has(> :first-child:empty),
  .tps-list-header:has(> :first-child:empty) {
    grid-template-columns: 0 minmax(0, 1fr) auto;
    column-gap: 0;
  }
  .tps-list-row:has(> :first-child:empty) > .tps-list-name { padding-right: var(--tps-space-3); }

  .tps-key-chip { min-width: 72px; }
  .tps-num-grid { grid-template-columns: minmax(0, 1fr); }
  .tps-tabs { flex-wrap: wrap; max-width: 100%; }
}

/* Touch screens get finger-sized controls. */
@media (pointer: coarse) {
  .tps-panel.tps-panel {
    --tps-control-h-sm: 36px;
    --tps-control-h-md: 40px;
    --tps-num-step-w:   36px;
  }
}
`;

  // ../../shared/settings-ui/color-field.css
  var color_field_default = `/*
 * colorField \u2014 shared color picker (Theme | Tailwind | Custom).
 * Scoped under .tps-panel .tps-color-field; styled through --tps-* tokens.
 * Every selectable swatch is the same .tps-cf-dot across all three tabs.
 */

.tps-panel .tps-color-field { display: block; }

/* \u2500\u2500 Tabs \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tps-panel .tps-cf-tabs {
  display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 4px;
  background: var(--tps-bg-input, rgba(127,127,127,0.06));
  border: 1px solid var(--tps-border, rgba(127,127,127,0.14));
  border-radius: var(--tps-radius-md, 8px);
  padding: 4px; margin-bottom: var(--tps-space-3, 12px);
}
.tps-panel .tps-cf-tab {
  cursor: pointer; border: 0; background: transparent;
  border-radius: var(--tps-radius-sm, 6px); padding: 8px 10px; font: inherit;
  font-size: var(--tps-fs-body, 13px); font-weight: var(--tps-fw-semibold, 600);
  color: var(--tps-text-muted, rgba(127,127,127,0.75));
  transition: background var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease),
              color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease);
}
.tps-panel .tps-cf-tab:hover { color: var(--tps-text, inherit); }
.tps-panel .tps-cf-tab.is-active {
  background: var(--tps-panel-bg, var(--bg-default, #fff));
  color: var(--tps-text, inherit); box-shadow: 0 1px 2px rgba(0,0,0,0.12);
}

/* \u2500\u2500 Panes \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tps-panel .tps-cf-pane { display: none; }
.tps-panel .tps-cf-pane.is-active { display: block; }

/* \u2500\u2500 Featured theme picks \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tps-panel .tps-cf-featured {
  display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
  margin-bottom: var(--tps-space-3, 12px);
}
.tps-panel .tps-cf-tile {
  display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; cursor: pointer;
  background: var(--tps-bg-hover, rgba(127,127,127,0.04));
  border: 1px solid var(--tps-border, rgba(127,127,127,0.14));
  border-radius: var(--tps-radius-md, 8px); padding: 10px 12px; color: var(--tps-text, inherit);
  transition: border-color var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease),
              background var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease);
}
.tps-panel .tps-cf-tile:hover { border-color: var(--tps-border-strong, rgba(127,127,127,0.28)); }
.tps-panel .tps-cf-tile.is-sel {
  border-color: var(--tps-accent, currentColor);
  background: var(--tps-accent-soft, rgba(127,127,127,0.08));
}
.tps-panel .tps-cf-tile-dot {
  width: 22px; height: 22px; flex: 0 0 auto; border-radius: var(--tps-radius-sm, 6px);
  box-shadow: inset 0 0 0 1px var(--tps-swatch-inset, rgba(127,127,127,0.18));
}
.tps-panel .tps-cf-tile-label {
  font-size: var(--tps-fs-body, 13px); font-weight: var(--tps-fw-semibold, 600);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

/* \u2500\u2500 Groups + the universal swatch dot \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tps-panel .tps-cf-group { margin-bottom: var(--tps-space-3, 12px); }
.tps-panel .tps-cf-group-head { display: flex; align-items: baseline; gap: 8px; margin-bottom: var(--tps-space-2, 8px); }
.tps-panel .tps-cf-group-label {
  font-size: var(--tps-fs-section, 11px); letter-spacing: 0.06em; text-transform: uppercase;
  color: var(--tps-text-faint, var(--tps-text-muted, rgba(127,127,127,0.6))); font-weight: var(--tps-fw-semibold, 600);
}
.tps-panel .tps-cf-group-hint { font-size: var(--tps-fs-section, 11px); color: var(--tps-text-faint, rgba(127,127,127,0.5)); }

/* \u2500\u2500 Swatches: square dots that fill the row width (22 across in the Tailwind
 *    hue row); every swatch elsewhere matches that width. \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tps-panel .tps-cf-dots {
  display: grid; grid-template-columns: repeat(22, minmax(0, 1fr)); gap: 5px;
  /* explicit resets so a stale accumulated .tps-cf-dots rule (old edge-to-edge
   * build injected an inset-ring outline) can't linger after a plugin reload. */
  border: 0; border-radius: 0; overflow: visible; box-shadow: none; background: none; padding: 0;
}
.tps-panel .tps-cf-dot {
  aspect-ratio: 1 / 1; min-width: 0; width: 100%; height: auto; border: 0; padding: 0; margin: 0;
  cursor: pointer; position: relative;
  border-radius: var(--tps-radius-sm, 6px);
  box-shadow: inset 0 0 0 1px var(--tps-swatch-inset, rgba(127,127,127,0.18));
  transition: transform var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease),
              box-shadow var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease);
}
.tps-panel .tps-cf-dot:hover { transform: scale(1.12); z-index: 3; }
.tps-panel .tps-cf-dot:focus-visible,
.tps-panel .tps-cf-dot.is-sel,
.tps-panel .tps-cf-dot.is-active {
  outline: none; z-index: 4;
  box-shadow: inset 0 0 0 1px var(--tps-swatch-inset, rgba(127,127,127,0.18)),
              0 0 0 2px var(--tps-panel-bg, #fff), 0 0 0 4px var(--tps-accent, currentColor);
}

/* \u2500\u2500 Lightness "tints": full-width ramp, shade number inside (do not touch) \u2500 */
.tps-panel .tps-cf-ramp {
  display: grid; grid-template-columns: repeat(11, minmax(0, 1fr));
  border-radius: var(--tps-radius-md, 8px); overflow: hidden;
  box-shadow: inset 0 0 0 1px var(--tps-border, rgba(127,127,127,0.14));
}
.tps-panel .tps-cf-ramp-cell {
  border: 0; padding: 0; cursor: pointer; height: 30px; position: relative;
  display: flex; align-items: center; justify-content: center;
  font-size: 9px; font-weight: var(--tps-fw-semibold, 600); font-variant-numeric: tabular-nums; letter-spacing: -0.02em;
  transition: box-shadow var(--tps-dur-fast, 80ms) var(--tps-ease-out, ease);
}
.tps-panel .tps-cf-ramp-cell:hover { z-index: 3; box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--tps-panel-bg, #fff) 60%, transparent); }
.tps-panel .tps-cf-ramp-cell:focus-visible,
.tps-panel .tps-cf-ramp-cell.is-sel {
  outline: none; z-index: 4;
  box-shadow: inset 0 0 0 2px var(--tps-panel-bg, #fff), inset 0 0 0 4px var(--tps-accent, currentColor);
}
/* Faint secondary ring on the inverted ("invert lightness") mirror shade \u2014
   present alongside the prominent ring on the actually-selected shade. */
.tps-panel .tps-cf-ramp-cell.is-sel-mirror {
  z-index: 3;
  box-shadow: inset 0 0 0 2px var(--tps-panel-bg, #fff),
              inset 0 0 0 3px color-mix(in srgb, var(--tps-accent, currentColor) 42%, transparent);
}

/* \u2500\u2500 Invert-lightness toggle \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tps-panel .tps-cf-invert {
  display: flex; align-items: center; gap: 8px; margin-top: var(--tps-space-3, 12px);
  cursor: pointer; font-size: var(--tps-fs-hint, 12px); color: var(--tps-text, inherit); font-weight: var(--tps-fw-medium, 500);
}
.tps-panel .tps-cf-invert-cb { margin: 0; cursor: pointer; accent-color: var(--tps-accent, currentColor); }
.tps-panel .tps-cf-invert-hint { color: var(--tps-text-faint, rgba(127,127,127,0.5)); font-weight: var(--tps-fw-regular, 400); }
/* Dimmed + non-interactive until a real, non-500 shade is picked (500 mirrors
   to itself, so inverting it is a no-op). */
.tps-panel .tps-cf-invert.is-disabled { opacity: 0.42; cursor: default; }
.tps-panel .tps-cf-invert.is-disabled .tps-cf-invert-cb { cursor: default; }

/* \u2500\u2500 Custom palette \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tps-panel .tps-cf-custom-row { min-height: 30px; margin-bottom: var(--tps-space-3, 12px); }
.tps-panel .tps-cf-custom-empty {
  grid-column: 1 / -1; display: flex; align-items: center; padding: 0 10px; min-height: 30px;
  font-size: var(--tps-fs-hint, 12px); font-weight: var(--tps-fw-regular, 400); letter-spacing: 0;
  color: var(--tps-text-faint, rgba(127,127,127,0.55));
}
.tps-panel .tps-cf-custom-dot { cursor: grab; }
.tps-panel .tps-cf-custom-dot.is-dragging { opacity: 0.4; cursor: grabbing; }

.tps-panel .tps-cf-addrow { display: flex; align-items: center; gap: 8px; }
.tps-panel .tps-cf-remove {
  cursor: pointer; border: 1px solid var(--tps-border, rgba(127,127,127,0.14));
  background: var(--tps-bg-input, rgba(127,127,127,0.06)); color: var(--tps-text-muted, rgba(127,127,127,0.75));
  border-radius: var(--tps-radius-md, 8px); height: 32px; padding: 0 14px; font: inherit;
  font-size: var(--tps-fs-hint, 12px); font-weight: var(--tps-fw-medium, 500);
}
.tps-panel .tps-cf-remove[hidden] { display: none; }
.tps-panel .tps-cf-remove:hover { border-color: var(--tps-border-strong, rgba(127,127,127,0.28)); color: var(--tps-text, inherit); }
.tps-panel .tps-cf-add {
  cursor: pointer; border: 1px solid var(--tps-border, rgba(127,127,127,0.14));
  background: var(--tps-bg-input, rgba(127,127,127,0.06)); color: var(--tps-text, inherit);
  border-radius: var(--tps-radius-md, 8px); height: 32px; padding: 0 14px; font: inherit;
  font-size: var(--tps-fs-hint, 12px); font-weight: var(--tps-fw-semibold, 600);
}
.tps-panel .tps-cf-add:hover { border-color: var(--tps-border-strong, rgba(127,127,127,0.28)); }
.tps-panel .tps-cf-custom-count {
  margin-left: auto; font-size: var(--tps-fs-section, 11px);
  color: var(--tps-text-faint, rgba(127,127,127,0.5)); font-variant-numeric: tabular-nums;
}

/* \u2500\u2500 Hex input \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tps-panel .tps-cf-hexbox {
  display: inline-flex; align-items: center; gap: 8px; box-sizing: border-box; height: 32px;
  background: var(--tps-bg-input, rgba(127,127,127,0.06));
  border: 1px solid var(--tps-border, rgba(127,127,127,0.14));
  border-radius: var(--tps-radius-md, 8px); padding: 0 8px 0 10px;
}
.tps-panel .tps-cf-hex-dot {
  width: 15px; height: 15px; border-radius: var(--tps-radius-sm, 5px);
  box-shadow: inset 0 0 0 1px var(--tps-swatch-inset, rgba(127,127,127,0.22));
}
.tps-panel .tps-cf-hex-input {
  border: 0; background: transparent; outline: none;
  font-family: var(--tps-font-mono, ui-monospace, monospace);
  font-size: var(--tps-fs-hint, 12px); color: var(--tps-text, inherit); width: 84px;
  font-variant-numeric: tabular-nums;
}
.tps-panel .tps-cf-hex-input::placeholder { color: var(--tps-text-faint, rgba(127,127,127,0.5)); }

/* \u2500\u2500 Universal: No color \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.tps-panel .tps-cf-divider {
  height: 1px; margin: var(--tps-space-3, 12px) 0; background: var(--tps-divider, rgba(127,127,127,0.12));
}
.tps-panel .tps-cf-universal { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.tps-panel .tps-cf-none {
  display: inline-flex; align-items: center; gap: 7px; cursor: pointer; box-sizing: border-box; height: 32px;
  background: var(--tps-bg-input, rgba(127,127,127,0.06));
  border: 1px solid var(--tps-border, rgba(127,127,127,0.14));
  border-radius: var(--tps-radius-md, 8px); padding: 0 12px; font: inherit;
  font-size: var(--tps-fs-hint, 12px); font-weight: var(--tps-fw-medium, 500);
  color: var(--tps-text-muted, rgba(127,127,127,0.7));
}
.tps-panel .tps-cf-none:hover { border-color: var(--tps-border-strong, rgba(127,127,127,0.28)); color: var(--tps-text, inherit); }
.tps-panel .tps-cf-none.is-sel { border-color: var(--tps-accent, currentColor); color: var(--tps-text, inherit); }
.tps-panel .tps-cf-none-sw {
  width: 15px; height: 15px; border-radius: 50%; position: relative; overflow: hidden;
  box-shadow: inset 0 0 0 1px var(--tps-border-strong, rgba(127,127,127,0.3));
}
.tps-panel .tps-cf-none-sw::after {
  content: ""; position: absolute; left: 50%; top: -3px; width: 1.5px; height: 21px;
  background: var(--tps-danger, #e2555f); transform: rotate(45deg);
}

/* \u2500\u2500 Instant tooltip (drawn by the component, not native title delay) \u2500\u2500\u2500 */
.tps-panel .tps-cf-tip {
  position: fixed; z-index: 2147483000; transform: translate(-50%, calc(-100% - 8px));
  padding: 3px 8px; border-radius: var(--tps-radius-sm, 5px);
  background: var(--tps-text, #1a1a1a); color: var(--tps-panel-bg, #fff);
  font-size: var(--tps-fs-section, 11px); font-weight: var(--tps-fw-medium, 500);
  line-height: 1.3; white-space: nowrap; pointer-events: none; opacity: 0;
  box-shadow: 0 2px 8px rgba(0,0,0,0.35);
}
.tps-panel .tps-cf-tip.is-visible { opacity: 1; }

@media (prefers-reduced-motion: reduce) {
  .tps-panel .tps-cf-dot,
  .tps-panel .tps-cf-tab,
  .tps-panel .tps-cf-tile,
  .tps-panel .tps-cf-remove { transition: none; }
}
`;

  // ../../shared/settings-ui/feedback.js
  var MAX_URL_LENGTH = 7600;
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    const dom = (
      /** @type {any} */
      node
    );
    if (props) {
      for (const k in props) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === "class") node.className = v;
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k in dom && typeof dom[k] !== "function") {
          try {
            dom[k] = v;
          } catch {
            node.setAttribute(k, v);
          }
        } else node.setAttribute(k, v === true ? "" : String(v));
      }
    }
    for (const c of children.flat(Infinity)) {
      if (c == null || c === false) continue;
      node.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }
  __name(el, "el");
  function versionFromConf(conf) {
    if (!conf || typeof conf !== "object") return "";
    if (typeof conf.version === "string" && conf.version) return conf.version;
    const custom = conf.custom;
    if (custom && typeof custom === "object") {
      const v = (
        /** @type {Record<string, unknown>} */
        custom.pluginVersion
      );
      if (typeof v === "string") return v;
    }
    return "";
  }
  __name(versionFromConf, "versionFromConf");
  async function collectSystemReport({ pluginName = "", pluginVersion = "", disabled = false, data } = {}) {
    const ua = navigator.userAgent || "";
    const lines = [];
    lines.push(`Plugin: ${pluginName} v${pluginVersion}${disabled ? " (kill switch: OFF)" : ""}`);
    lines.push(`App: ${/electron/i.test(ua) ? "Thymer desktop app (Electron)" : "Thymer web"}${location && location.host ? ` \xB7 ${location.host}` : ""}`);
    lines.push(`UA: ${ua}`);
    lines.push(`Platform: ${navigator.platform || "?"} \xB7 lang ${navigator.language || "?"} \xB7 tz ${Intl.DateTimeFormat().resolvedOptions().timeZone || "?"}`);
    const dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100;
    lines.push(`Screen (css px): ${screen.width}x${screen.height} @${dpr}x (\u2248${Math.round(screen.width * dpr)}x${Math.round(screen.height * dpr)} device px) \xB7 viewport ${window.innerWidth}x${window.innerHeight}`);
    try {
      const dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const themeClasses = Array.from(document.body.classList).filter((c) => /theme/i.test(c)).join(" ");
      lines.push(`Appearance: ${dark ? "dark" : "light"}${reducedMotion ? " \xB7 reduced-motion" : ""}${themeClasses ? ` \xB7 body: ${themeClasses}` : ""}`);
    } catch {
    }
    try {
      const bits = [];
      if (navigator.hardwareConcurrency) bits.push(`${navigator.hardwareConcurrency} cores`);
      const devMem = (
        /** @type {any} */
        navigator.deviceMemory
      );
      if (devMem) bits.push(devMem >= 8 ? `RAM \u22658GB (API cap)` : `~${devMem}GB RAM`);
      const heap = (
        /** @type {any} */
        performance.memory
      );
      if (heap && heap.usedJSHeapSize) bits.push(`JS heap ${Math.round(heap.usedJSHeapSize / 1048576)}MB of ${Math.round(heap.jsHeapSizeLimit / 1048576)}MB limit`);
      bits.push(navigator.onLine === false ? "OFFLINE" : "online");
      if (typeof performance.now === "function") bits.push(`session up ${Math.round(performance.now() / 6e4)}m`);
      lines.push(`System: ${bits.join(" \xB7 ")}`);
    } catch {
    }
    try {
      if (navigator.storage && typeof navigator.storage.estimate === "function") {
        const est = await navigator.storage.estimate();
        if (est && est.usage != null) {
          lines.push(`Storage: ${Math.round((est.usage || 0) / 1048576)}MB used${est.quota ? ` of ${Math.round(est.quota / 1048576)}MB quota` : ""}`);
        }
      }
    } catch {
    }
    try {
      if (data && typeof data.getAllGlobalPlugins === "function") {
        const plugins = await data.getAllGlobalPlugins();
        const listed = plugins.slice(0, 25).map((p) => {
          let name2 = "";
          let ver = "";
          try {
            name2 = p.getName?.() || "";
          } catch {
          }
          try {
            ver = versionFromConf(p.getConfiguration?.());
          } catch {
          }
          return ver ? `${name2} v${ver}` : name2;
        }).filter(Boolean);
        if (listed.length) {
          lines.push(`Global plugins, all installed (${plugins.length}): ${listed.join(", ")}${plugins.length > 25 ? ", \u2026" : ""}`);
        }
      }
      if (data && typeof /** @type {any} */
      data.getAllCollections === "function") {
        const collections = await /** @type {any} */
        data.getAllCollections();
        if (Array.isArray(collections)) lines.push(`Collection-level plugins: ${collections.length} (names withheld)`);
      }
    } catch {
    }
    return lines.join("\n");
  }
  __name(collectSystemReport, "collectSystemReport");
  function buildIssueUrl({ repository, description, discord, email, report }) {
    const repo = repository.replace(/\/+$/, "");
    const firstLine = description.split("\n")[0].trim();
    const title = `[bug] ${firstLine.length > 60 ? `${firstLine.slice(0, 57)}...` : firstLine}`;
    const bodyFor = /* @__PURE__ */ __name((desc2) => {
      const parts = [`**Describe the bug**

${desc2}`];
      if (discord || email) {
        const contact = [];
        if (discord) contact.push(`- Discord: ${discord}`);
        if (email) contact.push(`- Email: ${email}`);
        parts.push(`**Contact**

${contact.join("\n")}`);
      }
      parts.push(`**System report**

\`\`\`
${report}
\`\`\``);
      parts.push("_Screenshots: paste or drag images directly into this text box._");
      return parts.join("\n\n");
    }, "bodyFor");
    const urlFor = /* @__PURE__ */ __name((desc2) => `${repo}/issues/new?${new URLSearchParams({ title, body: bodyFor(desc2) })}`, "urlFor");
    let desc = description;
    let url = urlFor(desc);
    while (url.length > MAX_URL_LENGTH && desc.length > 200) {
      desc = `${desc.slice(0, Math.max(200, desc.length - 500)).trimEnd()}

[description truncated \u2014 URL length limit]`;
      url = urlFor(desc);
    }
    return url;
  }
  __name(buildIssueUrl, "buildIssueUrl");
  function openFeedbackDialog({ host, opener, pluginName = "", pluginVersion = "", repository = "", disabled = false, data } = {}) {
    const panelHost = host || /** @type {HTMLElement | null} */
    (opener ? opener.closest(".tps-panel") : null);
    if (!panelHost || !repository) return;
    if (panelHost.querySelector(".tps-feedback-overlay")) return;
    const reportPromise = collectSystemReport({ pluginName, pluginVersion, disabled, data });
    const discordInput = el("input", { class: "tps-feedback-input", type: "text", placeholder: "e.g. akaready", autocomplete: "off", spellcheck: "false" });
    const emailInput = el("input", { class: "tps-feedback-input", type: "email", placeholder: "e.g. you@example.com", autocomplete: "off", spellcheck: "false" });
    const descInput = el("textarea", { class: "tps-feedback-textarea", rows: "5", placeholder: "What happened? What did you expect instead?" });
    const reportPre = el("pre", { class: "tps-feedback-report" }, "Collecting\u2026");
    reportPromise.then((text) => {
      reportPre.textContent = text;
    }).catch(() => {
      reportPre.textContent = "Report unavailable.";
    });
    const fieldRow = /* @__PURE__ */ __name((label, field, extraClass) => el(
      "label",
      { class: `tps-feedback-field${extraClass ? ` ${extraClass}` : ""}` },
      el("span", { class: "tps-feedback-label" }, label),
      field
    ), "fieldRow");
    const prevOverflow = panelHost.style.overflow;
    const close = /* @__PURE__ */ __name(() => {
      overlay.remove();
      panelHost.style.overflow = prevOverflow;
      try {
        opener?.focus();
      } catch {
      }
    }, "close");
    const submit = /* @__PURE__ */ __name(async () => {
      const description = descInput.value.trim();
      if (!description) {
        descInput.setAttribute("aria-invalid", "true");
        descInput.focus();
        return;
      }
      let report = "";
      try {
        report = await reportPromise;
      } catch {
      }
      const url = buildIssueUrl({
        repository,
        description,
        discord: discordInput.value.trim(),
        email: emailInput.value.trim(),
        report
      });
      window.open(url, "_blank", "noopener");
      close();
    }, "submit");
    const card = el(
      "div",
      { class: "tps-feedback-card", role: "dialog", "aria-modal": "true", "aria-label": `Report a bug in ${pluginName}` },
      el(
        "div",
        { class: "tps-feedback-head" },
        el("h2", { class: "tps-feedback-title" }, "Report a bug"),
        el(
          "button",
          { type: "button", class: "tps-feedback-close", "aria-label": "Close", onClick: close },
          el("i", { class: "ti ti-x", "aria-hidden": "true" })
        )
      ),
      // Fixed short copy — no variable repo name, so each line stays on one line.
      el(
        "p",
        { class: "tps-feedback-hint" },
        "Opens a prefilled GitHub issue on the repo.",
        el("br"),
        "Please add relevant screenshots to the GitHub issue."
      ),
      fieldRow("Discord username (optional)", discordInput),
      fieldRow("Email (optional)", emailInput),
      fieldRow("What happened?", descInput, "tps-feedback-field--grow"),
      el(
        "details",
        { class: "tps-feedback-details" },
        el("summary", { class: "tps-feedback-summary" }, "System report (included with the issue)"),
        reportPre
      ),
      el(
        "div",
        { class: "tps-feedback-actions" },
        el("button", { type: "button", class: "tps-button tps-button--ghost", onClick: close }, "Cancel"),
        el("button", { type: "button", class: "tps-button tps-button--primary", onClick: submit }, "Open GitHub issue")
      )
    );
    const overlay = el("div", { class: "tps-feedback-overlay" }, card);
    overlay.addEventListener("mousedown", (e) => {
      if (e.target === overlay) close();
    });
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    });
    descInput.addEventListener("input", () => descInput.removeAttribute("aria-invalid"));
    panelHost.style.overflow = "hidden";
    overlay.style.top = `${panelHost.scrollTop}px`;
    overlay.style.height = `${panelHost.clientHeight}px`;
    panelHost.appendChild(overlay);
    descInput.focus();
  }
  __name(openFeedbackDialog, "openFeedbackDialog");

  // ../../shared/keybindings.js
  var MOD_KEYS = /* @__PURE__ */ new Set(["Control", "Shift", "Alt", "Meta"]);
  function keyFromCode(e) {
    const code = String(e.code || "");
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    return "";
  }
  __name(keyFromCode, "keyFromCode");
  function keyFromKey(e) {
    let key = String(e.key || "");
    if (key === " ") return "Space";
    if (key.length === 1) key = key.toUpperCase();
    return key;
  }
  __name(keyFromKey, "keyFromKey");
  function eventToCombo(e) {
    if (MOD_KEYS.has(e.key)) return null;
    const parts = [];
    if (e.ctrlKey) parts.push("Ctrl");
    if (e.altKey) parts.push("Alt");
    if (e.shiftKey) parts.push("Shift");
    if (e.metaKey) parts.push("Meta");
    const byKey = keyFromKey(e);
    const byCode = keyFromCode(e);
    const key = e.altKey && byCode && !/^[A-Z0-9]$/.test(byKey) ? byCode : byKey || byCode;
    if (!key) return null;
    parts.push(key);
    return parts.join("+");
  }
  __name(eventToCombo, "eventToCombo");
  function parseCombo(combo) {
    const parts = String(combo || "").split("+").map((p) => p.trim()).filter(Boolean);
    const out = { ctrl: false, alt: false, shift: false, meta: false, key: "" };
    for (const p of parts) {
      const lower = p.toLowerCase();
      if (lower === "ctrl" || lower === "control") out.ctrl = true;
      else if (lower === "alt" || lower === "option") out.alt = true;
      else if (lower === "shift") out.shift = true;
      else if (lower === "meta" || lower === "cmd" || lower === "command") out.meta = true;
      else out.key = p;
    }
    if (out.key === " ") out.key = "Space";
    if (out.key.length === 1) out.key = out.key.toUpperCase();
    return out;
  }
  __name(parseCombo, "parseCombo");
  function comboMatches(e, m) {
    if (!m.key) return false;
    if (!!e.ctrlKey !== m.ctrl) return false;
    if (!!e.altKey !== m.alt) return false;
    if (!!e.shiftKey !== m.shift) return false;
    if (!!e.metaKey !== m.meta) return false;
    return keyFromKey(e) === m.key || keyFromCode(e) !== "" && keyFromCode(e) === m.key;
  }
  __name(comboMatches, "comboMatches");
  function eventMatchesCombo(e, combo) {
    return comboMatches(e, parseCombo(combo));
  }
  __name(eventMatchesCombo, "eventMatchesCombo");
  function isMacPlatform() {
    try {
      const p = String(navigator.platform || "") + " " + String(navigator.userAgent || "");
      return /Mac|iPhone|iPad|iPod/i.test(p);
    } catch {
      return false;
    }
  }
  __name(isMacPlatform, "isMacPlatform");
  var MAC_GLYPHS = { ctrl: "\u2303", alt: "\u2325", shift: "\u21E7", meta: "\u2318" };
  var KEY_GLYPHS = {
    ArrowLeft: "\u2190",
    ArrowRight: "\u2192",
    ArrowUp: "\u2191",
    ArrowDown: "\u2193",
    Enter: "\u21A9",
    Escape: "Esc",
    Backspace: "\u232B",
    Delete: "\u2326",
    Tab: "\u21E5",
    Space: "\u2423"
  };
  function formatCombo(combo, opts = {}) {
    const m = parseCombo(combo);
    if (!m.key) return opts.placeholder ?? "Unbound";
    const mac = opts.mac ?? isMacPlatform();
    const key = KEY_GLYPHS[m.key] || m.key;
    if (mac) {
      return (m.ctrl ? MAC_GLYPHS.ctrl : "") + (m.alt ? MAC_GLYPHS.alt : "") + (m.shift ? MAC_GLYPHS.shift : "") + (m.meta ? MAC_GLYPHS.meta : "") + key;
    }
    const parts = [];
    if (m.ctrl) parts.push("Ctrl");
    if (m.alt) parts.push("Alt");
    if (m.shift) parts.push("Shift");
    if (m.meta) parts.push("Win");
    parts.push(key);
    return parts.join("+");
  }
  __name(formatCombo, "formatCombo");

  // ../../shared/settings-ui/helpers.js
  var PANEL_CSS = tokens_default + "\n" + components_default + "\n" + color_field_default;
  function h(tag, props, ...children) {
    const el2 = document.createElement(tag);
    const dom = (
      /** @type {any} */
      el2
    );
    if (props) {
      for (const k in props) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === "class" || k === "className") {
          el2.className = v;
        } else if (k === "style" && typeof v === "object") {
          Object.assign(el2.style, v);
        } else if (k === "dataset" && typeof v === "object") {
          for (const dk in v) el2.dataset[dk] = v[dk];
        } else if (k.startsWith("on") && typeof v === "function") {
          el2.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k in dom && typeof dom[k] !== "function") {
          try {
            dom[k] = v;
          } catch {
            el2.setAttribute(k, v);
          }
        } else {
          el2.setAttribute(k, v === true ? "" : String(v));
        }
      }
    }
    appendChildren(el2, children);
    return el2;
  }
  __name(h, "h");
  function appendChildren(parent, children) {
    for (const c of children) {
      if (c == null || c === false) continue;
      if (Array.isArray(c)) {
        appendChildren(parent, c);
        continue;
      }
      parent.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    }
  }
  __name(appendChildren, "appendChildren");
  function panel({ pluginClass } = {}, children = []) {
    const cls = ["tps-panel", pluginClass].filter(Boolean).join(" ");
    const root = h("div", { class: cls }, ...children);
    restoreSectionState(root, pluginClass || "");
    return root;
  }
  __name(panel, "panel");
  function pluginHeader({
    title: heading,
    lede: ledeText,
    helper,
    helperOpen,
    helperDefaultOpen = false,
    onHelperToggle,
    icon = "",
    version = "1.0",
    author = "@akaready",
    homepage = "https://akaready.com",
    repository = "https://github.com/akaready",
    coffee = "https://buymeacoffee.com/akaready",
    killSwitch = null,
    feedback = null,
    scope = null
  }) {
    const iconClass = icon ? icon.startsWith("ti-") ? icon : `ti-${icon}` : "";
    const helperLines = normalizeHelperLines(helper);
    const fb = feedback ? {
      pluginName: (feedback === true ? "" : feedback.pluginName) || heading,
      pluginVersion: (feedback === true ? "" : feedback.pluginVersion) || version,
      repository: (feedback === true ? "" : feedback.repository) || repository,
      disabled: (feedback === true ? void 0 : feedback.disabled) ?? (killSwitch ? !killSwitch.on : false),
      data: feedback === true ? void 0 : feedback.data
    } : null;
    const children = [
      iconClass ? h(
        "div",
        { class: "tps-plugin-header-logo", "aria-hidden": "true" },
        h("i", { class: `ti ${iconClass} tps-plugin-header-logo-icon`, "aria-hidden": "true" })
      ) : null,
      h("h1", { class: "tps-plugin-header-title" }, heading),
      ledeText ? h("p", { class: "tps-plugin-header-lede" }, ledeText) : null,
      helperLines.length ? renderPluginHeaderHelper({
        lines: helperLines,
        defaultOpen: helperDefaultOpen,
        open: helperOpen,
        onToggle: onHelperToggle
      }) : null,
      h(
        "p",
        { class: "tps-plugin-header-attr" },
        h(
          "span",
          { class: "tps-plugin-header-link-group" },
          h("i", { class: "ti ti-link tps-plugin-header-icon", "aria-hidden": "true" }),
          h("a", {
            class: "tps-plugin-header-link tps-plugin-header-link--blue",
            href: homepage,
            target: "_blank",
            rel: "noopener noreferrer"
          }, author)
        ),
        h(
          "span",
          { class: "tps-plugin-header-link-group" },
          h("i", { class: "ti ti-coffee tps-plugin-header-icon", "aria-hidden": "true" }),
          h("a", {
            class: "tps-plugin-header-link tps-plugin-header-link--pink",
            href: coffee,
            target: "_blank",
            rel: "noopener noreferrer"
          }, "buy me a coffee")
        ),
        version ? h(
          "span",
          { class: "tps-plugin-header-link-group" },
          h("span", { class: "tps-plugin-header-icon tps-plugin-header-iconify tps-plugin-header-iconify-github", "aria-hidden": "true" }),
          h("a", { class: "tps-plugin-header-link tps-plugin-header-link--muted tps-plugin-header-version", href: repository, target: "_blank", rel: "noopener noreferrer" }, `v${version}`)
        ) : null,
        // Bug report sits with the attribution links (right of the version);
        // the far-right corner is reserved for state toggles (scope pill,
        // kill switch).
        fb ? renderFeedbackButton(fb) : null,
        killSwitch || scope ? h(
          "span",
          { class: "tps-plugin-header-controls" },
          scope ? scopeCluster(scope) : null,
          killSwitch ? renderKillSwitch(killSwitch) : null
        ) : null
      ),
      // Always rendered with a kill switch; CSS shows it only while the pill is
      // off, so it appears instantly on the optimistic flip with no re-render.
      killSwitch ? h(
        "p",
        { class: "tps-plugin-header-off-note" },
        "Plugin is off \u2014 settings stay editable and your changes apply when you switch it back on."
      ) : null
    ];
    return h("div", { class: "tps-plugin-header" }, ...children);
  }
  __name(pluginHeader, "pluginHeader");
  var SCOPE_SVG_NS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
  function scopeSvgIcon(paths) {
    const wrap = h("span", { class: "tps-scope-svg", "aria-hidden": "true" });
    wrap.innerHTML = `${SCOPE_SVG_NS}${paths}</svg>`;
    return wrap;
  }
  __name(scopeSvgIcon, "scopeSvgIcon");
  function scopeCluster(scope) {
    const pill = h(
      "span",
      {
        class: "tps-scope-pill tooltip",
        "data-diverged": String(!!scope.diverged),
        "data-tooltip": scope.diverged ? "Custom settings for this device, saved automatically. Your other devices are unaffected." : "Using your shared defaults \u2014 the same on all your devices. Edits here apply to this device only.",
        "data-tooltip-dir": "top"
      },
      h("span", { class: "tps-scope-dot", "aria-hidden": "true" }),
      scope.diverged ? "This device" : "All devices"
    );
    if (!scope.diverged) {
      return h("span", { class: "tps-scope" }, pill);
    }
    const push = h("button", {
      type: "button",
      class: "tps-scope-btn tps-scope-btn--push tooltip",
      "data-tooltip": "Copy these settings to all my devices",
      "data-tooltip-dir": "top",
      "aria-label": "Copy these settings to all my devices",
      onClick: /* @__PURE__ */ __name((e) => {
        const btn = (
          /** @type {HTMLButtonElement} */
          e.currentTarget
        );
        if (btn.disabled) return;
        btn.disabled = true;
        try {
          scope.onPush();
        } catch {
          btn.disabled = false;
        }
      }, "onClick")
    }, scopeSvgIcon('<path d="M12 5v14"/><path d="M18 11l-6-6"/><path d="M6 11l6-6"/>'));
    let disarmTimer = 0;
    const discard = h("button", {
      type: "button",
      class: "tps-scope-btn tps-scope-btn--discard tooltip",
      "data-tooltip": "Reset this device to your shared defaults",
      "data-tooltip-dir": "top",
      "aria-label": "Reset this device to your shared defaults",
      onClick: /* @__PURE__ */ __name((e) => {
        const btn = (
          /** @type {HTMLButtonElement} */
          e.currentTarget
        );
        if (btn.getAttribute("data-armed") !== "true") {
          btn.setAttribute("data-armed", "true");
          btn.setAttribute("data-tooltip", "Tap again to reset this device");
          clearTimeout(disarmTimer);
          disarmTimer = window.setTimeout(() => {
            btn.removeAttribute("data-armed");
            btn.setAttribute("data-tooltip", "Reset this device to your shared defaults");
          }, 3e3);
          return;
        }
        clearTimeout(disarmTimer);
        try {
          scope.onDiscard();
        } catch {
        }
      }, "onClick")
    }, scopeSvgIcon('<path d="M9 14L5 10l4-4"/><path d="M5 10h11a4 4 0 1 1 0 8h-1"/>'));
    return h("span", { class: "tps-scope" }, pill, push, discard);
  }
  __name(scopeCluster, "scopeCluster");
  function renderFeedbackButton(fb) {
    return h("button", {
      type: "button",
      class: "tps-plugin-header-bug",
      title: "Report a bug",
      "aria-label": "Report a bug",
      onClick: /* @__PURE__ */ __name((e) => {
        const btn = (
          /** @type {HTMLElement} */
          e.currentTarget
        );
        openFeedbackDialog({
          host: (
            /** @type {HTMLElement | null} */
            btn.closest(".tps-panel")
          ),
          opener: btn,
          ...fb
        });
      }, "onClick")
    }, h("i", { class: "ti ti-bug", "aria-hidden": "true" }));
  }
  __name(renderFeedbackButton, "renderFeedbackButton");
  function renderKillSwitch(killSwitch) {
    const sw = h("button", {
      type: "button",
      class: "tps-switch",
      role: "switch",
      "aria-checked": String(!!killSwitch.on),
      "aria-label": killSwitch.label || "Plugin enabled",
      title: killSwitch.on ? "Plugin enabled \u2014 click to disable all of its effects" : "Plugin disabled \u2014 click to re-enable"
    }, h("span", { class: "tps-switch-knob" }));
    const unlock = /* @__PURE__ */ __name(() => {
      sw.removeAttribute("data-busy");
      sw.disabled = false;
    }, "unlock");
    sw.addEventListener("click", () => {
      if (sw.disabled) return;
      const nextOn = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", String(nextOn));
      sw.setAttribute("data-busy", "");
      sw.disabled = true;
      setTimeout(unlock, 700);
      try {
        killSwitch.onToggle(nextOn);
      } catch {
        unlock();
        sw.setAttribute("aria-checked", String(!nextOn));
      }
    });
    return sw;
  }
  __name(renderKillSwitch, "renderKillSwitch");
  function normalizeHelperLines(helper) {
    if (!helper) return [];
    if (typeof helper === "string") {
      const text = helper.trim();
      return text ? [text] : [];
    }
    if (Array.isArray(helper)) {
      return helper.map((line) => String(line).trim()).filter(Boolean);
    }
    return [];
  }
  __name(normalizeHelperLines, "normalizeHelperLines");
  function renderPluginHeaderHelper({ lines, defaultOpen = false, open, onToggle }) {
    const initialOpen = open == null ? !!defaultOpen : !!open;
    const wrap = h("div", {
      class: "tps-plugin-header-helper-wrap",
      dataset: { open: String(initialOpen) }
    });
    const icon = h("i", { class: "ti ti-info-circle tps-plugin-header-helper-icon", "aria-hidden": "true" });
    const toggle = h("button", {
      type: "button",
      class: "tps-plugin-header-helper-toggle",
      "aria-expanded": String(initialOpen)
    }, icon, h("span", { class: "tps-plugin-header-helper-toggle-label" }, "Instructions"));
    const body = h(
      "div",
      { class: "tps-plugin-header-helper-body" },
      h("p", { class: "tps-plugin-header-helper-line" }, lines.join(" "))
    );
    const setOpen = /* @__PURE__ */ __name((nextOpen) => {
      wrap.dataset.open = String(nextOpen);
      toggle.setAttribute("aria-expanded", String(nextOpen));
      if (onToggle) onToggle(nextOpen);
    }, "setOpen");
    toggle.addEventListener("click", () => {
      setOpen(wrap.dataset.open !== "true");
    });
    body.addEventListener("click", () => {
      if (wrap.dataset.open === "true") setOpen(false);
    });
    wrap.appendChild(toggle);
    wrap.appendChild(body);
    return wrap;
  }
  __name(renderPluginHeaderHelper, "renderPluginHeaderHelper");
  function pluginHeaderFromConfig(conf, { version, helper, helperOpen, helperDefaultOpen, onHelperToggle, killSwitch, feedback, scope } = {}) {
    const resolvedHelper = helper ?? conf.instructions;
    return pluginHeader({
      title: conf.name || "",
      lede: conf.description,
      helper: resolvedHelper,
      helperOpen,
      helperDefaultOpen,
      onHelperToggle,
      icon: conf.icon,
      version: version ?? conf.version,
      author: conf.author,
      homepage: conf.homepage,
      repository: conf.repository,
      coffee: conf.coffee,
      killSwitch,
      feedback,
      scope
    });
  }
  __name(pluginHeaderFromConfig, "pluginHeaderFromConfig");
  function settingsPanelShell({ pluginClass, conf, version, sections = [], footer = null, killSwitch = null, feedback = null, scope = null }) {
    const children = [
      pluginHeaderFromConfig(conf, { version, killSwitch, feedback, scope }),
      ...sections
    ];
    if (footer != null) children.push(footer);
    return panel({ pluginClass }, children);
  }
  __name(settingsPanelShell, "settingsPanelShell");
  var SECTION_STATE = (() => {
    const g = (
      /** @type {Record<string, any>} */
      /** @type {unknown} */
      globalThis
    );
    if (!g.__tpsSectionState) g.__tpsSectionState = /* @__PURE__ */ new Map();
    return (
      /** @type {Map<string, boolean>} */
      g.__tpsSectionState
    );
  })();
  function sectionStateKey(el2, key) {
    const scope = (
      /** @type {HTMLElement} */
      el2.dataset.sectionScope || ""
    );
    return scope + "::" + key;
  }
  __name(sectionStateKey, "sectionStateKey");
  function restoreSectionState(root, scope) {
    const nodes = root.querySelectorAll(".tps-section--collapsible[data-section-key]");
    for (const node of nodes) {
      const el2 = (
        /** @type {HTMLElement} */
        node
      );
      el2.dataset.sectionScope = scope;
      const key = el2.dataset.sectionKey || "";
      const remembered = SECTION_STATE.get(sectionStateKey(el2, key));
      if (remembered === void 0) continue;
      const apply = (
        /** @type {any} */
        el2._tpsSetOpen
      );
      if (typeof apply === "function") apply(remembered, true);
    }
  }
  __name(restoreSectionState, "restoreSectionState");
  function section({ label, hint, collapsible, defaultOpen = true, open, onToggle, persistKey, summary, body = [] }) {
    const bodyChildren = Array.isArray(body) ? body : [body];
    const bodyEl = h("div", { class: "tps-section-body" }, ...bodyChildren);
    if (!collapsible) {
      return h(
        "section",
        { class: "tps-section" },
        h("div", { class: "tps-section-label" }, label),
        hint ? h("p", { class: "tps-section-hint" }, hint) : null,
        bodyEl
      );
    }
    const initialOpen = open == null ? !!defaultOpen : !!open;
    const sectionEl = h("section", {
      class: "tps-section tps-section--collapsible",
      // `open` is the controlled form — a caller driving it owns the state, so
      // that case opts out of the remembered-state machinery entirely.
      dataset: open == null ? { open: String(initialOpen), sectionKey: persistKey || label } : { open: String(initialOpen) }
    });
    const chev = h("span", { class: "tps-section-chev", "aria-hidden": "true" }, "\u25B8");
    const labelEl = h("span", { class: "tps-section-label" }, label);
    const summaryEl = h("span", { class: "tps-section-summary" });
    const paintSummary = /* @__PURE__ */ __name((isOpen) => {
      summaryEl.replaceChildren();
      if (isOpen || summary == null) return;
      const content = typeof summary === "function" ? summary() : summary;
      if (content == null || content === "") return;
      if (typeof content === "string") summaryEl.textContent = content;
      else summaryEl.appendChild(content);
    }, "paintSummary");
    const setOpen = /* @__PURE__ */ __name((nextOpen, restoring) => {
      sectionEl.dataset.open = String(nextOpen);
      header.setAttribute("aria-expanded", String(nextOpen));
      paintSummary(nextOpen);
      if (!restoring && sectionEl.dataset.sectionKey != null) {
        SECTION_STATE.set(sectionStateKey(sectionEl, sectionEl.dataset.sectionKey), nextOpen);
      }
      if (onToggle) onToggle(nextOpen);
    }, "setOpen");
    sectionEl._tpsSetOpen = setOpen;
    const header = h("button", {
      type: "button",
      class: "tps-section-header",
      "aria-expanded": String(initialOpen),
      onClick: /* @__PURE__ */ __name(() => setOpen(sectionEl.dataset.open !== "true"), "onClick")
    }, chev, labelEl, summaryEl);
    paintSummary(initialOpen);
    sectionEl.appendChild(header);
    if (hint) sectionEl.appendChild(h("p", { class: "tps-section-hint" }, hint));
    sectionEl.appendChild(bodyEl);
    return sectionEl;
  }
  __name(section, "section");
  function optionRow({ type = "checkbox", name: name2, value, label, desc, checked, onChange }) {
    const input = h("input", {
      type,
      name: name2,
      value,
      checked: !!checked,
      onChange: onChange ? (e) => onChange(e) : null
    });
    const labelEl = h("span", { class: "tps-opt-label" }, label);
    const descEl = desc ? h("span", { class: "tps-opt-desc" }, desc) : null;
    return h("label", { class: "tps-opt" }, input, labelEl, descEl);
  }
  __name(optionRow, "optionRow");
  function numberRow({ label, value, min, max, step = 1, unit, defaultValue, onChange, onReset }) {
    const clamp = /* @__PURE__ */ __name((next) => {
      let v = Number.isFinite(next) ? next : Number(value) || 0;
      if (min != null) v = Math.max(min, v);
      if (max != null) v = Math.min(max, v);
      return v;
    }, "clamp");
    const input = h("input", {
      type: "number",
      class: "tps-num-input",
      value,
      min,
      max,
      step,
      onInput: /* @__PURE__ */ __name((e) => {
        const target = (
          /** @type {HTMLInputElement} */
          e.target
        );
        onChange && onChange(Number(target.value), e);
      }, "onInput"),
      onKeyDown: /* @__PURE__ */ __name((e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        const base = Number.isFinite(Number(input.value)) ? Number(input.value) : Number(value) || 0;
        const direction = e.key === "ArrowUp" ? 1 : -1;
        input.value = String(clamp(base + direction * step * (e.shiftKey ? 10 : 1)));
        onChange && onChange(Number(input.value), e);
      }, "onKeyDown")
    });
    const minus = h("button", {
      type: "button",
      class: "tps-num-step",
      "aria-label": "Decrease",
      onClick: /* @__PURE__ */ __name(() => {
        const v = Number(input.value) - step;
        input.value = String(clamp(v));
        onChange && onChange(Number(input.value));
      }, "onClick")
    }, "\u2212");
    const plus = h("button", {
      type: "button",
      class: "tps-num-step",
      "aria-label": "Increase",
      onClick: /* @__PURE__ */ __name(() => {
        const v = Number(input.value) + step;
        input.value = String(clamp(v));
        onChange && onChange(Number(input.value));
      }, "onClick")
    }, "+");
    const unitEl = unit ? h("span", { class: "tps-num-unit" }, unit) : null;
    const reset = defaultValue != null ? h("button", {
      type: "button",
      class: "tps-num-reset",
      hidden: value === defaultValue,
      onClick: /* @__PURE__ */ __name(() => {
        input.value = String(defaultValue);
        onChange && onChange(defaultValue);
        onReset && onReset();
      }, "onClick")
    }, "Reset") : null;
    const numEl = h("div", { class: "tps-num" }, minus, input, plus, unitEl, reset);
    if (label) {
      return h(
        "div",
        { class: "tps-num-grid" },
        h("div", { class: "tps-num-label" }, label),
        numEl
      );
    }
    return numEl;
  }
  __name(numberRow, "numberRow");
  function listRow({ icon, name: name2, controls }) {
    const ctrlChildren = controls == null ? [] : Array.isArray(controls) ? controls : [controls];
    return h(
      "div",
      { class: "tps-list-row" },
      h("div", null, icon || null),
      h("div", { class: "tps-list-name" }, name2),
      h("div", null, ...ctrlChildren)
    );
  }
  __name(listRow, "listRow");
  function keyRow({ label, desc, combo, onChange, onClear, placeholder }) {
    const show = /* @__PURE__ */ __name((c) => formatCombo(c, { placeholder }), "show");
    const chip = h("button", { type: "button", class: "tps-key-chip", "aria-label": `${label} \u2014 click to rebind` }, show(combo));
    chip.classList.toggle("tps-key-chip--unbound", !combo);
    let capturing = false;
    let onCaptureKey = null;
    const stop = /* @__PURE__ */ __name((commit, next) => {
      if (!capturing) return;
      capturing = false;
      chip.removeAttribute("data-capturing");
      if (onCaptureKey) {
        window.removeEventListener("keydown", onCaptureKey, true);
        onCaptureKey = null;
      }
      if (commit) combo = next;
      chip.textContent = show(combo);
      chip.classList.toggle("tps-key-chip--unbound", !combo);
    }, "stop");
    chip.addEventListener("click", () => {
      if (capturing) {
        stop(false, combo);
        return;
      }
      capturing = true;
      chip.setAttribute("data-capturing", "true");
      chip.textContent = "Press keys\u2026";
      onCaptureKey = /* @__PURE__ */ __name((ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          stop(false, combo);
          return;
        }
        const next = eventToCombo(ev);
        if (!next) return;
        ev.preventDefault();
        ev.stopPropagation();
        stop(true, next);
        onChange(next);
      }, "onCaptureKey");
      window.addEventListener("keydown", onCaptureKey, true);
    });
    const controls = [chip];
    if (onClear) {
      controls.push(h("button", {
        type: "button",
        class: "tps-key-clear",
        "aria-label": `${label} \u2014 remove shortcut`,
        title: "Remove shortcut",
        onClick: /* @__PURE__ */ __name(() => {
          stop(false, "");
          combo = "";
          chip.textContent = show("");
          chip.classList.add("tps-key-chip--unbound");
          onClear();
        }, "onClick")
      }, "\xD7"));
    }
    const name2 = desc ? h("div", { class: "tps-key-name" }, h("div", null, label), h("div", { class: "tps-key-desc" }, desc)) : label;
    return listRow({ icon: null, name: name2, controls: h("div", { class: "tps-key-controls" }, ...controls) });
  }
  __name(keyRow, "keyRow");
  function tabs({ options, value, onChange, multiSelect = false }) {
    const isActive = /* @__PURE__ */ __name((v) => multiSelect ? Array.isArray(value) && value.includes(v) : value === v, "isActive");
    return h(
      "div",
      { class: "tps-tabs", role: "tablist" },
      ...options.map((opt) => h("button", {
        type: "button",
        class: "tps-tab",
        role: "tab",
        "aria-pressed": String(isActive(opt.value)),
        onClick: /* @__PURE__ */ __name(() => {
          if (!onChange) return;
          if (multiSelect) {
            const cur = Array.isArray(value) ? value.slice() : [];
            const i = cur.indexOf(opt.value);
            if (i >= 0) cur.splice(i, 1);
            else cur.push(opt.value);
            onChange(cur);
          } else {
            onChange(opt.value);
          }
        }, "onClick")
      }, opt.label))
    );
  }
  __name(tabs, "tabs");

  // ../../shared/settings-ui/tooltip.js
  var TIP_SELECTOR = "[data-tps-tip],[data-cf-tip]";
  var STYLE_ID = "tps-tip-css";
  var WIN_FLAG = "__tpsInstantTooltip";
  function installInstantTooltip() {
    if (typeof document === "undefined") return;
    if (typeof window !== "undefined" && /** @type {any} */
    window[WIN_FLAG]) return;
    if (typeof window !== "undefined") window[WIN_FLAG] = true;
    injectTooltipCss();
    const tip = document.createElement("div");
    tip.className = "tps-tip";
    tip.setAttribute("aria-hidden", "true");
    (document.body || document.documentElement).appendChild(tip);
    const hide = /* @__PURE__ */ __name(() => tip.classList.remove("is-visible"), "hide");
    const label = /* @__PURE__ */ __name((el2) => el2.getAttribute("data-tps-tip") || el2.getAttribute("data-cf-tip") || "", "label");
    document.addEventListener("mouseover", (e) => {
      const t = e.target instanceof Element ? e.target.closest(TIP_SELECTOR) : null;
      if (!t) {
        hide();
        return;
      }
      const text = label(t);
      if (!text) {
        hide();
        return;
      }
      tip.textContent = text;
      const r = t.getBoundingClientRect();
      tip.style.left = `${r.left + r.width / 2}px`;
      tip.style.top = `${r.top}px`;
      tip.classList.add("is-visible");
    }, true);
    document.addEventListener("mouseout", (e) => {
      const t = e.target instanceof Element ? e.target.closest(TIP_SELECTOR) : null;
      const to = e.relatedTarget instanceof Element ? e.relatedTarget : null;
      if (t && (!to || !t.contains(to))) hide();
    }, true);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("blur", hide);
  }
  __name(installInstantTooltip, "installInstantTooltip");
  function injectTooltipCss() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      ".tps-tip{position:fixed;z-index:2147483000;transform:translate(-50%,calc(-100% - 8px));",
      "padding:3px 8px;border-radius:var(--tps-radius-sm,5px);background:var(--tps-text,#1a1a1a);",
      "color:var(--tps-panel-bg,#fff);font-size:11px;font-weight:500;line-height:1.3;white-space:nowrap;",
      "pointer-events:none;opacity:0;box-shadow:0 2px 8px rgba(0,0,0,.35)}",
      ".tps-tip.is-visible{opacity:1}"
    ].join("");
    (document.head || document.documentElement).appendChild(style);
  }
  __name(injectTooltipCss, "injectTooltipCss");

  // ../../shared/editor-dom.js
  var LISTITEM_SEL = ".listitem[data-guid]";
  var LINE_SEL = ".line-div";
  var CARET_EL_SEL = "div.listview-caret-self";
  var CARET_ROW_SEL = ".listitem.listitem-with-caret[data-guid]";
  var SELECTION_OVERLAY_SEL = ".text-selection-self .text-selection";
  var MODAL_SEL = ".cmdpal--dialog, .dropdown, .modal-container, .link-menu-visible";
  var NO_CLICK_RUN_SEL = "a, .lineitem-linkobj, .lineitem-link, .lineitem-hashtag, .lineitem-hashtag-input, .lineitem-ref, .lineitem-ref-title, .lineitem-lineref";
  function modalOpen(doc = document) {
    return !!doc.querySelector(MODAL_SEL);
  }
  __name(modalOpen, "modalOpen");
  function synthesizeClick(target, x, y, opts = {}) {
    const shift = !!opts.shift;
    const mouse = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, button: 0, buttons: 1, shiftKey: shift };
    const pointer = { ...mouse, pointerId: 1, pointerType: "mouse", isPrimary: true };
    const hasPointer = typeof PointerEvent === "function";
    const activates = !!(target.closest && target.closest(NO_CLICK_RUN_SEL));
    if (hasPointer) target.dispatchEvent(new PointerEvent("pointerdown", pointer));
    target.dispatchEvent(new MouseEvent("mousedown", mouse));
    if (hasPointer) target.dispatchEvent(new PointerEvent("pointerup", { ...pointer, buttons: 0 }));
    target.dispatchEvent(new MouseEvent("mouseup", { ...mouse, buttons: 0 }));
    if (!activates) target.dispatchEvent(new MouseEvent("click", { ...mouse, buttons: 0 }));
  }
  __name(synthesizeClick, "synthesizeClick");
  function selectionOverlayRects(panelEl) {
    const scope = panelEl.closest(".panel") || panelEl;
    return Array.from(scope.querySelectorAll(SELECTION_OVERLAY_SEL)).map((el2) => el2.getBoundingClientRect()).filter((r) => r.width > 0.5 && r.height > 0.5);
  }
  __name(selectionOverlayRects, "selectionOverlayRects");

  // ../../shared/line-segments.js
  function segmentDisplayText(seg) {
    if (!seg) return "";
    const t = seg.text;
    if (typeof t === "string") return t;
    if (t && typeof t === "object") {
      if (typeof t.title === "string" && t.title) return t.title;
      if (typeof t.link === "string") return t.link;
      if (typeof t.text === "string") return t.text;
    }
    return "";
  }
  __name(segmentDisplayText, "segmentDisplayText");
  function safeString(fn) {
    try {
      const v = fn();
      return typeof v === "string" ? v : "";
    } catch {
      return "";
    }
  }
  __name(safeString, "safeString");
  function datetimeLabel(value) {
    if (typeof value === "string") return value;
    if (!value || typeof value !== "object") return "";
    if (typeof value.formatted === "string" && value.formatted) return value.formatted;
    const day = /* @__PURE__ */ __name((d) => {
      const m = /^(\d{4})(\d{2})(\d{2})$/.exec(String(d || ""));
      if (!m) return "";
      const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      if (Number.isNaN(date.getTime())) return "";
      const opts = (
        /** @type {Intl.DateTimeFormatOptions} */
        { month: "short", day: "numeric" }
      );
      if (date.getFullYear() !== (/* @__PURE__ */ new Date()).getFullYear()) opts.year = "numeric";
      return date.toLocaleDateString(void 0, opts);
    }, "day");
    const start = day(value.d);
    const end = value.r && typeof value.r === "object" ? day(value.r.d) : "";
    return start && end && end !== start ? `${start} \u2013 ${end}` : start;
  }
  __name(datetimeLabel, "datetimeLabel");
  function segmentLabel(seg, resolve = {}) {
    if (!seg) return "";
    const t = seg.text;
    if (seg.type === "ref") {
      const title = t && typeof t === "object" && typeof t.title === "string" ? t.title : "";
      if (title) return title;
      const guid = typeof t === "string" ? t : t && typeof t.guid === "string" ? t.guid : "";
      const { recordName } = resolve;
      return guid && recordName ? safeString(() => recordName(guid)) : "";
    }
    if (seg.type === "mention") {
      const guid = typeof t === "string" ? t : t && typeof t.guid === "string" ? t.guid : "";
      const { userName } = resolve;
      const name2 = guid && userName ? safeString(() => userName(guid)) : "";
      return name2 ? `@${name2}` : "";
    }
    if (seg.type === "datetime") return datetimeLabel(t);
    if (seg.type === "icon") return "";
    return segmentDisplayText(seg);
  }
  __name(segmentLabel, "segmentLabel");
  function lineLabel(item, resolve = {}) {
    const segs = item && Array.isArray(item.segments) ? item.segments : [];
    return segs.map((s) => segmentLabel(s, resolve)).join("").replace(/\s+/g, " ").trim();
  }
  __name(lineLabel, "lineLabel");

  // journal.js
  function dayNumber(d) {
    return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
  }
  __name(dayNumber, "dayNumber");
  var dayHeadingLevels = [1, 2, 3, 4];
  var defaults = {
    continuous: false,
    dayHeading: 2,
    customHeadingGap: false,
    headingGapPx: 10,
    daySeparator: "none",
    monthAlign: "center",
    monthSizePx: 13,
    doubleMonthLine: false,
    emptyPast: true,
    emptyFuture: false,
    showToday: true,
    compact: true,
    compactCollapsed: false,
    months: true,
    images: true,
    backlinks: true,
    upcoming: true,
    remember: true,
    oldestFirst: false,
    escapeToCollapse: true,
    writingSpace: false,
    spacePx: 50,
    hoverRows: false,
    rangeMenu: true,
    limitPast: false,
    limitFuture: false,
    pastDays: 14,
    futureDays: 7,
    today: "default",
    previous: "Ctrl+[",
    next: "Ctrl+]",
    toggle: "",
    toggleUpcoming: "",
    toggleBacklinks: ""
  };
  function validShortcut(combo) {
    const key = parseCombo(combo);
    return !combo || !!key.key && (key.ctrl || key.meta || key.alt || /^F\d{1,2}$/.test(key.key));
  }
  __name(validShortcut, "validShortcut");
  function normalizeSettings(raw) {
    const settings = { ...defaults };
    if (!raw || typeof raw !== "object") return settings;
    for (const [key, initial] of Object.entries(defaults)) {
      const value = (
        /** @type {Record<string, unknown>} */
        raw[key]
      );
      if (key === "daySeparator" || key === "monthAlign") {
        const choices = key === "daySeparator" ? ["none", "blank", "line"] : ["left", "center", "right"];
        if (typeof value === "string" && choices.includes(value)) settings[key] = value;
        continue;
      }
      if (key === "dayHeading" && typeof value === "number" && dayHeadingLevels.includes(value) || (key === "spacePx" || key === "monthSizePx") && typeof value === "number" && Number.isSafeInteger(value) && value > 0 || (key === "pastDays" || key === "futureDays" || key === "headingGapPx") && typeof value === "number" && Number.isSafeInteger(value) && value >= 0 || typeof value === "boolean" && typeof initial === "boolean" || typeof value === "string" && typeof initial === "string" && validShortcut(value)) {
        Object.assign(settings, { [key]: value });
      }
    }
    return settings;
  }
  __name(normalizeSettings, "normalizeSettings");
  function binding(settings, action) {
    const combo = settings[action];
    return combo === "default" ? isMacPlatform() ? "Meta+J" : "Ctrl+J" : combo;
  }
  __name(binding, "binding");
  function shortcut(settings, event, continuous, expanded = false) {
    if (event.defaultPrevented || event.isComposing) return null;
    if (eventMatchesCombo(event, binding(settings, "toggle"))) return "toggle";
    if (continuous) {
      if (expanded && settings.escapeToCollapse && !event.repeat && eventMatchesCombo(event, "Escape")) return "collapse";
      for (
        const action of
        /** @type {const} */
        ["today", "previous", "next", "toggleUpcoming", "toggleBacklinks"]
      ) {
        if (eventMatchesCombo(event, binding(settings, action))) return action;
      }
      if (settings.today === "default" && eventMatchesCombo(event, "Ctrl+J")) return "today";
    }
    return null;
  }
  __name(shortcut, "shortcut");
  function foldCommand(event) {
    if (event.defaultPrevented || event.isComposing) return;
    if (["Enter", "Space", "Meta+/", "Ctrl+/"].some((key) => eventMatchesCombo(event, key))) return "toggle";
    if (["ArrowLeft", "Meta+ArrowUp", "Ctrl+ArrowUp"].some((key) => eventMatchesCombo(event, key))) return "fold";
    if (["ArrowRight", "Meta+ArrowDown", "Ctrl+ArrowDown"].some((key) => eventMatchesCombo(event, key))) return "unfold";
  }
  __name(foldCommand, "foldCommand");
  function adjacentDates(edge, direction, count) {
    return Array.from({ length: count }, (_, i) => new Date(edge.getFullYear(), edge.getMonth(), edge.getDate() + direction * (i + 1), 12));
  }
  __name(adjacentDates, "adjacentDates");
  function dateFromKey(key) {
    return new Date(Math.floor(key / 1e4), Math.floor(key / 100) % 100 - 1, key % 100, 12);
  }
  __name(dateFromKey, "dateFromKey");
  function calendarWindow(active, now, records, empty, settings, above, below) {
    const pivot = dayNumber(active), today = dayNumber(now);
    const bound = /* @__PURE__ */ __name((days) => dayNumber(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12)), "bound");
    const first = settings.limitPast ? bound(-settings.pastDays) || -Infinity : -Infinity;
    const last = settings.limitFuture ? bound(settings.futureDays) || Infinity : Infinity;
    const within = /* @__PURE__ */ __name((key) => key >= first && key <= last, "within");
    const keys = /* @__PURE__ */ new Set([pivot]);
    if (settings.showToday) keys.add(today);
    for (const key of records) if (within(key) && !empty.has(key)) keys.add(key);
    const start = Math.max(first, Math.min(last, pivot));
    if (start < today ? settings.emptyPast : start > today && settings.emptyFuture) keys.add(start);
    for (
      const direction of
      /** @type {const} */
      [1, -1]
    ) {
      const count = (direction === (settings.oldestFirst ? -1 : 1) ? above : below) + 2;
      const cross = direction === 1 ? start < today && !settings.emptyPast : start > today && !settings.emptyFuture;
      for (const date of adjacentDates(cross ? now : dateFromKey(start), direction, count)) {
        const key = dayNumber(date);
        if (!within(key)) break;
        if (key < today ? settings.emptyPast : key > today && settings.emptyFuture) keys.add(key);
      }
    }
    const ordered = [...keys].sort((a, b) => settings.oldestFirst ? a - b : b - a);
    const at = ordered.indexOf(pivot);
    return {
      keys: ordered.slice(Math.max(0, at - above), at + below + 1),
      moreAbove: at > above,
      moreBelow: ordered.length > at + below + 1
    };
  }
  __name(calendarWindow, "calendarWindow");
  function indexJournal(records, userGuid) {
    const index = /* @__PURE__ */ new Map();
    if (!userGuid) return index;
    for (const record of records) {
      const details = record.getJournalDetails();
      if (!details || details.userGuid !== userGuid) continue;
      const key = dayNumber(details.date);
      if (Number.isFinite(key)) index.set(key, record);
    }
    return index;
  }
  __name(indexJournal, "indexJournal");
  var readingInset = 12;
  function readingIndex(count, top, edge) {
    let lo = 0, hi = count;
    while (lo < hi) {
      const mid = lo + hi >>> 1;
      if (top(mid) <= edge + readingInset) lo = mid + 1;
      else hi = mid;
    }
    return Math.max(0, lo - 1);
  }
  __name(readingIndex, "readingIndex");
  function isLayout(line) {
    return line.type === "block" && !line.props?.itemref && (line.props?.block_style || line.getBlockStyle?.()) === "row";
  }
  __name(isLayout, "isLayout");
  function outline(items, expanded = /* @__PURE__ */ new Set()) {
    const ids = new Set(items.map((item) => item.guid));
    const layouts = new Set(items.filter(isLayout).map((item) => item.guid));
    const containers = new Set(layouts);
    for (const item of items) {
      if (item.parent_guid && layouts.has(item.parent_guid) && item.type === "block") containers.add(item.guid);
    }
    const parents = /* @__PURE__ */ new Set();
    const children = /* @__PURE__ */ new Map();
    const roots = [];
    for (const item of items) {
      const parent = item.parent_guid;
      if (!parent || !ids.has(parent)) {
        roots.push(item);
        continue;
      }
      parents.add(parent);
      if (!expanded.has(parent) && !containers.has(parent)) continue;
      const group = children.get(parent) || [];
      group.push(item);
      children.set(parent, group);
    }
    const childrenOf = /* @__PURE__ */ __name((item) => children.get(item.guid) || (!parents.has(item.guid) ? item.children : null), "childrenOf");
    const result = [];
    let written = false;
    const seen = /* @__PURE__ */ new Set();
    const stack = roots.reverse().map((line) => ({ line, depth: 0, output: result }));
    while (stack.length) {
      const item = stack.pop();
      if (!item) break;
      const { line, depth, output } = item;
      if (seen.has(line.guid)) continue;
      seen.add(line.guid);
      const linked = line.props?.itemref || line.type === "transclusion" || line.type === "query" || line.type === "ref";
      const nested = linked ? null : childrenOf(line);
      if (nested?.length && isLayout(line)) {
        const columns = nested.map(() => []);
        output.push({ line, depth, branch: false, columns });
        written = true;
        for (let i = nested.length - 1; i >= 0; i--) {
          const col = nested[i];
          const lines = col.type === "block" && !col.props?.itemref && !isLayout(col) ? childrenOf(col) || [] : [col];
          for (let j = lines.length - 1; j >= 0; j--) stack.push({ line: lines[j], depth: 0, output: columns[i] });
        }
        continue;
      }
      const branch = !linked && (parents.has(line.guid) || !!nested?.length);
      if (line.type !== "empty") {
        output.push({ line, depth, branch });
        if (!written) written = !!(branch || linked || line.type !== "text" || line.segments.some((s) => s.type !== "text" || typeof s.text !== "string" || s.text.trim()));
      }
      if (!nested || !expanded.has(line.guid)) continue;
      const indent = line.type === "heading" ? depth : depth + 1;
      for (let i = nested.length - 1; i >= 0; i--) stack.push({ line: nested[i], depth: indent, output });
    }
    return written ? result : [];
  }
  __name(outline, "outline");
  var shortDay = new Intl.DateTimeFormat(void 0, { weekday: "short", month: "short", day: "numeric" });
  var fullDay = new Intl.DateTimeFormat(void 0, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  function journalTimestamp(value) {
    if (!value || typeof value !== "object" || value.formatted) return datetimeLabel(value);
    const date = /* @__PURE__ */ __name((d) => {
      if (!/^\d{8}$/.test(d)) return "";
      const day = dateFromKey(Number(d));
      const label = day.getFullYear() === (/* @__PURE__ */ new Date()).getFullYear() ? shortDay : fullDay;
      return label.format(day).replace(/,/g, "");
    }, "date");
    const time = /* @__PURE__ */ __name((part) => {
      const match = /^(\d\d)(\d\d)(?:\d\d)?$/.exec(part?.t?.t ?? part?.t ?? "");
      return match ? match[1] + ":" + match[2] : "";
    }, "time");
    const start = [date(value.d), time(value)].filter(Boolean).join(" ");
    const end = [value.r?.d !== value.d && date(value.r?.d), time(value.r)].filter(Boolean).join(" ");
    return start && end ? start + " \u2014 " + end : start || end;
  }
  __name(journalTimestamp, "journalTimestamp");

  // ../../shared/inline-refs.js
  var INLINE_PREVIEW_CLASS = "tps-inline-preview";
  var INLINE_REF_SCOPE = `:is(.editor-panel, .${INLINE_PREVIEW_CLASS})`;

  // navigation.js
  var listSelector = ".content-container > listview-editor";
  var ownLine = ":scope > " + LINE_SEL;
  var embeds = ["query", "image", "file", "media", "table", "transclusion"];
  var embeddedRow = embeds.map((type) => ".listitem-" + type).join(",");
  function writingTail(editor) {
    const list = editor.querySelector(listSelector);
    let row = list?.querySelector(":scope > .listview-items")?.lastElementChild;
    while (row && !row.matches(LISTITEM_SEL)) row = row.previousElementSibling;
    if (!row) return;
    const line = row.querySelector(ownLine);
    const blank = row.matches(".listitem-text, .listitem-empty") && !row.matches(".listitem-ref") && !!line && !line.textContent?.trim() && !line.querySelector(":scope > :not(.lineitem-text, br)");
    return { guid: row.getAttribute("data-guid"), blank };
  }
  __name(writingTail, "writingTail");
  function isKeyboardSink(target) {
    return (
      /** @type {Element|null} */
      target?.id === "virtualinput-wrapper"
    );
  }
  __name(isKeyboardSink, "isKeyboardSink");
  function hasCaretLine(items) {
    return items.some((item) => item.type !== "empty" && !embeds.includes(item.type));
  }
  __name(hasCaretLine, "hasCaretLine");
  function arrowStep(event) {
    if (event.defaultPrevented || event.isComposing || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return 0;
    return event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
  }
  __name(arrowStep, "arrowStep");
  function adjacentStop(current, days, title, step, hasBody) {
    const index = days.indexOf(current);
    if (index < 0) return;
    if (!title && step < 0) return { entry: current, title: true };
    if (title && step > 0 && hasBody(current)) return { entry: current, title: false };
    const entry = days[index + step];
    if (entry) return { entry, title: step > 0 || !hasBody(entry) };
  }
  __name(adjacentStop, "adjacentStop");
  function boundaryRow(list, end, skip = 0) {
    const rows = list.querySelectorAll(":scope > .listview-items > " + LISTITEM_SEL);
    for (let i = end < 0 ? 0 : rows.length - 1; i >= 0 && i < rows.length; i -= end) {
      const row = rows[i];
      if (row.matches(embeddedRow) || !row.getClientRects().length || !row.querySelector(ownLine)) continue;
      if (!skip) return row;
      skip--;
    }
  }
  __name(boundaryRow, "boundaryRow");
  function visualLine(row, end) {
    const line = row.querySelector(ownLine) || row;
    const rect = line.getBoundingClientRect();
    const height = Math.min(rect.height, parseFloat(getComputedStyle(line).lineHeight) || rect.height);
    const top = end < 0 ? rect.top : rect.bottom - height;
    return { line, top, height, left: rect.left, right: rect.right, wrapped: rect.height >= 1.5 * height };
  }
  __name(visualLine, "visualLine");
  function enterLine(row, x = Infinity, dy = Infinity) {
    const line = row.querySelector(ownLine);
    if (!line) return false;
    const box = line.getBoundingClientRect();
    if (!box.height) return false;
    synthesizeClick(
      line,
      Math.max(box.left + 1, Math.min(x, box.right - 1)),
      box.top + Math.max(1, Math.min(dy, box.height - 1))
    );
    return true;
  }
  __name(enterLine, "enterLine");
  function revealCaret(editor, scroller, edge) {
    const list = editor.querySelector(listSelector);
    if (!list?.classList.contains("listview-focus")) return;
    const caret = list.querySelector(CARET_EL_SEL)?.getBoundingClientRect();
    if (!caret?.height) return;
    const delta = Math.min(0, caret.top - edge - 8) || Math.max(0, caret.bottom + 8 - scroller.getBoundingClientRect().bottom);
    if (Math.abs(delta) > 0.5) scroller.scrollTop += delta;
  }
  __name(revealCaret, "revealCaret");
  function exitColumn(editor, step) {
    const list = editor.querySelector(listSelector);
    if (!list?.classList.contains("listview-focus")) return;
    const row = list.querySelector(CARET_ROW_SEL);
    const caret = list.querySelector(CARET_EL_SEL)?.getBoundingClientRect();
    if (!row || !caret?.height || row !== boundaryRow(list, step) || selectionOverlayRects(editor).length) return;
    const { top, height } = visualLine(row, step);
    const y = caret.top + caret.height / 2;
    if (y >= top && y < top + height) return caret.left;
  }
  __name(exitColumn, "exitColumn");
  function resumeCaret(editor, move) {
    if (!isKeyboardSink(editor.ownerDocument.activeElement) || move.again || !Number.isFinite(move.x)) return false;
    const x = exitColumn(editor, move.step > 0 ? -1 : 1);
    return x !== void 0 && Math.abs(x - move.x) <= 1;
  }
  __name(resumeCaret, "resumeCaret");
  function enterDay(editor, scroller, edge, move) {
    const list = editor.querySelector(listSelector);
    const end = move.step < 0 ? 1 : -1;
    if (!list) return false;
    const row = boundaryRow(list, end);
    if (!row) return false;
    let target = visualLine(row, end);
    if (!target.height) return false;
    if (move.again === move.step) {
      if (target.wrapped) {
        target.top += move.step * target.height;
        move.again = void 0;
      } else {
        const next = boundaryRow(list, end, 1);
        if (next) {
          target = visualLine(next, end);
          if (!target.height) return false;
          move.again = void 0;
        }
      }
    }
    const { line, top, height, left, right } = target;
    const bottom = scroller.getBoundingClientRect().bottom;
    const delta = Math.min(0, top - edge - 8) || Math.max(0, top + height + 8 - bottom);
    const before = scroller.scrollTop;
    if (delta) scroller.scrollTop += delta;
    const shift = scroller.scrollTop - before;
    synthesizeClick(line, Math.max(left + 1, Math.min(move.x, right - 1)), top + height / 2 - shift);
    return true;
  }
  __name(enterDay, "enterDay");

  // images.js
  var PreviewImages = class {
    static {
      __name(this, "PreviewImages");
    }
    /** @type {Map<string, Photo>} */
    files = /* @__PURE__ */ new Map();
    /** @type {Map<Element, Slot>} */
    slots = /* @__PURE__ */ new Map();
    /** @param {HTMLElement} scroller @param {()=>number} edge */
    constructor(scroller, edge) {
      this.scroller = scroller;
      this.edge = edge;
      this.observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) void this.show(target);
        }
      }, { root: scroller, rootMargin: "800px 0px" });
    }
    /** @param {HTMLElement} node @param {PluginLineItem} line @param {boolean} active */
    watch(node, line, active) {
      const guid = line.props?.fileguid;
      const key = typeof guid === "string" && guid ? guid : line.guid;
      const photo = this.files.get(key) || { key, uses: 0 };
      this.files.set(key, photo);
      photo.uses++;
      this.slots.set(node, { line, photo });
      if (active || photo.image) void this.show(node);
      else this.observer.observe(node);
    }
    /** @param {Photo} photo @param {PluginLineItem} line */
    async load(photo, line) {
      try {
        const file = await line.getBlob();
        if (!photo.uses || !file?.contentType.startsWith("image/")) return;
        const bytes = await file.download();
        if (!photo.uses || !bytes?.byteLength) return;
        const image = new Image();
        photo.url = URL.createObjectURL(new Blob([bytes], { type: file.contentType }));
        image.src = photo.url;
        await image.decode();
        if (!photo.uses || !image.naturalWidth) return;
        image.width = image.naturalWidth;
        image.height = image.naturalHeight;
        photo.bytes = bytes.byteLength + image.naturalWidth * image.naturalHeight * 4;
        photo.image = image;
      } catch {
      } finally {
        if (!photo.image && photo.url) {
          URL.revokeObjectURL(photo.url);
          photo.url = void 0;
        }
        photo.pending = void 0;
      }
    }
    // Charge for both the blob and the decoded pixels. Don't start a
    // download or hold an unknown-size attachment for the return trip.
    /** @param {HTMLElement} rows */
    retainedBytes(rows) {
      if (!this.slots.size) return 0;
      let bytes = 0;
      for (const node of rows.querySelectorAll(".cj-image .cj-text-content")) {
        const slot = this.slots.get(node);
        if (slot) bytes += slot.photo.bytes ?? Infinity;
      }
      return bytes;
    }
    /** @param {Element} node */
    async show(node) {
      this.observer.unobserve(node);
      const slot = this.slots.get(node);
      if (!slot) return;
      const { line, photo } = slot;
      if (!photo.image) {
        photo.pending ??= this.load(photo, line);
        await photo.pending;
      }
      if (!photo.image || this.slots.get(node) !== slot) return;
      const image = (
        /** @type {HTMLImageElement} */
        photo.image.cloneNode()
      );
      image.alt = node.textContent || "Image";
      image.draggable = false;
      const before = node.isConnected ? node.getBoundingClientRect() : null;
      node.replaceChildren(image);
      if (before?.height && before.bottom <= this.edge()) {
        this.scroller.scrollTop += node.getBoundingClientRect().height - before.height;
      }
    }
    /** @param {Element} node @param {Photo} photo */
    release(node, photo) {
      this.observer.unobserve(node);
      this.slots.delete(node);
      if (--photo.uses) return;
      this.files.delete(photo.key);
      if (photo.url) URL.revokeObjectURL(photo.url);
      photo.url = void 0;
    }
    /** @param {HTMLElement} rows */
    forget(rows) {
      for (const node of rows.querySelectorAll(".cj-image .cj-text-content")) {
        const slot = this.slots.get(node);
        if (slot) this.release(node, slot.photo);
      }
    }
    clear() {
      this.observer.disconnect();
      for (const [node, { photo }] of this.slots) this.release(node, photo);
    }
  };

  // feed.js
  var dateFormat = new Intl.DateTimeFormat(void 0, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  var shortDate = new Intl.DateTimeFormat(void 0, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  var monthFormat = new Intl.DateTimeFormat(void 0, { month: "long", year: "numeric" });
  var batch = 28;
  var nearEdge = 500;
  var previewMargin = 320;
  var concurrentDays = 2;
  var linesPerPart = 32;
  var releaseEvents = ["wheel", "pointerdown", "touchmove", "keydown"];
  var backlinkSelector = ":scope > .backrefs-footer .references-toggle";
  var taskStates = { waiting: "blocked", discuss: "question", billable: "dollar", important: "exclaim" };
  function reference(guid, label) {
    if (!guid) return label;
    if (!label) return h("span", { dataset: { cjItem: guid } }, "\u2197");
    const dataset = { guid };
    return h(
      "span",
      { class: "lineitem-ref clickable", dataset },
      h(
        "span",
        { class: "lineitem-ref-title clickable", dataset },
        label,
        h("line-button", { class: "lineitem-lineref ti ti-arrow-up-right", dataset, "aria-hidden": "true" })
      )
    );
  }
  __name(reference, "reference");
  function renderText(line, data, stamps) {
    const resolve = {
      recordName: /* @__PURE__ */ __name((id) => data.getRecord(id)?.getName(), "recordName"),
      userName: /* @__PURE__ */ __name((id) => data.getActiveUsers().find((u) => u.guid === id)?.getDisplayName(), "userName")
    };
    let stamp = 0;
    const text = line.segments.map((s) => {
      if (s.type === "datetime") {
        const native = stamps?.[stamp++];
        return h(
          "span",
          { class: native?.overdue ? "lineitem-datetime overdue" : "lineitem-datetime" },
          native?.label || journalTimestamp(s.text)
        );
      }
      const value = segmentLabel(s, resolve);
      if (value && (s.type === "link" || s.type === "linkobj")) {
        const url = typeof s.text === "string" ? s.text : s.text?.link;
        if (typeof url === "string" && /^(https?:\/\/|mailto:)/i.test(url)) {
          return h("a", { class: "lineitem-" + s.type, href: url, target: "_blank", rel: "noopener noreferrer" }, value);
        }
      }
      if (s.type === "ref") {
        const guid2 = typeof s.text === "string" ? s.text : s.text?.guid;
        return reference(guid2, value);
      }
      if (s.type === "icon" && typeof s.text === "string" && /^ti-[a-z0-9-]+$/.test(s.text)) {
        return h("span", { class: "lineitem-icon ti " + s.text, "aria-hidden": "true" });
      }
      return value && h("span", { class: "lineitem-" + s.type }, value);
    });
    if (text.some(Boolean)) return text;
    const name2 = line.props?.filename;
    if (typeof name2 === "string" && name2) return name2;
    const ref = line.props?.itemref;
    const guid = typeof ref === "string" ? ref : ref?.guid;
    if (typeof guid === "string" && guid) return reference(guid, segmentLabel({ type: "ref", text: ref }, resolve));
    if (line.type === "text" || line.type === "task" || line.type === "heading") return "\xA0";
    return line.type === "query" ? "Live query" : line.type[0].toUpperCase() + line.type.slice(1);
  }
  __name(renderText, "renderText");
  var Feed = class {
    static {
      __name(this, "Feed");
    }
    newer = h("div", { class: "cj-days cj-newer" });
    older = h("div", { class: "cj-days cj-older" });
    spaceHolder = h("div", { class: "layout-margin cj-days" });
    /** @type {Destination|undefined} */
    writing;
    /** @type {Destination|undefined} */
    switching;
    /** @type {Destination|undefined} */
    queued;
    /** @type {{node:Element, top:number}|undefined} */
    pin;
    /** @type {HTMLElement|null} */
    rail = null;
    label = h("time", { class: "cj-date", hidden: true });
    /** @type {HTMLElement|null} */
    tabs = null;
    fold = h("button", { class: "cj-fold ti", type: "button", "aria-label": "Upcoming" });
    foldObserver = new MutationObserver(() => this.attachFold());
    /** @type {Entry[]} */
    days = [];
    /** @type {Map<number,PluginRecord>} */
    records = /* @__PURE__ */ new Map();
    /** @type {Map<string,PluginCollectionAPI>} */
    collections = /* @__PURE__ */ new Map();
    closed = false;
    folded = false;
    collapsed = false;
    // Unset dates show their normal preview. An explicit choice wins over
    // content arriving later, including Thymer's delayed first keystroke.
    /** @type {Map<number, boolean>} */
    expansion = /* @__PURE__ */ new Map();
    get editing() {
      return !this.collapsed && !this.dateCursor && !this.writing && !this.landing;
    }
    cursorFrame = 0;
    followUntil = 0;
    /** @type {Destination['move']} */
    landing;
    /** @type {{entry:Entry, header:HTMLElement, x:number, sink?:Element}|undefined} */
    dateCursor;
    userGuid = "";
    positionKey = "";
    saveTimer = 0;
    ready = false;
    interacted = false;
    previewFrame = 0;
    /** @type {Set<Entry>} */
    nearby = /* @__PURE__ */ new Set();
    /** @type {Set<Entry>} */
    loading = /* @__PURE__ */ new Set();
    /** @type {Set<string>} */
    branches = /* @__PURE__ */ new Set();
    /** @type {{width:number, node:HTMLElement, offset:number} | undefined} */
    reading;
    resize = new ResizeObserver((entries) => {
      this.restorePin();
      if (entries.some((e) => e.target === this.scroller || e.target === this.tabs)) {
        this.attachLabel();
        this.sizeViewport();
      }
      if (performance.now() < this.followUntil) revealCaret(this.editor, this.scroller, this.edge());
      this.updateLabel();
      this.syncThumb();
      this.schedulePreviews();
    });
    above = batch;
    below = batch;
    moreAbove = false;
    moreBelow = false;
    today = 0;
    /** @type {Set<number>} */
    empty = /* @__PURE__ */ new Set();
    // Unwritten records with references, or whose count we skipped while
    // backlinks were off. Reconsider only these dates when switching back.
    /** @type {Set<number>} */
    referenceDays = /* @__PURE__ */ new Set();
    /** @type {Set<number>} */
    noCaret = /* @__PURE__ */ new Set();
    // Thymer can report a larger count than the SDK. Remember that total
    // across windowing, without storing linked text or double-counting.
    /** @type {Map<number, number>} */
    nativeCounts = /* @__PURE__ */ new Map();
    /**
     * @param {AppPlugin} plugin
     * @param {HTMLElement} scroller
     * @param {HTMLElement} editor
     * @param {PluginRecord} record
     * @param {(dest:Destination)=>void} navigate
     * @param {(message:string)=>void} warn
     * @param {Settings} settings
     */
    constructor(plugin, scroller, editor, record, navigate, warn, settings) {
      this.settings = settings;
      this.plugin = plugin;
      this.scroller = scroller;
      this.images = new PreviewImages(scroller, () => this.edge());
      this.editor = editor;
      this.record = record;
      this.navigate = navigate;
      this.warn = warn;
      this.guardTaps(this.newer);
      this.guardTaps(this.older);
      this.guardTaps(this.spaceHolder);
    }
    // Touch browsers can retarget a tap in a gap to a nearby date or task.
    // Check the original point before that adjustment, without blocking pans.
    /** @param {HTMLElement} group */
    guardTaps(group) {
      const control = "button, label, a, .cj-text";
      let pressed;
      group.addEventListener("pointerdown", (event) => {
        const hit = event.pointerType === "touch" ? group.ownerDocument.elementFromPoint(event.clientX, event.clientY) : event.target instanceof Element ? event.target : null;
        pressed = hit || event.pointerType === "touch" ? { hit, point: event } : void 0;
      }, { passive: true });
      group.addEventListener("click", (event) => {
        const start = pressed;
        pressed = void 0;
        if (!start || !event.detail || !(event.target instanceof Element)) return;
        const { hit, point } = start;
        if ((hit?.closest(control) ?? null) === event.target.closest(control)) return;
        event.preventDefault();
        event.stopPropagation();
        if (point.pointerType === "touch" && hit?.isConnected && !hit.closest(control)) {
          const day = hit.closest(".cj-day");
          const entry = day && this.days.find((e) => e.node === day);
          if (entry) this.clickContent(entry, point, hit);
        }
      }, true);
    }
    /** @param {Destination} [destination] */
    async start(destination) {
      const details = this.record.getJournalDetails();
      if (!details?.userGuid) throw new Error("Journal unavailable");
      this.userGuid = details.userGuid;
      const s = this.scroller;
      s.classList.add("plg-continuous-journal");
      this.positionKey = "continuous-journal/position/" + this.plugin.getWorkspaceGuid() + "/" + this.userGuid;
      const saved = !destination && this.readPosition();
      if (saved) {
        this.includeDate(saved.key);
        this.collapsed = saved.collapsed;
      }
      this.mount(this.editor, this.record, destination);
      this.resize.observe(this.newer);
      this.resize.observe(this.older);
      this.resize.observe(this.editor);
      this.resize.observe(s);
      s.addEventListener("click", this.toolbar, true);
      s.addEventListener("mousedown", this.foldPress, true);
      s.addEventListener("scroll", this.fill, { passive: true });
      s.ownerDocument.addEventListener("visibilitychange", this.visibility);
      for (const event of releaseEvents) {
        s.addEventListener(event, this.release, { capture: true, passive: true });
      }
      const collections = await this.plugin.data.getAllCollections();
      if (this.closed) return;
      for (const c of collections) if (c.getGuid) this.collections.set(c.getGuid(), c);
      const journal = collections.find((c) => c.isJournalPlugin());
      if (!journal) throw new Error("Journal unavailable");
      const records = await journal.getAllRecords();
      if (this.closed) return;
      const index = indexJournal(records, this.userGuid);
      for (const [key, record] of this.records) index.set(key, record);
      this.records = index;
      this.layout();
      this.ready = true;
      if (saved && !this.interacted && this.record.getJournalDetails()?.date.getTime() === details.date.getTime()) {
        const entry = this.days.find((d) => d.key === saved.key);
        if (entry) {
          this.release();
          this.scroller.scrollTop += entry.node.getBoundingClientRect().top - this.edge();
          if (!s.ownerDocument.hidden && this.records.has(entry.key) && !entry.rows.hidden && s.clientHeight) {
            this.nearby.add(entry);
            await this.loadPreview(entry);
          }
          if (this.closed || this.interacted || !entry.node.isConnected) return;
          this.scroller.scrollTop += entry.node.getBoundingClientRect().top - this.edge() - saved.offset;
          const title = entry.header.getBoundingClientRect();
          const edge = this.edge();
          if (title.top < edge && title.bottom > edge) this.scroller.scrollTop += title.top - edge;
        }
      }
      this.fill();
      this.updatePreviews();
    }
    /** @param {PluginRecord} record */
    find(record) {
      const d = record.getJournalDetails();
      if (d?.userGuid === this.userGuid) return this.days.find((e) => e.key === dayNumber(d.date));
    }
    /** @param {HTMLElement} editor @param {PluginRecord} record @param {Destination} [destination] */
    mount(editor, record, destination) {
      const body = editor.closest(".panel-body");
      if (!body) throw new Error("Journal body unavailable");
      this.restorePin();
      const details = record.getJournalDetails();
      if (!details) return;
      const key = dayNumber(details.date);
      const queued = this.queued;
      this.switching = this.queued = void 0;
      if (queued && destination) {
        if (key !== dayNumber(queued.date)) {
          this.switching = queued;
          this.navigate(queued);
          return;
        }
        destination = queued;
      }
      this.clearDateCursor();
      this.release();
      if (destination || record.guid !== this.record.guid) this.collapsed = false;
      if (this.editor !== editor) {
        this.resize.unobserve(this.editor);
        this.resize.observe(editor);
      }
      this.editor = editor;
      this.record = record;
      this.expansion.set(key, !this.collapsed);
      if (this.ready && destination && !destination.guid && !this.records.has(key)) this.empty.add(key);
      this.records.set(key, record);
      const at = this.days.findIndex((d) => d.key === key);
      if (at >= 0) {
        const minimum = destination?.titleY === void 0 ? batch : 0;
        this.above = Math.max(minimum, at);
        this.below = Math.max(minimum, this.days.length - at - 1);
      }
      const s = this.scroller;
      const list = editor.querySelector(".content-container > listview-editor");
      if (list) {
        const style = getComputedStyle(list);
        s.style.setProperty("--cj-list-top", style.top);
        s.style.setProperty("--cj-font-size", style.fontSize);
        const sample = list.querySelector(".listitem-text");
        if (sample) s.style.setProperty("--cj-line-height", getComputedStyle(sample).lineHeight);
      }
      this.attachLabel();
      this.foldObserver.disconnect();
      this.fold.remove();
      if (key === dayNumber(/* @__PURE__ */ new Date())) this.attachFold();
      if (body.previousElementSibling !== this.newer) body.before(this.newer);
      const after = body.nextElementSibling === this.spaceHolder ? this.spaceHolder : body;
      if (after.nextElementSibling !== this.older) after.after(this.older);
      this.layout(false);
      if (destination?.titleY === void 0 && this.moreBelow && this.older.offsetHeight < s.clientHeight) {
        this.below += batch;
        this.layout(false);
      }
      const active = this.find(record);
      if (active) this.align(active, destination);
      this.fill();
    }
    /** @param {Settings} settings */
    configure(settings) {
      if (this.settings.oldestFirst !== settings.oldestFirst) [this.above, this.below] = [this.below, this.above];
      const imagesChanged = this.settings.images !== settings.images;
      const linksChanged = this.settings.backlinks !== settings.backlinks;
      this.settings = settings;
      if (linksChanged) {
        for (const key of this.referenceDays) {
          if (settings.backlinks) this.empty.delete(key);
          else this.empty.add(key);
        }
      }
      this.layout();
      for (const entry of this.nearby) {
        if (linksChanged && settings.backlinks || imagesChanged && entry.rows.querySelector(".cj-image")) this.invalidate(entry);
      }
      this.fill();
    }
    /** @param {boolean} [preserve] */
    layout(preserve = true) {
      if (this.closed) return;
      const active = this.record.getJournalDetails();
      if (!active) return;
      const previous = preserve && this.days.length ? this.current() : null;
      const y = previous?.node.getBoundingClientRect().top;
      const now = /* @__PURE__ */ new Date();
      this.today = dayNumber(now);
      const result = calendarWindow(active.date, now, this.records.keys(), this.empty, this.settings, this.above, this.below);
      let anchor = previous;
      if (previous && !result.keys.includes(previous.key)) {
        const kept = new Set(result.keys);
        const index = this.days.indexOf(previous);
        anchor = this.days.slice(index + 1).find((day) => kept.has(day.key)) || this.days.slice(0, index).reverse().find((day) => kept.has(day.key)) || null;
      }
      this.moreAbove = result.moreAbove;
      this.moreBelow = result.moreBelow;
      const pivot = dayNumber(active.date);
      const previousEnd = this.days[this.days.length - 1];
      if (previousEnd?.space && previousEnd.key !== result.keys[result.keys.length - 1]) previousEnd.space.style.maxHeight = "";
      const old = new Map(this.days.map((entry) => [entry.key, entry]));
      this.days = result.keys.map((key) => {
        const entry = old.get(key) || this.section(dateFromKey(key));
        old.delete(key);
        return entry;
      });
      for (const entry of old.values()) {
        this.nearby.delete(entry);
        entry.revision++;
        if (this.dateCursor?.entry === entry) this.clearDateCursor();
        this.images.forget(entry.rows);
        entry.space?.remove();
        entry.node.remove();
      }
      let parent = this.newer;
      let cursor = parent.firstElementChild;
      let month = 0;
      for (const entry of this.days) {
        const { node, key, header } = entry;
        this.syncDay(entry);
        const host = key === pivot && !this.collapsed ? this.spaceHolder : node;
        const space = entry.space ??= this.writingButton(entry);
        if (space.parentElement !== host) host.append(space);
        if (key === this.today) header.setAttribute("aria-current", "date");
        else header.removeAttribute("aria-current");
        const group = Math.floor(key / 100);
        const marker = !month ? "none" : this.settings.months && group !== month ? "month" : this.settings.daySeparator;
        const divider = node.querySelector(":scope > [data-cj-marker]");
        if ((divider?.getAttribute("data-cj-marker") || "none") !== marker) {
          divider?.remove();
          if (marker === "month") {
            node.prepend(h(
              "div",
              { class: "cj-month", dataset: { cjMarker: marker } },
              h("span", null, monthFormat.format(entry.date))
            ));
          } else if (marker === "blank") {
            node.prepend(h("button", {
              type: "button",
              class: "cj-separator",
              dataset: { cjMarker: marker },
              tabIndex: -1,
              "aria-hidden": "true",
              onClick: /* @__PURE__ */ __name((e) => {
                const above = this.days[this.days.indexOf(entry) - 1];
                if (above) this.writeBelow(above, e);
              }, "onClick")
            }));
          } else if (marker === "line") {
            node.prepend(h("div", { class: "cj-separator", dataset: { cjMarker: marker }, "aria-hidden": "true" }));
          }
        }
        month = group;
        if (cursor !== node) parent.insertBefore(node, cursor);
        cursor = node.nextElementSibling;
        if (key === pivot) {
          parent = this.older;
          cursor = parent.firstElementChild;
        }
      }
      const s = this.scroller;
      if (this.settings.customHeadingGap) s.style.setProperty("--cj-heading-gap", this.settings.headingGapPx + "px");
      else s.style.removeProperty("--cj-heading-gap");
      s.style.setProperty("--cj-month-size", this.settings.monthSizePx + "px");
      s.classList.toggle("cj-month-left", this.settings.monthAlign === "left");
      s.classList.toggle("cj-month-right", this.settings.monthAlign === "right");
      s.classList.toggle("cj-month-double", this.settings.doubleMonthLine);
      s.style.setProperty("--cj-write-height", (this.settings.writingSpace ? this.settings.spacePx : 0) + "px");
      if (this.spaceHolder.nextElementSibling !== this.older) this.older.before(this.spaceHolder);
      s.classList.toggle("cj-preview", this.collapsed);
      s.classList.toggle("cj-hover-rows", this.settings.hoverRows);
      s.classList.toggle("cj-hide-backlinks", !this.settings.backlinks);
      s.classList.toggle("cj-today", this.settings.upcoming && pivot === this.today);
      if (this.dateCursor?.header === this.fold && !this.upcomingVisible()) this.clearDateCursor();
      this.sizeViewport();
      if (anchor && y !== void 0) {
        s.scrollTop += anchor.node.getBoundingClientRect().top - (anchor === previous ? y : this.edge());
      }
      this.schedulePreviews();
    }
    // Position is local reading history. Keep it out of synced preferences,
    // and never let it override a different date opened via the calendar.
    remember() {
      if (!this.settings.remember || !this.ready || !this.days.length) return;
      const entry = this.current();
      const offset = entry.node.getBoundingClientRect().top - this.edge();
      try {
        localStorage.setItem(this.positionKey, JSON.stringify({ page: this.record.guid, key: entry.key, offset, collapsed: this.collapsed }));
      } catch {
      }
    }
    readPosition() {
      if (!this.settings.remember) return;
      try {
        const saved = JSON.parse(localStorage.getItem(this.positionKey) || "null");
        if (saved?.page !== this.record.guid || !Number.isFinite(saved.offset) || !Number.isInteger(saved.key)) return;
        if (dayNumber(dateFromKey(saved.key)) !== saved.key) return;
        return { key: Number(saved.key), offset: Number(saved.offset), collapsed: saved.collapsed === true };
      } catch {
        return;
      }
    }
    /** @param {number} key */
    includeDate(key) {
      const date = this.record.getJournalDetails()?.date;
      if (!date) return;
      const target = dateFromKey(key);
      const gap = Math.round((target.getTime() - date.getTime()) / 864e5);
      const distance = Math.abs(gap);
      if (distance > 730) return;
      if (gap > 0 !== this.settings.oldestFirst) this.above = Math.max(this.above, distance + batch);
      else this.below = Math.max(this.below, distance + batch);
    }
    atToday() {
      const entry = this.current();
      return entry === this.find(this.record) && entry.key === dayNumber(/* @__PURE__ */ new Date()) && Math.abs(entry.node.getBoundingClientRect().top - this.edge()) < 2;
    }
    /** @param {'previous'|'next'|'today'} action */
    jump(action) {
      this.interacted = true;
      const today = dayNumber(/* @__PURE__ */ new Date());
      if (action === "today" && this.settings.showToday && !this.days.some((d) => d.key === today)) {
        this.includeDate(today);
        this.layout();
      }
      const current = this.current();
      const step = (action === "previous" ? 1 : -1) * (this.settings.oldestFirst ? -1 : 1);
      const target = action === "today" ? this.days.find((d) => d.key === today) : this.days[this.days.indexOf(current) + step];
      const move = (
        /** @type {import('./navigation.js').Move} */
        { step: -1, x: Infinity }
      );
      if (!target) {
        if (action === "today") {
          const date = /* @__PURE__ */ new Date();
          this.navigate({ date, guid: this.records.get(today)?.guid, move });
        }
        return;
      }
      this.release();
      this.scroller.scrollTop += target.node.getBoundingClientRect().top - this.edge();
      if (action === "today") {
        this.open(target, { move });
        return;
      }
      this.fill();
    }
    /** @param {MouseEvent} event */
    toolbar = /* @__PURE__ */ __name((event) => {
      if (!(event.target instanceof Element) || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (this.foldTarget(event.target)) {
        event.preventDefault();
        event.stopPropagation();
        this.setFolded(!this.folded);
        return;
      }
      const action = event.target.closest(".panel-plugin-bar button")?.getAttribute("data-action");
      const command = action === "plugin.journal_previous_day" ? "previous" : action === "plugin.journal_next_day" ? "next" : action === "plugin.journal_today" ? "today" : null;
      if (!command) return;
      event.preventDefault();
      event.stopPropagation();
      this.jump(command);
    }, "toolbar");
    attachLabel() {
      const s = this.scroller;
      const tabs2 = (
        /** @type {HTMLElement|null} */
        s.querySelector(":scope > .panel-bar > .panel-bar--tabsbar")
      );
      if (this.tabs !== tabs2) {
        if (this.tabs) this.resize.unobserve(this.tabs);
        this.tabs = tabs2;
        if (tabs2) this.resize.observe(tabs2);
      }
      const row = s.querySelector(".panel-heading-title-row");
      if (row && this.label.parentElement !== row) row.append(this.label);
    }
    // Thymer may build or replace the query heading after the editor mounts.
    // Watch only the direct containers, never the results or journal lines.
    attachFold() {
      this.foldObserver.disconnect();
      if (this.closed) return;
      const content = this.editor.querySelector(".content-container");
      const upcoming = this.editor.querySelector(".upcoming-container");
      const heading = upcoming?.querySelector(".journal-query-options");
      if (heading && this.fold.parentElement !== heading) heading.prepend(this.fold);
      if (!heading && this.dateCursor?.header === this.fold) this.clearDateCursor();
      this.updateFold();
      for (const node of [content || this.editor, upcoming, heading]) {
        if (node) this.foldObserver.observe(node, { childList: true });
      }
    }
    upcomingVisible() {
      return !this.collapsed && this.settings.upcoming && this.fold.isConnected && !!this.fold.getClientRects().length;
    }
    /** @param {Element} target */
    foldTarget(target) {
      const heading = target.closest(".upcoming-container .journal-query-options");
      if (!heading || heading !== this.fold.parentElement) return false;
      const control = target.closest('a, button, input, select, [role="button"], [data-action]');
      return !control || control === this.fold;
    }
    /** @param {MouseEvent} event */
    foldPress = /* @__PURE__ */ __name((event) => {
      if (event.button || !(event.target instanceof Element) || !this.foldTarget(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
    }, "foldPress");
    /** @param {boolean} folded */
    setFolded(folded) {
      const entry = this.find(this.record);
      if (!entry || !this.upcomingVisible()) return;
      const x = this.dateCursor?.x ?? this.fold.getBoundingClientRect().left;
      this.folded = folded;
      this.updateFold();
      this.focusDate(entry, x, this.fold);
    }
    updateFold() {
      this.fold.setAttribute("aria-expanded", String(!this.folded));
      this.fold.classList.toggle("ti-chevron-right", this.folded);
      this.fold.classList.toggle("ti-chevron-down", !this.folded);
    }
    // Tabs can disappear on mobile. Recalculate space for the last day
    // when rotating the device or resizing the editor with the keyboard.
    sizeViewport() {
      const s = this.scroller;
      const bounds = s.getBoundingClientRect();
      const tabs2 = this.tabs;
      const height = tabs2?.offsetHeight ?? 0;
      const title = tabs2?.querySelector(".panel-tab--title-wrapper")?.getBoundingClientRect();
      const icons = tabs2?.querySelector(".panel-bar--icons")?.getBoundingClientRect();
      s.classList.toggle("cj-tabs", height > 0);
      s.style.setProperty("--cj-tabs-height", height + "px");
      s.style.setProperty("--cj-start", (title?.width ? Math.max(0, title.left - bounds.left) : 12) + "px");
      s.style.setProperty("--cj-end", (icons?.width ? Math.max(0, bounds.right - icons.left) : 12) + "px");
      const inset = this.edge() - bounds.top;
      s.style.setProperty("--cj-inset", inset + "px");
      const end = this.days[this.days.length - 1]?.space;
      if (end) end.style.maxHeight = this.moreBelow ? "" : Math.max(0, Math.floor((s.clientHeight - inset) / 3)) + "px";
    }
    edge() {
      const bar = this.scroller.querySelector(":scope > .panel-bar > .panel-plugin-bar");
      return bar?.getBoundingClientRect().bottom ?? this.scroller.getBoundingClientRect().top;
    }
    current() {
      const index = readingIndex(this.days.length, (i) => this.days[i].node.getBoundingClientRect().top, this.edge());
      return this.days[index];
    }
    /** @param {Entry} entry */
    destination(entry) {
      return { date: entry.date, guid: this.records.get(entry.key)?.guid };
    }
    /** @param {1|-1} step @param {{entry:Entry, x:number}} [boundary] */
    crossDay(step, boundary) {
      if (!this.ready) return false;
      const focus = document.activeElement;
      const header = isKeyboardSink(focus) || focus === document.body ? this.dateCursor?.header : focus;
      const onFold = !boundary && header === this.fold;
      const focused = boundary ? void 0 : onFold ? this.find(this.record) : this.days.find((d) => d.header === header);
      if (!boundary && !this.editing && !focused) return false;
      const active = boundary?.entry || focused || this.find(this.record);
      const x = boundary?.x ?? (focused ? this.dateCursor?.x ?? focused.header.getBoundingClientRect().left : exitColumn(this.editor, step));
      if (x === void 0 || !active) return false;
      if (active.key === this.today && this.upcomingVisible()) {
        if (onFold && step < 0) {
          this.focusDate(active, x);
          return true;
        }
        if (!onFold && (focused ? step > 0 : step < 0)) {
          this.focusDate(active, x, this.fold);
          return true;
        }
      }
      const next = /* @__PURE__ */ __name(() => adjacentStop(active, this.days, !!focused, step, ({ key, rows }) => {
        const written = this.records.has(key) && !this.empty.has(key) && !this.referenceDays.has(key);
        return !rows.hidden && !this.noCaret.has(key) && (this.expansion.get(key) || written);
      }), "next");
      let target = next();
      if (!target && (step < 0 ? this.moreAbove : this.moreBelow)) {
        if (step < 0) this.above += batch;
        else this.below += batch;
        this.layout();
        target = next();
      }
      if (!target) return false;
      if (target.title) this.focusDate(target.entry, x);
      else this.open(target.entry, { move: { step, x } });
      return true;
    }
    // Keep the title as the keyboard stop without creating a blank page.
    // Once Thymer owns focus, moving it to a button would discard its
    // virtual input and force another click to return to the same line.
    /** @param {Entry} entry @param {number} x @param {HTMLElement} [header] */
    focusDate(entry, x, header = entry.header) {
      this.clearDateCursor();
      this.release();
      this.interacted = true;
      this.scroller.classList.add("cj-on-title");
      const input = header.ownerDocument?.activeElement;
      const sink = input && isKeyboardSink(input) ? input : void 0;
      if (sink) sink.addEventListener("blur", this.leaveTitle);
      else header.focus({ preventScroll: true });
      this.dateCursor = { entry, header, x, sink };
      header.classList.add("cj-date-cursor");
      header.onblur = (event) => {
        if (!isKeyboardSink(event.relatedTarget)) this.clearDateCursor();
      };
      const rect = header.getBoundingClientRect();
      this.scroller.scrollTop += Math.min(0, rect.top - this.edge() - 8) || Math.max(0, rect.bottom + 8 - this.scroller.getBoundingClientRect().bottom);
      this.fill();
    }
    leaveTitle = /* @__PURE__ */ __name(() => this.clearDateCursor(), "leaveTitle");
    // In a background window activeElement changes without a blur event.
    // Clear the old marker explicitly before moving or reopening the editor.
    clearDateCursor() {
      if (!this.dateCursor) return;
      this.scroller.classList.remove("cj-on-title");
      const { header, sink } = this.dateCursor;
      sink?.removeEventListener("blur", this.leaveTitle);
      header.onblur = null;
      header.classList.remove("cj-date-cursor");
      this.dateCursor = void 0;
    }
    /** A visible preview is already open for the title-only collapse option.
     * @param {number} key */
    isExpanded(key) {
      return this.expansion.get(key) ?? (this.settings.compactCollapsed && this.records.has(key) && !this.empty.has(key));
    }
    /** @param {Entry} entry @param {number} count */
    setBacklinks(entry, count) {
      if (entry.refCount === count) return;
      entry.refCount = count;
      if (!count) {
        entry.footer?.remove();
        entry.footer = void 0;
        return;
      }
      const label = count === 1 ? "1 backlink" : count + " backlinks";
      const button = h("button", {
        type: "button",
        class: "lineitem-backlink-pill references-toggle button-none tooltip",
        "aria-label": label,
        "data-tooltip": label,
        "data-backlink-count": count,
        onClick: /* @__PURE__ */ __name(() => this.open(entry, { backlinksY: button.getBoundingClientRect().top }), "onClick")
      }, h("span", null, String(count)));
      const footer = h(
        "div",
        { class: "backrefs-footer cj-backlinks" },
        h("div", { class: "references-header flex-vcenter" }, button)
      );
      entry.footer?.replaceWith(footer);
      entry.footer = footer;
    }
    /** @param {Entry} entry */
    rememberEditor(entry) {
      const list = this.editor.querySelector(".content-container > listview-editor > .listview-items");
      if (!list?.firstElementChild) return false;
      let changed = false;
      const own = ":is(:scope, .block-content) > .listitem[data-guid] > ";
      for (const arrow of list.querySelectorAll(own + ".line-fold-chevron")) {
        if (arrow.closest("listview-editor") !== list.parentElement) continue;
        const guid = arrow.parentElement?.getAttribute("data-guid");
        const open = !arrow.parentElement?.classList.contains("listitem-folded") && !arrow.classList.contains("ti-chevron-right");
        if (!guid || this.branches.has(guid) === open) continue;
        if (open) this.branches.add(guid);
        else this.branches.delete(guid);
        changed = true;
      }
      const stamps = /* @__PURE__ */ new Map();
      for (const tag of list.querySelectorAll(own + ".line-div > .lineitem-datetime")) {
        if (tag.closest("listview-editor") !== list.parentElement) continue;
        const guid = tag.parentElement?.parentElement?.getAttribute("data-guid");
        if (!guid) continue;
        const labels2 = stamps.get(guid) || [];
        const previous = entry.stamps?.get(guid)?.[labels2.length];
        const overdue = tag.classList.contains("overdue");
        if (previous?.label !== tag.textContent || previous?.overdue !== overdue) changed = true;
        labels2.push({ label: tag.textContent || "", overdue });
        stamps.set(guid, labels2);
      }
      if (entry.stamps && entry.stamps.size !== stamps.size) changed = true;
      entry.stamps = stamps;
      const counts = /* @__PURE__ */ new Map();
      for (const tag of list.querySelectorAll(own + ".line-div > .lineitem-backlink-pill")) {
        if (tag.closest("listview-editor") !== list.parentElement) continue;
        const guid = tag.parentElement?.parentElement?.getAttribute("data-guid");
        const count = tag.textContent?.trim();
        if (!guid || !count) continue;
        counts.set(guid, count);
        if (entry.lineCounts?.get(guid) !== count) changed = true;
      }
      if (entry.lineCounts && entry.lineCounts.size !== counts.size) changed = true;
      entry.lineCounts = counts;
      for (const tag of list.querySelectorAll(".lineitem-ref-title[data-guid], .listitem-ref > .line-div > .lineitem-lineref[data-guid]")) {
        if (tag.closest("listview-editor") !== list.parentElement) continue;
        const guid = tag.getAttribute("data-guid");
        const label = (tag.matches(".lineitem-ref-title") ? tag : tag.parentElement)?.textContent?.trim();
        if (!guid || !label || label === "[Title missing]" || entry.refLabels?.get(guid) === label) continue;
        (entry.refLabels ??= /* @__PURE__ */ new Map()).set(guid, label);
        changed = true;
      }
      if (changed && entry.loaded) this.invalidate(entry);
      return true;
    }
    /** @param {Entry} entry */
    rememberFooter(entry) {
      if (!this.settings.backlinks) return;
      const button = this.editor.querySelector(backlinkSelector);
      if (!button) {
        if (this.editor.querySelector(":scope > .backrefs-footer:empty:not(.references-summary-pending)")) {
          this.nativeCounts.delete(entry.key);
        }
        return;
      }
      const count = Number(button?.getAttribute("data-backlink-count") || button?.querySelector(".id--references-count")?.textContent);
      if (!Number.isInteger(count) || count < 1) return;
      if (entry.refCount !== count) this.nativeCounts.set(entry.key, count);
      if (this.empty.delete(entry.key)) this.referenceDays.add(entry.key);
      this.setBacklinks(entry, count);
      if (entry.footer && !entry.footer.parentElement) entry.rows.append(entry.footer);
    }
    /** @param {Entry} entry @param {boolean} [keepTitle] */
    toggle(entry, keepTitle = false) {
      if (this.switching) return this.open(entry);
      const cursor = this.dateCursor?.entry === entry ? this.dateCursor : void 0;
      const expanded = this.isExpanded(entry.key);
      if (!expanded && !keepTitle) {
        const blank = !this.records.has(entry.key) || this.empty.has(entry.key) || this.referenceDays.has(entry.key);
        const place = (cursor || blank) && !this.noCaret.has(entry.key);
        this.open(entry, place ? { move: { step: 1, x: cursor?.x ?? entry.header.getBoundingClientRect().left } } : void 0);
        return;
      }
      const anchor = !keepTitle && entry.header.getBoundingClientRect().top < this.edge() ? this.current() : entry;
      const y = anchor.header.getBoundingClientRect().top;
      this.expansion.set(entry.key, !expanded);
      if (expanded && entry === this.find(this.record) && !this.collapsed) {
        this.rememberEditor(entry);
        this.rememberFooter(entry);
        this.collapsed = true;
      }
      this.interacted = true;
      this.release();
      this.layout(false);
      this.scroller.scrollTop += anchor.header.getBoundingClientRect().top - y;
      if (anchor === entry) this.focusDate(entry, cursor?.x ?? entry.header.getBoundingClientRect().left);
      else this.fill();
    }
    /** @param {Entry} entry */
    writingButton(entry) {
      return h("button", {
        class: "cj-write",
        type: "button",
        "aria-label": "Write on " + entry.header.textContent,
        onClick: /* @__PURE__ */ __name((e) => this.writeBelow(entry, e), "onClick")
      });
    }
    /** @param {Entry} entry @param {MouseEvent} event */
    writeBelow(entry, event) {
      if (event.detail > 1 || this.closed || !entry.node.isConnected) return;
      if (this.writing && dayNumber(this.writing.date) === entry.key) return;
      this.open(entry, { write: true });
    }
    /** @param {Entry} entry @param {Pick<Destination,'line'|'x'|'dy'|'y'|'move'|'backlinksY'|'lineBacklinks'|'write'>} [point] */
    open(entry, point) {
      if (this.pin) {
        const previous2 = this.scroller.scrollTop;
        this.restorePin();
        if (point?.y !== void 0) point.y -= this.scroller.scrollTop - previous2;
      }
      const fromTitle = !!this.dateCursor;
      this.clearDateCursor();
      if (document.activeElement === this.fold) this.fold.blur();
      const dest = { ...this.destination(entry), titleY: entry.header.getBoundingClientRect().top, ...point };
      if (this.switching) {
        this.queued = dest;
        this.writing = dest.write ? dest : void 0;
        this.pin = { node: entry.header, top: dest.titleY };
        return;
      }
      const switching = dest.guid !== this.record.guid;
      if (fromTitle && !switching && !this.collapsed && dest.move && resumeCaret(this.editor, dest.move)) {
        this.release();
        revealCaret(this.editor, this.scroller, this.edge());
        this.fill();
        return;
      }
      const previous = switching && !this.collapsed && this.find(this.record);
      if (previous) {
        this.rememberEditor(previous);
        this.rememberFooter(previous);
      }
      this.interacted = true;
      this.collapsed = switching;
      if (!switching) this.expansion.set(entry.key, true);
      this.layout(false);
      if (switching) {
        this.release();
        this.switching = dest;
        if (dest.write) this.writing = dest;
        this.pin = { node: entry.header, top: dest.titleY };
        this.restorePin();
        this.navigate(dest);
        return;
      }
      this.align(entry, dest);
      this.fill();
    }
    /** @param {Event} [event] */
    release = /* @__PURE__ */ __name((event) => {
      if (event?.type === "pointerdown" && !event.isTrusted && this.scroller.classList.contains("cj-placing")) return;
      if (event?.type === "pointerdown" && event.target instanceof Element && event.target.closest(".cj-days")) return;
      if (event?.type === "pointerdown") this.clearDateCursor();
      if (event) this.interacted = true;
      this.landing = void 0;
      this.writing = void 0;
      this.pin = void 0;
      this.followUntil = 0;
      window.cancelAnimationFrame(this.cursorFrame);
      this.scroller.classList.remove("cj-opening", "cj-placing");
    }, "release");
    // A panel change can reset scrollTop between layout and the next frame.
    // Correct it before the viewport calculation can evict the visible days.
    restorePin() {
      if (!this.pin?.node.isConnected) return;
      const delta = this.pin.node.getBoundingClientRect().top - this.pin.top;
      if (Math.abs(delta) > 0.5) this.scroller.scrollTop += delta;
    }
    // Thymer resets its thumb on navigation and measures the editor before
    // the surrounding days load. Paint the same native thumb from the full
    // scroll range, leaving pointer handling and dragging to Thymer.
    syncThumb() {
      const s = this.scroller;
      if (this.switching || this.pin) return;
      if (!this.rail?.isConnected) {
        this.rail = s.parentElement?.querySelector(":scope > .vscrollbar") ?? null;
      }
      const rail = this.rail;
      if (!rail) return;
      const length = rail.clientHeight;
      const total = s.scrollHeight;
      if (!length || !total) return;
      const scale = length / total;
      const top = Math.max(0, Math.min(s.scrollTop, total - s.clientHeight));
      rail.style.setProperty("--cj-thumb-y", top * scale + "px");
      rail.style.setProperty("--cj-thumb-height", s.clientHeight * scale + "px");
      if (!rail.classList.contains("cj-journal-scroll")) rail.classList.add("cj-journal-scroll");
    }
    /** Only an explicit click on the writing space may add a line.
     * @param {Destination} request */
    async appendLine(request) {
      const record = this.record;
      const items = await record.getLineItems(false);
      if (this.writing !== request || this.closed || record !== this.record || !this.editor.isConnected) return;
      const tail = writingTail(this.editor);
      if (!tail || tail.blank) return;
      let last;
      for (let i = items.length - 1; i >= 0; i--) {
        if (!items[i].parent_guid || items[i].parent_guid === record.guid) {
          last = items[i];
          break;
        }
      }
      if (!last) throw new Error("No insertion point");
      if (last.guid !== tail.guid && last.type === "text" && !last.segments.length && !last.props?.itemref) return last.guid;
      const line = await record.createLineItem(null, last, "text", [], null);
      if (!line) throw new Error("Could not append a line");
      return line.guid;
    }
    // Thymer can restore its own scroll position after navigation. Anchor the
    // header immediately, then the clicked line when the real glyphs arrive.
    /** @param {Entry} active @param {Destination} [dest] */
    align(active, dest) {
      this.release();
      this.landing = dest?.move;
      if (dest?.write) this.writing = dest;
      if (dest?.move || dest?.write || dest?.line && !dest.lineBacklinks) this.scroller.classList.add("cj-placing");
      let adding = false;
      let added;
      const start = performance.now();
      let titleY = dest?.titleY;
      const previews = active.rows.querySelectorAll(".cj-image img").length;
      const imagesExpected = !dest?.line && !!active.rows.querySelector(".cj-image");
      const expectFooter = this.settings.backlinks && !!active.footer && dest?.backlinksY !== void 0;
      let waiting = !this.collapsed && dest?.titleY !== void 0 && (expectFooter || imagesExpected);
      let captured = false;
      let placed = false;
      const adjust = /* @__PURE__ */ __name(() => {
        this.pin = void 0;
        const elapsed = performance.now() - start;
        if (this.closed || !this.editor.isConnected) return this.release();
        if (elapsed > (this.writing ? 2e3 : 600)) {
          if (this.writing) this.warn("Could not focus the writing line");
          return this.release();
        }
        if (waiting) {
          const images = imagesExpected ? this.editor.querySelectorAll(".content-container > listview-editor .listitem-image") : [];
          const ready = [...images].filter((row2) => {
            const img = row2.querySelector("img");
            return img?.complete && img.naturalWidth && img.getBoundingClientRect().height;
          });
          const pendingImage = previews ? ready.length < previews : imagesExpected && elapsed < 150 && (!images.length || [...images].some((img) => !img.getBoundingClientRect().height));
          waiting = elapsed < (dest?.write ? 150 : 500) && (pendingImage || expectFooter && !this.editor.querySelector(backlinkSelector));
          this.scroller.classList.toggle("cj-opening", waiting);
        }
        if (!captured && !waiting && !this.collapsed) captured = this.rememberEditor(active);
        const row = !waiting && dest?.line && this.editor.querySelector('.content-container > listview-editor .listitem[data-guid="' + CSS.escape(dest.line) + '"]');
        const rect = row ? row.getBoundingClientRect() : null;
        const delta = rect?.height && dest?.y !== void 0 ? rect.top - dest.y : titleY !== void 0 ? active.header.getBoundingClientRect().top - titleY : active.node.getBoundingClientRect().top - this.edge();
        if (Math.abs(delta) > 0.5) this.scroller.scrollTop += delta;
        if (dest?.write && this.writing === dest && !waiting) {
          const tail = writingTail(this.editor);
          if (tail?.blank && (!added || added === tail.guid)) {
            if (enterDay(this.editor, this.scroller, this.edge(), { step: -1, x: 0 })) {
              this.writing = void 0;
              placed = true;
              titleY = active.header.getBoundingClientRect().top;
            }
          } else if (tail && !adding) {
            adding = true;
            void this.appendLine(dest).then((guid) => {
              added = guid;
            }).catch(() => {
              if (this.writing !== dest) return;
              this.release();
              this.warn("Could not add a writing line");
            });
          }
        }
        if (rect?.height && dest?.line && !placed) {
          if (dest.lineBacklinks && row) {
            const badge = (
              /** @type {HTMLElement|null} */
              row.querySelector(":scope > .line-div > .lineitem-backlink-pill")
            );
            if (badge) {
              badge.click();
              return;
            }
          } else if (row) placed = enterLine(row, dest.x, dest.dy);
        }
        if (!waiting && !placed && dest?.move && enterDay(this.editor, this.scroller, this.edge(), dest.move)) {
          placed = true;
          this.landing = void 0;
          titleY = active.header.getBoundingClientRect().top;
          const step = dest.move.again;
          if (step && this.crossDay(step, { entry: active, x: dest.move.x })) return;
        }
        if (!waiting && !placed && dest?.backlinksY !== void 0) {
          const button = (
            /** @type {HTMLElement|null} */
            this.editor.querySelector(backlinkSelector)
          );
          if (button?.getClientRects().length) {
            placed = true;
            this.scroller.scrollTop += button.getBoundingClientRect().top - dest.backlinksY;
            if (!button.closest(".backrefs-expanded") && button.getAttribute("aria-expanded") !== "true") button.click();
            return;
          }
          this.warn("Backlinks are unavailable for this day");
        }
        const settling = placed && dest?.line && row && !row.classList.contains("listitem-with-caret");
        if (placed && !settling) this.scroller.classList.remove("cj-placing");
        if (placed && (dest?.move || dest?.write)) {
          this.followUntil = start + 2e3;
          revealCaret(this.editor, this.scroller, this.edge());
          titleY = active.header.getBoundingClientRect().top;
        }
        if (this.writing || waiting || elapsed < (settling || (dest?.line || dest?.move) && !placed ? 500 : 100)) {
          if (titleY !== void 0) this.pin = { node: active.header, top: active.header.getBoundingClientRect().top };
          this.cursorFrame = window.requestAnimationFrame(adjust);
        } else {
          this.pin = void 0;
          this.landing = void 0;
          this.scroller.classList.remove("cj-placing");
          this.syncThumb();
        }
      }, "adjust");
      adjust();
    }
    fill = /* @__PURE__ */ __name(() => {
      this.restorePin();
      if (this.closed || this.switching || !this.scroller.isConnected || !this.days.length) return;
      const s = this.scroller;
      const top = this.moreAbove && s.scrollTop < nearEdge;
      const bottom = this.moreBelow && s.scrollHeight - s.clientHeight - s.scrollTop < nearEdge;
      if (top || bottom || dayNumber(/* @__PURE__ */ new Date()) !== this.today) {
        if (top) this.above += batch;
        if (bottom) this.below += batch;
        if (!top && bottom) this.above = Math.min(this.above, 2 * batch);
        if (!bottom && top) this.below = Math.min(this.below, 2 * batch);
        this.layout();
      }
      this.updateLabel();
      this.syncThumb();
      this.schedulePreviews();
      window.clearTimeout(this.saveTimer);
      this.saveTimer = window.setTimeout(() => {
        this.updateLabel(true);
        this.remember();
      }, 180);
    }, "fill");
    visibility = /* @__PURE__ */ __name(() => {
      if (this.scroller.ownerDocument.hidden) {
        window.cancelAnimationFrame(this.previewFrame);
        this.previewFrame = 0;
        for (const entry of this.loading) this.invalidate(entry);
      } else this.schedulePreviews();
    }, "visibility");
    schedulePreviews() {
      if (!this.ready || this.closed || this.previewFrame || this.scroller.ownerDocument.hidden) return;
      this.previewFrame = window.requestAnimationFrame(() => {
        this.previewFrame = 0;
        this.updatePreviews();
      });
    }
    // Keep the date headings available for navigation. Only read the
    // bodies around the viewport, and reconsider priorities as they move.
    updatePreviews() {
      const s = this.scroller;
      if (this.closed || s.ownerDocument.hidden || !s.isConnected || !this.days.length) return;
      this.restorePin();
      if (this.switching) return;
      const next = /* @__PURE__ */ new Set();
      const bounds = s.getBoundingClientRect();
      if (bounds.height && bounds.width) {
        const at = /* @__PURE__ */ __name((y) => readingIndex(
          this.days.length,
          (i) => this.days[i].node.getBoundingClientRect().top,
          y
        ), "at");
        const first = at(this.edge());
        const last = at(bounds.bottom + previewMargin);
        const start = at(bounds.top - previewMargin);
        for (let i = first; i <= last; i++) next.add(this.days[i]);
        for (let i = first - 1; i >= start; i--) next.add(this.days[i]);
      }
      this.retainPreviews(next, bounds);
      for (const entry of next) {
        if (entry.loaded && entry.parts) this.showParts(entry, entry.parts, bounds);
        if (entry.loaded && entry.columnParts) {
          for (const parts of entry.columnParts) {
            if (!parts[0].node.isConnected) entry.columnParts.delete(parts);
            else this.showParts(entry, parts, bounds);
          }
        }
        if (this.loading.size >= concurrentDays || entry.loaded || this.loading.has(entry)) continue;
        if (!this.records.has(entry.key) || entry.rows.hidden && this.settings.compactCollapsed && this.expansion.get(entry.key) === false) continue;
        void this.loadPreview(entry);
      }
    }
    // Keep recently seen DOM in place without widening the loading window.
    // Newest first, so the oldest days give way when the budget fills.
    /** @param {Set<Entry>} next @param {DOMRect} bounds */
    retainPreviews(next, bounds) {
      const small = bounds.width < 700;
      let pixels = bounds.height * (small ? 4 : 8);
      let bytes = (small ? 12 : 40) * 1024 * 1024;
      const recent = new Set(next);
      for (const entry of this.nearby) {
        if (next.has(entry)) {
          entry.retained = void 0;
          continue;
        }
        if (entry.loaded && !entry.parts && !entry.columnParts && !this.loading.has(entry) && pixels > 0) {
          const cost = entry.retained ??= {
            height: Math.max(96, entry.node.getBoundingClientRect().height),
            bytes: this.images.retainedBytes(entry.rows)
          };
          if (cost.height <= pixels && cost.bytes <= bytes) {
            pixels -= cost.height;
            bytes -= cost.bytes;
            recent.add(entry);
            continue;
          }
        }
        entry.retained = void 0;
        entry.revision++;
        this.recycle(entry.rows);
        entry.parts = void 0;
        entry.columnParts = void 0;
        entry.stamps = void 0;
        entry.lineCounts = void 0;
        entry.refLabels = void 0;
        entry.loaded = false;
        entry.footer = void 0;
        entry.refCount = void 0;
        entry.sources = void 0;
        entry.targets = void 0;
      }
      this.nearby = recent;
    }
    /** @param {HTMLElement} node */
    recycle(node) {
      if (!node.firstChild) return;
      const height = node.getBoundingClientRect().height;
      if (height) node.style.height = height + "px";
      this.images.forget(node);
      node.replaceChildren();
    }
    // A single open branch can occupy hundreds of screens. Reserve its
    // full extent and mount only the spans of lines around the viewport.
    /** @param {Entry} entry @param {Part[]} parts @param {DOMRect} bounds @param {LineTargets} [targets] */
    showParts(entry, parts, bounds, targets) {
      if (!entry.rows.getClientRects().length) return;
      const at = /* @__PURE__ */ __name((y) => readingIndex(parts.length, (i) => parts[i].node.getBoundingClientRect().top, y), "at");
      const first = at(bounds.top - previewMargin);
      const last = at(bounds.bottom + previewMargin);
      for (const [i, { node, lines }] of parts.entries()) {
        if (i < first || i > last) {
          if (node.firstChild && (i < first - 1 || i > last + 1 || node.querySelector(".cj-image"))) this.recycle(node);
        } else if (!node.firstChild) {
          const before = node.getBoundingClientRect();
          node.style.height = "";
          node.replaceChildren(...lines.map((item) => this.previewRow(entry, item, entry.parts !== parts)));
          const after = node.getBoundingClientRect();
          if (after.height) entry.partHeights?.set(lines[0].line.guid, after.height);
          if (before.bottom <= this.edge()) this.scroller.scrollTop += after.bottom - before.bottom;
          void this.resolveLinks(entry, entry.revision, node, targets);
        }
      }
    }
    /** @param {Entry} entry */
    async loadPreview(entry) {
      this.loading.add(entry);
      try {
        await this.populate(entry);
      } finally {
        this.loading.delete(entry);
        this.schedulePreviews();
      }
    }
    /** @param {Entry} entry */
    invalidate(entry) {
      entry.revision++;
      entry.loaded = false;
      if (this.nearby.has(entry)) this.schedulePreviews();
    }
    updateLabel(settled = false) {
      if (this.closed || !this.days.length || !this.scroller.isConnected) return;
      const width = this.scroller.clientWidth;
      if (!width) return;
      const prior = this.reading;
      const edge = this.edge();
      if (prior && prior.width !== width && prior.node.isConnected) {
        this.scroller.scrollTop += prior.node.getBoundingClientRect().top - edge - prior.offset;
      }
      const entry = this.current();
      this.reading = { width, node: entry.node, offset: entry.node.getBoundingClientRect().top - edge };
      const key = String(entry.key);
      const pastHeading = entry.header.getBoundingClientRect().bottom <= edge;
      if (!this.label.hidden && (!pastHeading || this.label.dataset.cjDate !== key)) this.label.hidden = true;
      if (settled && pastHeading && this.label.hidden) {
        this.label.dataset.cjDate = key;
        this.label.textContent = shortDate.format(entry.date);
        this.label.hidden = false;
      }
    }
    /** @param {Date} date @returns {Entry} */
    section(date) {
      const key = dayNumber(date);
      const node = h("section", { class: "layout-margin cj-day", dataset: { cjDate: key } });
      const rows = h("div", { class: "cj-rows " + INLINE_PREVIEW_CLASS });
      const entry = { date, key, node, rows, header: h("button", { type: "button", class: "cj-day-title" }), revision: 0 };
      const title = dateFormat.format(date).replace(/\s+(\S+)$/, "\xA0$1");
      entry.header.append(h("span", null, title));
      entry.header.onclick = () => this.toggle(entry);
      node.addEventListener("click", (e) => this.clickContent(entry, e));
      node.append(entry.header, rows);
      return entry;
    }
    /** @param {Entry} entry @param {MouseEvent} event @param {EventTarget|null} [target] */
    clickContent(entry, event, target = event.target) {
      if (!(target instanceof Element) || event.defaultPrevented || this.closed || !entry.node.isConnected || target.closest('button:not(.cj-text), label, input, a[href], [role="link"], [data-cj-marker]')) return;
      if (target === entry.node) {
        if (event.clientY >= entry.header.getBoundingClientRect().bottom) {
          this.open(entry, { move: { step: 1, x: event.clientX } });
        }
        return;
      }
      if (!entry.rows.contains(target)) return;
      if (target.closest(".cj-backlinks")) return this.writeBelow(entry, event);
      let row = target.closest(".cj-line");
      if (!row) {
        const area = target.closest(".cj-column, .cj-part") ?? entry.rows;
        row = [...area.querySelectorAll(".cj-line")].find((line2) => {
          const box = line2.getBoundingClientRect();
          return event.clientY >= box.top && event.clientY < box.bottom;
        }) ?? null;
      }
      const line = row?.getAttribute("data-cj-line");
      const content = row?.querySelector(".cj-text-content");
      if (!line || !content) return this.open(entry, { move: { step: 1, x: event.clientX } });
      const y = content.getBoundingClientRect().top;
      const pointer = event.detail || event.type === "pointerdown";
      this.open(entry, { line, y, x: pointer ? event.clientX : Infinity, dy: pointer ? event.clientY - y : Infinity });
    }
    /** Derive the heading and body together, including after delayed edits.
     * @param {Entry} entry */
    syncDay(entry) {
      const { key, header, node } = entry;
      const blank = !this.records.has(key) || this.empty.has(key);
      const expanded = this.expansion.get(key);
      const linksOnly = !blank && this.settings.backlinks && this.referenceDays.has(key);
      const collapsed = !blank && this.settings.compactCollapsed && expanded === false;
      const compact = collapsed || (blank || linksOnly) && this.settings.compact && !expanded && (key !== this.today || expanded === false);
      const inline = linksOnly && compact && !collapsed;
      header.setAttribute("aria-expanded", String(this.isExpanded(key)));
      for (const level of dayHeadingLevels) {
        header.classList.toggle("heading-h" + level, !compact && this.settings.dayHeading === level);
      }
      node.classList.toggle("cj-compact", compact);
      node.classList.toggle("cj-links-only", inline);
      entry.rows.hidden = compact && !inline;
      if (!blank && !linksOnly) return;
      if (!expanded) {
        entry.rows.querySelector(".cj-blank-line")?.remove();
      } else if (!entry.rows.querySelector(".cj-blank-line")) {
        entry.rows.prepend(h("button", {
          type: "button",
          class: "cj-blank-line",
          "aria-label": entry.header.textContent,
          onClick: /* @__PURE__ */ __name(() => this.open(entry, { move: { step: 1, x: entry.header.getBoundingClientRect().left } }), "onClick")
        }));
      }
    }
    /** @param {string} guid */
    refresh(guid) {
      const record = this.plugin.data.getRecord(guid);
      const details = record?.getJournalDetails();
      if (!record || !details || details.userGuid !== this.userGuid) return;
      const key = dayNumber(details.date);
      const known = this.records.has(key) && !this.empty.has(key);
      this.records.set(key, record);
      const entry = this.days.find((d) => d.key === key);
      if (entry) {
        entry.stamps = void 0;
        entry.lineCounts = void 0;
        entry.refLabels = void 0;
        this.invalidate(entry);
      } else if (!known) {
        this.empty.delete(key);
        this.referenceDays.delete(key);
        this.noCaret.delete(key);
        this.layout();
        this.fill();
      }
    }
    // Source lines can change in another panel. Only re-read the dates
    // the line pointed to before the edit or points to now.
    /** @param {string} source @param {PluginLineItemSegment[]} segments */
    refreshLinks(source, segments) {
      const targets = /* @__PURE__ */ new Set();
      for (const seg of this.settings.backlinks ? segments : []) {
        if (seg.type !== "ref") continue;
        const guid = typeof seg.text === "string" ? seg.text : seg.text?.guid;
        if (guid) targets.add(guid);
      }
      for (const entry of this.nearby) {
        if (!entry.targets?.has(source) && !(this.settings.backlinks && entry.sources?.has(source))) continue;
        const target = this.records.get(entry.key);
        if (target) targets.add(target.guid);
      }
      for (const guid of targets) this.refresh(guid);
    }
    /** @param {Entry} entry */
    async populate(entry) {
      const record = this.records.get(entry.key);
      if (!record) return;
      const rev = ++entry.revision;
      try {
        const [items, refs] = await Promise.all([
          record.getLineItems(false),
          this.settings.backlinks ? this.backlinks(record) : void 0
        ]);
        if (this.closed || entry.revision !== rev || !entry.node.isConnected) return;
        const rows = outline(items, this.branches);
        const targets = /* @__PURE__ */ new Map();
        if (entry.targets?.size) {
          for (const marker of entry.rows.querySelectorAll(".cj-task.listitem-ref > .line-div > .lineitem-lineref")) {
            const guid = marker.getAttribute("data-guid");
            if (!guid || targets.has(guid)) continue;
            const task = await this.readTarget(guid);
            if (this.closed || entry.revision !== rev || !entry.node.isConnected) return;
            targets.set(guid, task);
          }
        }
        entry.loaded = true;
        if (rows.length && !hasCaretLine(items)) this.noCaret.add(entry.key);
        else this.noCaret.delete(entry.key);
        const wasEmpty = this.empty.has(entry.key);
        const before = entry.node.getBoundingClientRect();
        const above = before.bottom <= this.edge() + readingInset;
        entry.sources = refs?.sources;
        entry.targets = void 0;
        const native = this.nativeCounts.get(entry.key);
        if (!this.settings.backlinks) this.setBacklinks(entry, 0);
        else if (refs || native) this.setBacklinks(entry, Math.max(refs?.count || 0, native || 0));
        if (!rows.length && (entry.footer || !this.settings.backlinks)) this.referenceDays.add(entry.key);
        else this.referenceDays.delete(entry.key);
        const blank = !rows.length && !entry.footer;
        if (blank) this.empty.add(entry.key);
        else this.empty.delete(entry.key);
        entry.parts = void 0;
        entry.columnParts = void 0;
        const next = this.previewRows(entry, rows);
        if (!entry.parts && !entry.columnParts) entry.partHeights = void 0;
        if (entry.footer) next.push(entry.footer);
        this.images.forget(entry.rows);
        entry.rows.style.height = "";
        entry.rows.replaceChildren(...next);
        this.syncDay(entry);
        if (above) this.scroller.scrollTop += entry.node.getBoundingClientRect().bottom - before.bottom;
        const included = entry.key === this.today ? this.settings.showToday : entry.key < this.today ? this.settings.emptyPast : this.settings.emptyFuture;
        if (wasEmpty !== blank && !included) {
          this.layout();
          this.fill();
        }
        if (entry.parts) this.showParts(entry, entry.parts, this.scroller.getBoundingClientRect(), targets);
        else await this.resolveLinks(entry, rev, entry.rows, targets);
      } catch {
        if (!this.closed && entry.revision === rev) {
          entry.loaded = true;
          this.warn("Could not load " + dateFormat.format(entry.date));
        }
      }
    }
    /** @param {Entry} entry @param {PreviewLine[]} rows @param {boolean} [column] @returns {HTMLElement[]} */
    previewRows(entry, rows, column = false) {
      const numbers = [];
      for (const item of rows) {
        const { line, depth } = item;
        numbers.length = depth + 1;
        numbers[depth] = line.type === "olist" ? (numbers[depth] || 0) + 1 : 0;
        item.number = numbers[depth];
      }
      if (rows.length <= 2 * linesPerPart) return rows.map((item) => this.previewRow(entry, item, column));
      const parts = [];
      if (column) (entry.columnParts ??= /* @__PURE__ */ new Set()).add(parts);
      else entry.parts = parts;
      entry.partHeights ??= /* @__PURE__ */ new Map();
      for (let i = 0; i < rows.length; i += linesPerPart) {
        const lines = rows.slice(i, i + linesPerPart);
        const node = h("div", { class: "cj-part" });
        const height = entry.partHeights.get(lines[0].line.guid);
        node.style.height = height ? height + "px" : "calc(" + lines.length + " * var(--cj-line-height, var(--ed-line-height, 26px)))";
        parts.push({ node, lines });
      }
      return parts.map((part) => part.node);
    }
    /** @param {Entry} entry @param {PreviewLine} item @param {boolean} column @returns {HTMLElement} */
    previewRow(entry, item, column) {
      const { line, depth, number, branch, columns } = item;
      if (!columns) {
        const row2 = this.row(entry, line, depth, number, branch);
        if (column) row2.classList.add("listitem");
        return row2;
      }
      const cells = columns.map((lines) => h(
        "div",
        { class: "listitem listitem-block cj-column" },
        h(
          "div",
          { class: "block-container-div container-border block-style-plain" },
          h("div", { class: "block-content" }, this.previewRows(entry, lines, true))
        )
      ));
      const row = h(
        "div",
        { class: "listitem listitem-block cj-columns" },
        h(
          "div",
          { class: "block-container-div container-border block-style-row" },
          h("div", { class: "block-content" }, cells)
        )
      );
      if (depth) row.style.setProperty("--indent-px", Math.min(depth, 12) * 30 + "px");
      return row;
    }
    /** @param {PluginRecord} record */
    async backlinks(record) {
      try {
        if (record.getBackReferences) {
          const refs = (await record.getBackReferences()).filter((ref) => !ref.record || ref.record.guid !== record.guid);
          const sources = new Set(refs.flatMap((ref) => ref.lineItemGuid ? [ref.lineItemGuid] : []));
          return { count: refs.length, sources };
        }
        if (record.getBackReferenceRecords) return { count: (await record.getBackReferenceRecords()).length, sources: void 0 };
      } catch {
      }
    }
    /** @param {string} guid */
    async readTarget(guid) {
      try {
        return await this.plugin.data.getLineItem(guid);
      } catch {
        return null;
      }
    }
    // itemref can name a single line rather than a page. Resolve only
    // rendered links, never the linked document or its descendants.
    /** @param {Entry} entry @param {number} rev @param {HTMLElement} [root] @param {LineTargets} [targets] */
    async resolveLinks(entry, rev, root = entry.rows, targets = /* @__PURE__ */ new Map()) {
      const data = this.plugin.data;
      const nodes = [...root.querySelectorAll("[data-cj-item]")];
      if (targets.size) {
        const ready = /* @__PURE__ */ __name((node) => Number(targets.has(node.getAttribute("data-cj-item") || "")), "ready");
        nodes.sort((a, b) => ready(b) - ready(a));
      }
      for (const node of nodes) {
        if (this.closed || entry.revision !== rev || !node.isConnected || node.ownerDocument.hidden) return;
        const guid = node.getAttribute("data-cj-item");
        if (!guid) continue;
        const row = (
          /** @type {HTMLElement|null} */
          node.closest(".cj-line")
        );
        const occurrence = row?.dataset.cjRef;
        if (occurrence) (entry.targets ??= /* @__PURE__ */ new Set()).add(guid);
        if (!targets.has(guid)) {
          const item2 = await this.readTarget(guid);
          if (this.closed || entry.revision !== rev || !node.isConnected || node.ownerDocument.hidden) return;
          targets.set(guid, item2);
        }
        const item = targets.get(guid);
        const before = row?.getBoundingClientRect();
        let rendered = row;
        if (row && occurrence && item?.type === "task") {
          const depth = Number(row.style.getPropertyValue("--cj-depth"));
          rendered = this.row(entry, item, depth, 1, false, occurrence);
          if (row.classList.contains("listitem")) rendered.classList.add("listitem");
          row.replaceWith(rendered);
        } else {
          const label = item && (lineLabel(item, {
            recordName: /* @__PURE__ */ __name((id) => data.getRecord(id)?.getName(), "recordName"),
            userName: /* @__PURE__ */ __name((id) => data.getActiveUsers().find((u) => u.guid === id)?.getDisplayName(), "userName")
          }) || item.props?.filename) || entry.refLabels?.get(guid) || segmentLabel({ type: "ref", text: guid }, { recordName: /* @__PURE__ */ __name((id) => data.getRecord(id)?.getName(), "recordName") }) || this.collections?.get(guid)?.getName() || item?.getRecord?.()?.getName();
          node.replaceWith(label ? reference(guid, label) : h("span", {
            class: "ti ti-link",
            role: "img",
            "aria-label": "Unresolved link",
            title: "Unresolved link"
          }));
        }
        if (rendered && before?.height && before.bottom <= this.edge()) {
          this.scroller.scrollTop += rendered.getBoundingClientRect().bottom - before.bottom;
        }
      }
    }
    /** @param {string} guid */
    async openSource(guid) {
      try {
        const panel2 = this.plugin.ui.getPanels().find((p) => p.getElement() === this.editor);
        if (!panel2 || await panel2.navigateTo({
          type: "edit_panel",
          rootId: null,
          subId: null,
          workspaceGuid: this.plugin.getWorkspaceGuid(),
          itemGuid: guid,
          highlight: true
        }) === false) throw new Error();
      } catch {
        this.warn("Could not open the original task");
      }
    }
    /** @param {Entry} entry @param {PluginLineItem} line @param {number} depth @param {number} [number] @param {boolean} [branch] @param {string} [occurrence] @returns {HTMLElement} */
    row(entry, line, depth, number = 1, branch = false, occurrence) {
      const row = h("div", { class: line.type === "text" ? "cj-line" : "cj-line cj-" + line.type });
      row.style.setProperty("--cj-depth", String(Math.min(depth, 12)));
      const { type } = line;
      const guid = occurrence || line.guid;
      if (type !== "image") row.dataset.cjLine = guid;
      if ((type === "ref" || type === "text") && line.props?.itemref && !line.segments.length) row.dataset.cjRef = guid;
      if (String(type) === "hr") {
        row.classList.add("listitem-hr");
        row.append(h("div", { class: "line-div hr-divider" }, h("hr")));
        return row;
      }
      const task = type === "task";
      const count = entry.lineCounts?.get(guid);
      const linked = !!count || !!occurrence || line.segments.some((s) => s.type === "link" || s.type === "linkobj");
      const control = linked ? "div" : "button";
      const content = h(task ? control : "span", {
        class: task ? "cj-text cj-text-content line-div" : "cj-text-content line-div"
      }, renderText(line, this.plugin.data, entry.stamps?.get(guid)));
      if (count) {
        content.append(h("button", {
          type: "button",
          class: "lineitem-backlink-pill cj-line-links",
          "aria-label": "Line backlinks",
          onClick: /* @__PURE__ */ __name((event) => {
            event.stopPropagation();
            this.open(entry, { line: guid, y: content.getBoundingClientRect().top, lineBacklinks: true });
          }, "onClick")
        }, count));
      }
      if (branch) {
        const open = this.branches.has(guid);
        row.append(h("button", {
          type: "button",
          class: "cj-branch ti ti-chevron-" + (open ? "down" : "right"),
          "aria-label": open ? "Collapse children" : "Expand children",
          "aria-expanded": String(open),
          onClick: /* @__PURE__ */ __name(() => {
            this.clearDateCursor();
            if (this.branches.has(guid)) this.branches.delete(guid);
            else this.branches.add(guid);
            this.invalidate(entry);
          }, "onClick")
        }));
      }
      if (line.type === "task") {
        const done = line.isTaskCompleted() === true;
        const status = line.getTaskStatus?.() || (done ? "done" : "none");
        const state = status in taskStates ? taskStates[
          /** @type {keyof typeof taskStates} */
          status
        ] : status;
        row.classList.add("listitem-task");
        if (state !== "none") row.classList.add("state-" + state);
        const box = h("input", { type: "checkbox", checked: done, "aria-label": done ? "Reopen task" : "Complete task" });
        box.addEventListener("change", async () => {
          box.disabled = true;
          try {
            if (!await line.setTaskStatus(box.checked ? "done" : "none")) throw new Error();
          } catch {
            this.warn("Could not update the task");
          } finally {
            this.invalidate(entry);
          }
        });
        row.append(h("label", { class: "cj-check line-check-div" }, box));
        if (occurrence) {
          row.classList.add("listitem-ref");
          const source = h("line-button", {
            class: "lineitem-lineref clickable ti ti-arrow-up-right",
            role: "link",
            tabindex: 0,
            "aria-label": "Open original task",
            dataset: { guid: line.guid },
            onClick: /* @__PURE__ */ __name((e) => {
              e.stopPropagation();
              void this.openSource(line.guid);
            }, "onClick"),
            onKeyDown: /* @__PURE__ */ __name((e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              source.click();
            }, "onKeyDown")
          });
          content.append(source);
        }
      } else if (line.type === "ulist") {
        row.append(h(
          "span",
          { class: "line-chrome-ulist ulist-depth-" + (depth + 1), "aria-hidden": "true" },
          h("span", { class: "line-chrome-ulist-dot" })
        ));
      } else if (line.type === "olist") {
        const counter = "list-depth-" + Math.min(depth + 1, 4);
        row.append(h("span", {
          class: "line-chrome-olist " + counter,
          "aria-hidden": "true",
          style: { counterSet: counter + " " + (number - 1) }
        }));
      }
      if (line.type === "heading") {
        row.classList.add("listitem-heading");
        content.classList.add("heading-h" + (line.getHeadingSize() || 1));
      }
      if (line.type === "image" && this.settings.images) {
        this.images.watch(content, line, entry === this.find(this.record));
      }
      const button = task ? content : h(control, { class: line.type === "text" ? "cj-text listitem-text" : "cj-text" }, content);
      if (linked) {
        button.tabIndex = 0;
        button.onkeydown = (event) => {
          if (event.target === button && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            button.click();
          }
        };
      } else button.type = "button";
      row.append(button);
      return row;
    }
    close({ toDay = false } = {}) {
      window.clearTimeout(this.saveTimer);
      if (this.scroller.isConnected) this.remember();
      this.closed = true;
      window.cancelAnimationFrame(this.previewFrame);
      this.nearby.clear();
      this.branches.clear();
      this.clearDateCursor();
      this.images.clear();
      this.resize.disconnect();
      this.rail?.classList.remove("cj-journal-scroll");
      this.rail?.style.removeProperty("--cj-thumb-y");
      this.rail?.style.removeProperty("--cj-thumb-height");
      this.rail = null;
      this.foldObserver.disconnect();
      this.release();
      const s = this.scroller;
      s.removeEventListener("scroll", this.fill);
      s.ownerDocument.removeEventListener("visibilitychange", this.visibility);
      s.removeEventListener("click", this.toolbar, true);
      s.removeEventListener("mousedown", this.foldPress, true);
      for (const event of releaseEvents) s.removeEventListener(event, this.release, true);
      const offset = toDay ? 0 : s.scrollTop - this.newer.offsetHeight;
      this.newer.remove();
      this.older.remove();
      this.spaceHolder.remove();
      this.label.remove();
      this.fold.remove();
      for (const key of ["--cj-tabs-height", "--cj-start", "--cj-end", "--cj-inset", "--cj-list-top", "--cj-font-size", "--cj-line-height", "--cj-write-height", "--cj-heading-gap", "--cj-month-size"]) s.style.removeProperty(key);
      s.classList.remove("plg-continuous-journal", "cj-today", "cj-preview", "cj-tabs", "cj-hide-backlinks", "cj-hover-rows", "cj-month-left", "cj-month-right", "cj-month-double");
      s.scrollTop = Math.max(0, offset);
      this.days = [];
      this.records.clear();
    }
  };

  // controls.js
  var presetsByType = {
    days: [7, 14, 30],
    writing: [25, 50, 100],
    gap: [0, 10, 20],
    month: [13, 16, 20]
  };
  function amount(initial, label, kind, save) {
    const days = kind === "days";
    const min = days || kind === "gap" ? 0 : 1;
    const values = presetsByType[kind];
    let current = initial;
    function select(value) {
      if (!Number.isSafeInteger(value) || value < min) return;
      current = value;
      if (input.valueAsNumber !== value) input.value = String(value);
      presets.querySelectorAll("button").forEach((tab, i) => tab.setAttribute("aria-pressed", String(values[i] === value)));
      save(value);
    }
    __name(select, "select");
    const presets = tabs({
      options: values.map((n) => ({ value: String(n), label: n + (days ? " days" : "px") })),
      value: String(initial),
      onChange: /* @__PURE__ */ __name((v) => select(Number(v)), "onChange")
    });
    const stepper = numberRow({
      value: initial,
      min,
      unit: days ? void 0 : "px",
      onChange: /* @__PURE__ */ __name((value, event) => {
        if (event?.type === "input" && !input.value) return;
        select(value);
      }, "onChange")
    });
    const input = (
      /** @type {HTMLInputElement} */
      stepper.querySelector("input")
    );
    input.setAttribute("aria-label", label);
    input.inputMode = "numeric";
    input.onblur = () => {
      input.value = String(current);
    };
    if (days) {
      for (const step of [-7, 7]) {
        const week = h("button", {
          type: "button",
          class: "tps-num-step cj-week-step",
          "aria-label": label + (step < 0 ? " minus one week" : " plus one week"),
          onClick: /* @__PURE__ */ __name(() => select(Math.max(0, current + step)), "onClick")
        }, step < 0 ? "\u22127" : "+7");
        if (step < 0) stepper.prepend(week);
        else stepper.append(week);
      }
    }
    return h("div", { class: "tps-opt-group__value cj-space-controls" }, presets, stepper);
  }
  __name(amount, "amount");
  function displayControls(settings, change) {
    const check = /* @__PURE__ */ __name((key, label) => optionRow({
      name: key,
      label,
      checked: !!settings[key],
      onChange: /* @__PURE__ */ __name((e) => change({ [key]: (
        /** @type {HTMLInputElement} */
        e.target.checked
      ) }), "onChange")
    }), "check");
    const ranges = /* @__PURE__ */ __name(() => [
      h(
        "div",
        { class: "tps-opt-group" },
        check("limitPast", "Limit past days"),
        settings.limitPast && amount(settings.pastDays, "Days before today", "days", (pastDays) => change({ pastDays }, true)),
        check("emptyPast", "Show empty past days")
      ),
      h(
        "div",
        { class: "tps-opt-group" },
        check("limitFuture", "Limit future days"),
        settings.limitFuture && amount(settings.futureDays, "Days after today", "days", (futureDays) => change({ futureDays }, true)),
        check("emptyFuture", "Show empty future days")
      )
    ], "ranges");
    const writing = /* @__PURE__ */ __name(() => h(
      "div",
      { class: "tps-opt-group" },
      check("writingSpace", "Add space below each day"),
      settings.writingSpace && amount(settings.spacePx, "Writing space height in pixels", "writing", (spacePx) => change({ spacePx }, true))
    ), "writing");
    const headingGap = /* @__PURE__ */ __name(() => h(
      "div",
      { class: "tps-opt-group" },
      check("customHeadingGap", "Custom gap below heading"),
      settings.customHeadingGap && amount(settings.headingGapPx, "Gap below heading in pixels", "gap", (headingGapPx) => change({ headingGapPx }, true))
    ), "headingGap");
    const monthSize = /* @__PURE__ */ __name(() => h(
      "div",
      { class: "tps-opt-group" },
      h("div", { class: "tps-num-label" }, "Month text size"),
      amount(settings.monthSizePx, "Month text size in pixels", "month", (monthSizePx) => change({ monthSizePx }, true))
    ), "monthSize");
    const order = /* @__PURE__ */ __name(() => tabs({
      options: [{ label: "Newest first", value: "newest" }, { label: "Oldest first", value: "oldest" }],
      value: settings.oldestFirst ? "oldest" : "newest",
      onChange: /* @__PURE__ */ __name((v) => change({ oldestFirst: v === "oldest" }), "onChange")
    }), "order");
    const backlinks = /* @__PURE__ */ __name(() => check("backlinks", "Show backlinks"), "backlinks");
    return { check, ranges, writing, headingGap, monthSize, order, backlinks };
  }
  __name(displayControls, "displayControls");
  function viewMenu(settings, change) {
    const button = (
      /** @type {HTMLButtonElement} */
      h("button", {
        class: "button-minimal button-small button-minimal-hover cj-range-toggle",
        type: "button",
        "aria-label": "View options",
        "aria-haspopup": "dialog",
        "data-tooltip": "View options"
      }, "\u2026")
    );
    const popup = (
      /** @type {HTMLElement} */
      h("div", {
        class: "tps-panel cj-range-menu",
        popover: "auto",
        role: "dialog",
        "aria-label": "View options"
      })
    );
    button.popoverTargetElement = popup;
    const render = /* @__PURE__ */ __name(() => {
      const { ranges, writing, order, backlinks } = displayControls(settings(), (patch, keepInput) => {
        change(patch);
        if (!keepInput) render();
      });
      const focus = [...popup.querySelectorAll("input, button")].findIndex((el2) => el2 === document.activeElement);
      popup.replaceChildren(order(), ...ranges(), writing(), backlinks());
      if (focus >= 0) {
        const target = (
          /** @type {HTMLElement} */
          popup.querySelectorAll("input, button")[focus]
        );
        target?.focus({ preventScroll: true });
      }
    }, "render");
    const position = /* @__PURE__ */ __name(() => {
      const rect = button.getBoundingClientRect();
      const width = Math.min(304, window.innerWidth - 16);
      popup.style.width = width + "px";
      popup.style.setProperty("--cj-menu-top", Math.round(rect.bottom + 5) + "px");
      popup.style.right = Math.max(8, Math.min(window.innerWidth - width - 8, window.innerWidth - rect.right)) + "px";
    }, "position");
    popup.addEventListener("beforetoggle", (event) => {
      const opening = (
        /** @type {ToggleEvent} */
        event.newState === "open"
      );
      button.setAttribute("aria-expanded", String(opening));
      if (opening) {
        render();
        position();
        window.addEventListener("resize", position);
      } else window.removeEventListener("resize", position);
    });
    document.body.append(popup);
    return {
      button,
      update(visible = settings().continuous && settings().rangeMenu) {
        if (!visible && popup.matches(":popover-open")) popup.hidePopover();
        button.hidden = !visible;
      },
      destroy() {
        window.removeEventListener("resize", position);
        popup.remove();
      }
    };
  }
  __name(viewMenu, "viewMenu");

  // title.js
  function pinJournalTitle(doc) {
    const page = doc.querySelector("head > title");
    const bar = doc.querySelector(".title-bar .title-bar-title-text");
    const targets = [page, bar].filter((node) => node !== null);
    const suffix = (bar?.textContent || page?.textContent || "").match(/ [-–—] .+$/)?.[0] || "";
    const stable = "Journal" + suffix;
    const native = /* @__PURE__ */ new Map();
    const observer = new MutationObserver(paint);
    function paint() {
      observer.disconnect();
      for (const node of targets) {
        const text = node.textContent || "";
        if (text !== stable) {
          if (text && !text.includes("ascii-spinner")) native.set(node, text);
          node.textContent = stable;
        }
        observer.observe(node, { childList: true });
      }
    }
    __name(paint, "paint");
    paint();
    return () => {
      observer.disconnect();
      for (const [node, text] of native) {
        if (node.textContent === stable) node.textContent = text;
      }
    };
  }
  __name(pinJournalTitle, "pinJournalTitle");

  // journal.css
  var journal_default = `.panel .panel-plugin-bar-inner:has(> .cj-switch) {
	flex-wrap: wrap;
	gap: 4px;
	align-items: center;
}
.panel .cj-switch {
	display: inline-flex;
	align-items: center;
	margin-inline-start: auto;
	flex: none;
	gap: 2px;
	padding: 2px;
	background: var(--hover-subtle);
	border-radius: calc(var(--button-radius, 3px) + 2px);
}
.panel .cj-switch button {
	background: transparent;
	justify-content: center;
	padding-inline: 9px;
	white-space: nowrap;
}
.panel .cj-switch .cj-range-toggle[hidden] { display: none; }
.panel .cj-switch .cj-range-toggle {
	padding-inline: 7px;
	color: var(--text-muted);
}
.panel .cj-switch .cj-range-toggle:is(:hover, [aria-expanded="true"]) {
	background: var(--panel-bg-color);
	color: var(--text-default);
}
.tps-panel.cj-range-menu {
	position: fixed;
	inset: var(--cj-menu-top) auto auto;
	margin: 0;
	padding: var(--tps-space-3);
	height: auto;
	max-height: calc(100dvh - var(--cj-menu-top) - 8px);
	background: var(--panel-bg-color);
	border: 1px solid var(--tps-border);
	border-radius: var(--tps-radius-md);
	box-shadow: var(--shadow-medium);
	overscroll-behavior: contain;
}
.cj-range-menu > .tps-tabs { display: flex; }
.cj-range-menu > .tps-tabs > .tps-tab { flex: 1; white-space: nowrap; }
.cj-range-menu > .tps-opt-group { margin-top: var(--tps-space-3); }
.panel .cj-switch button[aria-pressed="true"] {
	background: var(--panel-bg-color);
	color: var(--text-default);
	box-shadow: 0 0 0 1px var(--thin-divider-color);
}
.panel .cj-switch button:focus-visible, .panel .cj-days button:focus-visible {
	outline: 2px solid var(--logo-color);
}
/* Thymer translates its hidden keyboard input to the caret in viewport
   coordinates. An offscreen day would extend the document and scroll the
   whole app on focus. Keep the native transform and focus behavior intact. */
.app:has(.focused-panel > .plg-continuous-journal) > #editor-meta > #virtualinput-wrapper {
	position: fixed !important;
}
/* Keep Thymer's heading controls in their original DOM. The editor looks
   them up there on navigation. Share the tab row with the history buttons. */
.panel-scroller-y.plg-continuous-journal {
	overflow-anchor: none;
	--cj-context-height: max(32px, var(--cj-tabs-height, 0px));
}
.panel > .vscrollbar.cj-journal-scroll:not(.dragging) > .vscrollbar-thumb {
	transform: translateY(var(--cj-thumb-y)) !important;
	height: var(--cj-thumb-height) !important;
}
.plg-continuous-journal > .panel-bar > .panel-bar--tabsbar {
	margin-bottom: calc(0px - var(--cj-tabs-height, 0px)) !important;
	background: var(--panel-bg-color);
}
.plg-continuous-journal.cj-tabs .panel-tab--title-wrapper {
	visibility: hidden !important;
}
.plg-continuous-journal > .panel-bar > .panel-heading {
	position: sticky;
	top: 0;
	z-index: 12;
	pointer-events: none;
}
.plg-continuous-journal > .panel-bar > .panel-heading,
.plg-continuous-journal > .panel-bar > .panel-heading > .layout-margin {
	height: var(--cj-context-height) !important;
	min-height: 0 !important;
	padding-block: 0;
}
.plg-continuous-journal > .panel-bar > .panel-heading > .layout-margin {
	margin-inline: var(--cj-start, 12px) var(--cj-end, 12px);
	width: auto;
	max-width: none;
}
.plg-continuous-journal .panel-heading .banner-outer,
.plg-continuous-journal .panel-heading .id--panel-title-slot {
	display: none !important;
}
.plg-continuous-journal .panel-heading .heading-title-area {
	position: static !important;
	width: auto;
	height: 100%;
	display: flex;
	align-items: center;
	gap: 2px;
}
.plg-continuous-journal:not(.cj-tabs) > .panel-bar > .panel-heading {
	background: var(--panel-bg-color);
}
.plg-continuous-journal .panel-heading .panel-context-row {
	margin-block: 0;
	opacity: 1 !important;
}
.plg-continuous-journal.cj-tabs .heading-title-area {
	box-sizing: border-box;
	padding-top: 5px;
}
.plg-continuous-journal .panel-heading .panel-context-pill {
	background: transparent;
	color: var(--crumbnav-fg-color);
	font-weight: var(--font-weight-normal);
	font-size: 14px;
	margin: 0;
	padding: 0 0 0 5px;
	pointer-events: auto;
}
.plg-continuous-journal .panel-heading .panel-context-pill > .panel-context-pill-settings {
	width: 24px;
	height: 24px;
	opacity: 1;
	transition: none;
	transform: none;
	pointer-events: auto;
}
.plg-continuous-journal .panel-heading .id--h1-area {
	flex: 1;
	min-width: 0;
	margin: 0;
}
.plg-continuous-journal .panel-heading .panel-heading-title-row {
	align-items: center;
	justify-content: flex-start;
	gap: 10px;
}
.plg-continuous-journal .panel-heading .panel-tab--more-options {
	flex: none;
	order: -1;
	pointer-events: auto;
	background: transparent !important;
	border-radius: 0;
	font-size: 14px !important;
	color: var(--crumbnav-fg-color);
	opacity: 1 !important;
}
.plg-continuous-journal .panel-heading :is(.panel-tab--more-options, .panel-context-pill-settings):hover {
	color: var(--text-default);
}
.plg-continuous-journal .cj-date {
	color: var(--text-muted);
	font-size: 14px;
	font-weight: 500;
	overflow: hidden;
	white-space: nowrap;
	text-overflow: ellipsis;
}
.plg-continuous-journal > .panel-bar > .panel-plugin-bar {
	position: sticky;
	top: var(--cj-context-height);
	z-index: 2;
	background: var(--panel-bg-color);
}
.plg-continuous-journal > .panel-body > .layout-margin > .editor-panel {
	padding-block: 0 !important;
}
/* Thymer normally leaves space for the end of a standalone document. */
.plg-continuous-journal :is(.editor-panel > .backrefs-footer, .cj-backlinks) {
	margin-block: 0;
}
.plg-continuous-journal :is(.editor-panel > .backrefs-footer, .cj-backlinks):has(.references-toggle) {
	margin-block: 8px 0;
}
.plg-continuous-journal .editor-panel > .backrefs-footer.references-entering {
	animation: none;
}
.plg-continuous-journal.cj-hide-backlinks :is(.editor-panel > .backrefs-footer, .cj-backlinks, .line-div > .lineitem-backlink-pill) {
	display: none;
}
.plg-continuous-journal:not(.cj-today) .editor-panel .upcoming-container,
.plg-continuous-journal .upcoming-container:has(.cj-fold[aria-expanded="false"]) > .id--auxiliary-listview {
	display: none !important;
}
.plg-continuous-journal .journal-query-options:has(> .cj-fold) {
	cursor: pointer;
}
.plg-continuous-journal .journal-query-options:has(> .cj-fold.cj-date-cursor) .lbl-upcoming {
	color: var(--logo-color);
}
.plg-continuous-journal .cj-fold {
	border: 0;
	padding: 4px;
	color: var(--text-muted);
	background: transparent;
	cursor: pointer;
	opacity: 1;
}
.plg-continuous-journal .cj-days {
	--cj-day-gap: 24px;
	--cj-title-gap: var(--cj-heading-gap, 10px);
	display: flow-root;
	color: var(--text-default);
	font-size: var(--cj-font-size, 16px);
	line-height: var(--cj-line-height, var(--ed-line-height, 26px));
}
/* Thymer gives layout-margin the full panel height. The writing space
   shares its horizontal margins but must size to its button alone. */
.plg-continuous-journal .cj-day,
.plg-continuous-journal > .cj-days.layout-margin { height: auto; }
.plg-continuous-journal .cj-day { display: flow-root; }
.plg-continuous-journal .cj-newer > .cj-day:first-child { padding-top: var(--cj-day-gap); }
.plg-continuous-journal .cj-rows {
	display: flow-root;
	position: relative;
	top: var(--cj-list-top);
}
.plg-continuous-journal .cj-part { display: flow-root; }
/* Keep the preview in place until the native editor has rendered its rows. */
.plg-continuous-journal:is(.cj-preview, .cj-opening) > .panel-body,
.plg-continuous-journal > .panel-body:not(:has(.content-container > listview-editor .listitem)) {
	/* Contain the temporary margin on Thymer's empty properties editor. */
	display: flow-root;
	visibility: hidden;
	max-height: 0;
	overflow: clip;
}
/* Cursor Tweaks measures laid-out carets, including visibility-hidden ones. */
.plg-continuous-journal:is(.cj-preview, .cj-opening, .cj-on-title, .cj-placing) > .panel-body .listview-caret-self {
	display: none !important;
}
.plg-continuous-journal:not(.cj-preview, .cj-opening) > .cj-newer:has(+ .panel-body .content-container > listview-editor .listitem) > .cj-day:last-child > .cj-rows {
	display: none;
}
.plg-continuous-journal .cj-days button:not(:where(.lineitem-backlink-pill)),
.plg-continuous-journal .cj-days .cj-text[tabindex]:not(:where(.listitem-ref > .line-div)) {
	scroll-margin-block-start: var(--cj-inset);
	font: inherit;
	text-align: start;
	background: transparent;
	border: none;
	border-radius: var(--button-radius);
	color: inherit;
	cursor: pointer;
	padding: 0;
}
.plg-continuous-journal .cj-backlinks {
	position: relative;
	top: calc(0px - var(--cj-list-top, 0px));
	line-height: normal;
}
.plg-continuous-journal .cj-backlinks .references-header { display: flex; align-items: center; }
.plg-continuous-journal .cj-line-links { border: none; font-family: inherit; }
.plg-continuous-journal .cj-days .cj-links-only {
	display: grid;
	grid-template-columns: minmax(0, 1fr) auto;
	align-items: center;
	column-gap: 8px;
}
.plg-continuous-journal .cj-links-only > [data-cj-marker] { grid-column: 1 / -1; }
.plg-continuous-journal .cj-days .cj-links-only .cj-backlinks { margin-block: 0 4px; }
.plg-continuous-journal .cj-text a[href] { cursor: pointer; }
.plg-continuous-journal .cj-days .cj-day-title {
	display: block;
	width: 100%;
	line-height: 1.25;
	overflow-wrap: anywhere;
	text-wrap: balance;
	margin: 0 0 var(--cj-title-gap);
}
.plg-continuous-journal :is(.cj-day, .cj-rows, .cj-line) { cursor: text; }
.plg-continuous-journal [data-cj-marker] { cursor: default; }
.plg-continuous-journal .cj-days .cj-day-title:is(:hover, [aria-current="date"]) { color: var(--logo-color); }
.plg-continuous-journal .cj-days .cj-day-title.cj-date-cursor {
	position: relative;
	color: var(--logo-color);
}
.plg-continuous-journal .cj-day-title.cj-date-cursor > span::after {
	content: "";
	position: absolute;
	width: 0.5em;
	height: 1em;
	margin: 0.2em 0 0 0.28em;
	background: var(--logo-color);
}
.plg-continuous-journal .cj-days .cj-blank-line {
	display: block;
	width: 100%;
	height: var(--cj-line-height, var(--ed-line-height, 26px));
	cursor: text;
}
.plg-continuous-journal .cj-days :is(.cj-write, .cj-separator[data-cj-marker="blank"]) {
	display: block;
	grid-column: 1 / -1;
	width: 100%;
	min-height: 0;
	cursor: text;
	touch-action: manipulation;
}
/* Cover the title margin too when there is no body between it and the gap. */
.plg-continuous-journal .cj-rows:is([hidden], :empty) + .cj-write {
	--cj-unused-gap: var(--cj-title-gap);
}
.plg-continuous-journal .cj-days .cj-write {
	margin-top: calc(0px - var(--cj-unused-gap, 0px));
	height: calc(var(--cj-day-gap) + var(--cj-write-height, 0px) + var(--cj-unused-gap, 0px));
}
.plg-continuous-journal .cj-line {
	position: relative;
	display: flex;
	align-items: baseline;
	gap: 8px;
	line-height: var(--cj-line-height, var(--ed-line-height, 26px));
	margin-inline-start: min(calc(var(--cj-depth) * 30px), 45%);
}
.plg-continuous-journal .cj-line .cj-branch {
	position: absolute;
	inset-inline-end: 100%;
	top: 0;
	width: 22px;
	height: var(--cj-line-height, var(--ed-line-height, 26px));
	font: 14px/1 tabler-icons;
	color: var(--ed-line-control-color, var(--text-muted));
}
.plg-continuous-journal .cj-line .cj-branch:hover {
	color: var(--text-default);
	background: var(--hover-subtle);
}
.plg-continuous-journal .cj-line .cj-text {
	/* Mirror Thymer's line-div wrapping, including spaces at column edges. */
	white-space: break-spaces;
	word-break: break-word;
	flex: 1;
	min-width: 0;
	cursor: text;
}
.plg-continuous-journal .cj-text-content { display: block; }
.plg-continuous-journal :is(.cj-ulist, .cj-olist, .cj-task) { align-items: flex-start; gap: 0; }
.plg-continuous-journal .cj-image .cj-text-content { margin: 0; }
.plg-continuous-journal .cj-image .cj-text { cursor: pointer; }
.plg-continuous-journal .cj-image img {
	display: block;
	width: min(100% - 10px, 720px);
	height: auto;
	border-radius: var(--button-radius, 3px);
}
/* The label gets Thymer's native check glyph, colors, radius and spacing.
   Keep the real checkbox for keyboard, labels and assistive technology. */
.plg-continuous-journal .cj-task .cj-check {
	position: relative;
	padding: 0;
	color: inherit;
	font: inherit;
}
.plg-continuous-journal .cj-check input {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	opacity: 0;
	margin: 0;
	cursor: pointer;
}
.plg-continuous-journal .cj-check:has(input:focus-visible) {
	outline: 2px solid var(--logo-color);
	outline-offset: 2px;
}
.plg-continuous-journal .cj-line.listitem-ref > .line-div { flex: 0 1 auto; }
.plg-continuous-journal.cj-hover-rows .cj-days :is(.cj-day-title, .cj-line):hover {
	background: var(--hover-subtle);
	border-radius: var(--button-radius);
}
.plg-continuous-journal .cj-quote { font-style: italic; color: var(--text-muted); }
.plg-continuous-journal .cj-line code { font-size: .9em; background: var(--hover-subtle); }

.plg-continuous-journal .cj-days .cj-compact {
	--cj-day-gap: 10px;
	--cj-title-gap: 4px;
}
.plg-continuous-journal .cj-rows[hidden] { display: none; }
.plg-continuous-journal .cj-days .cj-compact .cj-day-title {
	font-size: 1em;
	line-height: 1.5;
	font-weight: 500;
	color: var(--text-muted);
}
.plg-continuous-journal .cj-days .cj-compact .cj-day-title:is(:hover, .cj-date-cursor) { color: var(--logo-color); }
.plg-continuous-journal .cj-separator[data-cj-marker="blank"] {
	height: var(--cj-line-height, var(--ed-line-height, 26px));
}
.plg-continuous-journal .cj-separator[data-cj-marker="line"] {
	height: 1px;
	margin-bottom: 12px;
	background: var(--thin-divider-color);
}
.plg-continuous-journal .cj-month {
	display: flex;
	align-items: center;
	gap: 12px;
	margin: 12px 0 16px;
	font-size: var(--cj-month-size, 13px);
	font-weight: 600;
	line-height: max(1.2em, var(--cj-line-height, var(--ed-line-height, 26px)));
	text-align: center;
	text-wrap: balance;
	overflow-wrap: anywhere;
	color: var(--text-muted);
}
.plg-continuous-journal .cj-month::before,
.plg-continuous-journal .cj-month::after {
	content: "";
	height: 1px;
	background: var(--thin-divider-color);
	flex: 1;
}
.plg-continuous-journal.cj-month-double .cj-month::before,
.plg-continuous-journal.cj-month-double .cj-month::after {
	box-sizing: border-box;
	height: 5px;
	border-block: 1px solid var(--thin-divider-color);
	background: transparent;
}
.plg-continuous-journal.cj-month-left .cj-month { text-align: left; }
.plg-continuous-journal.cj-month-right .cj-month { text-align: right; }
.plg-continuous-journal.cj-month-left .cj-month::before,
.plg-continuous-journal.cj-month-right .cj-month::after { display: none; }
.plg-continuous-journal-settings .tps-section-label {
	display: flex;
	align-items: center;
	justify-content: space-between;
}
.plg-continuous-journal-settings .tps-num-reset {
	text-transform: none;
	letter-spacing: normal;
	white-space: nowrap;
}
.plg-continuous-journal-settings :is(.tps-plugin-header-title, .tps-opt-label, .tps-list-row, .tps-tab) { text-wrap: balance; }
.plg-continuous-journal-settings p { text-wrap: pretty; }
.plg-continuous-journal-settings .tps-tabs + .tps-opt-group { margin-top: var(--tps-space-2); }
:is(.plg-continuous-journal-settings, .cj-range-menu) .cj-space-controls {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: var(--tps-space-2) var(--tps-space-4);
}
:is(.plg-continuous-journal-settings, .cj-range-menu) .cj-week-step {
	width: 36px;
}

@media (any-pointer: coarse) {
	.cj-range-menu > .tps-opt-group { margin-top: var(--tps-space-1); }
	.cj-range-menu .tps-opt-group .cj-space-controls {
		margin-block: 0 var(--tps-space-1);
		row-gap: var(--tps-space-1);
	}
	:is(.plg-continuous-journal-settings, .cj-range-menu) .tps-opt-group .cj-space-controls {
		margin-left: var(--tps-space-3);
		padding-right: 0;
	}
	.panel .panel-plugin-bar-inner:has(> .cj-switch) {
		container-type: inline-size;
	}
	.panel .panel-plugin-bar-inner:has(> .cj-switch) > .panel-plugin-bar-buttons {
		flex-wrap: wrap;
		height: auto;
	}
	.panel .panel-plugin-bar-inner:has(> .cj-switch) button,
	.plg-continuous-journal .cj-fold,
	.plg-continuous-journal .cj-task .cj-check input {
		min-width: 44px;
		min-height: 44px;
		touch-action: manipulation;
	}
	@container (max-width: 440px) {
		.panel .cj-switch,
		.panel .panel-plugin-bar-inner:has(> .cj-switch) > .panel-plugin-bar-buttons {
			width: 100%;
			justify-content: space-between;
			margin-inline: 0;
		}
		.panel .cj-switch .view-button { flex: 1; }
	}
	@container (max-width: 330px) {
		.panel .panel-plugin-bar-inner:has(> .cj-switch) > .panel-plugin-bar-buttons { gap: 0; }
		.panel .panel-plugin-bar-inner:has(> .cj-switch) > .panel-plugin-bar-buttons button { padding-inline: 2px; }
	}
	.plg-continuous-journal .cj-days,
	.plg-continuous-journal .cj-days .cj-compact { --cj-day-gap: 16px; }
	.plg-continuous-journal .cj-days { --cj-title-gap: var(--cj-heading-gap, 0px); }
	.plg-continuous-journal .cj-days .cj-compact { --cj-title-gap: 0px; }
	.plg-continuous-journal .cj-compact > .cj-separator[data-cj-marker="line"] { margin-block: 6px; }
	.plg-continuous-journal .cj-days .cj-links-only .cj-backlinks { margin-block: 0; }
	.plg-continuous-journal .cj-links-only .references-toggle { min-width: 44px; min-height: 44px; }
	.plg-continuous-journal .cj-days .cj-day-title,
	.plg-continuous-journal .cj-days .cj-compact .cj-day-title {
		min-height: 44px;
		touch-action: manipulation;
	}
	.plg-continuous-journal .cj-task .cj-check input {
		inset: 50% -1ch auto auto;
		transform: translateY(-50%);
	}
	/* Keep the full touch target for a lone checkbox. Consecutive tasks
	   share a boundary so a tap cannot toggle its neighbour. */
	.plg-continuous-journal :is(.cj-task + .cj-task, .cj-task:has(+ .cj-task)) .cj-check input {
		min-height: var(--cj-line-height, var(--ed-line-height, 26px));
	}
	:is(.plg-continuous-journal-settings, .cj-range-menu) :is(.tps-opt, .tps-tab, .tps-key-chip, .tps-key-clear, .tps-num-reset, .tps-num-input, .tps-num-step) {
		min-height: 44px;
		align-items: center;
	}
	:is(.plg-continuous-journal-settings, .cj-range-menu) :is(.tps-key-clear, .tps-num-step, .tps-tab) { min-width: 44px; }
	.plg-continuous-journal-settings .tps-list-name { white-space: normal; }
}
@media (any-pointer: coarse) and (max-width: 480px) {
	.panel .panel-plugin-bar:has(.cj-switch) > .layout-margin {
		width: clamp(100% - 32px, 304px, 100% - 16px);
		margin-inline: auto;
	}
}
`;

  // plugin.js
  var PLUGIN_VERSION = "1.5.7";
  var name = "Continuous Journal";
  var slug = "continuous-journal";
  var settingsType = slug + "-settings";
  var modes = [{ label: "Day", value: "day" }, { label: "Continuous", value: "continuous" }];
  var labels = {
    today: "Scroll to today",
    previous: "Previous day",
    next: "Next day",
    toggle: "Toggle journal view",
    toggleUpcoming: "Toggle Upcoming",
    toggleBacklinks: "Toggle backlinks"
  };
  var actions = (
    /** @type {Action[]} */
    Object.keys(labels)
  );
  var Plugin = class extends AppPlugin {
    static {
      __name(this, "Plugin");
    }
    /** @type {Map<string, Pane>} */
    panes = /* @__PURE__ */ new Map();
    /** @type {Map<string,Destination>} */
    pending = /* @__PURE__ */ new Map();
    /** @type {Map<string,number>} */
    retries = /* @__PURE__ */ new Map();
    /** @type {string[]} */
    handlers = [];
    /** @type {HTMLElement|null} */
    settingsRoot = null;
    _settingsStore = (
      /** @type {ReturnType<typeof createSettingsStore>} */
      /** @type {unknown} */
      null
    );
    disabled = false;
    settings = { ...defaults };
    get continuous() {
      return this.settings.continuous;
    }
    /** @type {(() => void) | undefined} */
    cancelSettle;
    /** @type {(() => void) | undefined} */
    restoreTitle;
    opening = false;
    onLoad() {
      pingInstall(slug);
      pingActive(slug);
      void syncPluginVersionOnLoad(this, PLUGIN_VERSION);
      void healPluginIdentity(this, {
        name,
        icon: "calendar",
        description: "Scroll through your Thymer Journal as one continuous view. Edit entries in place, check off tasks, and move between days with the arrow keys."
      });
      this.disabled = readKillSwitch(this);
      this._settingsStore = createSettingsStore(this, { slug, version: PLUGIN_VERSION, key: "settings", normalize: normalizeSettings });
      this.settings = normalizeSettings(this._settingsStore.load().settings);
      this.detach = this._settingsStore.attachLifecycle({ onRemoteChange: /* @__PURE__ */ __name(() => this.apply(), "onRemoteChange") });
      this.ui.injectCSS(PANEL_CSS);
      this.ui.injectCSS(journal_default);
      installInstantTooltip();
      this.ui.registerCustomPanelType(settingsType, (panel2) => {
        panel2.setTitle(name);
        this.settingsRoot = panel2.getElement();
        this.renderSettings();
      });
      this.settingsCommand = this.ui.addCommandPaletteCommand({
        label: "Plugin: Continuous Journal",
        icon: "calendar",
        onSelected: /* @__PURE__ */ __name(() => void this.openSettings(), "onSelected")
      });
      this.settingsRoot = document.querySelector(".plg-continuous-journal-settings")?.parentElement || null;
      if (this.settingsRoot) this.renderSettings();
      if (this.disabled) return;
      window.addEventListener("keydown", this.onKey, true);
      for (const type of ["beforeinput", "paste", "cut"]) window.addEventListener(type, this.guardPreview, true);
      this.handlers.push(
        this.events.on("panel.navigated", (e) => this.bind(e.panel)),
        this.events.on("panel.focused", (e) => {
          this.bind(e.panel);
          this.syncTitle();
        }),
        this.events.on("panel.closed", (e) => {
          const id = e.panel.getId();
          this.pending.delete(id);
          this.unbind(id);
        })
      );
      const changed = /* @__PURE__ */ __name((e) => {
        const linkSource = e.lineItemGuid;
        const segments = this.settings.backlinks && linkSource && "getSegments" in e ? e.getSegments() : null;
        for (const { feed } of this.panes.values()) {
          if (e.recordGuid) feed?.refresh(e.recordGuid);
          if (linkSource) feed?.refreshLinks(linkSource, segments || []);
        }
      }, "changed");
      this.handlers.push(this.events.on("record.created", changed), this.events.on("lineitem.deleted", changed));
      for (
        const event of
        /** @type {const} */
        ["lineitem.created", "lineitem.updated", "lineitem.undeleted", "lineitem.moved"]
      ) {
        this.handlers.push(this.events.on(event, changed));
      }
      for (const panel2 of this.ui.getPanels()) this.bind(panel2);
    }
    onUnload() {
      this.disabled = true;
      this.syncTitle();
      this.cancelSettle?.();
      window.removeEventListener("keydown", this.onKey, true);
      for (const type of ["beforeinput", "paste", "cut"]) window.removeEventListener(type, this.guardPreview, true);
      this.detach?.();
      this.settingsCommand?.remove();
      for (const id of this.handlers) this.events.off(id);
      for (const id of this.retries.keys()) this.unbind(id);
      for (const id of this.panes.keys()) this.unbind(id);
      this.pending.clear();
    }
    /** @param {Event} event */
    inControl(event) {
      return event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest('input, textarea, select, .tps-panel, .cj-range-toggle, .sidebar, [role="textbox"], .cj-text[tabindex], .cj-text a[href]')) || modalOpen() || document.querySelector(".tps-key-chip[data-capturing]");
    }
    // Thymer routes input through a keyboard sink outside the editor DOM.
    // In preview mode focus belongs to the date, never the hidden caret.
    /** @param {Event} event */
    guardPreview = /* @__PURE__ */ __name((event) => {
      const panel2 = this.ui.getActivePanel();
      const feed = panel2 && this.panes.get(panel2.getId())?.feed;
      if (!feed || this.inControl(event)) return;
      if (feed.editing && !(event.target instanceof Element && event.target.closest(".cj-day-title, .cj-fold"))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, "guardPreview");
    /** @param {KeyboardEvent} event */
    onKey = /* @__PURE__ */ __name((event) => {
      if (this.disabled || event.defaultPrevented || event.isComposing) return;
      const panel2 = this.ui.getActivePanel();
      const pane = panel2 && this.panes.get(panel2.getId());
      if (!pane || !panel2.isActive()) return;
      if (pane.menu.button.getAttribute("aria-expanded") === "true") return;
      const pending = this.pending.get(panel2.getId());
      if (!pane.editor.isConnected && !pending) return;
      const action = shortcut(this.settings, event, !!pane.feed, !!pane.feed?.editing);
      const feed = pane.feed;
      const header = isKeyboardSink(event.target) || event.target === document.body || event.target === window ? feed?.dateCursor?.header : event.target;
      const selected = feed && header instanceof HTMLButtonElement && header.classList.contains("cj-day-title") ? feed.days.find((day) => day.header === header) : void 0;
      const onUpcoming = action === "toggleUpcoming" || feed && header === feed.fold;
      const fold = action === "toggleUpcoming" ? "toggle" : !action && (onUpcoming || selected) ? foldCommand(event) : void 0;
      if (fold && feed && onUpcoming) {
        if (this.inControl(event) || !feed.upcomingVisible()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) feed.setFolded(fold === "toggle" ? !feed.folded : fold === "fold");
        return;
      }
      const step = pane.feed && !action ? arrowStep(event) : 0;
      if (!action && !step && !selected && !onUpcoming && (!feed || feed.editing)) return;
      if (this.inControl(event)) return;
      if (action === "collapse" || step || fold) {
        if ([...document.querySelectorAll(".autocomplete")].some((el2) => el2.getClientRects().length)) return;
        if (feed && selected && (fold || action === "collapse")) {
          event.preventDefault();
          event.stopImmediatePropagation();
          const expanded = feed.isExpanded(selected.key);
          if (!event.repeat && (fold === "toggle" || expanded !== (fold === "unfold"))) feed.toggle(selected, true);
          return;
        }
        if (step) {
          const move = pending?.move || feed?.landing;
          if (move) move.again = step;
          else if (!pending && !feed?.crossDay(step) && !selected && !onUpcoming) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        const entry = feed?.find(pane.record);
        if (!feed || !entry) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        feed.toggle(entry);
        return;
      }
      if (!action) {
        if (selected || onUpcoming || pending || feed?.landing) {
          if (event.key !== "Tab") event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        if (event.key === "Tab" || event.target instanceof HTMLButtonElement && ["Enter", " "].includes(event.key)) {
          event.stopPropagation();
          return;
        }
        if (!event.metaKey && !event.ctrlKey && event.key.length === 1 || ["Enter", "Backspace", "Delete"].includes(event.key)) this.guardPreview(event);
        return;
      }
      if (action === "today" && this.settings.today === "default") {
        const users = this.data.getActiveUsers();
        if (users[0]?.guid !== pane.feed?.userGuid) return;
        if (users.length > 1 && pane.feed?.atToday() && pane.feed.editing && pane.feed.editor.querySelector(".listview-focus .listitem-with-caret")) return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      if (action === "toggle") this.choose(!this.continuous, pane);
      else if (action === "toggleBacklinks") this.update({ backlinks: !this.settings.backlinks });
      else if (action !== "toggleUpcoming") pane.feed?.jump(action);
    }, "onKey");
    /** @param {string} message */
    warn = /* @__PURE__ */ __name((message) => {
      this.ui.addToaster({ title: name, message, dismissible: true, autoDestroyTime: 4500 });
    }, "warn");
    syncTitle() {
      const active = !this.disabled && this.ui.getActivePanel();
      const pane = active && this.panes.get(active.getId());
      if (pane && pane.feed) {
        this.restoreTitle ??= pinJournalTitle(pane.scroller.ownerDocument);
      } else {
        this.restoreTitle?.();
        this.restoreTitle = void 0;
      }
    }
    /** @param {string} id @param {boolean} [leavingJournal] */
    unbind(id, leavingJournal = false) {
      window.clearTimeout(this.retries.get(id));
      this.retries.delete(id);
      const pane = this.panes.get(id);
      if (!pane) return;
      pane.observer.disconnect();
      pane.menu.destroy();
      pane.control.remove();
      this.panes.delete(id);
      pane.feed?.close({ toDay: leavingJournal });
      this.syncTitle();
    }
    /** @param {PluginPanel} panel */
    bind(panel2, attempts = 5) {
      if (this.disabled) return;
      const id = panel2.getId();
      window.clearTimeout(this.retries.get(id));
      this.retries.delete(id);
      const editor = panel2.getElement();
      const journalHost = panel2.getType() === "edit_panel" && (!editor?.isConnected || editor.matches(".editor-panel"));
      const record = journalHost ? panel2.getActiveRecord() : null;
      const details = record?.getJournalDetails();
      if (!journalHost || record && !details) {
        this.unbind(id, true);
        this.pending.delete(id);
        return;
      }
      const scroller = (
        /** @type {HTMLElement|null} */
        editor?.closest(".panel-scroller-y")
      );
      const old = this.panes.get(id);
      const bar = scroller?.querySelector(":scope > .panel-bar");
      if (!record || !details || !editor?.isConnected || !scroller || !editor.closest(".panel-body") || !bar || !bar.querySelector('button[data-action^="plugin.journal_"]')) {
        if (attempts) this.retries.set(id, window.setTimeout(() => this.bind(panel2, attempts - 1), 100));
        else {
          this.unbind(id, true);
          this.pending.delete(id);
        }
        return;
      }
      if (old && old.editor === editor && old.scroller === scroller && old.record.guid === record.guid) return;
      const destination = this.pending.get(id);
      if (destination && dayNumber(destination.date) !== dayNumber(details.date)) {
        if (old?.record.guid === record.guid) return;
        this.pending.delete(id);
      }
      const point = this.pending.get(id);
      this.pending.delete(id);
      if (old?.feed && old.feed.userGuid === details.userGuid && old.scroller === scroller) {
        Object.assign(old, { panel: panel2, editor, record });
        old.feed.mount(editor, record, point);
        old.attach();
        return;
      }
      this.unbind(id);
      const control = h("div", { class: "cj-switch", role: "group", "aria-label": "Journal view" });
      for (const mode of modes) {
        control.append(h("button", {
          class: "button-minimal button-small button-minimal-hover view-button",
          type: "button",
          value: mode.value,
          onClick: /* @__PURE__ */ __name(() => this.choose(mode.value === "continuous", pane), "onClick")
        }, mode.label));
      }
      const menu = viewMenu(() => this.settings, (patch) => this.update(patch));
      control.append(menu.button);
      const attach = /* @__PURE__ */ __name(() => {
        if (!pane.editor.isConnected || control.isConnected && !pane.feed) return;
        const currentBar = scroller.querySelector(":scope > .panel-bar");
        const host = currentBar?.querySelector(".panel-plugin-bar-inner");
        if (!currentBar || !host?.querySelector('button[data-action^="plugin.journal_"]')) return;
        observer.disconnect();
        if (!control.isConnected) host.append(control);
        pane.feed?.attachLabel();
        observer.observe(currentBar, { childList: true, subtree: true });
        for (let slot = pane.editor.parentElement; slot; slot = slot.parentElement) {
          observer.observe(slot, { childList: true });
          if (slot === scroller) break;
        }
      }, "attach");
      const observer = new MutationObserver((changes) => {
        if (this.panes.get(id) !== pane) return;
        if (!pane.editor.isConnected || pane.panel.getType() !== "edit_panel" || pane.panel.getElement() !== pane.editor) {
          this.bind(pane.panel);
          return;
        }
        if (changes.some((change) => change.target !== pane.feed?.label)) attach();
      });
      const pane = { panel: panel2, editor, record, scroller, control, menu, observer, attach, feed: null };
      this.panes.set(id, pane);
      attach();
      this.render(pane, point);
    }
    /** @param {Pane} pane @param {Destination} dest */
    navigate(pane, dest) {
      const id = pane.panel.getId();
      if (this.panes.get(id) !== pane) return;
      const failed = /* @__PURE__ */ __name(() => {
        if (this.pending.get(id) === dest) {
          this.pending.delete(id);
          if (pane.feed?.switching === dest) {
            pane.feed.switching = pane.feed.queued = void 0;
            pane.feed.release();
            pane.feed.fill();
          }
        }
        this.warn("Could not open that day");
      }, "failed");
      try {
        if (this.continuous) this.pending.set(id, dest);
        if (!pane.panel.isActive()) this.ui.setActivePanel(pane.panel);
        const { guid, date } = dest;
        const userGuid = pane.record.getJournalDetails()?.userGuid;
        const user = this.data.getActiveUsers().find((u) => u.guid === userGuid);
        const result = guid ? pane.panel.navigateTo({
          type: "edit_panel",
          rootId: guid,
          subId: null,
          workspaceGuid: this.getWorkspaceGuid()
        }) : user ? pane.panel.navigateToJournal(user, DateTime.dateOnly(date.getFullYear(), date.getMonth(), date.getDate())) : false;
        Promise.resolve(result).then((ok) => {
          if (ok === false) failed();
        }).catch(failed);
      } catch {
        failed();
      }
    }
    /** @param {Pane} pane @param {Destination} [destination] */
    render(pane, destination) {
      pane.menu.update();
      for (const b of pane.control.querySelectorAll("button")) {
        if (b === pane.menu.button) continue;
        b.setAttribute("aria-pressed", String(this.continuous === (b.value === "continuous")));
      }
      if (!this.continuous) {
        pane.feed?.close({ toDay: true });
        pane.feed = null;
      } else if (pane.feed) {
        pane.feed.configure(this.settings);
      } else {
        const feed = new Feed(this, pane.scroller, pane.editor, pane.record, (dest) => this.navigate(pane, dest), this.warn, this.settings);
        pane.feed = feed;
        void feed.start(destination).catch(() => {
          if (feed.closed) return;
          feed.close();
          pane.feed = null;
          this.syncTitle();
          this.warn("Could not load the journal. Select Continuous to retry.");
        });
      }
      this.syncTitle();
    }
    /** @param {boolean} next @param {Pane} [pane] */
    choose(next, pane) {
      if (pane && !next && !this.continuous) {
        pane.scroller.scrollTop = 0;
        return;
      }
      const dest = !next && pane?.feed?.destination(pane.feed.current());
      if (this.continuous !== next) this._settingsStore.update({ continuous: next });
      this.apply();
      if (pane && dest && dest.guid !== pane.record.guid) this.navigate(pane, dest);
    }
    apply(repaintSettings = true) {
      this.settings = normalizeSettings(this._settingsStore.get());
      for (const pane of this.panes.values()) this.render(pane);
      if (repaintSettings) this.renderSettings();
    }
    async openSettings() {
      if (this.opening || this.settingsRoot?.isConnected) return;
      this.opening = true;
      try {
        const panel2 = await this.ui.createPanel();
        if (panel2) panel2.navigateToCustomType(settingsType);
        else this.warn("Could not open settings");
      } finally {
        this.opening = false;
      }
    }
    /** @param {Partial<Settings>} patch */
    update(patch) {
      this._settingsStore.update(patch);
      this.apply();
    }
    /** @param {Action} action @param {string} combo */
    rebind(action, combo) {
      if (!validShortcut(combo)) {
        this.warn("Choose a shortcut with a modifier or a function key");
        this.renderSettings();
        return;
      }
      if (combo && actions.some((other) => other !== action && binding(this.settings, other) === combo)) {
        this.warn("That shortcut is already assigned");
        this.renderSettings();
        return;
      }
      this.update({ [action]: combo });
    }
    renderSettings() {
      const root = this.settingsRoot;
      if (!root?.isConnected) return;
      const store = this._settingsStore;
      const s = this.settings;
      const options = section({
        label: "Options",
        body: [
          tabs({ options: modes, value: s.continuous ? "continuous" : "day", onChange: /* @__PURE__ */ __name((v) => this.choose(v === "continuous"), "onChange") })
        ]
      });
      options.querySelector(".tps-section-label")?.append(h("button", {
        type: "button",
        class: "tps-num-reset",
        onClick: /* @__PURE__ */ __name(() => this.update(defaults), "onClick")
      }, "Restore defaults"));
      const scope = {
        diverged: store.isDiverged(),
        localUnavailable: store.isLocalUnavailable(),
        onDiscard: /* @__PURE__ */ __name(() => {
          store.discardLocal();
          this.apply();
        }, "onDiscard"),
        onPush: /* @__PURE__ */ __name(async () => {
          if (!await store.pushToAll()) {
            this.warn("Could not apply settings to all devices");
            this.renderSettings();
            return;
          }
          this.cancelSettle?.();
          this.cancelSettle = store.settleAfterPush({ onAdopt: /* @__PURE__ */ __name(() => this.apply(), "onAdopt"), refreshPill: /* @__PURE__ */ __name(() => this.renderSettings(), "refreshPill") });
        }, "onPush")
      };
      const { check, writing, headingGap, monthSize, ranges, order, backlinks } = displayControls(s, (patch, keepInput) => {
        if (!keepInput) return this.update(patch);
        store.update(patch);
        this.apply(false);
        root.querySelector(".tps-scope")?.replaceWith(scopeCluster({ ...scope, diverged: store.isDiverged() }));
      });
      root.replaceChildren(settingsPanelShell({
        pluginClass: "plg-continuous-journal-settings",
        conf: this.getConfiguration(),
        version: PLUGIN_VERSION,
        feedback: { data: this.data },
        killSwitch: {
          on: !this.disabled,
          onToggle: /* @__PURE__ */ __name(async (on) => {
            if (!await this._settingsStore.setDisabled(!on)) {
              this.warn("Could not save the switch");
              this.renderSettings();
            }
          }, "onToggle")
        },
        scope,
        sections: [
          options,
          section({ label: "Date range", body: [
            check("rangeMenu", "Show view menu beside Continuous"),
            ...ranges()
          ] }),
          section({ label: "Day heading size", body: [
            tabs({
              options: dayHeadingLevels.map((level) => ({ value: String(level), label: "H" + level })),
              value: String(s.dayHeading),
              onChange: /* @__PURE__ */ __name((v) => this.update({ dayHeading: Number(v) }), "onChange")
            }),
            headingGap()
          ] }),
          section({ label: "Between days", body: [
            tabs({
              options: [{ value: "none", label: "None" }, { value: "blank", label: "Blank line" }, { value: "line", label: "Divider" }],
              value: s.daySeparator,
              onChange: /* @__PURE__ */ __name((daySeparator) => this.update({ daySeparator }), "onChange")
            })
          ] }),
          section({ label: "Month markers", body: [
            check("months", "Show month dividers"),
            s.months && check("doubleMonthLine", "Double line"),
            s.months && tabs({
              options: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }],
              value: s.monthAlign,
              onChange: /* @__PURE__ */ __name((monthAlign) => this.update({ monthAlign }), "onChange")
            }),
            s.months && monthSize()
          ] }),
          section({ label: "Display", body: [
            check("showToday", "Always show today"),
            check("compact", "Compact empty days"),
            check("compactCollapsed", "Compact collapsed days"),
            check("hoverRows", "Highlight rows on hover"),
            check("images", "Show images in previews"),
            backlinks(),
            check("upcoming", "Show Upcoming on today\u2019s page")
          ] }),
          section({ label: "Writing space", body: [writing()] }),
          section({ label: "Navigation", body: [
            order(),
            check("remember", "Remember scroll position")
          ] }),
          section({ label: "Shortcuts", body: [
            check("escapeToCollapse", "Press Esc to collapse the open day"),
            ...actions.map((action) => keyRow({
              label: labels[action],
              combo: binding(s, action),
              onChange: /* @__PURE__ */ __name((combo) => this.rebind(action, combo), "onChange"),
              onClear: /* @__PURE__ */ __name(() => this.rebind(action, ""), "onClear")
            }))
          ] })
        ]
      }));
    }
  };
  return __toCommonJS(plugin_exports);
})();
var Plugin = plugins.Plugin;
