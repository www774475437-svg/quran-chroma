// القرآن كروما — نسخة الآيفون. تطوير: أبو عبد الرحمن أحمد الأثري
// صفحات التطبيق كلها داخله (مجلد web)، فيفتح ويعمل بلا إنترنت. تُعرض في WKWebView، ومعها حفظ الفيديو في «الصور» ومشاركته.
import UIKit
import WebKit
import Photos
import AVFoundation
import AuthenticationServices
import StoreKit
import UserNotifications

private let siteURL = URL(string: "https://chromaquran.com/")!   // للروابط الخارجية ولنقل إعدادات النسخ القديمة فقط
private let bg = UIColor(red: 0.071, green: 0.067, blue: 0.055, alpha: 1)

/// غطاء هادئ فيه شعار التطبيق وحده: عند الفتح حتى تجهز الصفحة، وبين التطبيقات المفتوحة
final class CoverView: UIView {
    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = UIColor(named: "LaunchBg") ?? bg
        autoresizingMask = [.flexibleWidth, .flexibleHeight]
        let logo = UIImageView(image: UIImage(named: "LaunchLogo"))
        logo.translatesAutoresizingMaskIntoConstraints = false
        addSubview(logo)
        NSLayoutConstraint.activate([logo.centerXAnchor.constraint(equalTo: centerXAnchor), logo.centerYAnchor.constraint(equalTo: centerYAnchor)])
    }
    required init?(coder: NSCoder) { fatalError() }
}

@main
class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // حتى يُسمع الصوت ولو كان زر الصامت مفعّلاً
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        let w = UIWindow(frame: UIScreen.main.bounds)
        w.backgroundColor = bg
        let vc = WebVC()
        w.rootViewController = vc
        w.makeKeyAndVisible()
        window = w
        showCover()
        DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in self?.launched() }   // لا يبقى الغطاء ولو تعثّرت الصفحة
        UNUserNotificationCenter.current().delegate = self
        if let item = launchOptions?[.shortcutItem] as? UIApplicationShortcutItem { vc.runAction(item.type) ; return false }
        return true
    }

    private var cover: CoverView?
    private var launching = true
    private func showCover() {
        guard cover == nil, let w = window else { return }
        let c = CoverView(frame: w.bounds)
        w.addSubview(c); cover = c
    }
    private func hideCover() {
        guard let c = cover else { return }
        cover = nil
        UIView.animate(withDuration: 0.25, animations: { c.alpha = 0 }, completion: { _ in c.removeFromSuperview() })
    }
    /// الصفحة جهزت: يُرفع غطاء البداية
    func launched() { guard launching else { return }; launching = false; hideCover() }
    func applicationDidEnterBackground(_ application: UIApplication) { showCover() }
    func applicationWillEnterForeground(_ application: UIApplication) { if !launching { hideCover() } }

    // رمز الجهاز لإشعارات الخادم: يُطلب من الصفحة (pushToken)، ولا يُطلب من أبل إلا إذا كان الإذن موجوداً
    static var pushWait: [(String) -> Void] = []
    static func pushToken(_ done: @escaping (String) -> Void) {
        UNUserNotificationCenter.current().getNotificationSettings { st in
            DispatchQueue.main.async {
                guard st.authorizationStatus == .authorized || st.authorizationStatus == .provisional else { done(""); return }
                pushWait.append(done)
                UIApplication.shared.registerForRemoteNotifications()
                DispatchQueue.main.asyncAfter(deadline: .now() + 15) { pushDone("") }
            }
        }
    }
    static func pushDone(_ t: String) { let w = pushWait; pushWait = []; w.forEach { $0(t) } }
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        AppDelegate.pushDone(deviceToken.map { String(format: "%02x", $0) }.joined())
    }
    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        AppDelegate.pushDone("")
    }

    /// التذكير يظهر ولو كان التطبيق مفتوحاً، والضغط عليه يفتح ما فيه داخل التطبيق
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        if #available(iOS 14.0, *) { completionHandler([.banner, .sound]) } else { completionHandler([.alert, .sound]) }
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        let id = (response.notification.request.content.userInfo["a"] as? String) ?? ""
        if id.range(of: "^[A-Za-z0-9_-]{1,40}$", options: .regularExpression) != nil {
            (window?.rootViewController as? WebVC)?.runAction("note.note_" + id)
        }
        completionHandler()
    }

    /// الضغط المطوّل على أيقونة التطبيق: «ابحث عن آية»، «اختر الآيات»، «فيديو للنشر»، «المقاطع»
    func application(_ application: UIApplication, performActionFor shortcutItem: UIApplicationShortcutItem,
                     completionHandler: @escaping (Bool) -> Void) {
        (window?.rootViewController as? WebVC)?.runAction(shortcutItem.type)
        completionHandler(true)
    }
}

/// يقدّم ملفات التطبيق المضمّنة داخله (مجلد web)، فيعمل التطبيق بلا إنترنت من أول مرة.
final class LocalFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "qclocal"
    static let start = URL(string: "qclocal://app/index.html")!
    private static let types: [String: String] = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "mjs": "text/javascript; charset=utf-8", "onnx": "application/octet-stream", "tflite": "application/octet-stream", "css": "text/css; charset=utf-8",
        "json": "application/json; charset=utf-8", "webmanifest": "application/manifest+json", "txt": "text/plain; charset=utf-8",
        "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "svg": "image/svg+xml", "webp": "image/webp",
        "woff2": "font/woff2", "woff": "font/woff", "ttf": "font/ttf", "otf": "font/otf",
        "mp4": "video/mp4", "mov": "video/quicktime", "mp3": "audio/mpeg", "m4a": "audio/mp4", "wav": "audio/wav",
        "wasm": "application/wasm", "gif": "image/gif", "ico": "image/x-icon", "xml": "application/xml",
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, let root = Bundle.main.resourceURL?.appendingPathComponent("web", isDirectory: true) else {
            task.didFailWithError(URLError(.badURL)); return
        }
        var rel = url.path
        if rel.isEmpty || rel == "/" { rel = "/index.html" }
        let file = root.appendingPathComponent(String(rel.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.standardizedFileURL.path), let data = try? Data(contentsOf: file) else {
            let r = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!
            task.didReceive(r); task.didReceive(Data()); task.didFinish(); return
        }
        let type = LocalFiles.types[file.pathExtension.lowercased()] ?? "application/octet-stream"
        var head = ["Content-Type": type, "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache", "Accept-Ranges": "bytes"]
        // طلب جزء من الملف (bytes=a-b): يطلبه مشغّل الفيديو والصوت
        if let range = task.request.value(forHTTPHeaderField: "Range"), range.hasPrefix("bytes="), data.count > 0 {
            let parts = range.dropFirst(6).split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false)
            let total = data.count
            var from = 0, to = total - 1
            if parts.count == 2 {
                if parts[0].isEmpty, let n = Int(parts[1]) { from = max(0, total - n) }          // آخر n بايت
                else if let a = Int(parts[0]) { from = a; if let b = Int(parts[1]) { to = min(b, total - 1) } }
            }
            if from <= to && from < total {
                let piece = data.subdata(in: from..<(to + 1))
                head["Content-Range"] = "bytes \(from)-\(to)/\(total)"
                head["Content-Length"] = String(piece.count)
                let r = HTTPURLResponse(url: url, statusCode: 206, httpVersion: "HTTP/1.1", headerFields: head)!
                task.didReceive(r); task.didReceive(piece); task.didFinish(); return
            }
        }
        head["Content-Length"] = String(data.count)
        let r = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: head)!
        task.didReceive(r); task.didReceive(data); task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class WebVC: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    private var appleReply: ReplyOnce?
    private var appleCtl: ASAuthorizationController?
    private var webSession: ASWebAuthenticationSession?
    private var web: WKWebView!
    private var mover: OldDataMover?
    private let errorBox = UIStackView()
    private var saveHandle: FileHandle?
    private var saveURL: URL?
    private var savedAssetId: String?      // معرّف المقطع في «الصور» بعد حفظه: يفتح به إنستغرام

    /// لون كتابة شريط الحالة يتبع الصفحة: داكن على الصفحة الفاتحة، وأبيض على الداكنة (تخبرنا به الصفحة)
    private var lightPage = false
    override var preferredStatusBarStyle: UIStatusBarStyle { lightPage ? .darkContent : .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = bg

        installWeb()

        // ساعة أبل: أوامر الساعة تُنفَّذ في الصفحة (QCWATCH في web/qcw.js)، وحال الاستماع يُرسل إليها
        PhoneWatchLink.shared.run = { [weak self] cmd, n in
            try? AVAudioSession.sharedInstance().setActive(true)
            self?.web?.evaluateJavaScript("window.QCWATCH && QCWATCH.cmd('\(cmd)', \(n))", completionHandler: nil)
        }
        PhoneWatchLink.shared.ask = { [weak self] done in
            guard let web = self?.web else { done([:]); return }
            web.evaluateJavaScript("window.QCWATCH ? JSON.stringify(QCWATCH.state()) : ''") { v, _ in
                guard let str = v as? String, let d = str.data(using: .utf8),
                      let o = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] else { done([:]); return }
                done(o)
            }
        }
        PhoneWatchLink.shared.start()

        // الصوت: بعد مكالمة أو سيري أو صوت تطبيق آخر، أو عند الرجوع للتطبيق، يُعاد تفعيل جلسة الصوت وتُوقَظ الصفحة
        // (بدونه قد يعلق صوت الصفحة فيتجمّد التشغيل)
        let nc = NotificationCenter.default
        nc.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] n in
            guard let raw = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
                  AVAudioSession.InterruptionType(rawValue: raw) == .ended else { return }
            self?.wakeAudio()
        }
        nc.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.wakeAudio()
        }

        // صفحة «لا يوجد اتصال»
        let label = UILabel()
        label.text = "تعذّر فتح التطبيق. أعد المحاولة."
        label.textColor = .white
        label.textAlignment = .center
        label.numberOfLines = 0
        label.font = .systemFont(ofSize: 17)
        let retry = UIButton(type: .system)
        retry.setTitle("إعادة المحاولة", for: .normal)
        retry.titleLabel?.font = .boldSystemFont(ofSize: 18)
        retry.tintColor = UIColor(red: 0.78, green: 0.62, blue: 0.29, alpha: 1)
        retry.addTarget(self, action: #selector(reload), for: .touchUpInside)
        errorBox.axis = .vertical
        errorBox.spacing = 18
        errorBox.addArrangedSubview(label)
        errorBox.addArrangedSubview(retry)
        errorBox.isHidden = true
        errorBox.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(errorBox)
        NSLayoutConstraint.activate([
            errorBox.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            errorBox.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 32),
            errorBox.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -32),
        ])

        reload()

        // مرة واحدة بعد التحديث: ما حفظه المستخدم حين كان التطبيق يفتح من الموقع (إعداداته وتسجيل دخوله) يُنقل إلى هنا
        if !UserDefaults.standard.bool(forKey: OldDataMover.doneKey) {
            let m = OldDataMover()
            mover = m
            m.start { [weak self] json in self?.oldData = json; self?.applyOldData() }
        }
    }

    private var oldData: String?
    private func applyOldData() {
        guard pageReady, let json = oldData else { return }
        oldData = nil
        web.callAsyncJavaScript("return (window.qcImportOld ? await window.qcImportOld(JSON.parse(d)) : 'nofn')", arguments: ["d": json], in: nil, in: .page) { [weak self] res in
            if case .success = res { UserDefaults.standard.set(true, forKey: OldDataMover.doneKey) }
            self?.mover = nil
        }
    }

    /// ينشئ نافذة العرض، وصفحاتها من الملفات المضمّنة داخل التطبيق
    private func installWeb() {
        if web != nil {
            web.configuration.userContentController.removeScriptMessageHandler(forName: "qc", contentWorld: .page)
            web.removeFromSuperview()
        }
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.setURLSchemeHandler(LocalFiles(), forURLScheme: LocalFiles.scheme)
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "qc")
        #if targetEnvironment(simulator)
        SelfTest.prepare(cfg)
        #endif

        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = bg
        web.scrollView.backgroundColor = bg
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        web.translatesAutoresizingMaskIntoConstraints = false
        view.insertSubview(web, at: 0)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
    }

    private var pendingAction: String?
    private var pageReady = false

    func runAction(_ type: String) {
        let a = type.components(separatedBy: ".").last ?? ""
        if pageReady { web.evaluateJavaScript("window.qcAction && qcAction('\(a)')", completionHandler: nil) }
        else { pendingAction = a }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        pageReady = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { (UIApplication.shared.delegate as? AppDelegate)?.launched() }
        applyOldData()
        #if targetEnvironment(simulator)
        SelfTest.run(webView)
        #endif
        if let a = pendingAction {
            pendingAction = nil
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { [weak self] in
                self?.web.evaluateJavaScript("window.qcAction && qcAction('\(a)')", completionHandler: nil)
            }
        }
    }

    @objc private func reload() {
        pageReady = false
        errorBox.isHidden = true
        web.isHidden = false
        #if targetEnvironment(simulator)
        if SelfTest.fromSite { web.load(URLRequest(url: siteURL)); return }   // للمقارنة في الفحص فقط
        #endif
        web.load(URLRequest(url: LocalFiles.start))
    }

    private func showError() {
        web.isHidden = true
        errorBox.isHidden = false
    }

    // MARK: التنقل

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        let scheme = url.scheme ?? ""
        if scheme == "about" || scheme == "blob" || scheme == "data" { decisionHandler(.allow); return }
        if scheme == LocalFiles.scheme {
            // صفحة داخلية غير الصفحة الرئيسية (كسياسة الخصوصية) تُعرض في نافذة فوق التطبيق، فلا يغادر المستخدم عمله
            if navigationAction.targetFrame?.isMainFrame == true, navigationAction.navigationType == .linkActivated,
               !url.path.hasSuffix("/index.html"), url.path != "/", !url.path.isEmpty {
                showLocalPage(url); decisionHandler(.cancel); return
            }
            decisionHandler(.allow); return
        }
        if navigationAction.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        #if targetEnvironment(simulator)
        if SelfTest.fromSite, url.host == siteURL.host { decisionHandler(.allow); return }
        #endif
        // أي رابط خارجي يُفتح في المتصفح أو تطبيقه
        UIApplication.shared.open(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            if url.scheme == LocalFiles.scheme { showLocalPage(url) } else { UIApplication.shared.open(url) }
        }
        return nil
    }

    private func showLocalPage(_ url: URL) {
        let nav = UINavigationController(rootViewController: LocalPageVC(url: url))
        nav.overrideUserInterfaceStyle = .dark
        present(nav, animated: true)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        showError()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { reload() }

    // MARK: نوافذ الصفحة (alert / confirm)

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "حسناً", style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "إلغاء", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "موافق", style: .default) { _ in completionHandler(true) })
        present(a, animated: true)
    }

    /// خانة كتابة تطلبها الصفحة (prompt): اسم قالب، رقم شخص، سبب…
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { t in t.text = defaultText; t.textAlignment = .right }
        a.addAction(UIAlertAction(title: "إلغاء", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "موافق", style: .default) { _ in completionHandler(a.textFields?.first?.text ?? "") })
        present(a, animated: true)
    }

    private func wakeAudio() {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
        web?.evaluateJavaScript("window.qcAudioWake && window.qcAudioWake()", completionHandler: nil)
    }

    // MARK: الجسر: حفظ الفيديو ومشاركته

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        let trusted = origin.protocol == LocalFiles.scheme && origin.host == "app"
        guard message.frameInfo.isMainFrame, trusted,
              let body = message.body as? [String: Any], let op = body["op"] as? String else {
            replyHandler(false, nil); return
        }
        switch op {
        case "begin":
            closeSave()
            let mime = (body["mime"] as? String) ?? "video/mp4"
            let ext = mime.contains("webm") ? "webm" : (mime.contains("quicktime") ? "mov" : "mp4")
            let url = FileManager.default.temporaryDirectory.appendingPathComponent("quran-chroma-\(Int(Date().timeIntervalSince1970)).\(ext)")
            FileManager.default.createFile(atPath: url.path, contents: nil)
            saveHandle = try? FileHandle(forWritingTo: url)
            saveURL = saveHandle == nil ? nil : url
            replyHandler(saveHandle != nil, nil)
        case "chunk":
            guard let h = saveHandle, let s = body["data"] as? String, let d = Data(base64Encoded: s) else { replyHandler(false, nil); return }
            do { try h.write(contentsOf: d); replyHandler(true, nil) } catch { replyHandler(false, nil) }
        case "finish":
            closeSave()
            guard let url = saveURL else { replyHandler("", nil); return }
            PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
                guard status == .authorized || status == .limited else {
                    DispatchQueue.main.async { replyHandler("", nil) }
                    return
                }
                var assetId: String?
                PHPhotoLibrary.shared().performChanges({
                    let req = PHAssetCreationRequest.forAsset()
                    req.addResource(with: .video, fileURL: url, options: nil)
                    assetId = req.placeholderForCreatedAsset?.localIdentifier
                }, completionHandler: { ok, _ in
                    DispatchQueue.main.async { self.savedAssetId = ok ? assetId : nil; replyHandler(ok ? "في تطبيق الصور" : "", nil) }
                })
            }
        case "apple":
            // تسجيل الدخول بحساب Apple: يرجع رمز الهوية ليتحقق منه Firebase
            // كل ردّ يُرسل مرة واحدة فقط، وإلا يتعطل التطبيق
            let hashed = (body["nonce"] as? String) ?? ""
            appleReply?.send(["error": "cancelled"])
            appleReply = ReplyOnce(replyHandler)
            let req = ASAuthorizationAppleIDProvider().createRequest()
            req.requestedScopes = [.fullName, .email]
            req.nonce = hashed
            let c = ASAuthorizationController(authorizationRequests: [req])
            c.delegate = self
            c.presentationContextProvider = self
            appleCtl = c
            c.performRequests()
        case "google":
            // الدخول بحساب جوجل: جوجل يمنعه من صفحة مضمّنة، فتُفتح صفحة الدخول من الموقع في متصفح النظام وتعود برمز الهوية
            guard let str = body["url"] as? String, let u = URL(string: str), u.scheme == "https", u.host == "chromaquran.com" else {
                replyHandler(["error": "bad"], nil); return
            }
            let once = ReplyOnce(replyHandler)
            if let old = webSession { webSession = nil; old.cancel() }
            let ses = ASWebAuthenticationSession(url: u, callbackURLScheme: "qcauth") { [weak self] cb, err in
                DispatchQueue.main.async {
                    self?.webSession = nil
                    if let f = cb?.fragment, !f.isEmpty { once.send(["token": f]); return }
                    let code = (err as NSError?)?.code ?? 0
                    once.send(["error": code == ASWebAuthenticationSessionError.canceledLogin.rawValue ? "cancelled" : "failed:\(code)"])
                }
            }
            ses.presentationContextProvider = self
            ses.prefersEphemeralWebBrowserSession = false
            webSession = ses
            if !ses.start() { webSession = nil; once.send(["error": "nostart"]) }
        case "theme":
            let l = (body["light"] as? Bool) ?? false
            if l != lightPage { lightPage = l; setNeedsStatusBarAppearanceUpdate() }
            replyHandler(true, nil)
        case "notifAsk":
            UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { ok, _ in
                DispatchQueue.main.async { replyHandler(ok, nil) }
            }
        case "pushToken":
            let once = ReplyOnce(replyHandler)
            AppDelegate.pushToken { once.send($0) }
        case "notifSet":
            // جدول التذكيرات: يُلغى القديم كله ثم يُجدوَل الجديد (حتى ٤٠)
            let c = UNUserNotificationCenter.current()
            c.getPendingNotificationRequests { reqs in
                c.removePendingNotificationRequests(withIdentifiers: reqs.map { $0.identifier }.filter { $0.hasPrefix("qcn-") })
                let items = (body["items"] as? [[String: Any]]) ?? []
                let now = Date().timeIntervalSince1970
                for it in items.prefix(40) {
                    guard let id = it["id"] as? String, let at = (it["at"] as? NSNumber)?.doubleValue else { continue }
                    let secs = at / 1000 - now
                    if secs < 30 { continue }
                    let ct = UNMutableNotificationContent()
                    ct.title = (it["t"] as? String) ?? "القرآن كروما"
                    ct.body = (it["b"] as? String) ?? ""
                    ct.sound = .default
                    ct.userInfo = ["a": id]
                    c.add(UNNotificationRequest(identifier: "qcn-" + id, content: ct, trigger: UNTimeIntervalNotificationTrigger(timeInterval: secs, repeats: false)))
                }
                DispatchQueue.main.async { replyHandler(true, nil) }
            }
        case "watch":
            // حال الاستماع من الصفحة، يُرسل إلى ساعة أبل إن وُجدت
            if let st = body["s"] as? [String: Any] { PhoneWatchLink.shared.send(st) }
            replyHandler(true, nil)
        case "awake":
            // إبقاء الشاشة مضاءة أثناء المشاهدة والاستماع (ثم تُترك للقفل بعد مدة يختارها الشخص)
            UIApplication.shared.isIdleTimerDisabled = (body["on"] as? Bool) ?? false
            replyHandler(true, nil)
        case "haptic":
            // اهتزاز خفيف مثل الآيفون: نقرة للأزرار، ونمط مختلف عند انتهاء الحفظ والنشر
            switch (body["kind"] as? String) ?? "tap" {
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "warning": UINotificationFeedbackGenerator().notificationOccurred(.warning)
            case "publish":
                UIImpactFeedbackGenerator(style: .medium).impactOccurred()
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.13) { UIImpactFeedbackGenerator(style: .heavy).impactOccurred() }
            case "select": UISelectionFeedbackGenerator().selectionChanged()
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
            replyHandler(true, nil)
        case "rate":
            // نافذة التقييم الرسمية من أبل داخل التطبيق
            if let scene = view.window?.windowScene { SKStoreReviewController.requestReview(in: scene); replyHandler(true, nil) }
            else { replyHandler(false, nil) }
        case "share":
            guard let url = saveURL else { replyHandler(false, nil); return }
            let vc = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            vc.popoverPresentationController?.sourceView = view
            present(vc, animated: true)
            replyHandler(true, nil)
        case "shareTo":
            // إنستغرام: يفتح المقطع المحفوظ في «الصور» داخل إنستغرام مباشرة. واتساب وغيره: قائمة المشاركة (لا طريق مباشراً إلى الحالة في الآيفون)
            guard let url = saveURL else { replyHandler(false, nil); return }
            let sheet = {
                let vc = UIActivityViewController(activityItems: [url], applicationActivities: nil)
                vc.popoverPresentationController?.sourceView = self.view
                self.present(vc, animated: true)
            }
            if (body["app"] as? String) == "instagram", let id = savedAssetId,
               let q = id.addingPercentEncoding(withAllowedCharacters: .alphanumerics),
               let u = URL(string: "instagram://library?LocalIdentifier=" + q) {
                UIApplication.shared.open(u, options: [:]) { ok in if !ok { sheet() } }
            } else { sheet() }
            replyHandler(true, nil)
        default:
            replyHandler(false, nil)
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { anchor() }
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor { anchor() }
    private func anchor() -> ASPresentationAnchor {
        if let w = view.window { return w }
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        if let w = scenes.flatMap({ $0.windows }).first(where: { $0.isKeyWindow }) ?? scenes.first?.windows.first { return w }
        return ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokData = cred.identityToken, let tok = String(data: tokData, encoding: .utf8) else {
            appleReply?.send(["error": "notoken"]); appleReply = nil; appleCtl = nil; return
        }
        var name = ""
        if let n = cred.fullName { name = [n.givenName, n.familyName].compactMap { $0 }.joined(separator: " ") }
        appleReply?.send(["token": tok, "name": name]); appleReply = nil; appleCtl = nil
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let code = (error as NSError).code
        appleReply?.send(["error": code == ASAuthorizationError.canceled.rawValue ? "cancelled" : "failed:\(code)"]); appleReply = nil; appleCtl = nil
    }

    private func closeSave() {
        try? saveHandle?.close()
        saveHandle = nil
    }
}


/// صفحة داخلية بسيطة (سياسة الخصوصية) تُعرض فوق التطبيق مع زر إغلاق
final class LocalPageVC: UIViewController, WKNavigationDelegate {
    private let url: URL
    init(url: URL) { self.url = url; super.init(nibName: nil, bundle: nil) }
    required init?(coder: NSCoder) { fatalError() }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = bg
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(LocalFiles(), forURLScheme: LocalFiles.scheme)
        let w = WKWebView(frame: view.bounds, configuration: cfg)
        w.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        w.isOpaque = false
        w.backgroundColor = bg
        w.navigationDelegate = self
        view.addSubview(w)
        navigationItem.rightBarButtonItem = UIBarButtonItem(title: "إغلاق", style: .done, target: self, action: #selector(close))
        w.load(URLRequest(url: url))
    }

    @objc private func close() { dismiss(animated: true) }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = navigationAction.request.url else { decisionHandler(.cancel); return }
        if u.scheme == LocalFiles.scheme || u.scheme == "about" { decisionHandler(.allow); return }
        UIApplication.shared.open(u)
        decisionHandler(.cancel)
    }
}

/// كان التطبيق قبل هذه النسخة يفتح صفحاته من الموقع، فحُفظت إعدادات المستخدم وتسجيل دخوله تحت عنوان الموقع.
/// هذا يقرؤها من هناك مرة واحدة (يحتاج الإنترنت تلك المرة) ويسلّمها للصفحة الداخلية. لا يُرسل شيئاً إلى أي مكان.
final class OldDataMover: NSObject, WKNavigationDelegate {
    static let doneKey = "qcOldMoved1"
    private var web: WKWebView?
    private var done: ((String) -> Void)?

    func start(_ done: @escaping (String) -> Void) {
        self.done = done
        let w = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
        w.navigationDelegate = self
        web = w
        var req = URLRequest(url: siteURL.appendingPathComponent("privacy.html"))
        req.timeoutInterval = 20
        w.load(req)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        var js = """
        const out = {ls:{}, auth:null};
        try{ for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); out.ls[k] = localStorage.getItem(k); } }catch(e){}
        try{
          out.auth = await new Promise(res => {
            const r = indexedDB.open("firebaseLocalStorageDb");
            r.onerror = () => res(null);
            r.onupgradeneeded = () => { try{ r.transaction.abort(); }catch(e){} res(null); };
            r.onsuccess = () => { try{ const g = r.result.transaction("firebaseLocalStorage").objectStore("firebaseLocalStorage").getAll(); g.onsuccess = () => res(g.result); g.onerror = () => res(null); }catch(e){ res(null); } };
            setTimeout(() => res(null), 5000);
          });
        }catch(e){}
        return JSON.stringify(out);
        """
        #if targetEnvironment(simulator)
        if ProcessInfo.processInfo.environment["QC_SEED"] != nil { js = "try{ localStorage.setItem('qc_seedtest', 'from-site'); }catch(e){}\n" + js }
        #endif
        webView.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { [weak self] res in
            if case .success(let v) = res, let s = v as? String { self?.done?(s) }
            self?.done = nil
            self?.web = nil
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { web = nil; done = nil }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { web = nil; done = nil }
}

/// يضمن أن الردّ على الصفحة يُرسل مرة واحدة فقط (إرساله مرتين يوقف التطبيق)
final class ReplyOnce {
    private var f: ((Any?, String?) -> Void)?
    init(_ f: @escaping (Any?, String?) -> Void) { self.f = f }
    func send(_ v: Any?) { guard let g = f else { return }; f = nil; g(v, nil) }
}
