// القرآن كروما — نسخة الآيفون. تطوير: أبو عبد الرحمن أحمد الأثري
// يعرض التطبيق داخل WKWebView، ويضيف حفظ الفيديو في «الصور» ومشاركته.
import UIKit
import WebKit
import Photos
import AVFoundation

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
        w.rootViewController = WebVC()
        w.makeKeyAndVisible()
        window = w
        return true
    }
}

final class WebVC: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
    private var web: WKWebView!
    private let errorBox = UIStackView()
    private var saveHandle: FileHandle?
    private var saveURL: URL?

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = bg

        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.limitsNavigationsToAppBoundDomains = true   // يلزم لعمل التخزين بلا إنترنت (Service Worker)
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
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])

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

    @objc private func reload() {
        errorBox.isHidden = true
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
        if scheme == "about" || scheme == "blob" || scheme == "data" { decisionHandler(.allow); return }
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

    // MARK: الجسر: حفظ الفيديو ومشاركته

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.host.hasSuffix(appHost),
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

    private func closeSave() {
        try? saveHandle?.close()
        saveHandle = nil
    }
}
