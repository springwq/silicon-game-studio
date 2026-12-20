// Hosted Mac smoke run only. Never request permission or type into another app.
import AppKit
import CoreGraphics

guard CGPreflightPostEventAccess() else {
    print("SKIP Mac system Escape: event posting is not authorized")
    exit(0)
}
guard let pid = Int32(CommandLine.arguments[1]),
      NSWorkspace.shared.frontmostApplication?.processIdentifier == pid else {
    print("SKIP Mac system Escape: game is not frontmost")
    exit(0)
}
guard let down = CGEvent(keyboardEventSource: nil, virtualKey: 53, keyDown: true),
      let up = CGEvent(keyboardEventSource: nil, virtualKey: 53, keyDown: false) else {
    exit(1)
}
down.post(tap: .cghidEventTap)
up.post(tap: .cghidEventTap)
print("Sent Mac system Escape")
