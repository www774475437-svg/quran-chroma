# Makes ios/WatchShots.xcodeproj: the watch app alone, only to run it on the watch simulator
# (to check it and to take its store pictures). Run from the ios folder.
require 'xcodeproj'

proj = Xcodeproj::Project.new('WatchShots.xcodeproj')
t = proj.new_target(:application, 'QuranChromaWatch', :watchos, '10.0')
g = proj.main_group.new_group('Watch', 'Watch')
t.add_file_references([g.new_reference('ChromaWatchApp.swift')])
t.add_resources([g.new_reference('Assets.xcassets')])
t.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.abualathari.quranChroma.watchkitapp'
  s['PRODUCT_NAME'] = 'QuranChromaWatch'
  s['GENERATE_INFOPLIST_FILE'] = 'YES'
  s['INFOPLIST_KEY_CFBundleDisplayName'] = 'القرآن كروما'
  s['INFOPLIST_KEY_WKApplication'] = 'YES'
  s['INFOPLIST_KEY_WKWatchOnly'] = 'YES'
  s['ASSETCATALOG_COMPILER_APPICON_NAME'] = 'AppIcon'
  s['SWIFT_VERSION'] = '5.0'
  s['WATCHOS_DEPLOYMENT_TARGET'] = '10.0'
  s['TARGETED_DEVICE_FAMILY'] = '4'
  s['SDKROOT'] = 'watchos'
  s['CODE_SIGNING_ALLOWED'] = 'NO'
end
proj.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(t)
scheme.set_launch_target(t)
scheme.save_as(proj.path, 'QuranChromaWatch', true)
puts 'watch project made'
