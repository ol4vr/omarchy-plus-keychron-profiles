import QtQuick
import Quickshell
import Quickshell.Io
import qs.Ui

BarIndicator {
  id: root

  property var observed: null
  property bool refreshPending: false
  active: observed === true
  activeText: "󱗒"
  inactiveText: "󱗒"
  activeTooltipText: "Allow Idle Lock & Screensaver"
  inactiveTooltipText: observed === null ? "Stay Awake status unavailable" : "Stay Awake"

  function refresh() {
    if (probe.running) refreshPending = true
    else probe.running = true
  }

  function acceptStatus(raw) {
    try {
      const value = JSON.parse(raw).enabled
      root.observed = typeof value === "boolean" ? value : null
    } catch (error) { root.observed = null }
  }

  // The first-party idle service is outside this widget's scoped shell API.
  // Watch its native directory so external creates AND unlinks are observed.
  FileView {
    id: directory
    path: Quickshell.env("HOME") + "/.local/state/omarchy/indicators"
    watchChanges: true
    printErrors: false
    onFileChanged: root.refresh()
  }

  Process {
    id: probe
    command: ["omarchy-toggle-idle", "--status"]
    stdout: StdioCollector { id: result; waitForEnd: true }
    onExited: function(code) {
      root.acceptStatus(code === 0 ? result.text : "")
      directory.reload()
      if (root.refreshPending) {
        root.refreshPending = false
        Qt.callLater(root.refresh)
      }
    }
  }

  Process {
    id: writer
    onExited: function() { root.refresh() }
  }

  Component.onCompleted: refresh()
  onPressed: function(button) {
    if (button !== Qt.LeftButton || root.observed === null || writer.running) return
    writer.command = ["omarchy-toggle-idle", root.active ? "allow-idle" : "stay-awake"]
    writer.running = true
  }
}
