// القرآن كروما — نسخة الماك (تعمل على معالج إنتل ومعالجات Apple). تطوير: أبو عبد الرحمن أحمد الأثري
import Cocoa

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
