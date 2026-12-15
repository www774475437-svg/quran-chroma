// القرآن كروما — نسخة الآيفون. تطوير: أبو عبد الرحمن أحمد الأثري
// يعرض التطبيق داخل WKWebView، ويضيف حفظ الفيديو في «الصور» ومشاركته.
import UIKit
import WebKit
import Photos
import AVFoundation
import AuthenticationServices
import StoreKit

private let startURL = URL(string: "https://chromaquran.com/")!
private let appHost = "chromaquran.com"
private let bg = UIColor(red: 0.071, green: 0.067, blue: 0.055, alpha: 1)

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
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
        if let item = launchOptions?[.shortcutItem] as? UIApplicationShortcutItem { vc.runAction(item.type) ; return false }
        return true
    }

    /// الضغط المطوّل على أيقونة التطبيق: «ابحث عن آية»، «اختر الآيات»، «فيديو للنشر»، «المقاطع»
    func application(_ application: UIApplication, performActionFor shortcutItem: UIApplicationShortcutItem,
                     completionHandler: @escaping (Bool) -> Void) {
        (window?.rootViewController as? WebVC)?.runAction(shortcutItem.type)
        completionHandler(true)
    }
}

/// يقدّم ملفات التطبيق المضمّنة داخله (مجلد web) عند تعذّر الوصول إلى الموقع، فيعمل التطبيق بلا إنترنت من أول مرة.
final class LocalFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "qclocal"
    static let start = URL(string: "qclocal://app/index.html")!
    private static let types: [String: String] = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8",
        "json": "application/json; charset=utf-8", "webmanifest": "application/manifest+json", "txt": "text/plain; charset=utf-8",
        "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "svg": "image/svg+xml", "webp": "image/webp",
        "woff2": "font/woff2", "woff": "font/woff", "ttf": "font/ttf", "otf": "font/otf",
        "mp4": "video/mp4", "mp3": "audio/mpeg",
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
        let r = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": type, "Content-Length": String(data.count), "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache",
        ])!
        task.didReceive(r); task.didReceive(data); task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class WebVC: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private var appleReply: ((Any?, String?) -> Void)?
    private var web: WKWebView!
    private var usingLocal = false
    private let errorBox = UIStackView()
    private var saveHandle: FileHandle?
    private var saveURL: URL?

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = bg

        installWeb(local: false)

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
        label.text = "تعذّر فتح التطبيق. تأكد من اتصالك بالإنترنت ثم أعد المحاولة."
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
    }

    /// ينشئ نافذة العرض: من الموقع (الأصل)، أو من الملفات المضمّنة داخل التطبيق (عند تعذّر الاتصال)
    private func installWeb(local: Bool) {
        if web != nil {
            web.configuration.userContentController.removeScriptMessageHandler(forName: "qc", contentWorld: .page)
            web.removeFromSuperview()
        }
        usingLocal = local
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        if local { cfg.setURLSchemeHandler(LocalFiles(), forURLScheme: LocalFiles.scheme) }
        else { cfg.limitsNavigationsToAppBoundDomains = true }   // يلزم لعمل التخزين بلا إنترنت (Service Worker)
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "qc")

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
        if usingLocal { installWeb(local: false) }
        web.isHidden = false
        web.load(URLRequest(url: startURL))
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
        if scheme == "about" || scheme == "blob" || scheme == "data" || scheme == LocalFiles.scheme { decisionHandler(.allow); return }
        let inApp = (scheme == "https" && (url.host == appHost || url.host == "www." + appHost))
        if navigationAction.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        if inApp && navigationAction.targetFrame != nil { decisionHandler(.allow); return }
        // أي رابط خارجي يُفتح في المتصفح أو تطبيقه
        UIApplication.shared.open(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url { UIApplication.shared.open(url) }
        return nil
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        if usingLocal { showError(); return }
        // تعذّر الوصول إلى الموقع: يُفتح التطبيق من ملفاته المضمّنة
        installWeb(local: true)
        web.load(URLRequest(url: LocalFiles.start))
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

    private func wakeAudio() {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
        web?.evaluateJavaScript("window.qcAudioWake && window.qcAudioWake()", completionHandler: nil)
    }

    // MARK: الجسر: حفظ الفيديو ومشاركته

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        let trusted = origin.host.hasSuffix(appHost) || (origin.protocol == LocalFiles.scheme && origin.host == "app")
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
                PHPhotoLibrary.shared().performChanges({
                    let req = PHAssetCreationRequest.forAsset()
                    req.addResource(with: .video, fileURL: url, options: nil)
                }, completionHandler: { ok, _ in
                    DispatchQueue.main.async { replyHandler(ok ? "في تطبيق الصور" : "", nil) }
                })
            }
        case "apple":
            // تسجيل الدخول بحساب Apple: يرجع رمز الهوية ليتحقق منه Firebase
            let hashed = (body["nonce"] as? String) ?? ""
            appleReply?(["error": "cancelled"], nil)
            appleReply = replyHandler
            let req = ASAuthorizationAppleIDProvider().createRequest()
            req.requestedScopes = [.fullName, .email]
            req.nonce = hashed
            let c = ASAuthorizationController(authorizationRequests: [req])
            c.delegate = self
            c.presentationContextProvider = self
            c.performRequests()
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
        default:
            replyHandler(false, nil)
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { view.window ?? ASPresentationAnchor() }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let cred = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokData = cred.identityToken, let tok = String(data: tokData, encoding: .utf8) else {
            appleReply?(["error": "notoken"], nil); appleReply = nil; return
        }
        var name = ""
        if let n = cred.fullName { name = [n.givenName, n.familyName].compactMap { $0 }.joined(separator: " ") }
        appleReply?(["token": tok, "name": name], nil); appleReply = nil
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let code = (error as NSError).code
        appleReply?(["error": code == ASAuthorizationError.canceled.rawValue ? "cancelled" : "failed:\(code)"], nil); appleReply = nil
    }

    private func closeSave() {
        try? saveHandle?.close()
        saveHandle = nil
    }
}
