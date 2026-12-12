const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const service = fs.readFileSync(path.join(root, "Service.qml"), "utf8");
const indicators = fs.readFileSync(path.join(root, "Indicators.qml"), "utf8");
const gamepad = fs.readFileSync(path.join(root, "indicators", "GamepadMode.qml"), "utf8");
const copyOnSelect = fs.readFileSync(path.join(root, "indicators", "CopyOnSelect.qml"), "utf8");
const stayAwake = fs.readFileSync(path.join(root, "indicators", "StayAwake.qml"), "utf8");
const helper = fs.readFileSync(path.join(root, "keychron-profiles"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const thirdParty = fs.readFileSync(path.join(root, "THIRD_PARTY.md"), "utf8");

test("manifest declares a singleton owned Indicators clone", () => {
  assert.equal(manifest.id, "io.github.ol4vr.keychron-profiles");
  assert.equal(manifest.version, "0.3.0-candidate.1");
  assert.deepEqual(manifest.kinds, ["service", "bar-widget"]);
  assert.equal(manifest.entryPoints.service, "Service.qml");
  assert.equal(manifest.entryPoints.barWidget, "Indicators.qml");
  assert.equal(manifest.barWidget.allowMultiple, false);
  assert.equal(manifest.barWidget.defaultSection, "center");
  assert.equal(manifest.omarchy.clonedFrom, "omarchy.indicators");
  assert.equal(manifest.author, "ol4vr");
  assert.deepEqual(manifest.barWidget.defaults, {});
  assert.equal(manifest.barWidget.schema.some(entry => entry.key === "serial"), false);
});

test("only the process-wide service owns polling and helper processes", () => {
  assert.match(service, /interval: 2000/);
  assert.match(service, /triggeredOnStart: true/);
  assert.equal((service.match(/Process \{/g) || []).length, 4);
  assert.doesNotMatch(gamepad, /Process \{/);
  assert.doesNotMatch(gamepad, /Timer \{/);
  assert.match(gamepad, /serviceFor\("io\.github\.ol4vr\.keychron-profiles"\)/);
  assert.doesNotMatch(service, /--serial|configureSerial/);
  assert.doesNotMatch(indicators, /configureSerial|defaultKeychronSerial/);
});

test("Copy on Select uses the reconciler and verified state", () => {
  assert.match(indicators, /result\.push\("CopyOnSelect"\)/);
  assert.match(service, /reconcile-copy-on-select/);
  assert.match(service, /copyOnSelectCommand\("check"\)/);
  assert.match(service, /"feature-on" : "feature-off"/);
  assert.match(service, /FileView copyOnSelectConfigWatch/);
  assert.match(copyOnSelect, /activeText: ""/u);
  assert.match(copyOnSelect, /inactiveText: ""/u);
  assert.match(copyOnSelect, /Copy on Select/);
  assert.match(copyOnSelect, /root\.service\.setCopyOnSelect\(!root\.featureEnabled\)/);
  assert.doesNotMatch(copyOnSelect, /Process \{|Timer \{/);
});

test("one directly clickable Gamepad toggle replaces the standalone UI", () => {
  assert.equal(fs.existsSync(path.join(root, "BarWidget.qml")), false);
  assert.equal(fs.existsSync(path.join(root, "Panel.qml")), false);
  assert.match(indicators, /result\.push\("GamepadMode"\)/);
  assert.match(gamepad, /root\.service\.selectProfile\(root\.gamepadEnabled \? "default" : "gamepad"\)/);
  assert.doesNotMatch(gamepad, /Panel|Popup|Loader|Fn\s*\+/);
});

test("Stay Awake uses the exact selected Nerd Font glyph without changing behavior", () => {
  assert.match(stayAwake, /activeText: "\u{F15D2}"/u);
  assert.match(stayAwake, /inactiveText: "\u{F15D2}"/u);
  assert.doesNotMatch(stayAwake, /firstPartyServiceFor/);
  assert.match(stayAwake, /"omarchy-toggle-idle", "--status"/);
  assert.doesNotMatch(stayAwake, /\uf0176/);
});

test("toggle state is hardware-confirmed and unavailable states are distinct", () => {
  assert.match(gamepad, /gamepadEnabled: hardwareReady && snapshot\.activeIndex === 2/);
  assert.match(gamepad, /active: root\.unavailable \|\| root\.gamepadEnabled/);
  assert.match(gamepad, /interactive: belongsInBlock && root\.hardwareReady && !root\.busy/);
  assert.match(gamepad, /Color\.urgent/);
  assert.match(gamepad, /Profile 2 active/);
  assert.doesNotMatch(service, /activeIndex\s*=\s*[02]/);
});

test("helper source contains only the approved HE command constants", () => {
  assert.match(helper, /GET_PROFILES_INFO = 0x10/);
  assert.match(helper, /SELECT_PROFILE = 0x11/);
  assert.doesNotMatch(helper, /SET_CURVE|SAVE_PROFILE|RESET_PROFILE|CALIBR/);
  assert.match(helper, /SELECTABLE_PROFILES = \{"default": 0, "gamepad": 2\}/);
  assert.match(helper, /\("3434", "0EA0"\)/);
  assert.match(helper, /\("3434", "0EA1"\)/);
  assert.match(helper, /\("3434", "0B16"\)/);
  assert.match(helper, /Multiple supported wired Keychron HE keyboards are connected/);
});

test("release documentation records recovery, clone reconciliation, and hardware limits", () => {
  assert.match(readme, /scripts\/plugins\/reconcile/);
  assert.match(readme, /Omarchy Indicators clone maintenance/);
  assert.match(readme, /K10 HE and Q1 HE/);
  assert.match(readme, /If both are\s+present/);
  assert.match(thirdParty, /c668141e9c42b13c80c9ca4ea108e11708c5e8a5/);
  assert.match(thirdParty, /No mutable\s+upstream branch is an automatic update authority/);
});
