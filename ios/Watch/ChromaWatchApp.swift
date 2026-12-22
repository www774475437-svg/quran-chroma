// تطبيق ساعة أبل لـ«القرآن كروما» (2026-12-22، بطلبه): للاستماع.
// يعرض ما يُستمع إليه الآن على الآيفون (السورة والقارئ) ويتحكم فيه:
// تشغيل/إيقاف، السورة التالية والسابقة، ومؤقت النوم.
// الصوت يخرج من الآيفون؛ الساعة أداة تحكم. الطرف الآخر: ios/QuranChroma/WatchLink.swift و web/qcw.js.

import SwiftUI
import WatchConnectivity
import WatchKit

// لصور المتجر فقط: يشغّله المحاكي بـ DEMO=1 و PAGE=0..3
let demoW = ProcessInfo.processInfo.environment["DEMO"] == "1"
let demoPage = Int(ProcessInfo.processInfo.environment["PAGE"] ?? "") ?? 0
let wGold = Color(red: 0.82, green: 0.70, blue: 0.48)

/// ما يرسله الآيفون: هل هناك استماع، اسم السورة، القارئ، هل يعمل الآن، وكم دقيقة بقيت لمؤقت النوم.
/// ما ترسله الساعة: toggle، next، previous، sleep (مع الدقائق)، state (سؤال عن الحال).
final class WatchLink: NSObject, ObservableObject, WCSessionDelegate {
  static let I = WatchLink()
  @Published var has = false
  @Published var title = ""
  @Published var reciter = ""
  @Published var playing = false
  @Published var sleep = 0
  @Published var note = ""

  override init() {
    super.init()
    load(UserDefaults.standard.dictionary(forKey: "ctx") ?? [:])
    if demoW {
      fillDemo()
      return
    }
    if WCSession.isSupported() {
      WCSession.default.delegate = self
      WCSession.default.activate()
    }
  }

  func fillDemo() {
    has = demoPage != 3
    title = has ? "سورة طه" : ""
    reciter = has ? "ماهر المعيقلي" : ""
    playing = has
    sleep = demoPage == 1 ? 30 : 0
  }

  func load(_ c: [String: Any]) {
    has = c["has"] as? Bool ?? has
    title = c["title"] as? String ?? title
    reciter = c["reciter"] as? String ?? reciter
    playing = c["playing"] as? Bool ?? playing
    sleep = c["sleep"] as? Int ?? sleep
  }

  func take(_ c: [String: Any]) {
    if c.isEmpty { return }
    load(c)
    var keep = UserDefaults.standard.dictionary(forKey: "ctx") ?? [:]
    for (k, v) in c { keep[k] = v }
    UserDefaults.standard.set(keep, forKey: "ctx")
  }

  func session(_ s: WCSession, activationDidCompleteWith st: WCSessionActivationState, error: Error?) {
    let c = s.receivedApplicationContext
    DispatchQueue.main.async {
      self.take(c)
      self.refresh()
    }
  }

  func session(_ s: WCSession, didReceiveApplicationContext c: [String: Any]) {
    DispatchQueue.main.async { self.take(c) }
  }

  func sessionReachabilityDidChange(_ s: WCSession) {
    DispatchQueue.main.async { self.refresh() }
  }

  private var ready: Bool {
    if demoW { return false }
    let s = WCSession.default
    return s.activationState == .activated && s.isReachable
  }

  /// يسأل الآيفون عن الحال الآن (عند فتح الساعة)
  func refresh() {
    guard ready else { return }
    WCSession.default.sendMessage(["cmd": "state"], replyHandler: { r in
      DispatchQueue.main.async { self.take(r) }
    }, errorHandler: nil)
  }

  func send(_ cmd: String, min: Int = 0) {
    WKInterfaceDevice.current().play(.click)
    if demoW { return }
    guard ready else {
      note = "الآيفون غير متصل"
      DispatchQueue.main.asyncAfter(deadline: .now() + 3) { self.note = "" }
      return
    }
    // يتغيّر الشكل فوراً، ثم يصحّحه ردّ الآيفون
    if cmd == "toggle" { playing.toggle() }
    if cmd == "sleep" { sleep = min }
    WCSession.default.sendMessage(["cmd": cmd, "min": min], replyHandler: { r in
      DispatchQueue.main.async { self.take(r) }
    }, errorHandler: nil)
  }
}

struct SleepOption: Identifiable {
  let id: Int      // الدقائق (0 = مغلق)
  let name: String
}

let sleepOptions = [
  SleepOption(id: 0, name: "مغلق"),
  SleepOption(id: 15, name: "15 دقيقة"),
  SleepOption(id: 30, name: "30 دقيقة"),
  SleepOption(id: 45, name: "45 دقيقة"),
  SleepOption(id: 60, name: "ساعة"),
]

struct SleepSheet: View {
  @ObservedObject var l = WatchLink.I
  @Binding var show: Bool
  var body: some View {
    List {
      Section(header: Text("مؤقت النوم")) {
        ForEach(sleepOptions) { o in
          Button {
            l.send("sleep", min: o.id)
            show = false
          } label: {
            HStack {
              Text(o.name)
              Spacer()
              if o.id == 0 && l.sleep == 0 { Image(systemName: "checkmark").foregroundColor(wGold) }
            }
          }
        }
      }
    }
    .environment(\.layoutDirection, .rightToLeft)
  }
}

struct PlayerPage: View {
  @ObservedObject var l = WatchLink.I
  @Environment(\.scenePhase) private var phase
  @State private var showSleep = demoW && demoPage == 2

  var body: some View {
    VStack(spacing: 6) {
      if l.has {
        Text(l.title).font(.headline).lineLimit(2).multilineTextAlignment(.center).minimumScaleFactor(0.7)
        Text(l.reciter).font(.caption2).foregroundColor(.secondary).lineLimit(1)
      } else {
        Image(systemName: "headphones").font(.title3).foregroundColor(wGold)
        Text("شغّل سورة في «القرآن كروما» على الآيفون").font(.footnote).multilineTextAlignment(.center)
          .lineLimit(3).fixedSize(horizontal: false, vertical: true).padding(.horizontal, 10)
      }
      // كأزرار التشغيل المعروفة في كل مكان: السابق يساراً والتالي يميناً، والسهم يدل على عمله
      HStack(spacing: 16) {
        Button { l.send("previous") } label: { Image(systemName: "backward.end.fill").font(.title3) }
          .buttonStyle(.plain).accessibilityLabel("السورة السابقة")
        Button { l.send("toggle") } label: {
          Image(systemName: l.has && l.playing ? "pause.circle.fill" : "play.circle.fill").font(.system(size: 46)).foregroundColor(wGold)
        }.buttonStyle(.plain).accessibilityLabel(l.has && l.playing ? "إيقاف" : "تشغيل")
        Button { l.send("next") } label: { Image(systemName: "forward.end.fill").font(.title3) }
          .buttonStyle(.plain).accessibilityLabel("السورة التالية")
      }
      .environment(\.layoutDirection, .leftToRight)
      .opacity(l.has ? 1 : 0.5)
      Button { showSleep = true } label: {
        HStack(spacing: 4) {
          Image(systemName: l.sleep > 0 ? "moon.fill" : "moon")
          Text(l.sleep > 0 ? "يتوقف بعد \(l.sleep) د" : "مؤقت النوم")
        }
        .font(.caption2)
        .foregroundColor(l.sleep > 0 ? wGold : .primary)
      }
      .buttonStyle(.bordered)
      .controlSize(.small)
      if !l.note.isEmpty {
        Text(l.note).font(.system(size: 10)).foregroundColor(.secondary)
      }
    }
    .padding(.horizontal, 4)
    .sheet(isPresented: $showSleep) { SleepSheet(show: $showSleep) }
    .onChange(of: phase) { p in
      if p == .active { l.refresh() }
    }
  }
}

@main
struct ChromaWatchApp: App {
  var body: some Scene {
    WindowGroup {
      PlayerPage()
    }
  }
}
