// swift-tools-version:5.3
import PackageDescription

let package = Package(
  name: "tauri-plugin-connexion-apple",
  platforms: [
    .iOS(.v13)
  ],
  products: [
    .library(
      name: "tauri-plugin-connexion-apple",
      type: .static,
      targets: ["tauri-plugin-connexion-apple"])
  ],
  dependencies: [
    .package(name: "Tauri", path: "../.tauri/tauri-api")
  ],
  targets: [
    .target(
      name: "tauri-plugin-connexion-apple",
      dependencies: [
        .byName(name: "Tauri")
      ],
      path: "Sources")
  ]
)
