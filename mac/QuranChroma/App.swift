// القرآن كروما — نسخة الماك (تعمل على معالج إنتل ومعالجات Apple). تطوير: أبو عبد الرحمن أحمد الأثري
// يعرض التطبيق داخل WKWebView مثل نسخة الآيفون، ويحفظ الفيديو في مجلد «التنزيلات» ويشاركه.
import Cocoa
import WebKit
import AuthenticationServices

private let startURL = URL(string: "https://chromaquran.com/")!
private let appHost = "chromaquran.com"
private let bg = NSColor(red: 0.071, green: 0.067, blue: 0.055, alpha: 1)
private let gold = NSColor(red: 0.78, green: 0.62, blue: 0.29, alpha: 1)

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var window: NSWindow!
    private let web = WebVC()

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.mainMenu = makeMenu()
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1180, height: 820),
                         styleMask: [.titled, .closable, .miniaturizable, .resizable],
                         backing: .buffered, defer: false)
        w.title = "القرآن كروما"
        w.titlebarAppearsTransparent = true
        w.backgroundColor = bg
        w.appearance = NSAppearance(named: .darkAqua)
        w.minSize = NSSize(width: 420, height: 640)
        w.isReleasedWhenClosed = false
        w.tabbingMode = .disallowed
        w.contentViewController = web
        w.setContentSize(NSSize(width: 1180, height: 820))
        w.center()
        w.setFrameAutosaveName("QuranChromaMain")
        w.makeKeyAndOrderFront(nil)
        window = w
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    @objc func reloadPage(_ sender: Any?) { web.reloadFromMenu() }
    @objc func contactDeveloper(_ sender: Any?) { NSWorkspace.shared.open(URL(string: "https://t.me/alhsaar4")!) }

    /// شريط القوائم: لازم في الماك (وبه يعمل النسخ واللصق والتراجع في خانات الكتابة)
    private func makeMenu() -> NSMenu {
        let bar = NSMenu()

        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "حول القرآن كروما", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "إخفاء القرآن كروما", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        let others = appMenu.addItem(withTitle: "إخفاء الآخرين", action: #selector(NSApplication.hideOtherApplications(_:)), keyEquivalent: "h")
        others.keyEquivalentModifierMask = [.command, .option]
        appMenu.addItem(withTitle: "إظهار الكل", action: #selector(NSApplication.unhideAllApplications(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "إنهاء القرآن كروما", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        bar.addItem(appItem)

        let editItem = NSMenuItem()
        let edit = NSMenu(title: "تحرير")
        edit.addItem(withTitle: "تراجع", action: Selector(("undo:")), keyEquivalent: "z")
        let redo = edit.addItem(withTitle: "إعادة", action: Selector(("redo:")), keyEquivalent: "z")
        redo.keyEquivalentModifierMask = [.command, .shift]
        edit.addItem(.separator())
        edit.addItem(withTitle: "قص", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "نسخ", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "لصق", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "تحديد الكل", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit
        bar.addItem(editItem)

        let viewItem = NSMenuItem()
        let viewMenu = NSMenu(title: "عرض")
        let rl = viewMenu.addItem(withTitle: "إعادة التحميل", action: #selector(reloadPage(_:)), keyEquivalent: "r")
        rl.target = self
        viewMenu.addItem(.separator())
        let fs = viewMenu.addItem(withTitle: "ملء الشاشة", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        fs.keyEquivalentModifierMask = [.command, .control]
        viewItem.submenu = viewMenu
        bar.addItem(viewItem)

        let winItem = NSMenuItem()
        let win = NSMenu(title: "نافذة")
        win.addItem(withTitle: "تصغير", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        win.addItem(withTitle: "تكبير", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        winItem.submenu = win
        bar.addItem(winItem)
        NSApp.windowsMenu = win

        let helpItem = NSMenuItem()
        let help = NSMenu(title: "مساعدة")
        let c = help.addItem(withTitle: "تواصل مع المطور", action: #selector(contactDeveloper(_:)), keyEquivalent: "")
        c.target = self
        helpItem.submenu = help
        bar.addItem(helpItem)
        NSApp.helpMenu = help
        return bar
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

final class WebVC: NSViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply,
                   ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private var web: WKWebView!
    private var usingLocal = false
    private let errorBox = NSStackView()
    private var saveHandle: FileHandle?
    private var saveURL: URL?
    private var saveName = ""
    private var appleReply: ((Any?, String?) -> Void)?

    override func loadView() {
        let v = NSView(frame: NSRect(x: 0, y: 0, width: 1180, height: 820))
        v.wantsLayer = true
        v.layer?.backgroundColor = bg.cgColor
        view = v
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        installWeb(local: false)

        // صفحة «لا يوجد اتصال»
        let label = NSTextField(wrappingLabelWithString: "تعذّر فتح التطبيق. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.")
        label.textColor = .white
        label.alignment = .center
        label.font = .systemFont(ofSize: 17)
        let retry = NSButton(title: "إعادة المحاولة", target: self, action: #selector(reload))
        retry.bezelStyle = .rounded
        retry.contentTintColor = gold
        errorBox.orientation = .vertical
        errorBox.alignment = .centerX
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
        cfg.mediaTypesRequiringUserActionForPlayback = []
        if local { cfg.setURLSchemeHandler(LocalFiles(), forURLScheme: LocalFiles.scheme) }
        else { cfg.limitsNavigationsToAppBoundDomains = true }
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "qc")
        // تعرف الصفحة أنها داخل نسخة الماك (فيُحفظ الفيديو في «التنزيلات» بدل «الصور»)
        cfg.userContentController.addUserScript(WKUserScript(source: "window.QC_MAC = true;", injectionTime: .atDocumentStart, forMainFrameOnly: true))

        web = WKWebView(frame: view.bounds, configuration: cfg)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false
        web.allowsMagnification = false
        if #available(macOS 12.0, *) { web.underPageBackgroundColor = bg }
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web, positioned: .below, relativeTo: nil)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
    }

    func reloadFromMenu() { reload() }

    @objc private func reload() {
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
        NSWorkspace.shared.open(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url { NSWorkspace.shared.open(url) }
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

    // MARK: نوافذ الصفحة (alert / confirm / prompt) واختيار الملفات

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = NSAlert()
        a.messageText = message
        a.addButton(withTitle: "حسناً")
        if let w = view.window { a.beginSheetModal(for: w) { _ in completionHandler() } }
        else { a.runModal(); completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = NSAlert()
        a.messageText = message
        a.addButton(withTitle: "موافق")
        a.addButton(withTitle: "إلغاء")
        if let w = view.window { a.beginSheetModal(for: w) { r in completionHandler(r == .alertFirstButtonReturn) } }
        else { completionHandler(a.runModal() == .alertFirstButtonReturn) }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = NSAlert()
        a.messageText = prompt
        let field = NSTextField(frame: NSRect(x: 0, y: 0, width: 280, height: 24))
        field.stringValue = defaultText ?? ""
        a.accessoryView = field
        a.addButton(withTitle: "موافق")
        a.addButton(withTitle: "إلغاء")
        if let w = view.window {
            a.beginSheetModal(for: w) { r in completionHandler(r == .alertFirstButtonReturn ? field.stringValue : nil) }
            a.window.makeFirstResponder(field)
        } else {
            completionHandler(a.runModal() == .alertFirstButtonReturn ? field.stringValue : nil)
        }
    }

    /// زر «اختر ملفاً» في الصفحة (صوت أو فيديو أو صورة من الجهاز)
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let p = NSOpenPanel()
        p.canChooseFiles = true
        p.canChooseDirectories = parameters.allowsDirectories
        p.allowsMultipleSelection = parameters.allowsMultipleSelection
        if let w = view.window { p.beginSheetModal(for: w) { r in completionHandler(r == .OK ? p.urls : nil) } }
        else { completionHandler(p.runModal() == .OK ? p.urls : nil) }
    }

    // MARK: الجسر: حفظ الفيديو ومشاركته وتسجيل الدخول بحساب Apple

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
            var name = ((body["name"] as? String) ?? "")
                .replacingOccurrences(of: "/", with: "-").replacingOccurrences(of: ":", with: "-")
                .trimmingCharacters(in: .whitespacesAndNewlines)
            if name.isEmpty { name = "quran-chroma-\(Int(Date().timeIntervalSince1970))" }
            if (name as NSString).pathExtension.isEmpty { name += "." + ext }
            saveName = name
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + "." + ext)
            FileManager.default.createFile(atPath: url.path, contents: nil)
            saveHandle = try? FileHandle(forWritingTo: url)
            saveURL = saveHandle == nil ? nil : url
            replyHandler(saveHandle != nil, nil)
        case "chunk":
            guard let h = saveHandle, let s = body["data"] as? String, let d = Data(base64Encoded: s) else { replyHandler(false, nil); return }
            do { try h.write(contentsOf: d); replyHandler(true, nil) } catch { replyHandler(false, nil) }
        case "finish":
            closeSave()
            guard let tmp = saveURL else { replyHandler("", nil); return }
            // الحفظ في مجلد «التنزيلات»؛ وإن وُجد ملف بالاسم نفسه يُضاف رقم
            let fm = FileManager.default
            let dir = fm.urls(for: .downloadsDirectory, in: .userDomainMask).first ?? fm.temporaryDirectory
            let base = (saveName as NSString).deletingPathExtension, ext = (saveName as NSString).pathExtension
            var dest = dir.appendingPathComponent(saveName)
            var n = 2
            while fm.fileExists(atPath: dest.path) { dest = dir.appendingPathComponent("\(base) \(n).\(ext)"); n += 1 }
            do {
                try fm.moveItem(at: tmp, to: dest)
                saveURL = dest
                replyHandler("في مجلد التنزيلات", nil)
            } catch {
                replyHandler("", nil)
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
        case "share":
            guard let url = saveURL else { replyHandler(false, nil); return }
            let picker = NSSharingServicePicker(items: [url])
            let r = NSRect(x: view.bounds.midX - 1, y: view.bounds.midY - 1, width: 2, height: 2)
            picker.show(relativeTo: r, of: view, preferredEdge: .minY)
            replyHandler(true, nil)
        default:
            replyHandler(false, nil)
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { view.window ?? NSWindow() }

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
