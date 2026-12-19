const { withAndroidManifest, withMainActivity, withMainApplication, withDangerousMod, withAppBuildGradle } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const ASSETS = path.join(__dirname, 'tinvia-native');

// Temporarily disabled: set to true and rebuild to restore home-screen widgets.
const ENABLE_WIDGETS = false;

function readTemplate(rel, pkg) {
  return fs.readFileSync(path.join(ASSETS, rel), 'utf8').split('__PACKAGE__').join(pkg);
}

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function withNativeSources(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const pkg = config.android?.package || 'io.github.defacesh.tinviamobile';
      const javaDir = path.join(projectRoot, 'android/app/src/main/java', ...pkg.split('.'));
      const resDir = path.join(projectRoot, 'android/app/src/main/res');

      // Kotlin sources (templates contain __PACKAGE__).
      fs.mkdirSync(path.join(javaDir, 'widget'), { recursive: true });
      fs.writeFileSync(path.join(javaDir, 'TinviaMetadataModule.kt'), readTemplate('kotlin/TinviaMetadataModule.kt', pkg));
      fs.writeFileSync(path.join(javaDir, 'TinviaMetadataPackage.kt'), readTemplate('kotlin/TinviaMetadataPackage.kt', pkg));
      fs.writeFileSync(path.join(javaDir, 'widget/TinviaWidgetProvider.kt'), readTemplate('kotlin/widget/TinviaWidgetProvider.kt', pkg));
      fs.writeFileSync(path.join(javaDir, 'widget/WidgetActionActivity.kt'), readTemplate('kotlin/widget/WidgetActionActivity.kt', pkg));
      fs.writeFileSync(path.join(javaDir, 'widget/WidgetData.kt'), readTemplate('kotlin/widget/WidgetData.kt', pkg));
      fs.writeFileSync(path.join(javaDir, 'widget/TinviaWidgetCompactProvider.kt'), readTemplate('kotlin/widget/TinviaWidgetCompactProvider.kt', pkg));
      fs.writeFileSync(path.join(javaDir, 'widget/TinviaWidgetArtProvider.kt'), readTemplate('kotlin/widget/TinviaWidgetArtProvider.kt', pkg));

      // Widget resources.
      for (const rel of [
        'res/layout/widget_tinvia.xml',
        'res/drawable/widget_bg.xml',
        'res/drawable/widget_art_placeholder.xml',
        'res/drawable/widget_progress.xml',
        'res/drawable/widget_glass.xml',
        'res/drawable/widget_play_bg.xml',
        'res/xml/tinvia_widget_info.xml',
        'res/xml/tinvia_widget_compact_info.xml',
        'res/xml/tinvia_widget_art_info.xml',
        'res/layout/widget_tinvia_compact.xml',
        'res/layout/widget_tinvia_art.xml',
        'res/values/tinvia_widget_styles.xml',
        'res/xml/tinvia_file_paths.xml',
      ]) {
        copyFile(path.join(ASSETS, rel), path.join(resDir, rel.replace(/^res\//, '')));
      }
      return config;
    },
  ]);
}

function withWidgetReceiver(config) {
  return withAndroidManifest(config, (config) => {
    if (!ENABLE_WIDGETS) return config;
    const app = config.modResults.manifest.application?.[0];
    if (!app) return config;
    app.provider = app.provider || [];
    if (!app.provider.some((p) => p.$?.['android:name'] === 'androidx.core.content.FileProvider')) {
      app.provider.push({
        $: {
          'android:name': 'androidx.core.content.FileProvider',
          'android:authorities': '${applicationId}.tinviafileprovider',
          'android:exported': 'false',
          'android:grantUriPermissions': 'true',
        },
        'meta-data': [
          { $: { 'android:name': 'android.support.FILE_PROVIDER_PATHS', 'android:resource': '@xml/tinvia_file_paths' } },
        ],
      });
    }
    app.activity = app.activity || [];
    const hasActionActivity = app.activity.some((a) => a.$?.['android:name'] === '.widget.WidgetActionActivity');
    if (!hasActionActivity) {
      app.activity.push({
        $: {
          'android:name': '.widget.WidgetActionActivity',
          'android:theme': '@style/Theme.Tinvia.WidgetAction',
          'android:exported': 'false',
          'android:excludeFromRecents': 'true',
          'android:noHistory': 'true',
          'android:taskAffinity': '',
        },
      });
    }
    app.receiver = app.receiver || [];
    const widgets = [
      ['.widget.TinviaWidgetProvider', '@xml/tinvia_widget_info'],
      ['.widget.TinviaWidgetCompactProvider', '@xml/tinvia_widget_compact_info'],
      ['.widget.TinviaWidgetArtProvider', '@xml/tinvia_widget_art_info'],
    ];
    for (const [name, info] of widgets) {
      if (app.receiver.some((r) => r.$?.['android:name'] === name)) continue;
      app.receiver.push({
        $: { 'android:name': name, 'android:exported': 'true' },
        'intent-filter': [
          { action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] },
        ],
        'meta-data': [
          { $: { 'android:name': 'android.appwidget.provider', 'android:resource': info } },
        ],
      });
    }
    return config;
  });
}

function withMetadataPackage(config) {
  return withMainApplication(config, (config) => {
    let contents = config.modResults.contents;
    if (!contents.includes('TinviaMetadataPackage()')) {
      if (contents.includes('// add(MyReactNativePackage())')) {
        contents = contents.replace('// add(MyReactNativePackage())', 'add(TinviaMetadataPackage())');
      } else {
        contents = contents.replace(/PackageList\(this\)\.packages\.apply \{/, (m) => `${m}\n          add(TinviaMetadataPackage())`);
      }
      config.modResults.contents = contents;
    }
    return config;
  });
}

function withIntentGuard(config) {
  return withMainActivity(config, (config) => {
    let contents = config.modResults.contents;

    if (!contents.includes('import android.content.Intent')) {
      contents = contents.replace('import android.os.Bundle', 'import android.content.Intent\nimport android.os.Bundle');
    }

    if (!contents.includes('persistOpenedUri')) {
      contents = contents.replace(
        'super.onCreate(null)',
        [
          '// Keep a durable read grant for "open with" URIs when the sender allows it.',
          '    persistOpenedUri(intent)',
          '    // Relaunch from Recents must not replay an old VIEW intent (opened audio file).',
          '    if (savedInstanceState != null) intent?.data = null',
          '    super.onCreate(null)',
        ].join('\n')
      );
      contents = contents.replace(
        '  override fun getMainComponentName',
        [
          '  private fun persistOpenedUri(intent: Intent?) {',
          '    val data = intent?.data ?: return',
          '    if (intent.flags and Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION != 0) {',
          '      try { contentResolver.takePersistableUriPermission(data, Intent.FLAG_GRANT_READ_URI_PERMISSION) } catch (_: Exception) {}',
          '    }',
          '  }',
          '',
          '  override fun onNewIntent(intent: Intent) {',
          '    persistOpenedUri(intent)',
          '    super.onNewIntent(intent)',
          '  }',
          '',
          '  override fun getMainComponentName',
        ].join('\n')
      );
    }
    config.modResults.contents = contents;
    return config;
  });
}

function withMedia3Dependency(config) {
  return withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;
    if (!contents.includes('androidx.core:core-ktx')) {
      contents = contents.replace(/dependencies \{/, (m) => `${m}\n    implementation("androidx.core:core-ktx:1.13.1")`);
      config.modResults.contents = contents;
    }
    if (!contents.includes('androidx.media3:media3-session')) {
      // Match the media3 version used by react-native-track-player to avoid duplicates.
      let version = '1.8.0';
      try {
        const gradle = fs.readFileSync(
          path.join(config.modRequest.projectRoot, 'node_modules/react-native-track-player/android/build.gradle'),
          'utf8'
        );
        const match = gradle.match(/androidx\.media3:media3-session:([^"']+)/);
        if (match) version = match[1];
      } catch (_) {}
      contents = contents.replace(/dependencies \{/, (m) => `${m}\n    implementation("androidx.media3:media3-session:${version}")`);
      config.modResults.contents = contents;
    }
    return config;
  });
}

module.exports = function withTinviaNative(config) {
  config = withNativeSources(config);
  config = withWidgetReceiver(config);
  config = withMetadataPackage(config);
  config = withIntentGuard(config);
  config = withMedia3Dependency(config);
  return config;
};
