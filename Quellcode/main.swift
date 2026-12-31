// Teigzeit – Fenster mit eingebauter Oberfläche (ui/index.html). Einstellungen liegen in "Daten/" neben der App.
import AppKit
import WebKit
import UserNotifications

let datenDir = Bundle.main.bundleURL.deletingLastPathComponent().appendingPathComponent("Daten")
let datei = datenDir.appendingPathComponent("teigzeit2.json")

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, UNUserNotificationCenterDelegate {
    var window: NSWindow!
    var web: WKWebView!

    func applicationDidFinishLaunching(_ n: Notification) {
        UNUserNotificationCenter.current().delegate = self
        menue()
        let cfg = WKWebViewConfiguration()
        cfg.userContentController.add(self, name: "teig")
        if let d = try? Data(contentsOf: datei), (try? JSONSerialization.jsonObject(with: d)) is [String: Any],
           let s = String(data: d, encoding: .utf8) {
            cfg.userContentController.addUserScript(WKUserScript(source: "window.TEIG_DATEN = \(s);",
                                                                injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        web = WKWebView(frame: .zero, configuration: cfg)
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1240, height: 900),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Teigzeit 2"
        window.minSize = NSSize(width: 420, height: 560)
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("Teigzeit2Main")
        window.makeKeyAndOrderFront(nil)
        let ui = Bundle.main.resourceURL!.appendingPathComponent("ui")
        web.loadFileURL(ui.appendingPathComponent("index.html"), allowingReadAccessTo: ui)
        NSApp.activate(ignoringOtherApps: true)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let b = m.body as? [String: Any], let typ = b["typ"] as? String else { return }
        let zentrale = UNUserNotificationCenter.current()
        switch typ {
        case "sichern":
            guard let s = b["daten"] as? String else { return }
            do {
                try FileManager.default.createDirectory(at: datenDir, withIntermediateDirectories: true)
                try s.write(to: datei, atomically: true, encoding: .utf8)
            } catch { NSLog("Teigzeit: Speichern fehlgeschlagen: \(error)") }
        case "erinnern":
            let liste = b["liste"] as? [[String: Any]] ?? []
            zentrale.removeAllPendingNotificationRequests()
            zentrale.requestAuthorization(options: [.alert, .sound]) { ok, _ in
                guard ok else { return }
                for (i, e) in liste.enumerated() {
                    guard let ms = e["zeit"] as? Double else { continue }
                    let rest = ms / 1000 - Date().timeIntervalSince1970
                    if rest < 1 { continue }
                    let c = UNMutableNotificationContent()
                    c.title = e["titel"] as? String ?? "Teigzeit"
                    c.body = e["text"] as? String ?? ""
                    c.sound = .default
                    let tag = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second],
                                                              from: Date(timeIntervalSince1970: ms / 1000))
                    zentrale.add(UNNotificationRequest(identifier: "schritt\(i)", content: c,
                                                       trigger: UNCalendarNotificationTrigger(dateMatching: tag, repeats: false)))
                }
            }
        case "erinnernAus": zentrale.removeAllPendingNotificationRequests()
        default: break
        }
    }
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification,
                                withCompletionHandler h: @escaping (UNNotificationPresentationOptions) -> Void) { h([.banner, .sound]) }

    func menue() {
        let haupt = NSMenu()
        func unter(_ titel: String, _ e: [(String, Selector, String)]) {
            let i = NSMenuItem(), m = NSMenu(title: titel)
            for (t, s, k) in e { m.addItem(withTitle: t, action: s, keyEquivalent: k) }
            i.submenu = m; haupt.addItem(i)
        }
        unter("Teigzeit", [("Daten-Ordner zeigen", #selector(ordner), "d"), ("Teigzeit ausblenden", #selector(NSApplication.hide(_:)), "h"),
                           ("Teigzeit beenden", #selector(NSApplication.terminate(_:)), "q")])
        unter("Bearbeiten", [("Ausschneiden", #selector(NSText.cut(_:)), "x"), ("Kopieren", #selector(NSText.copy(_:)), "c"),
                             ("Einsetzen", #selector(NSText.paste(_:)), "v"), ("Alles auswählen", #selector(NSText.selectAll(_:)), "a")])
        unter("Fenster", [("Schließen", #selector(NSWindow.performClose(_:)), "w"), ("Im Dock ablegen", #selector(NSWindow.performMiniaturize(_:)), "m")])
        NSApp.mainMenu = haupt
    }
    @objc func ordner() { NSWorkspace.shared.open(datenDir) }
}
let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
