import QtQuick
import Quickshell
import Quickshell.Io
import "widget"

ShellRoot {
  id: test
  StayAwake { id: indicator }
  Process { id: external }
  property int step: 0
  Timer {
    interval: 120
    repeat: true
    running: true
    onTriggered: {
      if (external.running) return
      switch (test.step) {
      case 0:
        if (indicator.observed !== false) return
        indicator.triggerPress(Qt.RightButton)
        break
      case 1:
        if (indicator.observed !== false) return
        external.command = ["omarchy-toggle-idle", "stay-awake"]
        external.running = true
        break
      case 2:
        if (indicator.observed !== true) return
        indicator.triggerPress(Qt.LeftButton)
        break
      case 3:
        if (indicator.observed !== false) return
        indicator.triggerPress(Qt.LeftButton)
        break
      case 4:
        if (indicator.observed !== true) return
        external.command = ["omarchy-toggle-idle", "allow-idle"]
        external.running = true
        break
      case 5:
        if (indicator.observed !== false) return
        indicator.acceptStatus('{"enabled":"yes"}')
        if (indicator.observed !== null) throw Error("Malformed state accepted")
        indicator.triggerPress(Qt.LeftButton)
        break
      case 6:
        if (indicator.observed !== null) throw Error("Unknown state allowed a write")
        console.log("PASS Stay Awake external ON/OFF and flyout OFF/ON; unknown state refused")
        Qt.quit()
        return
      }
      console.log("step", test.step)
      test.step++
    }
  }
}
