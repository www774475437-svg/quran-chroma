// ساعة أبل (2026-12-22، بطلبه): تطبيق الساعة يعرض ما يُستمع إليه الآن على الآيفون ويتحكم فيه.
// الصفحة تخبرنا بالحال (op: "watch" من web/qcw.js) فنرسله إلى الساعة،
// والساعة ترسل أمراً (تشغيل/إيقاف، التالي، السابق، مؤقت النوم) فننفّذه في الصفحة.
// إن لم تكن هناك ساعة أو لم يُثبَّت تطبيقها فلا يحدث شيء.

import Foundation
import WatchConnectivity

final class PhoneWatchLink: NSObject, WCSessionDelegate {
    static let shared = PhoneWatchLink()

    /// ينفّذ أمر الساعة في الصفحة: toggle، next، previous، sleep (مع عدد الدقائق)
    var run: ((String, Int) -> Void)?
    /// يسأل الصفحة عن الحال الآن (حين تُفتح الساعة)
    var ask: ((@escaping ([String: Any]) -> Void) -> Void)?

    private var last: [String: Any] = [:]
    private static let commands: Set<String> = ["toggle", "next", "previous", "sleep"]

    func start() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    /// ما يُرسل إلى الساعة: قيم بسيطة فقط
    private static func clean(_ s: [String: Any]) -> [String: Any] {
        return [
            "has": (s["has"] as? Bool) ?? false,
            "title": (s["title"] as? String) ?? "",
            "reciter": (s["reciter"] as? String) ?? "",
            "playing": (s["playing"] as? Bool) ?? false,
            "sleep": (s["sleep"] as? Int) ?? 0,
        ]
    }

    /// الحال الجديد من الصفحة
    func send(_ s: [String: Any]) {
        last = PhoneWatchLink.clean(s)
        guard WCSession.isSupported() else { return }
        let ses = WCSession.default
        guard ses.activationState == .activated, ses.isPaired, ses.isWatchAppInstalled else { return }
        try? ses.updateApplicationContext(last)
    }

    // MARK: WCSessionDelegate

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        DispatchQueue.main.async {
            if !self.last.isEmpty { self.send(self.last) }
        }
    }

    func sessionDidBecomeInactive(_ session: WCSession) {}

    func sessionDidDeactivate(_ session: WCSession) {
        WCSession.default.activate()
    }

    func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        handle(message, reply: nil)
    }

    func session(_ session: WCSession, didReceiveMessage message: [String: Any], replyHandler: @escaping ([String: Any]) -> Void) {
        handle(message, reply: replyHandler)
    }

    private func handle(_ m: [String: Any], reply: (([String: Any]) -> Void)?) {
        let cmd = (m["cmd"] as? String) ?? ""
        let n = (m["min"] as? Int) ?? 0
        DispatchQueue.main.async {
            if PhoneWatchLink.commands.contains(cmd) {
                self.run?(cmd, max(0, min(180, n)))
            }
            guard let reply = reply else { return }
            // بعد الأمر بقليل (أو فوراً عند السؤال عن الحال) نردّ بالحال كما هو في الصفحة
            let wait: Double = cmd == "state" ? 0 : 0.6
            DispatchQueue.main.asyncAfter(deadline: .now() + wait) {
                guard let ask = self.ask else { reply(PhoneWatchLink.clean([:])); return }
                ask { s in reply(PhoneWatchLink.clean(s)) }
            }
        }
    }
}
