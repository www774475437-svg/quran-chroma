# Adds the Apple Watch app (ios/Watch) to the project XcodeGen made (ios/QuranChroma.xcodeproj) and puts it
# inside the iPhone app. Run from the ios folder, after `xcodegen generate`.
# Signing (optional, for the store build): APPLE_TEAM_ID, PROFILE_NAME (iPhone app), WATCH_PROFILE (watch app).
# The same steps as the watch app of «تبيان القرآن» (smart-mushaf, tool/add_targets.rb).
require 'xcodeproj'

proj = Xcodeproj::Project.open('QuranChroma.xcodeproj')
app = proj.targets.find { |t| t.name == 'QuranChroma' } || raise('no QuranChroma target')
raise 'watch target already there' if proj.targets.any? { |t| t.name == 'QuranChromaWatch' }

team = ENV['APPLE_TEAM_ID'].to_s
app_profile = ENV['PROFILE_NAME'].to_s
watch_profile = ENV['WATCH_PROFILE'].to_s
signed = !team.empty? && !app_profile.empty? && !watch_profile.empty?

wa = proj.new_target(:application, 'QuranChromaWatch', :watchos, '10.0')
group = proj.main_group.new_group('Watch', 'Watch')
wa.add_file_references([group.new_file('ChromaWatchApp.swift')])
wa.add_resources([group.new_file('Assets.xcassets')])
wa.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'com.abualathari.quranChroma.watchkitapp'
  s['PRODUCT_NAME'] = 'QuranChromaWatch'
  s['SDKROOT'] = 'watchos'
  s['SUPPORTED_PLATFORMS'] = 'watchos watchsimulator'
  s['ALLOW_TARGET_PLATFORM_SPECIALIZATION'] = 'NO'
  s.delete('IPHONEOS_DEPLOYMENT_TARGET')
  s['WATCHOS_DEPLOYMENT_TARGET'] = '10.0'
  s['TARGETED_DEVICE_FAMILY'] = '4'
  s['SWIFT_VERSION'] = '5.0'
  s['SKIP_INSTALL'] = 'YES'
  s['MARKETING_VERSION'] = '1.0.0'
  s['CURRENT_PROJECT_VERSION'] = '1'
  s['GENERATE_INFOPLIST_FILE'] = 'YES'
  s['INFOPLIST_KEY_CFBundleDisplayName'] = 'القرآن كروما'
  s['INFOPLIST_KEY_WKApplication'] = 'YES'
  s['INFOPLIST_KEY_WKCompanionAppBundleIdentifier'] = 'com.abualathari.quranChroma'
  s['INFOPLIST_KEY_WKRunsIndependentlyOfCompanionApp'] = 'NO'
  s['INFOPLIST_KEY_UISupportedInterfaceOrientations'] = 'UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown'
  s['ASSETCATALOG_COMPILER_APPICON_NAME'] = 'AppIcon'
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks']
  if signed
    s['DEVELOPMENT_TEAM'] = team
    s['CODE_SIGN_STYLE'] = 'Manual'
    s['CODE_SIGN_IDENTITY'] = 'Apple Distribution'
    s['PROVISIONING_PROFILE_SPECIFIER'] = watch_profile
  end
end

if signed
  # each part with its own profile (so nothing about profiles is passed on the xcodebuild line)
  app.build_configurations.each do |c|
    s = c.build_settings
    s['DEVELOPMENT_TEAM'] = team
    s['CODE_SIGN_STYLE'] = 'Manual'
    s['CODE_SIGN_IDENTITY'] = 'Apple Distribution'
    s['PROVISIONING_PROFILE_SPECIFIER'] = app_profile
  end
end

app.add_dependency(wa)
embed = app.new_copy_files_build_phase('Embed Watch Content')
embed.dst_subfolder_spec = '16'
embed.dst_path = '$(CONTENTS_FOLDER_PATH)/Watch'
bf = embed.add_file_reference(wa.product_reference, true)
bf.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }

proj.save

# a scheme for the iPhone app, if the project has none saved (xcodebuild then makes its own, which is fine too)
shared = File.join(proj.path, 'xcshareddata', 'xcschemes', 'QuranChroma.xcscheme')
unless File.exist?(shared)
  scheme = Xcodeproj::XCScheme.new
  scheme.add_build_target(app)
  scheme.set_launch_target(app)
  scheme.save_as(proj.path, 'QuranChroma', true)
end
puts "added QuranChromaWatch (#{signed ? 'signed' : 'unsigned'})"
