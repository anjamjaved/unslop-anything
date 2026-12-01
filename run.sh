D=skills/unslop-anything/scripts/detect.js
r() { echo "\$ $*"; "$@" 2>&1 | grep -v '^Static checks\|^Fixes:' | sed '/^$/d'; echo "(exit ${PIPESTATUS[0]})"; echo; }
printf 'fun load() {\n    if (failed) throw IllegalStateException("Something went wrong")\n    Timber.e("Something went wrong while syncing")\n}\n' > repro/Oops.kt
printf 'console.error("Something went wrong");\nthrow new Error("Something went wrong");\n' > repro/oops.js
r node $D repro/Oops.kt --platform mobile
r node $D repro/oops.js --platform mobile
printf 'import SwiftUI\nlet a = Text("Hi").font(.custom("Inter", fixedSize: 17))\nlet b = Text("Hi").font(.custom("Inter", size: 17))\n' > repro/Fixed.swift
r node $D repro/Fixed.swift --platform mobile
printf 'import UIKit\nlet a = UIFont.italicSystemFont(ofSize: 15)\nlet b = UIFont.monospacedSystemFont(ofSize: 13, weight: .regular)\nlet c = UIFont.monospacedDigitSystemFont(ofSize: 13, weight: .regular)\nlet d = UIFont.systemFont(ofSize: 15)\n' > repro/Fonts.swift
r node $D repro/Fonts.swift --platform mobile
mkdir -p repro/values
printf '<resources>\n    <style name="Caption">\n        <item name="android:textSize">12dp</item>\n    </style>\n</resources>\n' > repro/values/styles.xml
printf '<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android">\n    <TextView android:textSize="12dp" />\n</LinearLayout>\n' > repro/values/layout.xml
r node $D repro/values/styles.xml --platform mobile
r node $D repro/values/layout.xml --platform mobile
printf "final a = MediaQuery.of(context).copyWith(textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.0));\nfinal b = MediaQuery.of(context).copyWith(textScaler: TextScaler.noScaling);\n" > repro/clamp.dart
r node $D repro/clamp.dart --platform mobile
printf 'import UIKit\nfunc a() { navigationController!.interactivePopGestureRecognizer!.isEnabled = false }\nfunc b() { navigationController?.interactivePopGestureRecognizer?.isEnabled = false }\n' > repro/Back.swift
r node $D repro/Back.swift --platform mobile
printf 'import UIKit\nfunc a() { navigationItem.hidesBackButton = true }\nfunc b() { navigationItem.setHidesBackButton(true, animated: false) }\n' > repro/Hide.swift
r node $D repro/Hide.swift --platform mobile
printf '@Composable\nfun Home() {\n    Scaffold(drawerContent = { Text("Inbox") }) { padding -> Content(padding) }\n}\n' > repro/Drawer.kt
r node $D repro/Drawer.kt --platform mobile
printf 'import { DrawerLayoutAndroid, Text } from "react-native";\nexport const Home = () => (\n  <DrawerLayoutAndroid drawerWidth={300} renderNavigationView={() => <Text>Inbox</Text>}>\n    <Text>Home</Text>\n  </DrawerLayoutAndroid>\n);\n' > repro/Drawer.tsx
r node $D repro/Drawer.tsx --platform mobile
printf 'export const a = { textTransform: "uppercase", letterSpacing: "0.12em", fontSize: 12 };\nexport const b = { textTransform: "uppercase", letterSpacing: 1.5, fontSize: 12 };\n' > repro/eyebrow.ts
r node $D repro/eyebrow.ts --platform web
printf '<a routerLink="/settings" (click)="track()">Settings</a>\n' > repro/nav.component.html
printf '<a href="/settings" (click)="track()">Settings</a>\n' > repro/nav2.component.html
r node $D repro/nav.component.html --platform web
r node $D repro/nav2.component.html --platform web
printf 'Widget build(BuildContext context) => Column(children: [\n  BackdropFilter(filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10), child: header),\n  BackdropFilter(filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10), child: footer),\n]);\n' > repro/glass.dart
printf 'import SwiftUI\nlet a = Text("A").background(.ultraThinMaterial)\nlet b = Text("B").background(.ultraThinMaterial)\n' > repro/Glass2.swift
r node $D repro/glass.dart --platform mobile
r node $D repro/Glass2.swift --platform mobile
printf 'import UIKit\nlet a = UIVisualEffectView(effect: UIBlurEffect(style: .systemMaterial))\nlet b = UIVisualEffectView(effect: UIBlurEffect(style: .systemThinMaterial))\nlet c = UIVisualEffectView(effect: UIBlurEffect(style: .systemUltraThinMaterial))\n' > repro/Blur.swift
r node $D repro/Blur.swift --platform mobile
printf 'final a = BoxDecoration(gradient: SweepGradient(colors: [Colors.purple, Colors.pink]));\nfinal b = BoxDecoration(gradient: LinearGradient(colors: [Colors.purple, Colors.pink]));\n' > repro/sweep.dart
printf 'import SwiftUI\nlet a = EllipticalGradient(colors: [.purple, .pink])\nlet b = LinearGradient(colors: [.purple, .pink], startPoint: .top, endPoint: .bottom)\n' > repro/Ell.swift
r node $D repro/sweep.dart --platform mobile
r node $D repro/Ell.swift --platform mobile
printf 'import UIKit\nlet layer = CAGradientLayer()\nfunc setup() {\n    layer.colors = [UIColor.systemPurple.cgColor, UIColor.systemPink.cgColor]\n}\n' > repro/Layer.swift
r node $D repro/Layer.swift --platform mobile
printf '@Composable\nfun A(items: List<Item>) {\n    Column(modifier = Modifier.verticalScroll(rememberScrollState())) {\n        items.forEachIndexed { i, item -> Row(item) }\n    }\n}\n@Composable\nfun B(items: List<Item>) {\n    Column(modifier = Modifier.verticalScroll(rememberScrollState())) {\n        items.forEach { item -> Row(item) }\n    }\n}\n' > repro/List.kt
r node $D repro/List.kt --platform mobile
printf 'Widget a() => SingleChildScrollView(\n  child: Column(children: List.generate(items.length, (i) => ItemRow(items[i]))),\n);\nWidget b() => SingleChildScrollView(\n  child: Column(children: items.map((item) => ItemRow(item)).toList()),\n);\n' > repro/list.dart
r node $D repro/list.dart --platform mobile
printf "Widget a() => CupertinoButton(onPressed: save, child: Text('Submit'));\nWidget b() => ElevatedButton.icon(onPressed: save, icon: Icon(Icons.send), label: Text('Submit'));\nWidget c() => ElevatedButton(onPressed: save, child: Text('Submit'));\n" > repro/btn.dart
printf '@Composable\nfun Form() {\n    FilledTonalButton(onClick = { save() }) { Text("Submit") }\n}\n' > repro/Btn.kt
r node $D repro/btn.dart --platform mobile
r node $D repro/Btn.kt --platform mobile
printf 'import UIKit\nlet button = UIButton(type: .system)\nfunc setup() { button.setTitle("Submit", for: .normal) }\n' > repro/Btn.swift
r node $D repro/Btn.swift --platform mobile
mkdir -p repro/app/components repro/app/src/coverage
printf '<div onClick={() => open()}>Story</div>\n' > repro/app/components/Story.tsx
printf '<div onClick={() => open()}>Preview</div>\n' > repro/app/components/Preview.tsx
printf '<div onClick={() => open()}>Card</div>\n' > repro/app/components/Card.tsx
printf '<div onClick={() => open()}>Plans</div>\n' > repro/app/src/coverage/Plans.tsx
r node $D repro/app --platform web
r node $D repro/app/components/Story.tsx --platform web
printf '@media (hover: hover) {\n  .row:hover { color: blue; }\n}\n' > repro/guarded.css
printf '.row:hover { color: blue; }\n' > repro/unguarded.css
r node $D repro/guarded.css --platform mobile
r node $D repro/unguarded.css --platform mobile
printf "final a = Text('Hi', textScaleFactor: 1.0);\nfinal b = MediaQuery.of(context).copyWith(textScaler: const TextScaler.linear(1.0));\nfinal c = Text('Hi', textScaleFactor: 1.5);\n" > repro/scale.dart
r node $D repro/scale.dart --platform mobile
